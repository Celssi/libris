import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { extractEpubCover } from "@/lib/catalog/extractEpubCover";
import { extractEpubMetadata } from "@/lib/catalog/extractEpubMetadata";
import { parseFilenameFallback } from "@/lib/catalog/filenameFallback";
import { deleteBook, listBookRecords, updateBookMetadata, upsertBook } from "@/lib/db";
import {
  deleteCoverObject,
  downloadBookToFile,
  listEpubObjects,
  objectHasZipDirectory,
  saveCoverObject,
} from "@/lib/storage";
import type { ScanSummary } from "@/lib/types";

function makeBookId(objectName: string) {
  return crypto
    .createHash("sha1")
    .update(objectName.replaceAll("\\", "/").toLowerCase())
    .digest("hex");
}

export async function scanLibrary(): Promise<ScanSummary> {
  const epubs = await listEpubObjects();
  const now = new Date().toISOString();
  const discoveredIds = new Set<string>();

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;
  const failedFiles: string[] = [];

  const existingRows = await listBookRecords();
  const existingById = new Map(existingRows.map((row) => [row.id, row]));

  const SCAN_BATCH_SIZE = 4;

  async function processEpub(objectName: string, size: number, mtimeMs: number) {
    const id = makeBookId(objectName);
    discoveredIds.add(id);
    const existing = existingById.get(id);

    let zipOk = true;
    try {
      zipOk = await objectHasZipDirectory(objectName, size);
    } catch (error) {
      failed += 1;
      failedFiles.push(objectName);
      console.error(`Scan could not inspect ${objectName}`, error);
      return;
    }
    if (!zipOk) {
      failed += 1;
      failedFiles.push(objectName);
      if (existing) {
        skipped += 1;
        return;
      }
    }

    if (zipOk && existing && existing.mtimeMs === mtimeMs && existing.fileSize === size) {
      const fallback = parseFilenameFallback(objectName);
      const needsMetadataSync =
        existing.title !== fallback.title ||
        existing.author !== fallback.author ||
        (existing.seriesName ?? null) !== fallback.seriesName ||
        (existing.seriesIndex ?? null) !== fallback.seriesIndex;

      if (needsMetadataSync) {
        await updateBookMetadata(id, {
          title: fallback.title,
          author: fallback.author,
          folderName: fallback.folderName,
          seriesName: fallback.seriesName,
          seriesIndex: fallback.seriesIndex,
          lastScannedAt: now,
        });
        updated += 1;
        return;
      }

      skipped += 1;
      return;
    }

    const tmpPath = path.join(os.tmpdir(), `libris-scan-${id}.epub`);
    try {
      await downloadBookToFile(objectName, tmpPath);
      const metadata = await extractEpubMetadata(tmpPath, objectName);
      await upsertBook(
        {
          id,
          filePath: objectName,
          title: metadata.title,
          author: metadata.author,
          language: metadata.language,
          identifier: metadata.identifier,
          folderName: metadata.folderName,
          seriesName: metadata.seriesName,
          seriesIndex: metadata.seriesIndex,
          fileSize: size,
          mtimeMs,
          lastScannedAt: now,
        },
        { preserveReadStatus: true },
      );

      const cover = await extractEpubCover(tmpPath);
      if (cover) {
        await saveCoverObject(id, cover.buffer, cover.contentType);
      }

      if (existing) {
        updated += 1;
      } else {
        inserted += 1;
      }
    } catch (error) {
      if (zipOk) {
        failed += 1;
        failedFiles.push(objectName);
      }
      console.error(`Scan skipped broken EPUB ${objectName}`, error);
    } finally {
      await fs.unlink(tmpPath).catch(() => undefined);
    }
  }

  for (let index = 0; index < epubs.length; index += SCAN_BATCH_SIZE) {
    const batch = epubs.slice(index, index + SCAN_BATCH_SIZE);
    await Promise.all(batch.map((file) => processEpub(file.name, file.size, file.mtimeMs)));
  }

  let removed = 0;
  for (const row of existingRows) {
    if (discoveredIds.has(row.id)) {
      continue;
    }
    await deleteBook(row.id);
    await deleteCoverObject(row.id);
    removed += 1;
  }

  return {
    scanned: epubs.length,
    inserted,
    updated,
    skipped,
    removed,
    failed,
    failedFiles,
  };
}

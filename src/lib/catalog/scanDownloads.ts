import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { extensionForFormat, type BookFormat } from '@/lib/book-format';
import { extractEpubCover } from '@/lib/catalog/extractEpubCover';
import { extractEpubMetadata } from '@/lib/catalog/extractEpubMetadata';
import { extractPdfCover } from '@/lib/catalog/extractPdfCover';
import { extractPdfMetadata } from '@/lib/catalog/extractPdfMetadata';
import { parseFilenameFallback } from '@/lib/catalog/filenameFallback';
import { deleteBook, listBookRecords, updateBookMetadata, upsertBook } from '@/lib/db';
import {
  deleteCoverObject,
  downloadBookToFile,
  listBookObjects,
  objectHasPdfHeader,
  objectHasZipDirectory,
  saveCoverObject,
} from '@/lib/storage';
import type { ScanSummary } from '@/lib/types';

function makeBookId(objectName: string) {
  return crypto.createHash('sha1').update(objectName.replaceAll('\\', '/').toLowerCase()).digest('hex');
}

async function objectLooksValid(objectName: string, size: number, format: BookFormat) {
  if (format === 'pdf') {
    return objectHasPdfHeader(objectName, size);
  }
  return objectHasZipDirectory(objectName, size);
}

export async function scanLibrary(): Promise<ScanSummary> {
  const files = await listBookObjects();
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

  async function processBook(objectName: string, size: number, mtimeMs: number, format: BookFormat) {
    const id = makeBookId(objectName);
    discoveredIds.add(id);
    const existing = existingById.get(id);

    let fileOk = true;
    try {
      fileOk = await objectLooksValid(objectName, size, format);
    } catch (error) {
      failed += 1;
      failedFiles.push(objectName);
      console.error(`Scan could not inspect ${objectName}`, error);
      return;
    }
    if (!fileOk) {
      failed += 1;
      failedFiles.push(objectName);
      if (existing) {
        skipped += 1;
        return;
      }
    }

    if (fileOk && existing && existing.mtimeMs === mtimeMs && existing.fileSize === size) {
      const fallback = parseFilenameFallback(objectName);
      const needsMetadataSync =
        existing.title !== fallback.title ||
        existing.author !== fallback.author ||
        (existing.seriesName ?? null) !== fallback.seriesName ||
        (existing.seriesIndex ?? null) !== fallback.seriesIndex ||
        existing.format !== format;

      if (needsMetadataSync) {
        await updateBookMetadata(id, {
          title: fallback.title,
          author: fallback.author,
          folderName: fallback.folderName,
          seriesName: fallback.seriesName,
          seriesIndex: fallback.seriesIndex,
          lastScannedAt: now,
          format,
        });
        updated += 1;
        return;
      }

      skipped += 1;
      return;
    }

    const tmpPath = path.join(os.tmpdir(), `libris-scan-${id}${extensionForFormat(format)}`);
    try {
      await downloadBookToFile(objectName, tmpPath);
      const metadata =
        format === 'pdf'
          ? await extractPdfMetadata(tmpPath, objectName)
          : await extractEpubMetadata(tmpPath, objectName);
      await upsertBook(
        {
          id,
          filePath: objectName,
          format,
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

      const cover = format === 'pdf' ? await extractPdfCover(tmpPath) : await extractEpubCover(tmpPath);
      if (cover) {
        await saveCoverObject(id, cover.buffer, cover.contentType);
      }

      if (existing) {
        updated += 1;
      } else {
        inserted += 1;
      }
    } catch (error) {
      if (fileOk) {
        failed += 1;
        failedFiles.push(objectName);
      }
      console.error(`Scan skipped broken ${format.toUpperCase()} ${objectName}`, error);
    } finally {
      await fs.unlink(tmpPath).catch(() => undefined);
    }
  }

  for (let index = 0; index < files.length; index += SCAN_BATCH_SIZE) {
    const batch = files.slice(index, index + SCAN_BATCH_SIZE);
    await Promise.all(batch.map((file) => processBook(file.name, file.size, file.mtimeMs, file.format)));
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
    scanned: files.length,
    inserted,
    updated,
    skipped,
    removed,
    failed,
    failedFiles,
  };
}

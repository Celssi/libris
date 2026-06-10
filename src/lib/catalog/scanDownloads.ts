import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { extractEpubMetadata } from "@/lib/catalog/extractEpubMetadata";
import { parseFilenameFallback } from "@/lib/catalog/filenameFallback";
import { DEFAULT_LIBRARY_DIR } from "@/lib/constants";
import { getAppSettings, getDb, recordScan } from "@/lib/db";
import type { ScanSummary } from "@/lib/types";

async function walkForEpubs(dir: string): Promise<string[]> {
  const items = await fs.readdir(dir, { withFileTypes: true });
  const filePaths: string[] = [];

  for (const item of items) {
    if (!item.isFile()) continue;
    const fullPath = path.join(dir, item.name);
    const lower = fullPath.toLowerCase();
    if (lower.endsWith(".epub") && !lower.endsWith(".epub.part")) {
      filePaths.push(fullPath);
    }
  }

  const subdirs = items.filter((item) => item.isDirectory());
  const nested = await Promise.all(subdirs.map((item) => walkForEpubs(path.join(dir, item.name))));

  return [...filePaths, ...nested.flat()];
}

function makeBookId(filePath: string) {
  return crypto.createHash("sha1").update(path.normalize(filePath).toLowerCase()).digest("hex");
}

export async function validateLibraryDir(libraryDir: string) {
  const normalized = path.resolve(libraryDir);
  try {
    const stat = await fs.stat(normalized);
    if (!stat.isDirectory()) {
      return { valid: false, reason: "Path is not a directory." };
    }

    await fs.access(normalized);
    const epubs = await walkForEpubs(normalized);
    return { valid: true, epubCount: epubs.length, resolvedPath: normalized };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown filesystem error.";
    return { valid: false, reason: message };
  }
}

function resolveLibraryDir() {
  const settings = getAppSettings();
  return settings.libraryDir || DEFAULT_LIBRARY_DIR;
}

export async function scanLibrary(libraryDirInput?: string): Promise<ScanSummary> {
  const libraryDir = path.resolve(libraryDirInput ?? resolveLibraryDir());
  const db = getDb();
  const epubs = await walkForEpubs(libraryDir);
  const now = new Date().toISOString();
  const discoveredPaths = new Set<string>();

  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  const existingRows = db
    .prepare(
      "SELECT id, file_path, mtime_ms, file_size, title, author, series_name, series_index FROM books",
    )
    .all() as Array<{
    id: string;
    file_path: string;
    mtime_ms: number;
    file_size: number;
    title: string;
    author: string;
    series_name: string | null;
    series_index: string | null;
  }>;

  const existingById = new Map(existingRows.map((row) => [row.id, row]));

  const upsertStmt = db.prepare(`
    INSERT INTO books (
      id,
      file_path,
      title,
      author,
      language,
      identifier,
      folder_name,
      series_name,
      series_index,
      file_size,
      mtime_ms,
      last_scanned_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      file_path = excluded.file_path,
      title = excluded.title,
      author = excluded.author,
      language = excluded.language,
      identifier = excluded.identifier,
      folder_name = excluded.folder_name,
      series_name = excluded.series_name,
      series_index = excluded.series_index,
      file_size = excluded.file_size,
      mtime_ms = excluded.mtime_ms,
      last_scanned_at = excluded.last_scanned_at
  `);
  const updateMetadataStmt = db.prepare(`
    UPDATE books
    SET
      title = ?,
      author = ?,
      folder_name = ?,
      series_name = ?,
      series_index = ?,
      last_scanned_at = ?
    WHERE id = ?
  `);

  const SCAN_BATCH_SIZE = 8;

  async function processEpub(filePath: string) {
    const normalizedPath = path.resolve(filePath);
    discoveredPaths.add(normalizedPath);
    const id = makeBookId(normalizedPath);
    const stat = await fs.stat(normalizedPath);
    const existing = existingById.get(id);

    if (existing && existing.mtime_ms === stat.mtimeMs && existing.file_size === stat.size) {
      const fallback = parseFilenameFallback(normalizedPath);
      const needsMetadataSync =
        existing.title !== fallback.title ||
        existing.author !== fallback.author ||
        (existing.series_name ?? null) !== fallback.seriesName ||
        (existing.series_index ?? null) !== fallback.seriesIndex;

      if (needsMetadataSync) {
        updateMetadataStmt.run(
          fallback.title,
          fallback.author,
          fallback.folderName,
          fallback.seriesName,
          fallback.seriesIndex,
          now,
          id,
        );
        updated += 1;
        return;
      }

      skipped += 1;
      return;
    }

    const metadata = await extractEpubMetadata(normalizedPath);
    upsertStmt.run(
      id,
      normalizedPath,
      metadata.title,
      metadata.author,
      metadata.language,
      metadata.identifier,
      metadata.folderName,
      metadata.seriesName,
      metadata.seriesIndex,
      stat.size,
      stat.mtimeMs,
      now,
    );

    if (existing) {
      updated += 1;
    } else {
      inserted += 1;
    }
  }

  for (let index = 0; index < epubs.length; index += SCAN_BATCH_SIZE) {
    const batch = epubs.slice(index, index + SCAN_BATCH_SIZE);
    await Promise.all(batch.map((filePath) => processEpub(filePath)));
  }

  let removed = 0;
  const discoveredSet = discoveredPaths;
  for (const row of existingRows) {
    if (discoveredSet.has(path.resolve(row.file_path))) {
      continue;
    }
    db.prepare("DELETE FROM books WHERE id = ?").run(row.id);
    removed += 1;
  }

  recordScan({
    libraryDir,
    scannedCount: epubs.length,
    insertedCount: inserted,
    updatedCount: updated,
    skippedCount: skipped,
    removedCount: removed,
  });

  return {
    scanned: epubs.length,
    inserted,
    updated,
    skipped,
    removed,
    libraryDir,
  };
}

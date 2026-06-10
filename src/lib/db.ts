import fs from "node:fs";
import Database from "better-sqlite3";
import { APP_DATA_DIR, DB_PATH, DEFAULT_LIBRARY_DIR } from "@/lib/constants";
import type { AppSettings, Bookmark, LibraryBook, ReadingProgress } from "@/lib/types";

let dbInstance: Database.Database | null = null;

function createSchema(db: Database.Database) {
  db.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      file_path TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      language TEXT,
      identifier TEXT,
      folder_name TEXT,
      series_name TEXT,
      series_index TEXT,
      file_size INTEGER NOT NULL,
      mtime_ms INTEGER NOT NULL,
      last_scanned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS scans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      library_dir TEXT NOT NULL,
      scanned_count INTEGER NOT NULL,
      inserted_count INTEGER NOT NULL,
      updated_count INTEGER NOT NULL,
      skipped_count INTEGER NOT NULL,
      removed_count INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reading_progress (
      book_id TEXT PRIMARY KEY,
      cfi TEXT NOT NULL,
      percentage REAL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bookmarks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id TEXT NOT NULL,
      cfi TEXT NOT NULL,
      label TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      library_dir TEXT NOT NULL,
      theme_mode TEXT NOT NULL DEFAULT 'dark',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const backfillColumns: Array<{ table: string; sql: string }> = [
    { table: "books", sql: "ALTER TABLE books ADD COLUMN is_read INTEGER NOT NULL DEFAULT 0;" },
    {
      table: "app_settings",
      sql: "ALTER TABLE app_settings ADD COLUMN reader_theme TEXT NOT NULL DEFAULT 'light';",
    },
    {
      table: "app_settings",
      sql: "ALTER TABLE app_settings ADD COLUMN reader_font_size INTEGER NOT NULL DEFAULT 100;",
    },
    {
      table: "app_settings",
      sql: "ALTER TABLE app_settings ADD COLUMN reader_font_family TEXT NOT NULL DEFAULT 'serif';",
    },
  ];

  for (const col of backfillColumns) {
    try {
      db.exec(col.sql);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!message.includes("duplicate column name")) {
        throw error;
      }
    }
  }

  db.prepare(
    `
    INSERT INTO app_settings (id, library_dir, theme_mode)
    VALUES (1, ?, 'dark')
    ON CONFLICT(id) DO NOTHING
  `,
  ).run(DEFAULT_LIBRARY_DIR);
}

export function getDb() {
  if (dbInstance) {
    return dbInstance;
  }

  fs.mkdirSync(APP_DATA_DIR, { recursive: true });
  dbInstance = new Database(DB_PATH);
  createSchema(dbInstance);
  return dbInstance;
}

export function getAppSettings(): AppSettings {
  const row = getDb()
    .prepare(
      "SELECT library_dir, theme_mode, reader_theme, reader_font_size, reader_font_family, updated_at FROM app_settings WHERE id = 1",
    )
    .get() as {
    library_dir: string;
    theme_mode: "dark" | "light";
    reader_theme: string;
    reader_font_size: number;
    reader_font_family: string;
    updated_at: string;
  };

  const validReaderThemes = new Set(["light", "dark", "sepia"]);
  const readerTheme = validReaderThemes.has(row.reader_theme)
    ? (row.reader_theme as AppSettings["readerTheme"])
    : "light";

  const validFontFamilies = new Set(["serif", "sans-serif", "monospace"]);
  const readerFontFamily = validFontFamilies.has(row.reader_font_family)
    ? (row.reader_font_family as AppSettings["readerFontFamily"])
    : "serif";

  const fontSize = Number(row.reader_font_size);
  const readerFontSize = fontSize >= 80 && fontSize <= 150 ? fontSize : 100;

  return {
    libraryDir: row.library_dir,
    themeMode: row.theme_mode,
    readerTheme,
    readerFontSize,
    readerFontFamily,
    updatedAt: row.updated_at,
  };
}

export function updateAppSettings(
  input: Partial<
    Pick<
      AppSettings,
      "libraryDir" | "themeMode" | "readerTheme" | "readerFontSize" | "readerFontFamily"
    >
  >,
) {
  const current = getAppSettings();
  const libraryDir = input.libraryDir ?? current.libraryDir;
  const themeMode = input.themeMode ?? current.themeMode;
  const readerTheme = input.readerTheme ?? current.readerTheme;
  const readerFontSize = input.readerFontSize ?? current.readerFontSize;
  const readerFontFamily = input.readerFontFamily ?? current.readerFontFamily;

  getDb()
    .prepare(
      `
      UPDATE app_settings
      SET library_dir = ?, theme_mode = ?, reader_theme = ?, reader_font_size = ?, reader_font_family = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `,
    )
    .run(libraryDir, themeMode, readerTheme, readerFontSize, readerFontFamily);

  return getAppSettings();
}

export function listBooks(filters: {
  search?: string;
  author?: string;
  readStatus?: "all" | "read" | "unread";
  sort?: "recent" | "title" | "author" | "series";
}) {
  const where: string[] = [];
  const params: string[] = [];

  if (filters.search) {
    where.push(
      "(b.title LIKE ? OR b.author LIKE ? OR b.series_name LIKE ? OR b.folder_name LIKE ?)",
    );
    const value = `%${filters.search}%`;
    params.push(value, value, value, value);
  }

  if (filters.author) {
    where.push("author = ?");
    params.push(filters.author);
  }

  if (filters.readStatus === "read") {
    where.push("b.is_read = 1");
  } else if (filters.readStatus === "unread") {
    where.push("b.is_read = 0");
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const orderBy =
    filters.sort === "title"
      ? "ORDER BY title COLLATE NOCASE ASC"
      : filters.sort === "series"
        ? `ORDER BY
            CASE
              WHEN b.series_name IS NULL OR TRIM(b.series_name) = '' THEN 1
              ELSE 0
            END ASC,
            b.series_name COLLATE NOCASE ASC,
            CASE
              WHEN b.series_index GLOB '[0-9]*' AND TRIM(COALESCE(b.series_index, '')) != ''
                THEN CAST(b.series_index AS INTEGER)
              ELSE 999999
            END ASC,
            b.series_index COLLATE NOCASE ASC,
            b.title COLLATE NOCASE ASC,
            b.author COLLATE NOCASE ASC`
        : filters.sort === "author"
          ? `ORDER BY
            b.author COLLATE NOCASE ASC,
            CASE
              WHEN b.series_name IS NULL OR TRIM(b.series_name) = '' THEN 1
              ELSE 0
            END ASC,
            b.series_name COLLATE NOCASE ASC,
            CASE
              WHEN b.series_index GLOB '[0-9]*' AND TRIM(COALESCE(b.series_index, '')) != ''
                THEN CAST(b.series_index AS INTEGER)
              ELSE 999999
            END ASC,
            b.series_index COLLATE NOCASE ASC,
            b.title COLLATE NOCASE ASC`
          : "ORDER BY COALESCE(rp.updated_at, b.last_scanned_at) DESC, b.title COLLATE NOCASE ASC";

  const rows = getDb()
    .prepare(
      `
      SELECT
        b.id,
        b.file_path,
        b.title,
        b.author,
        b.is_read,
        b.language,
        b.identifier,
        b.folder_name,
        b.series_name,
        b.series_index,
        b.file_size,
        b.mtime_ms,
        b.last_scanned_at,
        rp.cfi,
        rp.percentage,
        rp.updated_at AS progress_updated_at
      FROM books b
      LEFT JOIN reading_progress rp ON rp.book_id = b.id
      ${whereClause}
      ${orderBy}
    `,
    )
    .all(...params) as Array<{
    id: string;
    file_path: string;
    title: string;
    author: string;
    is_read: number;
    language: string | null;
    identifier: string | null;
    folder_name: string | null;
    series_name: string | null;
    series_index: string | null;
    file_size: number;
    mtime_ms: number;
    last_scanned_at: string;
    cfi: string | null;
    percentage: number | null;
    progress_updated_at: string | null;
  }>;

  return rows.map((row) => ({
    id: row.id,
    filePath: row.file_path,
    title: row.title,
    author: row.author,
    isRead: Boolean(row.is_read),
    language: row.language,
    identifier: row.identifier,
    folderName: row.folder_name,
    seriesName: row.series_name,
    seriesIndex: row.series_index,
    fileSize: row.file_size,
    mtimeMs: row.mtime_ms,
    lastScannedAt: row.last_scanned_at,
    progress: row.cfi
      ? {
          cfi: row.cfi,
          percentage: row.percentage,
          updatedAt: row.progress_updated_at,
        }
      : null,
  }));
}

export function listAuthors() {
  const rows = getDb()
    .prepare("SELECT DISTINCT author FROM books ORDER BY author COLLATE NOCASE ASC")
    .all() as Array<{ author: string }>;
  return rows.map((row) => row.author);
}

export function getBookById(id: string): LibraryBook | null {
  const row = getDb()
    .prepare(
      `
      SELECT
        id,
        file_path,
        title,
        author,
        is_read,
        language,
        identifier,
        folder_name,
        series_name,
        series_index,
        file_size,
        mtime_ms,
        last_scanned_at
      FROM books
      WHERE id = ?
    `,
    )
    .get(id) as
    | {
        id: string;
        file_path: string;
        title: string;
        author: string;
        is_read: number;
        language: string | null;
        identifier: string | null;
        folder_name: string | null;
        series_name: string | null;
        series_index: string | null;
        file_size: number;
        mtime_ms: number;
        last_scanned_at: string;
      }
    | undefined;

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    filePath: row.file_path,
    title: row.title,
    author: row.author,
    isRead: Boolean(row.is_read),
    language: row.language,
    identifier: row.identifier,
    folderName: row.folder_name,
    seriesName: row.series_name,
    seriesIndex: row.series_index,
    fileSize: row.file_size,
    mtimeMs: row.mtime_ms,
    lastScannedAt: row.last_scanned_at,
  };
}

export function getProgress(bookId: string): ReadingProgress | null {
  const row = getDb()
    .prepare("SELECT book_id, cfi, percentage, updated_at FROM reading_progress WHERE book_id = ?")
    .get(bookId) as
    | { book_id: string; cfi: string; percentage: number | null; updated_at: string }
    | undefined;

  if (!row) {
    return null;
  }

  return {
    bookId: row.book_id,
    cfi: row.cfi,
    percentage: row.percentage,
    updatedAt: row.updated_at,
  };
}

export function upsertProgress(bookId: string, cfi: string, percentage: number | null) {
  getDb()
    .prepare(
      `
      INSERT INTO reading_progress (book_id, cfi, percentage)
      VALUES (?, ?, ?)
      ON CONFLICT(book_id)
      DO UPDATE SET
        cfi = excluded.cfi,
        percentage = excluded.percentage,
        updated_at = CURRENT_TIMESTAMP
    `,
    )
    .run(bookId, cfi, percentage);

  return getProgress(bookId);
}

export function deleteProgress(bookId: string) {
  const result = getDb().prepare("DELETE FROM reading_progress WHERE book_id = ?").run(bookId);
  return result.changes > 0;
}

export function updateBookReadStatus(bookId: string, isRead: boolean) {
  const result = getDb()
    .prepare(
      `
      UPDATE books
      SET is_read = ?
      WHERE id = ?
    `,
    )
    .run(isRead ? 1 : 0, bookId);

  if (result.changes === 0) {
    return null;
  }

  return getBookById(bookId);
}

export function recordScan(input: {
  libraryDir: string;
  scannedCount: number;
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  removedCount: number;
}) {
  getDb()
    .prepare(
      `
      INSERT INTO scans (
        library_dir,
        scanned_count,
        inserted_count,
        updated_count,
        skipped_count,
        removed_count
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    )
    .run(
      input.libraryDir,
      input.scannedCount,
      input.insertedCount,
      input.updatedCount,
      input.skippedCount,
      input.removedCount,
    );
}

export function listBookmarks(bookId: string): Bookmark[] {
  const rows = getDb()
    .prepare(
      "SELECT id, book_id, cfi, label, created_at FROM bookmarks WHERE book_id = ? ORDER BY created_at DESC",
    )
    .all(bookId) as Array<{
    id: number;
    book_id: string;
    cfi: string;
    label: string;
    created_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    bookId: row.book_id,
    cfi: row.cfi,
    label: row.label,
    createdAt: row.created_at,
  }));
}

export function createBookmark(bookId: string, cfi: string, label: string): Bookmark {
  const result = getDb()
    .prepare("INSERT INTO bookmarks (book_id, cfi, label) VALUES (?, ?, ?)")
    .run(bookId, cfi, label);

  const row = getDb()
    .prepare("SELECT id, book_id, cfi, label, created_at FROM bookmarks WHERE id = ?")
    .get(result.lastInsertRowid) as {
    id: number;
    book_id: string;
    cfi: string;
    label: string;
    created_at: string;
  };

  return {
    id: row.id,
    bookId: row.book_id,
    cfi: row.cfi,
    label: row.label,
    createdAt: row.created_at,
  };
}

export function deleteBookmark(bookmarkId: number, bookId: string): boolean {
  const result = getDb()
    .prepare("DELETE FROM bookmarks WHERE id = ? AND book_id = ?")
    .run(bookmarkId, bookId);
  return result.changes > 0;
}

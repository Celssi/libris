export type LibraryBook = {
  id: string;
  filePath: string;
  title: string;
  author: string;
  isRead: boolean;
  language: string | null;
  identifier: string | null;
  folderName: string | null;
  seriesName: string | null;
  seriesIndex: string | null;
  fileSize: number;
  mtimeMs: number;
  lastScannedAt: string;
};

export type ReadingProgress = {
  bookId: string;
  cfi: string;
  percentage: number | null;
  updatedAt: string;
};

export type ReaderTheme = "light" | "dark" | "sepia";

export type ReaderFontFamily = "serif" | "sans-serif" | "monospace";

export type AppSettings = {
  libraryDir: string;
  themeMode: "dark" | "light";
  readerTheme: ReaderTheme;
  readerFontSize: number;
  readerFontFamily: ReaderFontFamily;
  updatedAt: string;
};

export type ScanSummary = {
  scanned: number;
  inserted: number;
  updated: number;
  skipped: number;
  removed: number;
  libraryDir: string;
};

export type Bookmark = {
  id: number;
  bookId: string;
  cfi: string;
  label: string;
  createdAt: string;
};

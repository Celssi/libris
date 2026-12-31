export type BookFormat = 'epub' | 'pdf';

export type LibraryBook = {
  id: string;
  filePath: string;
  format: BookFormat;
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

export type ReaderTheme = 'light' | 'dark' | 'sepia';

export type ReaderFontFamily = 'serif' | 'sans-serif' | 'monospace';

export type AppSettings = {
  themeMode: 'dark' | 'light';
  readerTheme: ReaderTheme;
  readerFontSize: number;
  readerFontFamily: ReaderFontFamily;
  readerBionic: boolean;
  updatedAt: string;
};

export type ScanSummary = {
  scanned: number;
  inserted: number;
  updated: number;
  skipped: number;
  removed: number;
  failed: number;
  failedFiles: string[];
};

export type Bookmark = {
  id: string;
  bookId: string;
  cfi: string;
  label: string;
  createdAt: string;
};

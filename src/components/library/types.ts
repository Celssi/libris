export type CatalogBook = {
  id: string;
  title: string;
  author: string;
  isRead: boolean;
  language: string | null;
  identifier: string | null;
  folderName: string | null;
  seriesName: string | null;
  seriesIndex: string | null;
  format: 'epub' | 'pdf';
  mtimeMs: number;
  lastScannedAt: string;
  progress: {
    cfi: string;
    percentage: number | null;
    updatedAt: string;
  } | null;
};

export type CatalogSettings = {
  themeMode: 'dark' | 'light';
  updatedAt: string;
};

export type ScanResult = {
  scanned: number;
  inserted: number;
  updated: number;
  skipped: number;
  removed: number;
  failed: number;
  failedFiles: string[];
};

export type SortMode = 'recent' | 'title' | 'author' | 'series';
export type ViewMode = 'grid' | 'list';
export type ReadStatusFilter = 'all' | 'read' | 'unread';
export type NavSection = 'catalog' | 'continue' | 'settings';

export type FeedbackState =
  | { kind: 'idle' }
  | { kind: 'info'; title: string; message?: string }
  | { kind: 'progress'; title: string; message?: string }
  | { kind: 'success'; title: string; message?: string }
  | { kind: 'error'; title: string; message?: string };

export const CATALOG_PAGE_SIZE = 48;
export const CATALOG_MAX_PAGE_SIZE = 100;
export const CATALOG_FETCH_TIMEOUT_MS = 20_000;

export type CatalogProgress = {
  cfi: string;
  percentage: number | null;
  updatedAt: string;
};

export type CatalogListBook = {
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
  progress: CatalogProgress | null;
};

export type CatalogListFilters = {
  search?: string;
  author?: string;
  readStatus?: 'all' | 'read' | 'unread';
  sort?: 'recent' | 'title' | 'author' | 'series';
  page?: number;
  limit?: number;
};

export type CatalogListResult = {
  books: CatalogListBook[];
  total: number;
  catalogTotal: number;
  authors: string[];
  continueBooks: CatalogListBook[];
  page: number;
  limit: number;
  hasMore: boolean;
};

export function parseCatalogPage(value: string | null | undefined): number {
  const parsed = Number.parseInt(value ?? '1', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function parseCatalogLimit(value: string | null | undefined): number {
  const parsed = Number.parseInt(value ?? String(CATALOG_PAGE_SIZE), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return CATALOG_PAGE_SIZE;
  return Math.min(parsed, CATALOG_MAX_PAGE_SIZE);
}

export function paginateItems<T>(
  items: T[],
  page: number,
  limit: number,
): { items: T[]; total: number; page: number; limit: number; hasMore: boolean } {
  const safePage = page > 0 ? page : 1;
  const safeLimit = limit > 0 ? limit : CATALOG_PAGE_SIZE;
  const start = (safePage - 1) * safeLimit;
  const slice = items.slice(start, start + safeLimit);
  return {
    items: slice,
    total: items.length,
    page: safePage,
    limit: safeLimit,
    hasMore: start + slice.length < items.length,
  };
}

export function bookMatchesFilters(
  book: CatalogListBook,
  filters: Pick<CatalogListFilters, 'search' | 'author' | 'readStatus'>,
): boolean {
  if (filters.author && book.author !== filters.author) return false;
  if (filters.readStatus === 'read' && !book.isRead) return false;
  if (filters.readStatus === 'unread' && book.isRead) return false;

  const search = filters.search?.trim().toLowerCase();
  if (!search) return true;

  return (
    book.title.toLowerCase().includes(search) ||
    book.author.toLowerCase().includes(search) ||
    (book.seriesName ?? '').toLowerCase().includes(search) ||
    (book.folderName ?? '').toLowerCase().includes(search)
  );
}

function compareSeriesIndex(a: string | null, b: string | null) {
  const aNum = a && /^[0-9]/.test(a) && a.trim() !== '' ? Number.parseInt(a, 10) : 999999;
  const bNum = b && /^[0-9]/.test(b) && b.trim() !== '' ? Number.parseInt(b, 10) : 999999;
  if (aNum !== bNum) return aNum - bNum;
  return (a ?? '').localeCompare(b ?? '', undefined, { sensitivity: 'base' });
}

function compareSeriesThenTitle(a: CatalogListBook, b: CatalogListBook) {
  const aHasSeries = Boolean(a.seriesName?.trim());
  const bHasSeries = Boolean(b.seriesName?.trim());
  if (aHasSeries !== bHasSeries) return aHasSeries ? -1 : 1;
  const series = (a.seriesName ?? '').localeCompare(b.seriesName ?? '', undefined, {
    sensitivity: 'base',
  });
  if (series !== 0) return series;
  const index = compareSeriesIndex(a.seriesIndex, b.seriesIndex);
  if (index !== 0) return index;
  const title = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
  if (title !== 0) return title;
  return a.author.localeCompare(b.author, undefined, { sensitivity: 'base' });
}

export function sortCatalogBooks(
  rows: CatalogListBook[],
  sort: CatalogListFilters['sort'] = 'author',
): CatalogListBook[] {
  const next = [...rows];
  if (sort === 'title') {
    next.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  } else if (sort === 'series') {
    next.sort(compareSeriesThenTitle);
  } else if (sort === 'author') {
    next.sort((a, b) => {
      const author = a.author.localeCompare(b.author, undefined, { sensitivity: 'base' });
      if (author !== 0) return author;
      return compareSeriesThenTitle(a, b);
    });
  } else {
    next.sort((a, b) => {
      const aTime = a.progress?.updatedAt ?? a.lastScannedAt;
      const bTime = b.progress?.updatedAt ?? b.lastScannedAt;
      const byTime = bTime.localeCompare(aTime);
      if (byTime !== 0) return byTime;
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
    });
  }
  return next;
}

export function uniqueAuthors(rows: CatalogListBook[]): string[] {
  return [...new Set(rows.map((book) => book.author).filter((author) => author.length > 0))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' }),
  );
}

export function continueBooksFrom(rows: CatalogListBook[]): CatalogListBook[] {
  return rows
    .filter((book) => book.progress !== null)
    .sort((a, b) => {
      const byTime = (b.progress?.updatedAt ?? '').localeCompare(a.progress?.updatedAt ?? '');
      if (byTime !== 0) return byTime;
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
    });
}

export function toPublicCatalogBook(book: {
  id: string;
  title: string;
  author: string;
  isRead: boolean;
  language: string | null;
  identifier: string | null;
  folderName: string | null;
  seriesName: string | null;
  seriesIndex: string | null;
  mtimeMs: number;
  lastScannedAt: string;
  filePath?: string;
  fileSize?: number;
  format?: string | null;
  progress: CatalogProgress | null;
}): CatalogListBook {
  const format = book.format === 'pdf' || book.filePath?.toLowerCase().endsWith('.pdf') ? 'pdf' : 'epub';
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    isRead: book.isRead,
    language: book.language,
    identifier: book.identifier,
    folderName: book.folderName,
    seriesName: book.seriesName,
    seriesIndex: book.seriesIndex,
    format,
    mtimeMs: book.mtimeMs,
    lastScannedAt: book.lastScannedAt,
    progress: book.progress,
  };
}

export function buildCatalogList(rows: CatalogListBook[], filters: CatalogListFilters = {}): CatalogListResult {
  const page = parseCatalogPage(String(filters.page ?? 1));
  const limit = parseCatalogLimit(String(filters.limit ?? CATALOG_PAGE_SIZE));
  const matched = sortCatalogBooks(
    rows.filter((book) => bookMatchesFilters(book, filters)),
    filters.sort ?? 'author',
  );
  const pageResult = paginateItems(matched, page, limit);

  return {
    books: pageResult.items,
    total: pageResult.total,
    catalogTotal: rows.length,
    authors: uniqueAuthors(rows),
    continueBooks: continueBooksFrom(rows),
    page: pageResult.page,
    limit: pageResult.limit,
    hasMore: pageResult.hasMore,
  };
}

export function catalogErrorMessage(error: unknown, messages: { failed: string; timeout: string }) {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return messages.timeout;
  }
  if (error instanceof Error && error.name === 'AbortError') {
    return messages.timeout;
  }
  if (error instanceof Error && error.message) {
    return `${messages.failed} ${error.message}`.trim();
  }
  return messages.failed;
}

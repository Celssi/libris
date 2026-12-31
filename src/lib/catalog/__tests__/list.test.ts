import { describe, expect, it } from 'vitest';

import {
  bookMatchesFilters,
  buildCatalogList,
  catalogErrorMessage,
  CATALOG_PAGE_SIZE,
  continueBooksFrom,
  paginateItems,
  parseCatalogLimit,
  parseCatalogPage,
  toPublicCatalogBook,
  type CatalogListBook,
} from '../list';

function book(partial: Partial<CatalogListBook> & Pick<CatalogListBook, 'id' | 'title'>): CatalogListBook {
  return {
    author: 'Tekijä',
    isRead: false,
    language: 'fi',
    identifier: null,
    folderName: null,
    seriesName: null,
    seriesIndex: null,
    format: 'epub',
    mtimeMs: 1,
    lastScannedAt: '2026-01-01T00:00:00.000Z',
    progress: null,
    ...partial,
  };
}

describe('parseCatalogPage / parseCatalogLimit', () => {
  it('defaults and clamps page numbers', () => {
    expect(parseCatalogPage(null)).toBe(1);
    expect(parseCatalogPage('0')).toBe(1);
    expect(parseCatalogPage('-3')).toBe(1);
    expect(parseCatalogPage('2')).toBe(2);
  });

  it('defaults and clamps page size', () => {
    expect(parseCatalogLimit(null)).toBe(CATALOG_PAGE_SIZE);
    expect(parseCatalogLimit('0')).toBe(CATALOG_PAGE_SIZE);
    expect(parseCatalogLimit('12')).toBe(12);
    expect(parseCatalogLimit('999')).toBe(100);
  });
});

describe('paginateItems', () => {
  it('returns a slice and hasMore', () => {
    const items = [1, 2, 3, 4, 5];
    expect(paginateItems(items, 1, 2)).toEqual({
      items: [1, 2],
      total: 5,
      page: 1,
      limit: 2,
      hasMore: true,
    });
    expect(paginateItems(items, 3, 2)).toEqual({
      items: [5],
      total: 5,
      page: 3,
      limit: 2,
      hasMore: false,
    });
  });
});

describe('bookMatchesFilters', () => {
  const sample = book({
    id: '1',
    title: 'Sininen talo',
    author: 'Aino',
    seriesName: 'Talot',
    folderName: 'Kotimaiset',
    isRead: true,
  });

  it('matches title, author, series and folder search', () => {
    expect(bookMatchesFilters(sample, { search: 'sininen' })).toBe(true);
    expect(bookMatchesFilters(sample, { search: 'aino' })).toBe(true);
    expect(bookMatchesFilters(sample, { search: 'talot' })).toBe(true);
    expect(bookMatchesFilters(sample, { search: 'kotimaiset' })).toBe(true);
    expect(bookMatchesFilters(sample, { search: 'xyz' })).toBe(false);
  });

  it('filters by author and read status', () => {
    expect(bookMatchesFilters(sample, { author: 'Aino' })).toBe(true);
    expect(bookMatchesFilters(sample, { author: 'Kalle' })).toBe(false);
    expect(bookMatchesFilters(sample, { readStatus: 'read' })).toBe(true);
    expect(bookMatchesFilters(sample, { readStatus: 'unread' })).toBe(false);
  });
});

describe('buildCatalogList', () => {
  const rows = [
    book({ id: 'a', title: 'Alpha', author: 'Cecilia', isRead: true }),
    book({
      id: 'b',
      title: 'Beta',
      author: 'Aino',
      progress: { cfi: 'cfi', percentage: 0.2, updatedAt: '2026-02-01T00:00:00.000Z' },
    }),
    book({
      id: 'c',
      title: 'Gamma',
      author: 'Aino',
      progress: { cfi: 'cfi', percentage: 0.5, updatedAt: '2026-03-01T00:00:00.000Z' },
    }),
  ];

  it('paginates, counts the full catalog, and derives authors once', () => {
    const result = buildCatalogList(rows, { sort: 'title', page: 1, limit: 2 });
    expect(result.books.map((item) => item.title)).toEqual(['Alpha', 'Beta']);
    expect(result.total).toBe(3);
    expect(result.catalogTotal).toBe(3);
    expect(result.hasMore).toBe(true);
    expect(result.authors).toEqual(['Aino', 'Cecilia']);
    expect(result.continueBooks.map((item) => item.id)).toEqual(['c', 'b']);
  });

  it('applies filters before pagination', () => {
    const result = buildCatalogList(rows, { author: 'Aino', page: 1, limit: 1 });
    expect(result.total).toBe(2);
    expect(result.catalogTotal).toBe(3);
    expect(result.books).toHaveLength(1);
    expect(result.hasMore).toBe(true);
  });
});

describe('continueBooksFrom', () => {
  it('returns in-progress books newest first', () => {
    const rows = [
      book({
        id: 'old',
        title: 'Old',
        progress: { cfi: 'a', percentage: 0.1, updatedAt: '2026-01-01' },
      }),
      book({
        id: 'new',
        title: 'New',
        progress: { cfi: 'b', percentage: 0.2, updatedAt: '2026-04-01' },
      }),
      book({ id: 'none', title: 'None' }),
    ];
    expect(continueBooksFrom(rows).map((item) => item.id)).toEqual(['new', 'old']);
  });
});

describe('toPublicCatalogBook', () => {
  it('strips file path and size from the payload', () => {
    const publicBook = toPublicCatalogBook({
      ...book({ id: '1', title: 'Nimi' }),
      filePath: 'secret/path.epub',
      fileSize: 999,
    });
    expect(publicBook).not.toHaveProperty('filePath');
    expect(publicBook).not.toHaveProperty('fileSize');
    expect(publicBook.format).toBe('epub');
  });

  it('keeps pdf format and still strips the file path', () => {
    const publicBook = toPublicCatalogBook({
      ...book({ id: '2', title: 'PDF' }),
      filePath: 'secret/path.pdf',
      format: 'pdf',
    });
    expect(publicBook.format).toBe('pdf');
    expect(publicBook).not.toHaveProperty('filePath');
  });
});

describe('catalogErrorMessage', () => {
  const messages = {
    failed: 'Kirjoja ei voitu ladata.',
    timeout: 'Kirjojen lataus kesti liian kauan.',
  };

  it('maps abort and generic errors', () => {
    expect(catalogErrorMessage(new DOMException('Aborted', 'AbortError'), messages)).toBe(messages.timeout);
    expect(catalogErrorMessage(new Error('Request failed with 500'), messages)).toBe(
      `${messages.failed} Request failed with 500`,
    );
    expect(catalogErrorMessage('nope', messages)).toBe(messages.failed);
  });
});

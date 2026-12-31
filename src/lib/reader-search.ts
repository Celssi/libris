export type ReaderSearchHit = {
  /** EPUB CFI or PDF location that points to the match. */
  cfi: string;
  /** Chapter label resolved from the navigation document or the spine section. */
  chapter: string;
  /** Excerpt around the match, trimmed to at most 80 characters. */
  excerpt: string;
};

export type ReaderSearchResult = {
  query: string;
  hits: ReaderSearchHit[];
  truncated: boolean;
};

const MIN_QUERY_LENGTH = 2;
const MAX_HITS = 30;
const EXCERPT_MAX_LENGTH = 80;
const EXCERPT_PADDING = 24;

/** Normalizes a query for matching; too short or blank queries never search. */
export function normalizeReaderSearchQuery(query: string): string | null {
  const trimmed = query.trim().replace(/\s+/g, ' ');
  return trimmed.length >= MIN_QUERY_LENGTH ? trimmed : null;
}

/** Trims an excerpt around the match so it never exceeds 80 characters. */
export function clampReaderSearchExcerpt(text: string, matchIndex: number): string {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (normalized.length <= EXCERPT_MAX_LENGTH) return normalized;

  const start = Math.max(0, matchIndex - EXCERPT_PADDING);
  const hasSuffix = start + EXCERPT_MAX_LENGTH - 1 < normalized.length;
  const prefix = start > 0 ? '…' : '';
  const suffix = hasSuffix ? '…' : '';
  const available = EXCERPT_MAX_LENGTH - prefix.length - suffix.length;
  const body = normalized.slice(start, start + available);
  return `${prefix}${body}${suffix}`;
}

/**
 * Shapes the raw matches found in the book. Caps the list at 30 hits and
 * returns nothing for queries shorter than 2 characters or pure whitespace.
 */
export function filterReaderSearchResults(query: string, matches: ReaderSearchHit[]): ReaderSearchResult {
  const normalizedQuery = normalizeReaderSearchQuery(query);
  if (!normalizedQuery) {
    return { query: query.trim(), hits: [], truncated: false };
  }

  const hits = matches.slice(0, MAX_HITS);
  return {
    query: normalizedQuery,
    hits,
    truncated: matches.length > hits.length,
  };
}

/**
 * Spine `cfiBase` values look like `/6/4[chapter]` — bare path segments that
 * epub.js rejects as display targets unless wrapped. `rendition.display(cfi)`
 * goes through `EpubCFI.isCfiString`, which requires the full
 * `epubcfi(...)` framing.
 */
export function toEpubCfi(cfiBase: string): string {
  const base = cfiBase.endsWith('!') ? cfiBase.slice(0, -1) : cfiBase;
  return `epubcfi(${base}!)`;
}

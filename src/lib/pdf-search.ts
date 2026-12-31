import type { PDFDocumentProxy } from 'pdfjs-dist';
import { encodePdfLocation } from '@/lib/book-format';
import { pdfSearchChapter } from '@/lib/copy';
import {
  clampReaderSearchExcerpt,
  filterReaderSearchResults,
  normalizeReaderSearchQuery,
  type ReaderSearchHit,
} from '@/lib/reader-search';

const MAX_HITS = 30;

function pageText(items: Array<{ str?: string }>): string {
  return items
    .map((item) => item.str ?? '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function searchPdf(
  doc: PDFDocumentProxy,
  query: string,
): Promise<{ hits: ReaderSearchHit[]; truncated: boolean }> {
  const normalizedQuery = normalizeReaderSearchQuery(query);
  if (!normalizedQuery) return { hits: [], truncated: false };

  const needle = normalizedQuery.toLowerCase();
  const matches: ReaderSearchHit[] = [];

  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
    const page = await doc.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = pageText(content.items as Array<{ str?: string }>);
    if (!text) continue;

    const haystack = text.toLowerCase();
    let from = 0;
    let hitOnPage = 0;
    while (from < haystack.length) {
      const index = haystack.indexOf(needle, from);
      if (index < 0) break;
      matches.push({
        cfi: encodePdfLocation(pageNumber, hitOnPage),
        chapter: pdfSearchChapter(pageNumber),
        excerpt: clampReaderSearchExcerpt(text, index),
      });
      hitOnPage += 1;
      from = index + needle.length;
      if (matches.length > MAX_HITS) {
        return filterReaderSearchResults(query, matches);
      }
    }
  }

  return filterReaderSearchResults(query, matches);
}

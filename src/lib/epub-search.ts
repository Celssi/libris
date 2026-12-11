import type { NavItem, Rendition } from "epubjs";

import {
  clampReaderSearchExcerpt,
  normalizeReaderSearchQuery,
  type ReaderSearchResult,
} from "@/lib/reader-search";

const SECTION_TEXT_LIMIT = 2_000_000;
const SECTION_MATCH_LIMIT = 20;
const MAX_HITS = 30;

type SpineEntry = {
  cfiBase?: string;
  href?: string;
  document?: Document | null;
  load?: () => Promise<Document | Element | null>;
};

type RawMatch = {
  cfi: string;
  excerpt: string;
  chapter: string;
};

function normalizeCfiBase(cfiBase: string): string {
  return cfiBase.endsWith("!") ? cfiBase : `${cfiBase}!`;
}

function stripFragment(href: string): string {
  const path = (href ?? "").split("#")[0] ?? href ?? "";
  return path;
}

function flattenTocLabels(items: NavItem[], map: Map<string, string>): void {
  for (const item of items) {
    const href = stripFragment(item.href);
    const label = item.label?.trim();
    if (href && label && !map.has(href)) {
      map.set(href, label);
    }
    if (item.subitems?.length) {
      flattenTocLabels(item.subitems, map);
    }
  }
}

async function loadChapters(rendition: Rendition): Promise<SpineEntry[]> {
  const spine = rendition.book.spine as unknown as {
    spineItems?: SpineEntry[] | null;
  };
  const entries = Array.isArray(spine.spineItems) ? spine.spineItems : [];

  const loaded: SpineEntry[] = [];
  await Promise.all(
    entries.map(async (entry) => {
      if (!entry || typeof entry.cfiBase !== "string") return;
      try {
        // epub.js' section.load() resolves the document element; use the
        // document when the section already has one loaded.
        if (!entry.document && entry.load) {
          const contents = await entry.load();
          if (contents instanceof Document) {
            entry.document = contents;
          } else if (contents && contents.ownerDocument) {
            entry.document = contents.ownerDocument;
          }
        }
        if (entry.document) loaded.push(entry);
      } catch {
        /* a broken section does not stop the search */
      }
    }),
  );
  return loaded;
}

function entryHref(entry: SpineEntry): string {
  return entry.href ?? "";
}

function chapterLabel(entry: SpineEntry, chapterByHref: Map<string, string>): string {
  const href = entryHref(entry);
  const fromToc = chapterByHref.get(stripFragment(href));
  if (fromToc) return fromToc;
  const doc = entry.document;
  if (!doc) return "";
  const title = doc.querySelector("title")?.textContent?.trim();
  if (title) return title;
  const heading = doc.querySelector("h1, h2, h3")?.textContent?.trim();
  return heading ?? stripFragment(href).split("/").pop() ?? "";
}

function matchesInEntry(
  entry: SpineEntry,
  needle: string,
  chapter: string,
): RawMatch[] {
  const doc = entry.document;
  const cfiBase = entry.cfiBase;
  if (!doc || !cfiBase) return [];

  const matches: RawMatch[] = [];
  const walker = doc.createTreeWalker(
    doc.documentElement,
    4 /* NodeFilter.SHOW_TEXT */,
  );
  let scanned = 0;
  let node = walker.nextNode();

  while (node && matches.length < SECTION_MATCH_LIMIT && scanned < SECTION_TEXT_LIMIT) {
    const text = node.textContent ?? "";
    if (text) {
      scanned += text.length;
      const haystack = text.toLowerCase();
      let index = haystack.indexOf(needle);
      while (index !== -1 && matches.length < SECTION_MATCH_LIMIT) {
        matches.push({
          cfi: normalizeCfiBase(cfiBase),
          excerpt: clampReaderSearchExcerpt(text, index),
          chapter,
        });
        index = haystack.indexOf(needle, index + needle.length);
      }
    }
    node = walker.nextNode();
  }

  return matches;
}

/**
 * Searches the loaded EPUB. Uses epub.js' own search method when the
 * rendition exposes one, and otherwise walks the spine sections' text nodes.
 * At most 30 hits are returned; `truncated` says whether more exist.
 */
export async function searchEpub(
  rendition: Rendition,
  query: string,
): Promise<ReaderSearchResult> {
  const normalizedQuery = normalizeReaderSearchQuery(query);
  if (!normalizedQuery) {
    return { query: query.trim(), hits: [], truncated: false };
  }
  const needle = normalizedQuery.toLowerCase();

  const raw = await (async (): Promise<RawMatch[]> => {
    const ownSearch = (
      rendition as unknown as {
        search?: (q: string) => Array<{ cfi?: string; excerpt?: string }> | undefined;
      }
    ).search;
    if (typeof ownSearch === "function") {
      try {
        const found = ownSearch.call(rendition, normalizedQuery);
        if (Array.isArray(found)) {
          return found
            .filter((item) => Boolean(item?.cfi))
            .map((item) => ({
              cfi: item.cfi as string,
              excerpt: clampReaderSearchExcerpt(item.excerpt ?? "", 0),
              chapter: "",
            }));
        }
      } catch {
        /* fall through to the spine walk */
      }
    }

    const chapterByHref = new Map<string, string>();
    try {
      const navigation = await rendition.book.loaded.navigation;
      flattenTocLabels(navigation.toc ?? [], chapterByHref);
    } catch {
      /* navigation may be missing */
    }

    const entries = await loadChapters(rendition);
    const raw: RawMatch[] = [];
    for (const entry of entries) {
      if (raw.length >= MAX_HITS) break;
      const chapter = chapterLabel(entry, chapterByHref);
      raw.push(...matchesInEntry(entry, needle, chapter));
    }
    return raw;
  })();

  return {
    query: normalizedQuery,
    hits: raw.slice(0, MAX_HITS).map(({ cfi, excerpt, chapter }) => ({
      cfi,
      excerpt,
      chapter,
    })),
    truncated: raw.length > MAX_HITS,
  };
}
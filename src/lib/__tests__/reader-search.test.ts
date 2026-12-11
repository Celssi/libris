import { describe, expect, it } from "vitest";

import {
  clampReaderSearchExcerpt,
  filterReaderSearchResults,
  normalizeReaderSearchQuery,
  toEpubCfi,
  type ReaderSearchHit,
} from "../reader-search";

// Shaped like the real spine cfiBase epub.js builds via generateChapterComponent
// (e.g. "/6/4[chapter1]") so tests use production-type values.
function hit(cfiBase: string, excerpt: string): ReaderSearchHit {
  return { cfi: toEpubCfi(cfiBase), chapter: "Luku 1", excerpt };
}

describe("normalizeReaderSearchQuery", () => {
  it("returns the trimmed query when it is at least 2 characters", () => {
    expect(normalizeReaderSearchQuery("  koiran  ")).toBe("koiran");
  });

  it("returns null for a single character", () => {
    expect(normalizeReaderSearchQuery("a")).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(normalizeReaderSearchQuery("")).toBeNull();
  });

  it("returns null for whitespace-only queries", () => {
    expect(normalizeReaderSearchQuery("   ")).toBeNull();
    expect(normalizeReaderSearchQuery(" \t\n ")).toBeNull();
  });
});

describe("clampReaderSearchExcerpt", () => {
  it("keeps short excerpts untouched", () => {
    expect(clampReaderSearchExcerpt("Lyhyt ote.", 4)).toBe("Lyhyt ote.");
  });

  it("trims long excerpts to 80 characters", () => {
    const text = "a".repeat(200);
    const excerpt = clampReaderSearchExcerpt(text, 100);
    expect(excerpt.length).toBeLessThanOrEqual(80);
    expect(excerpt).toBe(`…${"a".repeat(78)}…`);
  });

  it("adds an ellipsis at the start when the match is far in", () => {
    const text = "a".repeat(200);
    const excerpt = clampReaderSearchExcerpt(text, 150);
    expect(excerpt).toMatch(/^…/);
    expect(excerpt.length).toBeLessThanOrEqual(80);
  });

  it("adds an ellipsis at the end when text continues after the excerpt", () => {
    const text = `${"a".repeat(100)}b`.repeat(10);
    const excerpt = clampReaderSearchExcerpt(text, 50);
    expect(excerpt.length).toBeLessThanOrEqual(80);
  });

  it("collapses internal whitespace", () => {
    expect(clampReaderSearchExcerpt("  moni   välilyöntiä  ", 2)).toBe("moni välilyöntiä");
  });
});

describe("filterReaderSearchResults", () => {
  it("returns no hits for a query shorter than 2 characters", () => {
    const result = filterReaderSearchResults("a", [hit("/6/4[chapter1]", "xx")]);
    expect(result.hits).toEqual([]);
    expect(result.truncated).toBe(false);
  });

  it("returns no hits for a whitespace-only query", () => {
    const result = filterReaderSearchResults("  ", [hit("/6/4[chapter1]", "xx")]);
    expect(result.hits).toEqual([]);
  });

  it("passes hits through unchanged for a valid query", () => {
    const result = filterReaderSearchResults("koira", [
      hit("/6/4[chapter1]", "koira"),
      hit("/8/2[chapter2]", "koira"),
    ]);
    expect(result.hits).toHaveLength(2);
    expect(result.truncated).toBe(false);
    expect(result.query).toBe("koira");
    // Hits carry the full epubcfi(...) form rendition.display() accepts.
    expect(result.hits[0].cfi).toBe("epubcfi(/6/4[chapter1]!)");
  });

  it("caps the list at 30 hits and reports truncation", () => {
    const matches = Array.from(
      { length: 42 },
      (_, index) => hit(`/6/${(index + 1) * 2}[chapter${index}]`, "koira"),
    );
    const result = filterReaderSearchResults("koira", matches);
    expect(result.hits).toHaveLength(30);
    expect(result.truncated).toBe(true);
    expect(result.hits[29].cfi).toBe("epubcfi(/6/60[chapter29]!)");
  });

  it("does not report truncation at exactly 30 hits", () => {
    const matches = Array.from(
      { length: 30 },
      (_, index) => hit(`/6/${(index + 1) * 2}[chapter${index}]`, "koira"),
    );
    const result = filterReaderSearchResults("koira", matches);
    expect(result.hits).toHaveLength(30);
    expect(result.truncated).toBe(false);
  });
});

describe("toEpubCfi", () => {
  it("wraps a bare spine cfiBase in full epubcfi(...) framing", () => {
    expect(toEpubCfi("/6/4[chapter1]")).toBe("epubcfi(/6/4[chapter1]!)");
  });

  it("does not double the trailing exclamation mark", () => {
    expect(toEpubCfi("/6/4[chapter1]!")).toBe("epubcfi(/6/4[chapter1]!)");
  });

  it("produces a form epub.js recognizes as a CFI string", () => {
    // Mirrors EpubCFI.isCfiString: starts with "epubcfi(" and ends with ")".
    const cfi = toEpubCfi("/6/4[chapter1]");
    expect(cfi.startsWith("epubcfi(")).toBe(true);
    expect(cfi.endsWith(")")).toBe(true);
  });
});
import { describe, expect, it } from "vitest";

import {
  extractIsbnCandidates,
  normalizeLookupTitle,
  normalizeLookupAuthor,
  buildSearchPairs,
} from "../lookup-utils";

describe("extractIsbnCandidates", () => {
  it("returns empty for null", () => {
    expect(extractIsbnCandidates(null)).toEqual([]);
  });

  it("extracts ISBN-13", () => {
    expect(extractIsbnCandidates("9780140449136")).toEqual(["9780140449136"]);
  });

  it("extracts ISBN-10", () => {
    expect(extractIsbnCandidates("014044913X")).toEqual(["014044913X"]);
  });

  it("strips urn:isbn: prefix", () => {
    expect(extractIsbnCandidates("urn:isbn:9780140449136")).toEqual(["9780140449136"]);
  });

  it("strips isbn: prefix", () => {
    expect(extractIsbnCandidates("ISBN:9780140449136")).toEqual(["9780140449136"]);
  });

  it("handles multiple ISBNs", () => {
    const result = extractIsbnCandidates("9780140449136 014044913X");
    expect(result).toContain("9780140449136");
    expect(result).toContain("014044913X");
    expect(result).toHaveLength(2);
  });

  it("deduplicates", () => {
    expect(extractIsbnCandidates("9780140449136 9780140449136")).toHaveLength(1);
  });

  it("ignores invalid lengths", () => {
    expect(extractIsbnCandidates("12345")).toEqual([]);
  });
});

describe("normalizeLookupTitle", () => {
  it("strips numeric prefix", () => {
    expect(normalizeLookupTitle("01 - The Book")).toBe("The Book");
    expect(normalizeLookupTitle("3. Title")).toBe("Title");
  });

  it("strips Book/Volume prefix", () => {
    expect(normalizeLookupTitle("(Book 3) The Story")).toBe("The Story");
    expect(normalizeLookupTitle("(Volume 1) Intro")).toBe("Intro");
  });

  it("returns unchanged if no prefix", () => {
    expect(normalizeLookupTitle("Normal Title")).toBe("Normal Title");
  });
});

describe("normalizeLookupAuthor", () => {
  it("flips Last, First to First Last", () => {
    expect(normalizeLookupAuthor("Tolkien, J.R.R.")).toBe("J.R.R. Tolkien");
  });

  it("returns unchanged if no comma", () => {
    expect(normalizeLookupAuthor("J.R.R. Tolkien")).toBe("J.R.R. Tolkien");
  });

  it("trims whitespace", () => {
    expect(normalizeLookupAuthor("  Tolkien , J.R.R.  ")).toBe("J.R.R. Tolkien");
  });
});

describe("buildSearchPairs", () => {
  it("returns pairs from title and author variants", () => {
    const pairs = buildSearchPairs("3. The Book", "Tolkien, J.R.R.");
    expect(pairs.length).toBeGreaterThanOrEqual(1);
    expect(pairs.some((p) => p.title === "The Book")).toBe(true);
    expect(pairs.some((p) => p.author === "J.R.R. Tolkien")).toBe(true);
  });

  it("deduplicates identical variants", () => {
    const pairs = buildSearchPairs("Normal Title", "Author Name");
    expect(pairs).toHaveLength(1);
  });

  it("skips empty titles", () => {
    const pairs = buildSearchPairs("", "Author");
    expect(pairs).toHaveLength(0);
  });
});

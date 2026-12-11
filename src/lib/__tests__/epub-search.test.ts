import { describe, expect, it } from "vitest";

import { searchEpub } from "../epub-search";
import type { Rendition } from "epubjs";

type FakeSection = {
  cfiBase?: string;
  href?: string;
  document?: Document | null;
  load?: () => Promise<Document | Element | null>;
};

type FakeRendition = {
  book: {
    spine: { spineItems?: FakeSection[] | null };
    loaded: { navigation: Promise<{ toc: unknown[] }> };
  };
};

// Minimal stand-in for a loaded spine section's document: enough surface for
// the TreeWalker text scan in epub-search.ts to run.
function makeDoc(paragraphs: string[]): Document {
  const textNodes = paragraphs.map((text) => ({ textContent: text }));
  const documentElement = { firstChild: { firstChild: { firstChild: textNodes } } };
  const walkerNodes = textNodes;

  return {
    documentElement,
    querySelector() {
      return null;
    },
    createTreeWalker() {
      let index = 0;
      return {
        nextNode() {
          const node = walkerNodes[index];
          index += 1;
          return (node ?? null) as unknown as Node;
        },
      };
    },
  } as unknown as Document;
}

function section(cfiBase: string, paragraphs: string[], href?: string): FakeSection {
  return { cfiBase, href, document: makeDoc(paragraphs) };
}

function makeRendition(sections: FakeSection[]): FakeRendition {
  return {
    book: {
      spine: { spineItems: sections },
      loaded: { navigation: Promise.resolve({ toc: [] }) },
    },
  };
}

describe("searchEpub", () => {
  it("returns full epubcfi(...) targets that rendition.display accepts", async () => {
    // Spine cfiBase is a bare path like "/6/4[chapter1]", exactly what
    // epub.js' generateChapterComponent produces.
    const sections = [
      section("/6/4[chapter1]", ["Koira haukkaa portilla."], "text/chapter1.xhtml"),
    ];

    const result = await searchEpub(makeRendition(sections) as unknown as Rendition, "koira");

    expect(result.hits).toHaveLength(1);
    const cfi = result.hits[0].cfi;
    // Mirrors EpubCFI.isCfiString, which spine.get() uses to accept a display
    // target as a CFI instead of an href.
    expect(cfi.startsWith("epubcfi(")).toBe(true);
    expect(cfi.endsWith(")")).toBe(true);
    expect(cfi).toBe("epubcfi(/6/4[chapter1]!)");
    expect(result.hits[0].excerpt).toContain("Koira");
  });

  it("does not search for queries shorter than 2 characters", async () => {
    const sections = [section("/6/4[chapter1]", ["Koira haukkaa portilla."])];

    const result = await searchEpub(makeRendition(sections) as unknown as Rendition, "k");
    expect(result.hits).toEqual([]);
    expect(result.truncated).toBe(false);
  });
});

import type { Contents, Rendition } from "epubjs";
import { EpubCFI } from "epubjs";

import { renditionContents } from "@/lib/rendition-contents";
import { normalizeReaderText, takeSpeakableChunk } from "@/lib/tts/chunk-text";

export type ExtractResult = {
  text: string;
  startCfi: string;
  endCfi: string;
};

function flattenTextNodes(root: HTMLElement): Text[] {
  const out: Text[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out.push(node as Text);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (tag === "script" || tag === "style" || tag === "noscript") return;
    for (const child of Array.from(node.childNodes)) {
      walk(child);
    }
  };
  walk(root);
  return out;
}

function prefixLengthToPosition(doc: Document, flat: Text[], range: Range): number | null {
  if (!flat.length) return null;
  try {
    const measure = doc.createRange();
    measure.setStart(flat[0], 0);
    measure.setEnd(range.startContainer, range.startOffset);
    return measure.toString().length;
  } catch {
    return null;
  }
}

function globalOffsetToBoundary(
  flat: Text[],
  globalEnd: number,
): { node: Text; offset: number } | null {
  let pos = 0;
  for (const t of flat) {
    const len = t.textContent?.length ?? 0;
    if (globalEnd <= pos + len) {
      return { node: t, offset: Math.max(0, globalEnd - pos) };
    }
    pos += len;
  }
  const last = flat[flat.length - 1];
  if (!last) return null;
  return { node: last, offset: last.textContent?.length ?? 0 };
}

function findContentsForCfi(rendition: Rendition, cfi: string): Contents | null {
  let spinePos: number;
  try {
    spinePos = new EpubCFI(cfi).spinePos;
  } catch {
    return null;
  }
  const list = renditionContents(rendition);
  const match = list.find((c) => c.sectionIndex === spinePos);
  return match ?? list[0] ?? null;
}

/**
 * Extract the next speakable chunk starting at `startCfi` within the currently rendered EPUB section.
 * Returns null if the section is not loaded or range cannot be resolved (caller may turn the page).
 */
export function extractNextSpeakableChunk(
  rendition: Rendition,
  startCfi: string,
  options?: { maxChars?: number },
): ExtractResult | null {
  const maxChars = options?.maxChars ?? 1200;
  const contents = findContentsForCfi(rendition, startCfi);
  if (!contents) return null;

  let startRange: Range;
  try {
    startRange = contents.range(startCfi, "bionic");
  } catch {
    return null;
  }

  const doc = contents.document;
  const root = doc.body;
  if (!root) return null;

  const flat = flattenTextNodes(root);
  const startGlobal = prefixLengthToPosition(doc, flat, startRange);
  if (startGlobal === null) return null;

  const fullText = flat.map((t) => t.textContent ?? "").join("");
  if (startGlobal >= fullText.length) {
    return null;
  }

  const slice = fullText.slice(startGlobal);
  const rawChunk = takeSpeakableChunk(slice, maxChars);
  const text = normalizeReaderText(rawChunk);
  if (!text) {
    return null;
  }

  const endGlobal = startGlobal + rawChunk.length;
  const endBoundary = globalOffsetToBoundary(flat, endGlobal);
  if (!endBoundary) return null;

  try {
    const endRange = doc.createRange();
    endRange.setStart(endBoundary.node, endBoundary.offset);
    endRange.collapse(true);
    const endCfi = contents.cfiFromRange(endRange, "bionic");
    return {
      text,
      startCfi: startCfi,
      endCfi,
    };
  } catch {
    return null;
  }
}

import type { Contents, Rendition } from "epubjs";

/** Typed view of epubjs `getContents()` (single cast site). */
export function renditionContents(rendition: Rendition): Contents[] {
  return rendition.getContents() as unknown as Contents[];
}

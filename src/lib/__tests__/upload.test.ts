import { describe, expect, it } from "vitest";
import { inspectEpubUpload, looksLikeZip, MAX_EPUB_BYTES, objectNameFromUpload } from "../upload";

describe("objectNameFromUpload", () => {
  it("keeps a plain epub filename", () => {
    expect(objectNameFromUpload("Kirjailija - Nimi.epub")).toBe("Kirjailija - Nimi.epub");
  });

  it("strips directory prefixes and rejects other types", () => {
    expect(objectNameFromUpload("../../secret.epub")).toBe("secret.epub");
    expect(objectNameFromUpload("notes.pdf")).toBeNull();
    expect(objectNameFromUpload("book.epub.part")).toBeNull();
    expect(objectNameFromUpload(".hidden.epub")).toBeNull();
  });
});

describe("inspectEpubUpload", () => {
  it("flags missing, wrong type, empty and oversized files", () => {
    expect(inspectEpubUpload(null)).toBe("missing");
    expect(inspectEpubUpload({ name: "a.txt", size: 12 })).toBe("not-epub");
    expect(inspectEpubUpload({ name: "a.epub", size: 0 })).toBe("empty");
    expect(inspectEpubUpload({ name: "a.epub", size: MAX_EPUB_BYTES + 1 })).toBe("too-large");
    expect(inspectEpubUpload({ name: "a.epub", size: 1200 })).toBeNull();
  });
});

describe("looksLikeZip", () => {
  it("accepts a ZIP local header", () => {
    expect(looksLikeZip(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00]))).toBe(true);
    expect(looksLikeZip(new Uint8Array([0x00, 0x01, 0x02, 0x03]))).toBe(false);
  });
});

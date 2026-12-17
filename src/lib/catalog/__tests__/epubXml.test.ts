import { describe, expect, it } from "vitest";
import { asArray, asString, parseContainerPath } from "@/lib/catalog/epubXml";

const CONTAINER_FIXTURE = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

describe("parseContainerPath", () => {
  it("reads the OPF path from container.xml", () => {
    expect(parseContainerPath(CONTAINER_FIXTURE)).toBe("OEBPS/content.opf");
  });

  it("throws when rootfile path is missing", () => {
    expect(() => parseContainerPath("<container><rootfiles/></container>")).toThrow(
      "EPUB container does not include OPF rootfile path",
    );
  });
});

describe("asArray / asString", () => {
  it("normalizes single values and text nodes", () => {
    expect(asArray(undefined)).toEqual([]);
    expect(asArray("a")).toEqual(["a"]);
    expect(asArray(["a", "b"])).toEqual(["a", "b"]);
    expect(asString("  hi  ")).toBe("hi");
    expect(asString({ "#text": "  x  " })).toBe("x");
    expect(asString("")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";

import { sanitizeBlurb, looksEnglish } from "../sanitize-blurb";

describe("sanitizeBlurb", () => {
  it("returns null for empty input", () => {
    expect(sanitizeBlurb("")).toBe(null);
    expect(sanitizeBlurb("   ")).toBe(null);
  });

  it("strips markdown links keeping label", () => {
    expect(sanitizeBlurb("[Click here](https://example.com)")).toBe("Click here");
  });

  it("strips reference-style markdown links", () => {
    expect(sanitizeBlurb("See [the book][1] for more.")).toBe("See the book for more.");
  });

  it("strips stray reference markers", () => {
    expect(sanitizeBlurb("Some text [3] with refs.")).toBe("Some text  with refs.");
  });

  it("removes footnote definitions", () => {
    expect(sanitizeBlurb("Text here.\n[1]: https://example.com")).toBe("Text here.");
  });

  it("removes relationship lines", () => {
    expect(sanitizeBlurb("Great book.\nPreceded by: Other Book")).toBe("Great book.");
    expect(sanitizeBlurb("Great book.\nFollowed by: Next Book")).toBe("Great book.");
  });

  it("removes markdown separators", () => {
    expect(sanitizeBlurb("Above\n---\nBelow")).toBe("Above\n\nBelow");
  });

  it("normalizes excessive newlines", () => {
    expect(sanitizeBlurb("A\n\n\n\n\nB")).toBe("A\n\nB");
  });

  it("removes list bullets", () => {
    expect(sanitizeBlurb("- Item one\n- Item two")).toBe("Item one\nItem two");
  });
});

describe("looksEnglish", () => {
  it("returns true for English text", () => {
    expect(looksEnglish("The story of a man and his journey to the west with his friends")).toBe(
      true,
    );
  });

  it("returns false for Spanish text", () => {
    expect(looksEnglish("El libro de la vida que nos muestra los caminos del destino")).toBe(false);
  });

  it("returns false for heavily accented non-English", () => {
    expect(looksEnglish("L'été était très chaud à côté de la rivière")).toBe(false);
  });

  it("returns false for short ambiguous text", () => {
    expect(looksEnglish("A good book")).toBe(false);
  });
});

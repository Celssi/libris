import { describe, expect, it } from "vitest";

import { stripReadingOrderPrefix } from "../title";

describe("stripReadingOrderPrefix", () => {
  it("strips numeric prefix with dash", () => {
    expect(stripReadingOrderPrefix("01 - The Great Adventure")).toBe("The Great Adventure");
    expect(stripReadingOrderPrefix("3 - Chapter")).toBe("Chapter");
  });

  it("strips numeric prefix with dot", () => {
    expect(stripReadingOrderPrefix("12. Something")).toBe("Something");
  });

  it("strips numeric prefix with colon", () => {
    expect(stripReadingOrderPrefix("5: Title")).toBe("Title");
  });

  it("strips numeric prefix with closing bracket", () => {
    expect(stripReadingOrderPrefix("7) Title Here")).toBe("Title Here");
  });

  it("strips 'book N' prefix", () => {
    expect(stripReadingOrderPrefix("Book 3 - The Return")).toBe("The Return");
  });

  it("returns original title if no prefix", () => {
    expect(stripReadingOrderPrefix("Regular Title")).toBe("Regular Title");
  });

  it("returns original title if stripping would produce empty", () => {
    expect(stripReadingOrderPrefix("123-")).toBe("123-");
  });

  it("handles whitespace", () => {
    expect(stripReadingOrderPrefix("  2 - Spaced  ")).toBe("Spaced");
  });
});

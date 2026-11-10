import { describe, expect, it } from "vitest";
import { bookCountLabel, filteredCountLabel } from "../copy";

describe("filteredCountLabel", () => {
  it("uses the right Finnish form for each number", () => {
    expect(filteredCountLabel(1, 1918, true)).toBe("1 kirja / 1918 kirjaa");
    expect(filteredCountLabel(0, 1918, true)).toBe("0 kirjaa / 1918 kirjaa");
    expect(filteredCountLabel(1918, 1918, false)).toBe("1918 kirjaa");
    expect(filteredCountLabel(1, 1, false)).toBe("1 kirja");
    expect(bookCountLabel(2)).toBe("kirjaa");
  });
});

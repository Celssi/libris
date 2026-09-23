import { describe, expect, it } from "vitest";
import { bionicEmphasisCount, splitBionicWord } from "@/lib/bionic";

describe("bionic emphasis", () => {
  it("bolds a short prefix and leaves the rest of the word", () => {
    expect(splitBionicWord("a")).toEqual({ bold: "a", rest: "" });
    expect(splitBionicWord("on")).toEqual({ bold: "o", rest: "n" });
    expect(splitBionicWord("kaivo")).toEqual({ bold: "ka", rest: "ivo" });
    expect(splitBionicWord("Sielujen")).toEqual({ bold: "Siel", rest: "ujen" });
  });

  it("grows the prefix with the word", () => {
    expect(bionicEmphasisCount(1)).toBe(1);
    expect(bionicEmphasisCount(4)).toBe(2);
    expect(bionicEmphasisCount(8)).toBe(4);
    expect(bionicEmphasisCount(12)).toBe(5);
  });
});

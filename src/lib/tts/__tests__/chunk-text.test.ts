import { describe, expect, it } from "vitest";

import { normalizeReaderText, takeSpeakableChunk } from "../chunk-text";

describe("chunk-text", () => {
  it("normalizes whitespace", () => {
    expect(normalizeReaderText("a  \n  b")).toBe("a b");
  });

  it("takes a chunk under max length", () => {
    const s = "a ".repeat(100);
    const out = takeSpeakableChunk(s, 20);
    expect(out.length).toBeLessThanOrEqual(20);
  });

  it("prefers sentence boundary when possible", () => {
    const s = "First part. Second part is here. Third part goes on.";
    const out = takeSpeakableChunk(s, 40);
    expect(out).toContain("First part.");
    expect(out).not.toContain("Third part");
  });
});

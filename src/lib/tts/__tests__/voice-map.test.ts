import { describe, expect, it } from "vitest";

import { defaultVoiceForLanguage, isKokoroVoiceId } from "../voice-map";

describe("defaultVoiceForLanguage", () => {
  it("returns af_heart for null/undefined/empty", () => {
    expect(defaultVoiceForLanguage(null)).toBe("af_heart");
    expect(defaultVoiceForLanguage(undefined)).toBe("af_heart");
    expect(defaultVoiceForLanguage("")).toBe("af_heart");
    expect(defaultVoiceForLanguage("  ")).toBe("af_heart");
  });

  it("returns bf_emma for British English", () => {
    expect(defaultVoiceForLanguage("en-GB")).toBe("bf_emma");
    expect(defaultVoiceForLanguage("en-gb")).toBe("bf_emma");
  });

  it("returns bf_emma for Nordic languages", () => {
    expect(defaultVoiceForLanguage("fi")).toBe("bf_emma");
    expect(defaultVoiceForLanguage("sv")).toBe("bf_emma");
    expect(defaultVoiceForLanguage("no")).toBe("bf_emma");
    expect(defaultVoiceForLanguage("da")).toBe("bf_emma");
  });

  it("returns bm_george for German/Dutch", () => {
    expect(defaultVoiceForLanguage("de")).toBe("bm_george");
    expect(defaultVoiceForLanguage("nl")).toBe("bm_george");
  });

  it("returns af_bella for Romance languages", () => {
    expect(defaultVoiceForLanguage("fr")).toBe("af_bella");
    expect(defaultVoiceForLanguage("es")).toBe("af_bella");
    expect(defaultVoiceForLanguage("it")).toBe("af_bella");
    expect(defaultVoiceForLanguage("pt")).toBe("af_bella");
  });

  it("returns af_heart for East Asian", () => {
    expect(defaultVoiceForLanguage("ja")).toBe("af_heart");
    expect(defaultVoiceForLanguage("zh")).toBe("af_heart");
    expect(defaultVoiceForLanguage("ko")).toBe("af_heart");
  });

  it("handles subtag variants", () => {
    expect(defaultVoiceForLanguage("fi-FI")).toBe("bf_emma");
    expect(defaultVoiceForLanguage("de-AT")).toBe("bm_george");
    expect(defaultVoiceForLanguage("fr-CA")).toBe("af_bella");
  });

  it("returns af_heart for American English and unknown languages", () => {
    expect(defaultVoiceForLanguage("en")).toBe("af_heart");
    expect(defaultVoiceForLanguage("en-US")).toBe("af_heart");
    expect(defaultVoiceForLanguage("ru")).toBe("af_heart");
  });
});

describe("isKokoroVoiceId", () => {
  it("returns true for valid ids", () => {
    expect(isKokoroVoiceId("af_heart")).toBe(true);
    expect(isKokoroVoiceId("bm_lewis")).toBe(true);
  });

  it("returns false for invalid ids", () => {
    expect(isKokoroVoiceId("invalid")).toBe(false);
    expect(isKokoroVoiceId("")).toBe(false);
  });
});

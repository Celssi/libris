import { describe, expect, it } from "vitest";

import { speechLangFromBookLanguage } from "../speech-lang";

describe("speechLangFromBookLanguage", () => {
  it("returns en-US for null/undefined/empty", () => {
    expect(speechLangFromBookLanguage(null)).toBe("en-US");
    expect(speechLangFromBookLanguage(undefined)).toBe("en-US");
    expect(speechLangFromBookLanguage("")).toBe("en-US");
    expect(speechLangFromBookLanguage("  ")).toBe("en-US");
  });

  it("normalizes well-formed BCP 47 tags", () => {
    expect(speechLangFromBookLanguage("en-US")).toBe("en-US");
    expect(speechLangFromBookLanguage("EN-us")).toBe("en-US");
    expect(speechLangFromBookLanguage("fi-FI")).toBe("fi-FI");
  });

  it("maps primary language codes to default regions", () => {
    expect(speechLangFromBookLanguage("fi")).toBe("fi-FI");
    expect(speechLangFromBookLanguage("sv")).toBe("sv-SE");
    expect(speechLangFromBookLanguage("de")).toBe("de-DE");
    expect(speechLangFromBookLanguage("fr")).toBe("fr-FR");
    expect(speechLangFromBookLanguage("ja")).toBe("ja-JP");
    expect(speechLangFromBookLanguage("pt")).toBe("pt-BR");
    expect(speechLangFromBookLanguage("ko")).toBe("ko-KR");
  });

  it("handles underscore separators", () => {
    expect(speechLangFromBookLanguage("fi_FI")).toBe("fi-FI");
  });

  it("returns primary-PRIMARY for unknown languages", () => {
    expect(speechLangFromBookLanguage("ru")).toBe("ru-RU");
    expect(speechLangFromBookLanguage("pl")).toBe("pl-PL");
  });
});

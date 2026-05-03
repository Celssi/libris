/**
 * Map EPUB dc:language to a SpeechSynthesis utterance lang (BCP 47).
 */
export function speechLangFromBookLanguage(language: string | null | undefined): string {
  if (!language?.trim()) return "en-US";

  const raw = language.trim();
  if (/^[a-z]{2}-[A-Z]{2}$/i.test(raw)) {
    return `${raw.slice(0, 2).toLowerCase()}-${raw.slice(3, 5).toUpperCase()}`;
  }

  const primary = raw.split(/[-_]/)[0]?.toLowerCase() ?? "en";
  const regionMap: Record<string, string> = {
    en: "US",
    fi: "FI",
    sv: "SE",
    no: "NO",
    da: "DK",
    de: "DE",
    fr: "FR",
    es: "ES",
    it: "IT",
    pt: "BR",
    nl: "NL",
    ja: "JP",
    zh: "CN",
    ko: "KR",
  };

  const region = regionMap[primary] ?? primary.toUpperCase();
  return `${primary}-${region}`;
}

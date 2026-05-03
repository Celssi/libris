/** Kokoro voice keys we expose in the UI (subset of VOICES). */
export const KOKORO_VOICE_OPTIONS = [
  "af_heart",
  "af_bella",
  "af_nicole",
  "af_sarah",
  "am_fenrir",
  "am_michael",
  "bf_emma",
  "bf_isabella",
  "bm_george",
  "bm_lewis",
] as const;

export type KokoroVoiceId = (typeof KOKORO_VOICE_OPTIONS)[number];

/**
 * Map EPUB `dc:language` (e.g. en, en-US, fi, fr) to a reasonable default Kokoro voice.
 * Kokoro voices are mostly en-US / en-GB style ids (af_*, am_*, bf_*, bm_*).
 */
export function defaultVoiceForLanguage(language: string | null | undefined): KokoroVoiceId {
  if (!language || !language.trim()) return "af_heart";

  const lower = language.trim().toLowerCase();
  const primary = lower.split(/[-_]/)[0] ?? lower;

  // British-ish → bf/bm voices often tagged UK in Kokoro samples
  if (lower.startsWith("en-gb") || lower.includes("british")) return "bf_emma";

  // European languages → still English voices as fallback (model limitation)
  if (primary === "fi" || primary === "sv" || primary === "no" || primary === "da")
    return "bf_emma";

  if (primary === "de" || primary === "nl") return "bm_george";

  if (primary === "fr" || primary === "es" || primary === "it" || primary === "pt")
    return "af_bella";

  if (primary === "ja" || primary === "zh" || primary === "ko") return "af_heart";

  // Default American English
  return "af_heart";
}

export function isKokoroVoiceId(v: string): v is KokoroVoiceId {
  return (KOKORO_VOICE_OPTIONS as readonly string[]).includes(v);
}

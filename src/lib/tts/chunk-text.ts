/**
 * Split and trim text for TTS chunking (loose sentence/paragraph boundaries).
 */

const SENTENCE_END = /[.!?…]["'”'']?\s/;

export function normalizeReaderText(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Take up to `maxChars` from `text`, preferring to end at a sentence boundary.
 */
export function takeSpeakableChunk(text: string, maxChars: number): string {
  const t = text.trim();
  if (!t) return "";
  if (t.length <= maxChars) return t;

  const slice = t.slice(0, maxChars);
  const lastSentence = findLastSentenceBreak(slice);
  if (lastSentence > 80) {
    return slice.slice(0, lastSentence).trim();
  }

  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace > 40) {
    return slice.slice(0, lastSpace).trim();
  }

  return slice.trim();
}

function findLastSentenceBreak(s: string): number {
  let best = -1;
  let m: RegExpExecArray | null;
  const re = new RegExp(SENTENCE_END, "g");
  while ((m = re.exec(s)) !== null) {
    best = m.index + m[0].length;
  }
  return best;
}

export function sanitizeBlurb(raw: string): string | null {
  const cleaned = raw
    .replace(/\r\n/g, "\n")
    .replace(/^\s*\[\d+\]:.*$/gm, "")
    .replace(/^\s*(preceded by|followed by|also contained in):.*$/gim, "")
    .replace(/^\s*-{3,}\s*$/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\[\d+\]/g, "$1")
    .replace(/\[\d+\]/g, "")
    .replace(/^\s*-\s+/gm, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return cleaned.length > 0 ? cleaned : null;
}

export function looksEnglish(text: string): boolean {
  const normalized = ` ${text.toLowerCase().replace(/\s+/g, " ")} `;
  const englishMarkers = [" the ", " and ", " of ", " to ", " in ", " with ", " for ", " that "];
  const nonEnglishMarkers = [" el ", " la ", " de ", " que ", " y ", " en ", " los ", " las "];
  const accentedChars = (normalized.match(/[áéíóúñàèìòùäëïöü]/g) ?? []).length;

  const englishScore = englishMarkers.reduce(
    (score, marker) => score + (normalized.includes(marker) ? 1 : 0),
    0,
  );
  const nonEnglishScore = nonEnglishMarkers.reduce(
    (score, marker) => score + (normalized.includes(marker) ? 1 : 0),
    0,
  );

  if (accentedChars >= 4 && englishScore < 2) return false;
  return englishScore >= Math.max(2, nonEnglishScore + 1);
}

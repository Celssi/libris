import path from "node:path";

type FallbackMetadata = {
  title: string;
  author: string;
  seriesName: string | null;
  seriesIndex: string | null;
  folderName: string | null;
};

function cleanToken(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function looksLikeAuthorName(value: string) {
  const cleaned = cleanToken(value);
  if (!cleaned) return false;

  // Must contain letters; reject tokens like "010", "03", "027".
  if (!/[A-Za-z]/.test(cleaned)) return false;

  // Reject tokens that are mostly punctuation/digits.
  const letters = (cleaned.match(/[A-Za-z]/g) || []).length;
  const digits = (cleaned.match(/[0-9]/g) || []).length;
  return letters >= Math.max(1, digits);
}

export function parseFilenameFallback(filePath: string): FallbackMetadata {
  const folderName = path.basename(path.dirname(filePath)) || null;
  const stem = path.basename(filePath, path.extname(filePath));

  // Common pattern: Author - Series 01 - Title
  const primary = stem.match(
    /^(.+?)\s+-\s+(?:(.+?)\s+(\d+(?:\.\d+)?|SS\d+)\s+-\s+)?(.+)$/,
  );

  if (primary && primary[1] && primary[4] && looksLikeAuthorName(primary[1])) {
    return {
      title: cleanToken(primary[4]),
      author: cleanToken(primary[1]),
      seriesName: primary[2] ? cleanToken(primary[2]) : null,
      seriesIndex: primary[3] ? cleanToken(primary[3]) : null,
      folderName,
    };
  }

  // Fallback: use folder as author and whole stem as title.
  return {
    title: cleanToken(stem),
    author: cleanToken(folderName ?? "Unknown Author"),
    seriesName: null,
    seriesIndex: null,
    folderName,
  };
}

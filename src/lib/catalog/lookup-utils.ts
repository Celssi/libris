export function extractIsbnCandidates(identifier: string | null): string[] {
  if (!identifier) return [];
  const chunks = identifier
    .split(/[\s,;|/]+/)
    .map((chunk) => chunk.replace(/^(urn:isbn:|isbn(?:-1[03])?:)/i, ""))
    .map((chunk) => chunk.replace(/[^0-9Xx]/g, "").toUpperCase())
    .filter((chunk) => chunk.length === 10 || chunk.length === 13);
  return Array.from(new Set(chunks));
}

export function normalizeLookupTitle(title: string): string {
  return title
    .replace(/^\s*\d+\s*[-.:)\]]\s*/g, "")
    .replace(/^\s*\((book|volume)\s*\d+\)\s*/gi, "")
    .trim();
}

export function normalizeLookupAuthor(author: string): string {
  const trimmed = author.trim();
  if (!trimmed.includes(",")) return trimmed;
  const [last, first] = trimmed.split(",").map((part) => part.trim());
  if (!first || !last) return trimmed;
  return `${first} ${last}`.trim();
}

export function buildSearchPairs(
  title: string,
  author: string,
): Array<{ title: string; author: string }> {
  const pairs: Array<{ title: string; author: string }> = [];
  const titleVariants = Array.from(new Set([title.trim(), normalizeLookupTitle(title)]));
  const authorVariants = Array.from(new Set([author.trim(), normalizeLookupAuthor(author)]));

  for (const t of titleVariants) {
    for (const a of authorVariants) {
      if (t.length > 0) pairs.push({ title: t, author: a });
    }
  }
  return pairs;
}

export async function fetchJson<T>(url: string): Promise<T | null> {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!response.ok) return null;
  return (await response.json()) as T;
}

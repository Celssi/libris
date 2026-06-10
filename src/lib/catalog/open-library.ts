import { buildSearchPairs, fetchJson } from "@/lib/catalog/lookup-utils";

type OpenLibraryDescription = string | { value?: string } | null | undefined;

export type OpenLibraryRating = {
  average: number;
  count: number;
};

type SearchDoc = {
  key?: string;
  first_sentence?: string | Array<string>;
};

function normalizeDescription(value: OpenLibraryDescription): string | null {
  if (!value) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  const nested = value.value?.trim();
  return nested && nested.length > 0 ? nested : null;
}

function firstSentenceFromDoc(doc: SearchDoc): string | null {
  if (typeof doc.first_sentence === "string" && doc.first_sentence.trim().length > 0) {
    return doc.first_sentence.trim();
  }
  if (Array.isArray(doc.first_sentence)) {
    const sentence = doc.first_sentence.find(
      (entry) => typeof entry === "string" && entry.trim().length > 0,
    );
    if (sentence) return sentence.trim();
  }
  return null;
}

async function fetchWorkDescription(workKey: string): Promise<string | null> {
  const work = await fetchJson<{ description?: OpenLibraryDescription }>(
    `https://openlibrary.org${workKey}.json`,
  );
  return normalizeDescription(work?.description);
}

async function firstBlurbFromDocs(docs: SearchDoc[]): Promise<string | null> {
  for (const doc of docs) {
    const sentence = firstSentenceFromDoc(doc);
    if (sentence) return sentence;
  }

  const workKeys = docs
    .map((doc) => doc.key)
    .filter((key): key is string => typeof key === "string");
  if (workKeys.length === 0) return null;

  const descriptions = await Promise.all(workKeys.map((key) => fetchWorkDescription(key)));
  return descriptions.find((description) => description !== null) ?? null;
}

export async function getWorkKeyByIsbn(isbn: string): Promise<string | null> {
  const edition = await fetchJson<{
    works?: Array<{ key?: string }>;
  }>(`https://openlibrary.org/isbn/${encodeURIComponent(isbn)}.json`);

  return edition?.works?.find((work) => typeof work?.key === "string")?.key ?? null;
}

export async function getBlurbFromIsbn(isbn: string): Promise<string | null> {
  const edition = await fetchJson<{
    description?: OpenLibraryDescription;
    works?: Array<{ key?: string }>;
  }>(`https://openlibrary.org/isbn/${encodeURIComponent(isbn)}.json`);

  if (!edition) return null;

  const editionDescription = normalizeDescription(edition.description);
  if (editionDescription) return editionDescription;

  const workKey = edition.works?.find((work) => typeof work?.key === "string")?.key;
  if (!workKey) return null;
  return fetchWorkDescription(workKey);
}

export async function getBlurbFromSearch(title: string, author: string): Promise<string | null> {
  const blurbs = await Promise.all(
    buildSearchPairs(title, author).map(async (pair) => {
      const searchUrl = new URL("https://openlibrary.org/search.json");
      searchUrl.searchParams.set("title", pair.title);
      if (pair.author.length > 0) searchUrl.searchParams.set("author", pair.author);
      searchUrl.searchParams.set("limit", "3");

      const search = await fetchJson<{ docs?: SearchDoc[] }>(searchUrl.toString());
      return firstBlurbFromDocs(search?.docs ?? []);
    }),
  );

  return blurbs.find((blurb): blurb is string => Boolean(blurb)) ?? null;
}

export async function getWorkKeyFromSearch(title: string, author: string): Promise<string | null> {
  const results = await Promise.all(
    buildSearchPairs(title, author).map(async (pair) => {
      const searchUrl = new URL("https://openlibrary.org/search.json");
      searchUrl.searchParams.set("title", pair.title);
      if (pair.author.length > 0) searchUrl.searchParams.set("author", pair.author);
      searchUrl.searchParams.set("limit", "1");

      const search = await fetchJson<{ docs?: Array<{ key?: string }> }>(searchUrl.toString());
      return search?.docs?.find((doc) => typeof doc?.key === "string")?.key ?? null;
    }),
  );

  return results.find((workKey): workKey is string => Boolean(workKey)) ?? null;
}

export async function fetchRating(workKey: string): Promise<OpenLibraryRating | null> {
  const rating = await fetchJson<{
    summary?: { average?: number; count?: number };
  }>(`https://openlibrary.org${workKey}/ratings.json`);

  const average = rating?.summary?.average;
  const count = rating?.summary?.count;
  if (typeof average !== "number" || typeof count !== "number" || count <= 0) {
    return null;
  }

  return { average, count };
}

import { buildSearchPairs, fetchJson } from "@/lib/catalog/lookup-utils";

type OpenLibraryDescription = string | { value?: string } | null | undefined;

export type OpenLibraryRating = {
  average: number;
  count: number;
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

async function fetchWorkDescription(workKey: string): Promise<string | null> {
  const work = await fetchJson<{ description?: OpenLibraryDescription }>(
    `https://openlibrary.org${workKey}.json`,
  );
  return normalizeDescription(work?.description);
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
  for (const pair of buildSearchPairs(title, author)) {
    const searchUrl = new URL("https://openlibrary.org/search.json");
    searchUrl.searchParams.set("title", pair.title);
    if (pair.author.length > 0) searchUrl.searchParams.set("author", pair.author);
    searchUrl.searchParams.set("limit", "3");

    const search = await fetchJson<{
      docs?: Array<{ key?: string; first_sentence?: string | Array<string> }>;
    }>(searchUrl.toString());

    const docs = search?.docs ?? [];
    for (const doc of docs) {
      if (typeof doc.first_sentence === "string" && doc.first_sentence.trim().length > 0) {
        return doc.first_sentence.trim();
      }
      if (Array.isArray(doc.first_sentence)) {
        const sentence = doc.first_sentence.find(
          (entry) => typeof entry === "string" && entry.trim().length > 0,
        );
        if (sentence) return sentence.trim();
      }
      if (doc.key) {
        const workDescription = await fetchWorkDescription(doc.key);
        if (workDescription) return workDescription;
      }
    }
  }

  return null;
}

export async function getWorkKeyFromSearch(title: string, author: string): Promise<string | null> {
  for (const pair of buildSearchPairs(title, author)) {
    const searchUrl = new URL("https://openlibrary.org/search.json");
    searchUrl.searchParams.set("title", pair.title);
    if (pair.author.length > 0) searchUrl.searchParams.set("author", pair.author);
    searchUrl.searchParams.set("limit", "1");

    const search = await fetchJson<{
      docs?: Array<{ key?: string }>;
    }>(searchUrl.toString());

    const workKey = search?.docs?.find((doc) => typeof doc?.key === "string")?.key;
    if (workKey) return workKey;
  }

  return null;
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

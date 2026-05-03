import { getBookById } from "@/lib/db";

type OpenLibraryDescription = string | { value?: string } | null | undefined;
type GoogleRating = {
  averageRating: number;
  ratingsCount: number;
  via: "isbn" | "search";
  infoLink: string | null;
};
type GoogleBookData = {
  rating: Omit<GoogleRating, "via"> | null;
  description: string | null;
};
type OpenLibraryRating = {
  average: number;
  count: number;
};

function sanitizeBlurb(raw: string): string | null {
  const cleaned = raw
    .replace(/\r\n/g, "\n")
    // Remove footnote/reference definitions.
    .replace(/^\s*\[\d+\]:.*$/gm, "")
    // Remove relationship/meta lines that are not blurb prose.
    .replace(/^\s*(preceded by|followed by|also contained in):.*$/gim, "")
    // Remove markdown separators.
    .replace(/^\s*-{3,}\s*$/gm, "")
    // Strip markdown links but keep visible label.
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\[\d+\]/g, "$1")
    // Drop stray reference markers.
    .replace(/\[\d+\]/g, "")
    // Remove list bullets usually used for edition references.
    .replace(/^\s*-\s+/gm, "")
    // Normalize spacing.
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return cleaned.length > 0 ? cleaned : null;
}

function normalizeDescription(value: OpenLibraryDescription): string | null {
  if (!value) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  const nested = value.value?.trim();
  return nested && nested.length > 0 ? nested : null;
}

function extractIsbnCandidates(identifier: string | null): string[] {
  if (!identifier) return [];
  const chunks = identifier
    .split(/[\s,;|/]+/)
    .map((chunk) => chunk.replace(/^(urn:isbn:|isbn(?:-1[03])?:)/i, ""))
    .map((chunk) => chunk.replace(/[^0-9Xx]/g, "").toUpperCase())
    .filter((chunk) => chunk.length === 10 || chunk.length === 13);
  return Array.from(new Set(chunks));
}

function looksEnglish(text: string): boolean {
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

function normalizeLookupTitle(title: string): string {
  return title
    .replace(/^\s*\d+\s*[-.:)\]]\s*/g, "")
    .replace(/^\s*\((book|volume)\s*\d+\)\s*/gi, "")
    .trim();
}

function normalizeLookupAuthor(author: string): string {
  const trimmed = author.trim();
  if (!trimmed.includes(",")) return trimmed;
  const [last, first] = trimmed.split(",").map((part) => part.trim());
  if (!first || !last) return trimmed;
  return `${first} ${last}`.trim();
}

async function fetchJson<T>(url: string): Promise<T | null> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!response.ok) return null;
  return (await response.json()) as T;
}

async function fetchWorkDescription(workKey: string): Promise<string | null> {
  const work = await fetchJson<{ description?: OpenLibraryDescription }>(
    `https://openlibrary.org${workKey}.json`,
  );
  return normalizeDescription(work?.description);
}

async function getOpenLibraryWorkKeyByIsbn(isbn: string): Promise<string | null> {
  const edition = await fetchJson<{
    works?: Array<{ key?: string }>;
  }>(`https://openlibrary.org/isbn/${encodeURIComponent(isbn)}.json`);

  return edition?.works?.find((work) => typeof work?.key === "string")?.key ?? null;
}

async function getBlurbFromIsbn(isbn: string): Promise<string | null> {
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

async function getBlurbFromSearch(title: string, author: string): Promise<string | null> {
  const searchPairs: Array<{ title: string; author: string }> = [];
  const titleVariants = Array.from(new Set([title.trim(), normalizeLookupTitle(title)]));
  const authorVariants = Array.from(new Set([author.trim(), normalizeLookupAuthor(author)]));

  for (const t of titleVariants) {
    for (const a of authorVariants) {
      if (t.length > 0) {
        searchPairs.push({ title: t, author: a });
      }
    }
  }

  for (const pair of searchPairs) {
    const searchUrl = new URL("https://openlibrary.org/search.json");
    searchUrl.searchParams.set("title", pair.title);
    if (pair.author.length > 0) {
      searchUrl.searchParams.set("author", pair.author);
    }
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

async function getOpenLibraryWorkKeyFromSearch(
  title: string,
  author: string,
): Promise<string | null> {
  const searchPairs: Array<{ title: string; author: string }> = [];
  const titleVariants = Array.from(new Set([title.trim(), normalizeLookupTitle(title)]));
  const authorVariants = Array.from(new Set([author.trim(), normalizeLookupAuthor(author)]));

  for (const t of titleVariants) {
    for (const a of authorVariants) {
      if (t.length > 0) {
        searchPairs.push({ title: t, author: a });
      }
    }
  }

  for (const pair of searchPairs) {
    const searchUrl = new URL("https://openlibrary.org/search.json");
    searchUrl.searchParams.set("title", pair.title);
    if (pair.author.length > 0) {
      searchUrl.searchParams.set("author", pair.author);
    }
    searchUrl.searchParams.set("limit", "1");

    const search = await fetchJson<{
      docs?: Array<{ key?: string }>;
    }>(searchUrl.toString());

    const workKey = search?.docs?.find((doc) => typeof doc?.key === "string")?.key;
    if (workKey) return workKey;
  }

  return null;
}

async function fetchOpenLibraryRating(workKey: string): Promise<OpenLibraryRating | null> {
  const rating = await fetchJson<{
    summary?: {
      average?: number;
      count?: number;
    };
  }>(`https://openlibrary.org${workKey}/ratings.json`);

  const average = rating?.summary?.average;
  const count = rating?.summary?.count;
  if (typeof average !== "number" || typeof count !== "number" || count <= 0) {
    return null;
  }

  return { average, count };
}

function parseGoogleBookData(
  payload: {
    items?: Array<{
      volumeInfo?: {
        averageRating?: number;
        ratingsCount?: number;
        infoLink?: string;
        description?: string;
      };
    }>;
  } | null,
): GoogleBookData | null {
  const first = payload?.items?.[0]?.volumeInfo;
  if (!first) {
    return null;
  }
  const rating =
    typeof first.averageRating === "number"
      ? {
          averageRating: first.averageRating,
          ratingsCount: typeof first.ratingsCount === "number" ? first.ratingsCount : 0,
          infoLink: typeof first.infoLink === "string" ? first.infoLink : null,
        }
      : null;
  const description =
    typeof first.description === "string" && first.description.trim().length > 0
      ? first.description.trim()
      : null;

  if (!rating && !description) return null;
  return {
    rating,
    description,
  };
}

async function getGoogleBookByIsbn(
  isbn: string,
): Promise<{ rating: GoogleRating | null; description: string | null }> {
  const url = new URL("https://www.googleapis.com/books/v1/volumes");
  url.searchParams.set("q", `isbn:${isbn}`);
  url.searchParams.set("maxResults", "1");
  url.searchParams.set("langRestrict", "en");
  const parsed = parseGoogleBookData(
    await fetchJson<{
      items?: Array<{
        volumeInfo?: {
          averageRating?: number;
          ratingsCount?: number;
          infoLink?: string;
          description?: string;
        };
      }>;
    }>(url.toString()),
  );
  if (!parsed) return { rating: null, description: null };
  return {
    rating: parsed.rating ? { ...parsed.rating, via: "isbn" } : null,
    description: parsed.description,
  };
}

async function getGoogleBookBySearch(
  title: string,
  author: string,
): Promise<{ rating: GoogleRating | null; description: string | null }> {
  const titleVariants = Array.from(new Set([title.trim(), normalizeLookupTitle(title)]));
  const authorVariants = Array.from(new Set([author.trim(), normalizeLookupAuthor(author)]));

  for (const t of titleVariants) {
    for (const a of authorVariants) {
      if (t.length === 0) continue;
      const url = new URL("https://www.googleapis.com/books/v1/volumes");
      const query = a.length > 0 ? `intitle:${t} inauthor:${a}` : `intitle:${t}`;
      url.searchParams.set("q", query);
      url.searchParams.set("maxResults", "1");
      url.searchParams.set("langRestrict", "en");
      const parsed = parseGoogleBookData(
        await fetchJson<{
          items?: Array<{
            volumeInfo?: {
              averageRating?: number;
              ratingsCount?: number;
              infoLink?: string;
              description?: string;
            };
          }>;
        }>(url.toString()),
      );
      if (!parsed) continue;
      return {
        rating: parsed.rating ? { ...parsed.rating, via: "search" } : null,
        description: parsed.description,
      };
    }
  }

  return { rating: null, description: null };
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const book = getBookById(id);

  if (!book) {
    return Response.json({ error: "Book not found." }, { status: 404 });
  }

  const isbnCandidates = extractIsbnCandidates(book.identifier);
  let openLibraryWorkKey: string | null = null;
  for (const isbn of isbnCandidates) {
    openLibraryWorkKey = await getOpenLibraryWorkKeyByIsbn(isbn);
    if (openLibraryWorkKey) break;
  }
  if (!openLibraryWorkKey) {
    openLibraryWorkKey = await getOpenLibraryWorkKeyFromSearch(book.title, book.author);
  }

  let blurb: string | null = null;
  let blurbVia: "isbn" | "search" | null = null;

  for (const isbn of isbnCandidates) {
    const candidate = await getBlurbFromIsbn(isbn);
    const sanitized = candidate ? sanitizeBlurb(candidate) : null;
    if (sanitized && looksEnglish(sanitized)) {
      blurb = sanitized;
      blurbVia = "isbn";
      break;
    }
  }

  if (!blurb) {
    const blurbFromSearch = await getBlurbFromSearch(book.title, book.author);
    const sanitized = blurbFromSearch ? sanitizeBlurb(blurbFromSearch) : null;
    if (sanitized && looksEnglish(sanitized)) {
      blurb = sanitized;
      blurbVia = "search";
    }
  }

  let googleRating: GoogleRating | null = null;
  let googleDescription: string | null = null;
  for (const isbn of isbnCandidates) {
    const googleBook = await getGoogleBookByIsbn(isbn);
    if (!googleRating && googleBook.rating) {
      googleRating = googleBook.rating;
    }
    const sanitized = googleBook.description ? sanitizeBlurb(googleBook.description) : null;
    if (!googleDescription && sanitized && looksEnglish(sanitized)) {
      googleDescription = sanitized;
    }
    if (googleRating && googleDescription) break;
  }

  if (!googleRating || !googleDescription) {
    const googleBookFromSearch = await getGoogleBookBySearch(book.title, book.author);
    if (!googleRating && googleBookFromSearch.rating) {
      googleRating = googleBookFromSearch.rating;
    }
    const sanitized = googleBookFromSearch.description
      ? sanitizeBlurb(googleBookFromSearch.description)
      : null;
    if (!googleDescription && sanitized && looksEnglish(sanitized)) {
      googleDescription = sanitized;
    }
  }

  let blurbSource: "openlibrary" | "googlebooks" | null = blurb ? "openlibrary" : null;
  if (!blurb && googleDescription) {
    blurb = googleDescription;
    blurbVia = "search";
    blurbSource = "googlebooks";
  }

  if (!blurb && !googleRating) {
    return Response.json(
      { error: "No blurb or Google Books score found for this book yet." },
      { status: 404 },
    );
  }

  const openLibraryRating = openLibraryWorkKey
    ? await fetchOpenLibraryRating(openLibraryWorkKey)
    : null;

  return Response.json({
    blurb,
    source: blurbSource,
    via: blurbVia,
    openLibraryRating: openLibraryRating?.average ?? null,
    openLibraryRatingsCount: openLibraryRating?.count ?? null,
    openLibraryWorkKey,
    googleRating: googleRating?.averageRating ?? null,
    googleRatingsCount: googleRating?.ratingsCount ?? null,
    googleRatingVia: googleRating?.via ?? null,
    googleInfoLink: googleRating?.infoLink ?? null,
  });
}

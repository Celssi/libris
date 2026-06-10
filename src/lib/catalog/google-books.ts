import { buildSearchPairs, fetchJson } from "@/lib/catalog/lookup-utils";

export type GoogleRating = {
  averageRating: number;
  ratingsCount: number;
  via: "isbn" | "search";
  infoLink: string | null;
};

type GoogleVolumeInfo = {
  averageRating?: number;
  ratingsCount?: number;
  infoLink?: string;
  description?: string;
};

type GoogleVolumesResponse = {
  items?: Array<{ volumeInfo?: GoogleVolumeInfo }>;
};

type GoogleBookData = {
  rating: Omit<GoogleRating, "via"> | null;
  description: string | null;
};

function parseBookData(payload: GoogleVolumesResponse | null): GoogleBookData | null {
  const first = payload?.items?.[0]?.volumeInfo;
  if (!first) return null;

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
  return { rating, description };
}

export async function getByIsbn(
  isbn: string,
): Promise<{ rating: GoogleRating | null; description: string | null }> {
  const url = new URL("https://www.googleapis.com/books/v1/volumes");
  url.searchParams.set("q", `isbn:${isbn}`);
  url.searchParams.set("maxResults", "1");
  url.searchParams.set("langRestrict", "en");

  const parsed = parseBookData(await fetchJson<GoogleVolumesResponse>(url.toString()));
  if (!parsed) return { rating: null, description: null };
  return {
    rating: parsed.rating ? { ...parsed.rating, via: "isbn" } : null,
    description: parsed.description,
  };
}

export async function getBySearch(
  title: string,
  author: string,
): Promise<{ rating: GoogleRating | null; description: string | null }> {
  const results = await Promise.all(
    buildSearchPairs(title, author).map(async (pair) => {
      const url = new URL("https://www.googleapis.com/books/v1/volumes");
      const query =
        pair.author.length > 0
          ? `intitle:${pair.title} inauthor:${pair.author}`
          : `intitle:${pair.title}`;
      url.searchParams.set("q", query);
      url.searchParams.set("maxResults", "1");
      url.searchParams.set("langRestrict", "en");

      return parseBookData(await fetchJson<GoogleVolumesResponse>(url.toString()));
    }),
  );

  const parsed = results.find((entry) => entry !== null);
  if (!parsed) return { rating: null, description: null };

  return {
    rating: parsed.rating ? { ...parsed.rating, via: "search" } : null,
    description: parsed.description,
  };
}

import { requireAllowedUser } from "@/lib/apiAuth";
import { getBookById } from "@/lib/db";
import { extractIsbnCandidates } from "@/lib/catalog/lookup-utils";
import { sanitizeBlurb, looksEnglish } from "@/lib/catalog/sanitize-blurb";
import * as openLibrary from "@/lib/catalog/open-library";
import * as googleBooks from "@/lib/catalog/google-books";
import type { GoogleRating } from "@/lib/catalog/google-books";

async function resolveWorkKey(
  isbnCandidates: string[],
  title: string,
  author: string,
): Promise<string | null> {
  const isbnKeys = await Promise.all(
    isbnCandidates.map((isbn) => openLibrary.getWorkKeyByIsbn(isbn)),
  );
  const fromIsbn = isbnKeys.find((key): key is string => Boolean(key));
  if (fromIsbn) return fromIsbn;
  return openLibrary.getWorkKeyFromSearch(title, author);
}

async function resolveBlurb(
  isbnCandidates: string[],
  title: string,
  author: string,
): Promise<{ blurb: string; via: "isbn" | "search" } | null> {
  const isbnBlurbs = await Promise.all(
    isbnCandidates.map(async (isbn) => {
      const candidate = await openLibrary.getBlurbFromIsbn(isbn);
      const sanitized = candidate ? sanitizeBlurb(candidate) : null;
      if (sanitized && looksEnglish(sanitized)) {
        return { blurb: sanitized, via: "isbn" as const };
      }
      return null;
    }),
  );
  const fromIsbn = isbnBlurbs.find((entry) => entry !== null);
  if (fromIsbn) return fromIsbn;

  const fromSearch = await openLibrary.getBlurbFromSearch(title, author);
  const sanitized = fromSearch ? sanitizeBlurb(fromSearch) : null;
  if (sanitized && looksEnglish(sanitized)) {
    return { blurb: sanitized, via: "search" };
  }

  return null;
}

async function resolveGoogle(
  isbnCandidates: string[],
  title: string,
  author: string,
): Promise<{ rating: GoogleRating | null; description: string | null }> {
  const isbnResults = await Promise.all(isbnCandidates.map((isbn) => googleBooks.getByIsbn(isbn)));

  let rating: GoogleRating | null = null;
  let description: string | null = null;

  for (const result of isbnResults) {
    if (!rating && result.rating) rating = result.rating;
    const sanitized = result.description ? sanitizeBlurb(result.description) : null;
    if (!description && sanitized && looksEnglish(sanitized)) description = sanitized;
    if (rating && description) break;
  }

  if (!rating || !description) {
    const result = await googleBooks.getBySearch(title, author);
    if (!rating && result.rating) rating = result.rating;
    const sanitized = result.description ? sanitizeBlurb(result.description) : null;
    if (!description && sanitized && looksEnglish(sanitized)) description = sanitized;
  }

  return { rating, description };
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const book = await getBookById(id);

  if (!book) {
    return Response.json({ error: "Book not found." }, { status: 404 });
  }

  const isbnCandidates = extractIsbnCandidates(book.identifier);

  const [openLibraryWorkKey, olBlurb, google] = await Promise.all([
    resolveWorkKey(isbnCandidates, book.title, book.author),
    resolveBlurb(isbnCandidates, book.title, book.author),
    resolveGoogle(isbnCandidates, book.title, book.author),
  ]);

  let blurb = olBlurb?.blurb ?? null;
  let blurbVia = olBlurb?.via ?? null;
  let blurbSource: "openlibrary" | "googlebooks" | null = blurb ? "openlibrary" : null;

  if (!blurb && google.description) {
    blurb = google.description;
    blurbVia = "search";
    blurbSource = "googlebooks";
  }

  if (!blurb && !google.rating) {
    return Response.json(
      { error: "No blurb or Google Books score found for this book yet." },
      { status: 404 },
    );
  }

  const openLibraryRating = openLibraryWorkKey
    ? await openLibrary.fetchRating(openLibraryWorkKey)
    : null;

  return Response.json({
    blurb,
    source: blurbSource,
    via: blurbVia,
    openLibraryRating: openLibraryRating?.average ?? null,
    openLibraryRatingsCount: openLibraryRating?.count ?? null,
    openLibraryWorkKey,
    googleRating: google.rating?.averageRating ?? null,
    googleRatingsCount: google.rating?.ratingsCount ?? null,
    googleRatingVia: google.rating?.via ?? null,
    googleInfoLink: google.rating?.infoLink ?? null,
  });
}

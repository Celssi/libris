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
  for (const isbn of isbnCandidates) {
    const key = await openLibrary.getWorkKeyByIsbn(isbn);
    if (key) return key;
  }
  return openLibrary.getWorkKeyFromSearch(title, author);
}

async function resolveBlurb(
  isbnCandidates: string[],
  title: string,
  author: string,
): Promise<{ blurb: string; via: "isbn" | "search" } | null> {
  for (const isbn of isbnCandidates) {
    const candidate = await openLibrary.getBlurbFromIsbn(isbn);
    const sanitized = candidate ? sanitizeBlurb(candidate) : null;
    if (sanitized && looksEnglish(sanitized)) {
      return { blurb: sanitized, via: "isbn" };
    }
  }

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
  let rating: GoogleRating | null = null;
  let description: string | null = null;

  for (const isbn of isbnCandidates) {
    const result = await googleBooks.getByIsbn(isbn);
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

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const book = getBookById(id);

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

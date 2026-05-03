import { listAuthors, listBooks } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const search = searchParams.get("search") ?? undefined;
  const author = searchParams.get("author") ?? undefined;
  const sort = (searchParams.get("sort") as "recent" | "title" | "author" | "series" | null) ?? "author";

  const books = listBooks({ search, author, sort });
  const authors = listAuthors();

  return Response.json({
    books,
    authors,
  });
}

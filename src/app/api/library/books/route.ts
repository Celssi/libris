import { requireAllowedUser } from "@/lib/apiAuth";
import { listAuthors, listBooks } from "@/lib/db";

export async function GET(request: Request) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") ?? undefined;
  const author = searchParams.get("author") ?? undefined;
  const readParam = searchParams.get("read");
  const readStatus =
    readParam === "read" || readParam === "unread" || readParam === "all" ? readParam : "all";
  const sort =
    (searchParams.get("sort") as "recent" | "title" | "author" | "series" | null) ?? "author";

  const [books, authors] = await Promise.all([
    listBooks({ search, author, readStatus, sort }),
    listAuthors(),
  ]);

  return Response.json({
    books,
    authors,
  });
}

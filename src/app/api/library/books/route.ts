import { requireAllowedUser } from "@/lib/apiAuth";
import { parseCatalogLimit, parseCatalogPage } from "@/lib/catalog/list";
import { listCatalog } from "@/lib/db";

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
  const page = parseCatalogPage(searchParams.get("page"));
  const limit = parseCatalogLimit(searchParams.get("limit"));

  const catalog = await listCatalog({ search, author, readStatus, sort, page, limit });

  return Response.json(catalog);
}

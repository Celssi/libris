import { requireAllowedUser } from "@/lib/apiAuth";
import { toPublicCatalogBook } from "@/lib/catalog/list";
import { copy } from "@/lib/copy";
import { getBookById } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const book = await getBookById(id);
  if (!book) {
    return Response.json({ error: copy.api.bookNotFound }, { status: 404 });
  }
  return Response.json({
    book: toPublicCatalogBook({ ...book, progress: null }),
  });
}

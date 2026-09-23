import { requireAllowedUser } from "@/lib/apiAuth";
import { copy } from "@/lib/copy";
import { deleteBookmark } from "@/lib/db";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; bookmarkId: string }> },
) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  const { id, bookmarkId } = await context.params;
  if (!bookmarkId) {
    return Response.json({ error: copy.api.invalidBookmark }, { status: 400 });
  }
  const deleted = await deleteBookmark(bookmarkId, id);
  if (!deleted) {
    return Response.json({ error: copy.api.bookmarkNotFound }, { status: 404 });
  }
  return Response.json({ deleted: true });
}

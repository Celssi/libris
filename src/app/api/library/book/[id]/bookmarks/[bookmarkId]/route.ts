import { requireAllowedUser } from "@/lib/apiAuth";
import { deleteBookmark } from "@/lib/db";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; bookmarkId: string }> },
) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  const { id, bookmarkId } = await context.params;
  if (!bookmarkId) {
    return Response.json({ error: "Invalid bookmark ID." }, { status: 400 });
  }
  const deleted = await deleteBookmark(bookmarkId, id);
  if (!deleted) {
    return Response.json({ error: "Bookmark not found." }, { status: 404 });
  }
  return Response.json({ deleted: true });
}

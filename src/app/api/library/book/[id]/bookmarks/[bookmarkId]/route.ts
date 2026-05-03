import { deleteBookmark } from "@/lib/db";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; bookmarkId: string }> },
) {
  const { id, bookmarkId } = await context.params;
  const numericId = Number(bookmarkId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return Response.json({ error: "Invalid bookmark ID." }, { status: 400 });
  }
  const deleted = deleteBookmark(numericId, id);
  if (!deleted) {
    return Response.json({ error: "Bookmark not found." }, { status: 404 });
  }
  return Response.json({ deleted: true });
}

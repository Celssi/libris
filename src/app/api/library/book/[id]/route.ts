import { getBookById } from "@/lib/db";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const book = getBookById(id);
  if (!book) {
    return Response.json({ error: "Book not found." }, { status: 404 });
  }
  return Response.json({ book });
}

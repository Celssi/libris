import { z } from "zod";
import { getBookById, listBookmarks, createBookmark } from "@/lib/db";

const createSchema = z.object({
  cfi: z.string().min(1),
  label: z.string().default(""),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const book = getBookById(id);
  if (!book) {
    return Response.json({ error: "Book not found." }, { status: 404 });
  }
  return Response.json({ bookmarks: listBookmarks(id) });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const book = getBookById(id);
  if (!book) {
    return Response.json({ error: "Book not found." }, { status: 404 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createSchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid input.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const bookmark = createBookmark(id, parsed.data.cfi, parsed.data.label);
  return Response.json({ bookmark }, { status: 201 });
}

import { getBookById } from "@/lib/db";
import { extractEpubCover } from "@/lib/catalog/extractEpubCover";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const book = getBookById(id);

  if (!book) {
    return Response.json({ error: "Book not found." }, { status: 404 });
  }

  try {
    const cover = await extractEpubCover(book.filePath);
    if (!cover) {
      return Response.json({ error: "No cover image available." }, { status: 404 });
    }

    return new Response(new Uint8Array(cover.buffer), {
      headers: {
        "Content-Type": cover.contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return Response.json({ error: "Unable to read EPUB cover image." }, { status: 500 });
  }
}

import fs from "node:fs/promises";
import { getBookById } from "@/lib/db";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const book = getBookById(id);

  if (!book) {
    return Response.json({ error: "Book not found." }, { status: 404 });
  }

  try {
    const file = await fs.readFile(book.filePath);
    return new Response(file, {
      headers: {
        "Content-Type": "application/epub+zip",
        "Content-Disposition": `inline; filename="${encodeURIComponent(book.title)}.epub"`,
      },
    });
  } catch {
    return Response.json({ error: "Unable to read EPUB file." }, { status: 500 });
  }
}

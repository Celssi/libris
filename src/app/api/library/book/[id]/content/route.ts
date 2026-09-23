import { requireAllowedUser } from "@/lib/apiAuth";
import { getBookById } from "@/lib/db";
import { openBookWebStream } from "@/lib/storage";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const book = await getBookById(id);

  if (!book) {
    return Response.json({ error: "Book not found." }, { status: 404 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const shouldDownload = searchParams.get("download") === "1";
    return new Response(openBookWebStream(book.filePath), {
      headers: {
        "Content-Type": "application/epub+zip",
        "Content-Disposition": `${shouldDownload ? "attachment" : "inline"}; filename="${encodeURIComponent(book.title)}.epub"`,
      },
    });
  } catch {
    return Response.json({ error: "Unable to read EPUB file." }, { status: 500 });
  }
}

import { z } from "zod";
import { requireAllowedUser } from "@/lib/apiAuth";
import { copy } from "@/lib/copy";
import { createBookmark, getBookById, listBookmarks } from "@/lib/db";

const createSchema = z.object({
  cfi: z.string().min(1),
  label: z.string().default(""),
});

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const book = await getBookById(id);
  if (!book) {
    return Response.json({ error: copy.api.bookNotFound }, { status: 404 });
  }
  return Response.json({ bookmarks: await listBookmarks(id) });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const book = await getBookById(id);
  if (!book) {
    return Response.json({ error: copy.api.bookNotFound }, { status: 404 });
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

  const bookmark = await createBookmark(id, parsed.data.cfi, parsed.data.label);
  return Response.json({ bookmark }, { status: 201 });
}

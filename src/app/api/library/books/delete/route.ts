import { z } from "zod";
import { requireAllowedUser } from "@/lib/apiAuth";
import { copy } from "@/lib/copy";
import { deleteBook, getBookById } from "@/lib/db";
import { deleteCoverObject, deleteObjectIfExists } from "@/lib/storage";

const bodySchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(100),
});

export async function POST(request: Request) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;

  const json: unknown = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: copy.api.invalidDelete }, { status: 400 });
  }

  const deleted: string[] = [];
  const failed: string[] = [];

  for (const id of parsed.data.ids) {
    try {
      const book = await getBookById(id);
      if (!book) {
        failed.push(id);
        continue;
      }
      await deleteObjectIfExists(book.filePath);
      await deleteCoverObject(book.id);
      await deleteBook(book.id);
      deleted.push(id);
    } catch {
      failed.push(id);
    }
  }

  return Response.json({ deleted, failed });
}

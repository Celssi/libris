import { z } from "zod";
import { requireAllowedUser } from "@/lib/apiAuth";
import { copy } from "@/lib/copy";
import { updateBookReadStatus } from "@/lib/db";

const bodySchema = z.object({
  isRead: z.boolean(),
});

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  const [{ id }, json] = await Promise.all([context.params, request.json()]);
  const input = bodySchema.parse(json);
  const book = await updateBookReadStatus(id, input.isRead);

  if (!book) {
    return Response.json({ error: copy.api.bookNotFound }, { status: 404 });
  }

  return Response.json({ book });
}

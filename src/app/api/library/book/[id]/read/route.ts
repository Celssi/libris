import { z } from "zod";
import { updateBookReadStatus } from "@/lib/db";

const bodySchema = z.object({
  isRead: z.boolean(),
});

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const [{ id }, json] = await Promise.all([context.params, request.json()]);
  const input = bodySchema.parse(json);
  const book = updateBookReadStatus(id, input.isRead);

  if (!book) {
    return Response.json({ error: "Book not found." }, { status: 404 });
  }

  return Response.json({ book });
}

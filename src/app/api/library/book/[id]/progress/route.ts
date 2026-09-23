import { z } from "zod";
import { requireAllowedUser } from "@/lib/apiAuth";
import { deleteProgress, getProgress, upsertProgress } from "@/lib/db";

const bodySchema = z.object({
  cfi: z.string().min(1),
  percentage: z.number().min(0).max(100).nullable().optional(),
});

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const progress = await getProgress(id);
  return Response.json({ progress });
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  const [{ id }, json] = await Promise.all([context.params, request.json()]);
  const input = bodySchema.parse(json);
  const current = await getProgress(id);
  const percentage =
    input.percentage !== undefined ? input.percentage : (current?.percentage ?? null);
  const progress = await upsertProgress(id, input.cfi, percentage);
  return Response.json({ progress });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const removed = await deleteProgress(id);
  return Response.json({ removed });
}

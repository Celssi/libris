import { z } from "zod";
import { deleteProgress, getProgress, upsertProgress } from "@/lib/db";

const bodySchema = z.object({
  cfi: z.string().min(1),
  percentage: z.number().min(0).max(100).nullable().optional(),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const progress = getProgress(id);
  return Response.json({ progress });
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const [{ id }, json] = await Promise.all([context.params, request.json()]);
  const input = bodySchema.parse(json);
  const percentage =
    input.percentage !== undefined ? input.percentage : (getProgress(id)?.percentage ?? null);
  const progress = upsertProgress(id, input.cfi, percentage);
  return Response.json({ progress });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const removed = deleteProgress(id);
  return Response.json({ removed });
}

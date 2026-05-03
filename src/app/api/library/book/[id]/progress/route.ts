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
  const { id } = await context.params;
  const json = await request.json();
  const input = bodySchema.parse(json);
  const progress = upsertProgress(id, input.cfi, input.percentage ?? null);
  return Response.json({ progress });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const removed = deleteProgress(id);
  return Response.json({ removed });
}

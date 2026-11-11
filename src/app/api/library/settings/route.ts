import { z } from "zod";
import { requireAllowedUser } from "@/lib/apiAuth";
import { getAppSettings, updateAppSettings } from "@/lib/db";
import { parseJsonBody } from "@/lib/parseJsonBody";

const bodySchema = z.object({
  themeMode: z.enum(["dark", "light"]).optional(),
  readerTheme: z.enum(["light", "dark", "sepia"]).optional(),
  readerFontSize: z.number().int().min(80).max(150).optional(),
  readerFontFamily: z.enum(["serif", "sans-serif", "monospace"]).optional(),
  readerBionic: z.boolean().optional(),
});

export async function GET(request: Request) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  return Response.json(await getAppSettings());
}

export async function PUT(request: Request) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;
  const parsed = await parseJsonBody(request, bodySchema);
  if ("error" in parsed) return parsed.error;
  const input = parsed.data;
  const settings = await updateAppSettings(input);
  return Response.json(settings);
}

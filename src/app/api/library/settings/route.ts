import { z } from "zod";
import { getAppSettings, updateAppSettings } from "@/lib/db";

const bodySchema = z.object({
  libraryDir: z.string().min(1).optional(),
  themeMode: z.enum(["dark", "light"]).optional(),
  readerTheme: z.enum(["light", "dark", "sepia"]).optional(),
});

export async function GET() {
  return Response.json(getAppSettings());
}

export async function PUT(request: Request) {
  const json = await request.json();
  const input = bodySchema.parse(json);
  const settings = updateAppSettings(input);
  return Response.json(settings);
}

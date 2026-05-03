import { scanLibrary } from "@/lib/catalog/scanDownloads";
import { getAppSettings } from "@/lib/db";

export async function POST() {
  const settings = getAppSettings();
  const summary = await scanLibrary(settings.libraryDir);
  return Response.json(summary);
}

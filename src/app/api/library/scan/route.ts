import { requireAllowedUser } from "@/lib/apiAuth";
import { scanLibrary } from "@/lib/catalog/scanDownloads";

export async function POST(request: Request) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;

  try {
    const summary = await scanLibrary();
    return Response.json(summary);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Skannaus epäonnistui.";
    return Response.json({ error: message }, { status: 500 });
  }
}

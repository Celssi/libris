import { requireAllowedUser } from "@/lib/apiAuth";
import { scanLibrary } from "@/lib/catalog/scanDownloads";

export async function POST(request: Request) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;

  const summary = await scanLibrary();
  return Response.json(summary);
}

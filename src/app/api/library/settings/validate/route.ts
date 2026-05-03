import { z } from "zod";
import { validateLibraryDir } from "@/lib/catalog/scanDownloads";

const schema = z.object({
  libraryDir: z.string().min(1),
});

export async function POST(request: Request) {
  const json = await request.json();
  const { libraryDir } = schema.parse(json);
  const result = await validateLibraryDir(libraryDir);
  return Response.json(result);
}

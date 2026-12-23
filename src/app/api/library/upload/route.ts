import { requireAllowedUser } from "@/lib/apiAuth";
import { scanLibrary } from "@/lib/catalog/scanDownloads";
import { copy } from "@/lib/copy";
import { saveBookObject } from "@/lib/storage";
import {
  inspectEpubUpload,
  looksLikeZip,
  MAX_UPLOAD_BODY_BYTES,
  objectNameFromUpload,
} from "@/lib/upload";

export const maxDuration = 900;

function uploadError(issue: ReturnType<typeof inspectEpubUpload>) {
  if (issue === "missing") return copy.api.uploadMissing;
  if (issue === "not-epub") return copy.api.uploadNotEpub;
  if (issue === "too-large") return copy.api.uploadTooLarge;
  if (issue === "empty") return copy.api.uploadEmpty;
  return copy.api.uploadFailed;
}

export async function POST(request: Request) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BODY_BYTES) {
    return Response.json({ error: copy.api.uploadTooLarge }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: copy.api.uploadMissing }, { status: 400 });
  }

  const entry = formData.get("file");
  if (!(entry instanceof File)) {
    return Response.json({ error: copy.api.uploadMissing }, { status: 400 });
  }

  const issue = inspectEpubUpload({ name: entry.name, size: entry.size });
  if (issue) {
    return Response.json(
      { error: uploadError(issue) },
      { status: issue === "too-large" ? 413 : 400 },
    );
  }

  const objectName = objectNameFromUpload(entry.name);
  if (!objectName) {
    return Response.json({ error: copy.api.uploadNotEpub }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await entry.arrayBuffer());
    if (buffer.byteLength > MAX_UPLOAD_BODY_BYTES) {
      return Response.json({ error: copy.api.uploadTooLarge }, { status: 413 });
    }
    if (!looksLikeZip(buffer)) {
      return Response.json({ error: copy.api.uploadInvalid }, { status: 400 });
    }

    await saveBookObject(objectName, buffer);
    const summary = await scanLibrary();
    return Response.json({ filename: objectName, ...summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : copy.api.uploadFailed;
    return Response.json({ error: message }, { status: 500 });
  }
}

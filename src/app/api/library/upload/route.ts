import { requireAllowedUser } from '@/lib/apiAuth';
import { scanLibrary } from '@/lib/catalog/scanDownloads';
import { copy } from '@/lib/copy';
import { saveBookObject } from '@/lib/storage';
import {
  formatFromUploadName,
  inspectBookUpload,
  looksLikeBookBytes,
  MAX_UPLOAD_BODY_BYTES,
  objectNameFromUpload,
} from '@/lib/upload';

export const maxDuration = 900;

function uploadError(issue: ReturnType<typeof inspectBookUpload>) {
  if (issue === 'missing') return copy.api.uploadMissing;
  if (issue === 'not-book') return copy.api.uploadNotBook;
  if (issue === 'too-large') return copy.api.uploadTooLarge;
  if (issue === 'empty') return copy.api.uploadEmpty;
  return copy.api.uploadFailed;
}

export async function POST(request: Request) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;

  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BODY_BYTES) {
    return Response.json({ error: copy.api.uploadTooLarge }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: copy.api.uploadMissing }, { status: 400 });
  }

  const entry = formData.get('file');
  if (!(entry instanceof File)) {
    return Response.json({ error: copy.api.uploadMissing }, { status: 400 });
  }

  const issue = inspectBookUpload({ name: entry.name, size: entry.size });
  if (issue) {
    return Response.json({ error: uploadError(issue) }, { status: issue === 'too-large' ? 413 : 400 });
  }

  const objectName = objectNameFromUpload(entry.name);
  const format = formatFromUploadName(entry.name);
  if (!objectName || !format) {
    return Response.json({ error: copy.api.uploadNotBook }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await entry.arrayBuffer());
    if (buffer.byteLength > MAX_UPLOAD_BODY_BYTES) {
      return Response.json({ error: copy.api.uploadTooLarge }, { status: 413 });
    }
    if (!looksLikeBookBytes(format, buffer)) {
      return Response.json({ error: copy.api.uploadInvalid }, { status: 400 });
    }

    await saveBookObject(objectName, buffer, format);
    const summary = await scanLibrary();
    return Response.json({ filename: objectName, ...summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : copy.api.uploadFailed;
    return Response.json({ error: message }, { status: 500 });
  }
}

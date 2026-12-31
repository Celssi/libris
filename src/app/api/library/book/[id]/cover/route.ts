import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { extensionForFormat } from '@/lib/book-format';
import { extractEpubCover } from '@/lib/catalog/extractEpubCover';
import { extractPdfCover } from '@/lib/catalog/extractPdfCover';
import { requireAllowedUser } from '@/lib/apiAuth';
import { copy } from '@/lib/copy';
import { getBookById } from '@/lib/db';
import { downloadBookToFile, readCoverObject, saveCoverObject } from '@/lib/storage';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const book = await getBookById(id);

  if (!book) {
    return Response.json({ error: copy.api.bookNotFound }, { status: 404 });
  }

  try {
    const cached = await readCoverObject(id);
    if (cached) {
      return new Response(new Uint8Array(cached.buffer), {
        headers: {
          'Content-Type': cached.contentType,
          'Cache-Control': 'private, max-age=86400',
        },
      });
    }

    const tmpPath = path.join(os.tmpdir(), `libris-cover-${id}${extensionForFormat(book.format)}`);
    await downloadBookToFile(book.filePath, tmpPath);
    try {
      const cover = book.format === 'pdf' ? await extractPdfCover(tmpPath) : await extractEpubCover(tmpPath);
      if (!cover) {
        return Response.json({ error: 'No cover image available.' }, { status: 404 });
      }
      await saveCoverObject(id, cover.buffer, cover.contentType);
      return new Response(new Uint8Array(cover.buffer), {
        headers: {
          'Content-Type': cover.contentType,
          'Cache-Control': 'private, max-age=86400',
        },
      });
    } finally {
      await fs.unlink(tmpPath).catch(() => undefined);
    }
  } catch {
    return Response.json({ error: copy.api.unableToReadCover }, { status: 500 });
  }
}

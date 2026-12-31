import { Readable } from 'node:stream';
import { Storage } from '@google-cloud/storage';
import { contentTypeForFormat, looksLikePdf, type BookFormat } from '@/lib/book-format';
import { COVER_OBJECT_PREFIX, LIBRIS_BOOKS_BUCKET } from '@/lib/constants';

let storage: Storage | null = null;

function getStorage() {
  if (!storage) {
    storage = new Storage();
  }
  return storage;
}

export function getBooksBucket() {
  if (!LIBRIS_BOOKS_BUCKET) {
    throw new Error('LIBRIS_BOOKS_BUCKET is required.');
  }
  return getStorage().bucket(LIBRIS_BOOKS_BUCKET);
}

export type BookObject = {
  name: string;
  size: number;
  mtimeMs: number;
  format: BookFormat;
};

export type EpubObject = BookObject;

function bookFormatFromObjectName(name: string): BookFormat | null {
  if (name.startsWith(COVER_OBJECT_PREFIX) || name.startsWith('_libris/')) {
    return null;
  }
  const lower = name.toLowerCase();
  if (lower.endsWith('.epub') && !lower.endsWith('.epub.part')) return 'epub';
  if (lower.endsWith('.pdf') && !lower.endsWith('.pdf.part')) return 'pdf';
  return null;
}

export async function listBookObjects(): Promise<BookObject[]> {
  const [files] = await getBooksBucket().getFiles();
  return files.flatMap((file) => {
    const format = bookFormatFromObjectName(file.name);
    if (!format) {
      return [];
    }
    const size = Number(file.metadata.size ?? 0);
    const updated = file.metadata.updated ? new Date(file.metadata.updated).getTime() : 0;
    return [{ name: file.name, size, mtimeMs: updated, format }];
  });
}

export async function listEpubObjects(): Promise<EpubObject[]> {
  return listBookObjects();
}

export async function downloadBookToFile(objectName: string, destination: string) {
  await getBooksBucket().file(objectName).download({ destination });
}

const ZIP_EOCD = Buffer.from([0x50, 0x4b, 0x05, 0x06]);

export async function objectHasZipDirectory(objectName: string, size: number): Promise<boolean> {
  if (size < 22) {
    return false;
  }
  const tailStart = Math.max(0, size - 65_557);
  const [tail] = await getBooksBucket().file(objectName).download({ start: tailStart });
  return tail.includes(ZIP_EOCD);
}

export async function objectHasPdfHeader(objectName: string, size: number): Promise<boolean> {
  if (size < 5) {
    return false;
  }
  const [head] = await getBooksBucket().file(objectName).download({ start: 0, end: 7 });
  return looksLikePdf(head);
}

export function openBookWebStream(objectName: string) {
  const nodeStream = getBooksBucket().file(objectName).createReadStream();
  return Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
}

export async function saveBookObject(objectName: string, buffer: Buffer, format: BookFormat = 'epub') {
  const file = getBooksBucket().file(objectName);
  await file.save(buffer, {
    contentType: contentTypeForFormat(format),
    resumable: false,
    metadata: { cacheControl: 'private, max-age=0' },
  });
}

export async function saveCoverObject(bookId: string, buffer: Buffer, contentType: string) {
  const file = getBooksBucket().file(`${COVER_OBJECT_PREFIX}${bookId}`);
  await file.save(buffer, {
    contentType,
    resumable: false,
    metadata: { cacheControl: 'public, max-age=86400' },
  });
}

export async function deleteObjectIfExists(objectName: string) {
  const file = getBooksBucket().file(objectName);
  const [exists] = await file.exists();
  if (exists) {
    await file.delete();
  }
}

export async function deleteCoverObject(bookId: string) {
  await deleteObjectIfExists(`${COVER_OBJECT_PREFIX}${bookId}`);
}

export async function readCoverObject(bookId: string) {
  const file = getBooksBucket().file(`${COVER_OBJECT_PREFIX}${bookId}`);
  const [exists] = await file.exists();
  if (!exists) {
    return null;
  }
  const [[buffer], [metadata]] = await Promise.all([file.download(), file.getMetadata()]);
  return {
    buffer,
    contentType: metadata.contentType || 'image/jpeg',
  };
}

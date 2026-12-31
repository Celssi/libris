import { looksLikePdf, type BookFormat } from '@/lib/book-format';

/** Book upload limits shared by the UI and the API. */
export const MAX_BOOK_BYTES = 30 * 1024 * 1024;
export const MAX_BOOK_MB = 30;
export const MAX_EPUB_BYTES = MAX_BOOK_BYTES;
export const MAX_EPUB_MB = MAX_BOOK_MB;
export const MAX_UPLOAD_BODY_BYTES = MAX_BOOK_BYTES + 1024 * 1024;
export const BOOK_UPLOAD_ACCEPT = '.epub,.pdf,application/epub+zip,application/pdf';

const ZIP_LOCAL = [0x50, 0x4b, 0x03, 0x04];

export function objectNameFromUpload(filename: string): string | null {
  const base = filename.replaceAll('\\', '/').split('/').pop()?.trim() ?? '';
  if (!base || base.includes('\0') || base.startsWith('.')) {
    return null;
  }
  if (base.length > 180) {
    return null;
  }
  const lower = base.toLowerCase();
  if (lower.startsWith('_libris/')) {
    return null;
  }
  if (lower.endsWith('.epub') && !lower.endsWith('.epub.part')) {
    return base;
  }
  if (lower.endsWith('.pdf') && !lower.endsWith('.pdf.part')) {
    return base;
  }
  return null;
}

export function formatFromUploadName(filename: string): BookFormat | null {
  const objectName = objectNameFromUpload(filename);
  if (!objectName) return null;
  return objectName.toLowerCase().endsWith('.pdf') ? 'pdf' : 'epub';
}

export function looksLikeZip(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  return (
    bytes[0] === ZIP_LOCAL[0] && bytes[1] === ZIP_LOCAL[1] && bytes[2] === ZIP_LOCAL[2] && bytes[3] === ZIP_LOCAL[3]
  );
}

export function looksLikeBookBytes(format: BookFormat, bytes: Uint8Array): boolean {
  return format === 'pdf' ? looksLikePdf(bytes) : looksLikeZip(bytes);
}

export type BookUploadIssue = 'missing' | 'not-book' | 'too-large' | 'empty';
export type EpubUploadIssue = BookUploadIssue | 'not-epub';

export function inspectBookUpload(file: { name: string; size: number } | null): BookUploadIssue | null {
  if (!file) return 'missing';
  if (!objectNameFromUpload(file.name)) return 'not-book';
  if (file.size <= 0) return 'empty';
  if (file.size > MAX_BOOK_BYTES) return 'too-large';
  return null;
}

export function inspectEpubUpload(file: { name: string; size: number } | null): EpubUploadIssue | null {
  return inspectBookUpload(file);
}

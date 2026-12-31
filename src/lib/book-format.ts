export type BookFormat = 'epub' | 'pdf';

const PDF_LOCATION = /^pdf:page:(\d+)(?::hit:\d+)?$/;

export function bookFormatFromPath(filePath: string): BookFormat {
  return filePath.toLowerCase().endsWith('.pdf') ? 'pdf' : 'epub';
}

export function inferBookFormat(input: { format?: string | null; filePath?: string | null }): BookFormat {
  if (input.format === 'pdf' || input.format === 'epub') return input.format;
  if (input.filePath) return bookFormatFromPath(input.filePath);
  return 'epub';
}

export function contentTypeForFormat(format: BookFormat): string {
  return format === 'pdf' ? 'application/pdf' : 'application/epub+zip';
}

export function extensionForFormat(format: BookFormat): string {
  return format === 'pdf' ? '.pdf' : '.epub';
}

export function encodePdfLocation(page: number, hitIndex?: number): string {
  const safePage = Math.max(1, Math.floor(page));
  if (hitIndex == null) return `pdf:page:${safePage}`;
  return `pdf:page:${safePage}:hit:${Math.max(0, Math.floor(hitIndex))}`;
}

export function parsePdfPage(location: string | null | undefined): number | null {
  if (!location) return null;
  const match = PDF_LOCATION.exec(location);
  if (!match?.[1]) return null;
  const page = Number.parseInt(match[1], 10);
  return Number.isFinite(page) && page > 0 ? page : null;
}

export function pdfProgressPercentage(page: number, pageCount: number): number | null {
  if (pageCount < 1 || page < 1) return null;
  return Math.min(1, Math.max(0, page / pageCount));
}

export function looksLikePdf(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

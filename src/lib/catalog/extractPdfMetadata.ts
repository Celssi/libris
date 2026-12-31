import fs from 'node:fs/promises';
import path from 'node:path';
import { extractIsbnCandidates } from '@/lib/catalog/lookup-utils';
import { parseFilenameFallback } from '@/lib/catalog/filenameFallback';
import { openPdfDocument, pdfInfoString } from '@/lib/catalog/pdfDocument';

type ExtractedMetadata = {
  title: string;
  author: string;
  language: string | null;
  identifier: string | null;
  seriesName: string | null;
  seriesIndex: string | null;
  folderName: string | null;
};

function identifierFromPdfInfo(info: object): string | null {
  const candidates = [
    pdfInfoString(info, 'Keywords'),
    pdfInfoString(info, 'Subject'),
    pdfInfoString(info, 'Title'),
  ].filter((value): value is string => Boolean(value));
  for (const candidate of candidates) {
    const isbn = extractIsbnCandidates(candidate)[0];
    if (isbn) return isbn;
  }
  return null;
}

export async function extractPdfMetadata(pdfPath: string, displayPath = pdfPath): Promise<ExtractedMetadata> {
  const fallback = parseFilenameFallback(displayPath);

  try {
    const bytes = new Uint8Array(await fs.readFile(pdfPath));
    const { doc, destroy } = await openPdfDocument(bytes);
    try {
      const { info } = await doc.getMetadata();
      const pdfTitle = pdfInfoString(info, 'Title');
      const pdfAuthor = pdfInfoString(info, 'Author');
      return {
        title: fallback.title || pdfTitle || 'Untitled',
        author: fallback.author || pdfAuthor || 'Unknown Author',
        language: pdfInfoString(info, 'Language'),
        identifier: identifierFromPdfInfo(info),
        seriesName: fallback.seriesName,
        seriesIndex: fallback.seriesIndex,
        folderName: fallback.folderName ?? path.basename(path.dirname(displayPath)),
      };
    } finally {
      await destroy();
    }
  } catch {
    return {
      title: fallback.title,
      author: fallback.author,
      language: null,
      identifier: null,
      seriesName: fallback.seriesName,
      seriesIndex: fallback.seriesIndex,
      folderName: fallback.folderName,
    };
  }
}

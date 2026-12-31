import fs from 'node:fs';
import path from 'node:path';
import { getDocument, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';

function pdfjsRootDir() {
  const candidates = [
    path.join(process.cwd(), 'node_modules', 'pdfjs-dist'),
    path.join(process.cwd(), '.next', 'standalone', 'node_modules', 'pdfjs-dist'),
  ];
  return candidates.find((candidate) => fs.existsSync(path.join(candidate, 'package.json'))) ?? candidates[0];
}

export async function openPdfDocument(data: Uint8Array): Promise<{
  doc: PDFDocumentProxy;
  destroy: () => Promise<void>;
}> {
  const pdfjsRoot = pdfjsRootDir();
  const loadingTask = getDocument({
    data,
    verbosity: 0,
    useSystemFonts: true,
    standardFontDataUrl: `${path.join(pdfjsRoot, 'standard_fonts')}${path.sep}`,
    cMapUrl: `${path.join(pdfjsRoot, 'cmaps')}${path.sep}`,
    cMapPacked: true,
    wasmUrl: `${path.join(pdfjsRoot, 'wasm')}${path.sep}`,
  });
  const doc = await loadingTask.promise;
  return {
    doc,
    destroy: async () => {
      await loadingTask.destroy();
    },
  };
}

export function pdfInfoString(info: object, key: string): string | null {
  const value = (info as Record<string, unknown>)[key];
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

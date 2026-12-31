import fs from 'node:fs/promises';
import { openPdfDocument } from '@/lib/catalog/pdfDocument';

type CanvasFactory = {
  create: (
    width: number,
    height: number,
  ) => {
    canvas: { toBuffer: (mime: string, quality?: number) => Buffer };
    context: unknown;
  };
  destroy: (canvasAndContext: unknown) => void;
};

export async function extractPdfCover(pdfPath: string): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  try {
    return await readPdfCover(pdfPath);
  } catch {
    return null;
  }
}

async function readPdfCover(pdfPath: string): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  const bytes = new Uint8Array(await fs.readFile(pdfPath));
  const { doc, destroy } = await openPdfDocument(bytes);
  try {
    if (doc.numPages < 1) return null;
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 1.4 });
    const factory = doc.canvasFactory as CanvasFactory;
    const canvasAndContext = factory.create(viewport.width, viewport.height);
    try {
      await page.render({
        canvasContext: canvasAndContext.context as CanvasRenderingContext2D,
        canvas: canvasAndContext.canvas as unknown as HTMLCanvasElement,
        viewport,
      }).promise;
      const buffer = canvasAndContext.canvas.toBuffer('image/jpeg', 82);
      if (buffer.byteLength < 32) return null;
      return { buffer, contentType: 'image/jpeg' };
    } finally {
      factory.destroy(canvasAndContext);
    }
  } finally {
    await destroy();
  }
}

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { extractPdfCover } from '../extractPdfCover';
import { extractPdfMetadata } from '../extractPdfMetadata';

const SAMPLE_PDF = `%PDF-1.1
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 55 >> stream
BT /F1 18 Tf 40 320 Td (Hello Libris PDF) Tj ET
endstream
endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000244 00000 n 
0000000349 00000 n 
trailer << /Size 6 /Root 1 0 R /Info << /Title (Testikirja) /Author (Testaaja) >> >>
startxref
427
%%EOF
`;

const tempFiles: string[] = [];

async function writeTempPdf(name: string) {
  const filePath = path.join(os.tmpdir(), name);
  await fs.writeFile(filePath, SAMPLE_PDF);
  tempFiles.push(filePath);
  return filePath;
}

afterEach(async () => {
  await Promise.all(tempFiles.splice(0).map((filePath) => fs.unlink(filePath).catch(() => undefined)));
});

describe('extractPdfMetadata', () => {
  it('reads title and author from a structured filename first', async () => {
    const filePath = await writeTempPdf('libris-pdf-meta.pdf');
    const metadata = await extractPdfMetadata(filePath, 'Testaaja - Testikirja.pdf');
    expect(metadata.title).toBe('Testikirja');
    expect(metadata.author).toBe('Testaaja');
  });
});

describe('extractPdfCover', () => {
  it('renders the first page as a JPEG cover', async () => {
    const filePath = await writeTempPdf('libris-pdf-cover.pdf');
    const cover = await extractPdfCover(filePath);
    expect(cover).not.toBeNull();
    expect(cover?.contentType).toBe('image/jpeg');
    expect((cover?.buffer.byteLength ?? 0) > 32).toBe(true);
  });
});

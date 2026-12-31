import type { PDFDocumentProxy } from 'pdfjs-dist';

export type PdfTocItem = {
  id: string;
  page: number;
  label: string;
  depth: number;
};

type OutlineNode = {
  title: string;
  dest: string | unknown[] | null;
  items: OutlineNode[];
};

async function destToPage(doc: PDFDocumentProxy, dest: string | unknown[] | null): Promise<number | null> {
  if (!dest) return null;
  const explicit = typeof dest === 'string' ? await doc.getDestination(dest) : dest;
  if (!explicit || explicit.length === 0) return null;
  const ref = explicit[0];
  if (typeof ref === 'number' && Number.isFinite(ref)) {
    return ref + 1;
  }
  if (ref && typeof ref === 'object' && 'num' in ref) {
    try {
      const index = await doc.getPageIndex(ref as { num: number; gen: number });
      return index + 1;
    } catch {
      return null;
    }
  }
  return null;
}

async function flattenOutline(
  doc: PDFDocumentProxy,
  nodes: OutlineNode[],
  depth: number,
  acc: PdfTocItem[],
): Promise<void> {
  for (const [index, node] of nodes.entries()) {
    const page = (await destToPage(doc, node.dest)) ?? 1;
    const label = node.title.trim() || `Sivu ${page}`;
    acc.push({
      id: `${depth}-${index}-${page}-${label}`,
      page,
      label,
      depth,
    });
    if (node.items?.length) {
      await flattenOutline(doc, node.items, depth + 1, acc);
    }
  }
}

export async function loadPdfOutline(doc: PDFDocumentProxy): Promise<PdfTocItem[]> {
  const outline = (await doc.getOutline()) as OutlineNode[] | null;
  if (!outline?.length) return [];
  const items: PdfTocItem[] = [];
  await flattenOutline(doc, outline, 0, items);
  return items;
}

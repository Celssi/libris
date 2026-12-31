import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const pdfjsRoot = path.dirname(require.resolve('pdfjs-dist/package.json'));
const destRoot = path.join(process.cwd(), 'public', 'pdfjs');

fs.rmSync(destRoot, { recursive: true, force: true });
fs.mkdirSync(destRoot, { recursive: true });

fs.copyFileSync(path.join(pdfjsRoot, 'build', 'pdf.worker.min.mjs'), path.join(destRoot, 'pdf.worker.min.mjs'));

for (const dir of ['cmaps', 'standard_fonts', 'wasm']) {
  fs.cpSync(path.join(pdfjsRoot, dir), path.join(destRoot, dir), { recursive: true });
}

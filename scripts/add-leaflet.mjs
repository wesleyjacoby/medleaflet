// Adds one leaflet to data/leaflets.json. Stores headings and page numbers only.
// npm run add -- --url <pdf> --brand "X" --strength "Y" --form Syrup --ingredients "a,b" --approved "30 January 2024"
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const HOST = 'pi-pil-repository.sahpra.org.za';
const opt = { type: 'string' };
const { values: a } = parseArgs({ options: { url: opt, file: opt, brand: opt, strength: opt, form: opt, ingredients: opt, approved: opt } });
for (const k of ['url', 'brand', 'strength', 'form']) if (!a[k]) throw new Error(`Missing --${k}`);
const url = new URL(a.url);
if (url.protocol !== 'https:' || url.hostname !== HOST) throw new Error(`Only https://${HOST} links are allowed`);

let bytes;
if (a.file) bytes = await readFile(a.file);
else {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  bytes = await res.arrayBuffer();
}
const pdf = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;

// Leaflets usually list the headings on page 1 too, so the LAST match of each number wins.
const found = new Map();
for (let page = 1; page <= pdf.numPages; page++) {
  const { items } = await (await pdf.getPage(page)).getTextContent();
  const text = items.map((i) => i.str + (i.hasEOL ? '\n' : '')).join('');
  for (const line of text.split('\n')) {
    const m = line.replace(/\s+/g, ' ').trim().match(/^([1-6])\s*\.\s*((?:What|How|Possible|Contents)\b.*)$/i);
    if (m) found.set(Number(m[1]), { title: `${m[1]}. ${m[2].replace(/[:.]+$/, '')}`, page });
  }
}
let headings = [1, 2, 3, 4, 5, 6].map((n) => found.get(n)).filter(Boolean);
const inOrder = headings.every((h, i) => i === 0 || h.page >= headings[i - 1].page);
if (headings.length !== 6 || !inOrder) {
  console.warn('Headings look unreliable, so none were saved. The app will show "Open leaflet" only.');
  headings = [];
}

const id = [a.brand, a.strength, a.form].join(' ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const entry = {
  id, brand: a.brand,
  ingredients: (a.ingredients ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  strength: a.strength, form: a.form, approved: a.approved ?? null,
  pdf: url.href, checked: false, headings,
};
const path = new URL('../data/leaflets.json', import.meta.url);
const data = JSON.parse(await readFile(path, 'utf8'));
data.medicines = [...data.medicines.filter((m) => m.id !== id && m.pdf !== entry.pdf), entry];
await writeFile(path, JSON.stringify(data, null, 2) + '\n');
console.log(entry);
console.log('Open the PDF, check every page number, then set "checked": true.');

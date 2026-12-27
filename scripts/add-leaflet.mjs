// Adds one leaflet to data/leaflets.json. Stores headings and page numbers only.
// npm run add -- --url <pdf> --brand "X" --strength "Y" --form Syrup --ingredients "a,b" --approved "30 January 2024"
// --dry-run shows the result without saving. --replace overwrites an existing entry and unchecks it.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const HOST = 'pi-pil-repository.sahpra.org.za';
const opt = { type: 'string' };
const { values: a } = parseArgs({ options: { url: opt, file: opt, brand: opt, strength: opt, form: opt, ingredients: opt, approved: opt,
  'dry-run': { type: 'boolean' }, replace: { type: 'boolean' } } });
for (const k of ['url', 'brand', 'strength', 'form']) if (!a[k]) throw new Error(`Missing --${k}`);
const url = new URL(a.url);
if (url.protocol !== 'https:' || url.hostname !== HOST) throw new Error(`Only https://${HOST} links are allowed`);
const DATE = /^([1-9]|[12]\d|3[01]) (January|February|March|April|May|June|July|August|September|October|November|December) (19|20)\d\d$/;
if (!a.approved && !a['dry-run']) throw new Error('Missing --approved (the approval date printed on the leaflet)');
if (a.approved && !DATE.test(a.approved)) throw new Error('Write --approved like "30 January 2024"');

const id = [a.brand, a.strength, a.form].join(' ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const path = new URL('../data/leaflets.json', import.meta.url);
const data = JSON.parse(await readFile(path, 'utf8'));
const index = data.medicines.findIndex((m) => m.id === id);
if (index !== -1 && !a.replace && !a['dry-run']) {
  throw new Error(`"${id}" already exists. Use --replace to overwrite it; its page numbers must then be checked again.`);
}

let bytes;
if (a.file) bytes = await readFile(a.file);
else {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  bytes = await res.arrayBuffer();
}
// Fingerprint of the exact file read, taken before pdf.js takes over the buffer.
const sha256 = createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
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

const entry = {
  id, brand: a.brand,
  ingredients: (a.ingredients ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  strength: a.strength, form: a.form, approved: a.approved ?? null,
  pdf: url.href, sha256, checked: false, headings,
};
console.log(entry);
if (a['dry-run']) {
  if (index !== -1) console.log(`Note: "${id}" already exists.`);
  console.log('Dry run: nothing was saved.');
} else {
  // One leaflet can cover several strengths, so entries are matched by id, never by PDF link.
  if (index === -1) data.medicines.push(entry);
  else data.medicines[index] = entry;
  await writeFile(path, JSON.stringify(data, null, 2) + '\n');
  console.log('Open the PDF, check every page number, then set "checked": true.');
}

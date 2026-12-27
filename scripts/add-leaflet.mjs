// Adds one leaflet to data/leaflets.json. Stores headings and page numbers only.
// npm run add -- --url <pdf> --brand "X" --strength "Y" --form Syrup --ingredients "a,b" --approved "30 January 2024"
// Use --approved none only when the leaflet prints no approval or revision date.
// --dry-run shows the result without saving. --replace overwrites an existing entry and unchecks it.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { isLeafletAddress } from './check-links.mjs';

const opt = { type: 'string' };
const { values: a } = parseArgs({ options: { url: opt, file: opt, brand: opt, strength: opt, form: opt, ingredients: opt, approved: opt,
  'dry-run': { type: 'boolean' }, replace: { type: 'boolean' } } });
for (const k of ['url', 'brand', 'strength', 'form']) if (!a[k]) throw new Error(`Missing --${k}`);
const url = new URL(a.url);
if (!isLeafletAddress(url.href)) throw new Error('Only SAHPRA patient leaflet links are allowed');
const DATE = /^([1-9]|[12]\d|3[01]) (January|February|March|April|May|June|July|August|September|October|November|December) (19|20)\d\d$/;
if (!a.approved && !a['dry-run']) throw new Error('Missing --approved (the approval date printed on the leaflet)');
if (a.approved && a.approved !== 'none' && !DATE.test(a.approved)) throw new Error('Write --approved like "30 January 2024"');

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

// Leaflets usually list the headings on page 1 too, so the LAST match of each number gives the page.
// The list's title is used when the one above the section is the same or cut off by a line wrap.
const found = new Map();
const listed = new Map();
const plain = (t) => t.replace(/\s+/g, '').toLowerCase();
for (let page = 1; page <= pdf.numPages; page++) {
  const { items } = await (await pdf.getPage(page)).getTextContent();
  const text = items.map((i) => i.str + (i.hasEOL ? '\n' : '')).join('');
  // Some fonts put symbols in private-use characters, which show as empty boxes.
  const lines = text.replace(/\p{Co}/gu, '').split('\n').map((l) => l.replace(/\s+/g, ' ').trim());
  for (const [i, line] of lines.entries()) {
    const m = line.match(/^([1-6])\s*\.\s*((?:What|How|Possible|Contents)\b.*)$/i);
    if (!m) continue;
    const n = Number(m[1]);
    const title = `${n}. ${m[2].replace(/[:.]+$/, '')}`;
    if (!listed.has(n)) listed.set(n, title);
    const full = listed.get(n);
    // A wrapped heading: add the next line if that makes it end like the list's title.
    const lastWord = plain(full.split(' ').at(-1));
    const joined = `${title} ${lines[i + 1] ?? ''}`.replace(/[:. ]+$/, '');
    const whole = !plain(title).endsWith(lastWord) && plain(joined).endsWith(lastWord) ? joined : title;
    found.set(n, { title: plain(full).startsWith(plain(title)) ? full : whole, page });
  }
}
let headings = [1, 2, 3, 4, 5, 6].map((n) => found.get(n)).filter(Boolean);
const inOrder = headings.every((h, i) => i === 0 || h.page >= headings[i - 1].page);
// Every section on page 1 of a longer leaflet means only the contents list was read.
const onlyContents = pdf.numPages > 1 && headings.every((h) => h.page === 1);
if (headings.length !== 6 || !inOrder || onlyContents) {
  console.warn('Headings look unreliable, so none were saved. The app will show "Open leaflet" only.');
  headings = [];
}

const entry = {
  id, brand: a.brand,
  ingredients: (a.ingredients ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  strength: a.strength, form: a.form, approved: a.approved && a.approved !== 'none' ? a.approved : null,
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

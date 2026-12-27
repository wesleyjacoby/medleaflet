// Reports leaflet links that are broken, changed or superseded. Changes nothing.
// npm run check
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const HOST = 'pi-pil-repository.sahpra.org.za';
// MedsInfo, SAHPRA's other site. Only its patient leaflet folder (/pil/), never /pi/.
const MEDSINFO = 'medsinfoportal.sahpra.org.za';
export const isLeafletAddress = (link) => {
  const url = new URL(link);
  return url.protocol === 'https:' && (url.hostname === HOST
    || (url.hostname === MEDSINFO && url.pathname.startsWith('/pil/'))
    // Older leaflets in the repository's list are stored on SAHPRA's main website.
    || (url.hostname === 'www.sahpra.org.za' && url.pathname.startsWith('/wp-content/uploads/')));
};
const HEADERS = { 'user-agent': 'medleaflet-check' };
const pause = () => new Promise((r) => setTimeout(r, 3000));

// Decimal points are kept: 2.5 mg must never match 25 mg.
export const clean = (s = '') => s.replace(/&amp;/g, '&').toLowerCase()
  .replace(/(\d),(\d)/g, '$1.$2').replace(/(?<!\d)\.|\.(?!\d)/g, '').replace(/[^a-z0-9.]+/g, '');
const link = (row) => row.ninja_column_7?.match(/href="([^"]+)"/)?.[1];
/** dd/mm/yyyy or "30 June 2026" as a sortable yyyy-mm-dd, or null. */
export function isoDate(text = '') {
  const n = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (n) return `${n[3]}-${n[2].padStart(2, '0')}-${n[1].padStart(2, '0')}`;
  const w = text.trim().match(/^(\d{1,2}) ([A-Za-z]+) (\d{4})$/);
  const month = w && 'january february march april may june july august september october november december'
    .split(' ').indexOf(w[2].toLowerCase()) + 1;
  return month ? `${w[3]}-${String(month).padStart(2, '0')}-${w[1].padStart(2, '0')}` : null;
}

/** Compares one entry with the repository's list (rows of ninja_column_1..8). */
export function compareWithList(entry, rows) {
  if (new URL(entry.pdf).hostname === MEDSINFO) return []; // Not part of the repository's list.
  const own = rows.filter((r) => link(r) === entry.pdf);
  if (!own.length) return ['The repository list no longer has this link.'];
  const approved = isoDate(entry.approved ?? '');
  const problems = new Set();
  for (const mine of own) {
    for (const other of rows) {
      // Same name, form and strength only: a different product is never a replacement.
      if (![2, 4, 5].every((i) => clean(other[`ninja_column_${i}`]) === clean(mine[`ninja_column_${i}`]))) continue;
      const date = isoDate(other.ninja_column_8);
      if (approved && date && date > approved && link(other) && link(other) !== entry.pdf) {
        problems.add(`A newer leaflet is listed (${other.ninja_column_8}): ${link(other)}`);
      }
    }
  }
  return [...problems];
}

/** Checks that the link still serves the same PDF that was read. */
export async function checkFile(entry, get = fetch) {
  if (!isLeafletAddress(entry.pdf)) return ['Link is not a SAHPRA patient leaflet address.'];
  const res = await get(entry.pdf, { headers: HEADERS });
  if (!res.ok) return [`Link returns ${res.status}.`];
  if (res.url && !isLeafletAddress(res.url)) return [`Link now redirects to ${res.url}`];
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (String.fromCharCode(...bytes.slice(0, 5)) !== '%PDF-') return ['Link no longer returns a PDF.'];
  if (!entry.sha256) return ['No fingerprint stored, so a changed file cannot be detected.'];
  return createHash('sha256').update(bytes).digest('hex') === entry.sha256 ? []
    : ['The file has changed since it was added. Check its date and page numbers again.'];
}

/** The same requests a browser makes to show the repository's table. */
export async function fetchList() {
  const get = async (url) => {
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) throw new Error(`${res.status} from ${url}`);
    return res;
  };
  const page = await (await get(`https://${HOST}/`)).text();
  const found = page.match(/"data_request_url":"([^"]+)"/);
  if (!found) throw new Error('The repository page has changed: list address not found.');
  const url = new URL(JSON.parse(`"${found[1]}"`));
  if (url.hostname !== HOST) throw new Error(`Unexpected list address: ${url.hostname}`);
  const rows = [];
  for (let chunk = 0; chunk < 20; chunk++) {
    await pause();
    url.searchParams.set('chunk_number', chunk);
    const batch = await (await get(url)).json();
    rows.push(...batch.map((r) => r.value));
    if (batch.length < 3000) return rows; // The server sends at most 3000 rows at a time.
  }
  throw new Error('The list is longer than expected.');
}

async function main() {
  const { medicines } = JSON.parse(await readFile(new URL('../data/leaflets.json', import.meta.url), 'utf8'));
  let rows = null;
  let failed = false;
  try {
    rows = await fetchList();
  } catch (e) {
    failed = true;
    console.log(`Could not read the repository list, so newer versions were NOT checked. ${e.message}`);
  }
  for (const entry of medicines) {
    await pause();
    let problems;
    try {
      problems = await checkFile(entry);
    } catch (e) {
      problems = [`Could not download: ${e.message}`];
    }
    if (rows) problems.push(...compareWithList(entry, rows));
    failed ||= problems.length > 0;
    console.log(`${problems.length ? 'PROBLEM' : 'ok'}  ${entry.id}`);
    problems.forEach((p) => console.log(`    ${p}`));
  }
  process.exitCode = failed ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();

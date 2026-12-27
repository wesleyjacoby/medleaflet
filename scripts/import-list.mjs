// Writes data/listed.json: link-only entries taken from the repository's list. No PDFs are downloaded,
// but every link is asked for its headers, slowly, and dead ones are left out. This takes over an hour.
// Nobody has checked these, so they never carry headings. npm run import
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { clean, fetchList, isoDate } from './check-links.mjs';

const HOSTS = ['pi-pil-repository.sahpra.org.za', 'www.sahpra.org.za'];
const MONTHS = 'January February March April May June July August September October November December'.split(' ');

export function tidy(text = '') {
  return text.replace(/&(amp[;,]?)+/g, '&').replace(/Ã(?=[\s\x80-\x9f]*\d)/g, '×').replace(/&#8217;|Õ|\x92/g, '’').replace(/&nbsp;/g, ' ')
    .replace(/Â?¨|\uf6da/g, '®').replace(/Â(?=[®µ°])/g, '').replace(/[\x80-\x9f\p{Co}]/gu, '')
    .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().replace(/(?<!\b[a-z])\.$/i, '');
}

/** A real calendar date no later than today, written like "30 January 2024", or null. */
export function approval(text, today) {
  const iso = isoDate(tidy(text));
  const time = iso ? Date.parse(`${iso}T00:00Z`) : NaN;
  if (Number.isNaN(time) || iso > today || new Date(time).toISOString().slice(0, 10) !== iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return { iso, text: `${d} ${MONTHS[m - 1]} ${y}` };
}

function leafletLink(row) {
  const href = row.ninja_column_7?.match(/href="([^"]+)"/)?.[1];
  // The list has some mistyped starts ("httpss://", "//www...").
  let url;
  try { url = new URL(href.replace(/^(httpss?:)?\/\//i, 'https://')); } catch { return null; }
  if (!HOSTS.includes(url.hostname) || !/^https?:$/.test(url.protocol)) return null;
  url.protocol = 'https:';
  const file = url.pathname.split('/').pop();
  if (!/\.pdf$/i.test(file)) return null;
  // Never present professional information as the patient leaflet.
  const professional = /(^|[-_ ])e?pi([-_ .]|\d)|professional|package.?insert/i.test(file) || href === row.ninja_column_6?.match(/href="([^"]+)"/)?.[1];
  return professional && !/pil|patient/i.test(file) ? null : url.href;
}

export function toEntries(rows, today = new Date().toISOString().slice(0, 10)) {
  const skipped = { noLeaflet: 0, unclearProduct: 0, olderVersion: 0 };
  const newest = new Map();
  for (const row of rows) {
    const pdf = leafletLink(row);
    if (!pdf) { skipped.noLeaflet++; continue; }
    const [api, brand, holder, form, strength] = [1, 2, 3, 4, 5].map((i) => tidy(row[`ninja_column_${i}`]));
    // "5 ml" says how much, not how strong, so it cannot be matched to a box unless the name says.
    const vague = !/\d/.test(strength) || /^[\d.,]+\s*ml$/i.test(strength);
    const named = /\d\s*(mg|mcg|µg|μg|g|%|iu|units?)(?![a-z])/i.test(brand);
    if (!brand || !form || (vague && !named)) { skipped.unclearProduct++; continue; }
    const date = approval(row.ninja_column_8, today);
    const entry = {
      brand, strength: vague ? 'See the name' : strength, form, holder,
      ingredients: api ? [api] : [], approved: date?.text ?? null, pdf,
    };
    // The same company is typed several ways, so legal suffixes are ignored.
    const company = clean(holder.replace(/\(?pty\)?|\bltd\b|\blimited\b|[&,]/gi, ''));
    const key = [...[brand, strength, form].map(clean), company].join('|');
    const kept = newest.get(key);
    if (kept) skipped.olderVersion++;
    if (!kept || (date?.iso ?? '') > kept.iso) newest.set(key, { iso: date?.iso ?? '', key, entry });
  }
  const medicines = [...newest.values()].map(({ key, entry }) => ({
    id: `l-${createHash('sha256').update(`${key}|${entry.pdf}`).digest('hex').slice(0, 12)}`, ...entry,
  })).sort((a, b) => a.brand.localeCompare(b.brand) || a.strength.localeCompare(b.strength));
  return { medicines, skipped };
}

/** Asks for each link's headers once. A dead newest version is dropped, not replaced by an older one. */
export async function liveOnly(medicines, get = fetch, delay = 700) {
  const seen = new Map();
  const live = [];
  for (const [i, m] of medicines.entries()) {
    if (!seen.has(m.pdf)) {
      let ok = false;
      for (let attempt = 0; attempt < 2 && !ok; attempt++) {
        await new Promise((r) => setTimeout(r, delay * (attempt ? 5 : 1)));
        try {
          const res = await get(m.pdf, { method: 'HEAD', headers: { 'user-agent': 'medleaflet-check' }, signal: AbortSignal.timeout(30000) });
          ok = res.ok && /pdf/i.test(res.headers.get('content-type') ?? '')
            && (!res.url || HOSTS.includes(new URL(res.url).hostname));
        } catch { /* tried again, then left out */ }
      }
      seen.set(m.pdf, ok);
    }
    if (seen.get(m.pdf)) live.push(m);
    if (i % 250 === 0) console.log(`checked ${i + 1} of ${medicines.length}, live ${live.length}`);
  }
  return live;
}

async function main() {
  const rows = await fetchList();
  const { medicines: listed, skipped } = toEntries(rows);
  const medicines = await liveOnly(listed);
  skipped.deadLink = listed.length - medicines.length;
  // A much shorter list means the page changed or was tampered with: keep the old file.
  if (medicines.length < 2000) throw new Error(`Only ${medicines.length} usable rows; nothing written.`);
  const retrieved = new Date().toISOString().slice(0, 10);
  await writeFile(new URL('../data/listed.json', import.meta.url),
    `{"retrieved":"${retrieved}","medicines":[\n${medicines.map((m) => JSON.stringify(m)).join(',\n')}\n]}\n`);
  console.log({ rows: rows.length, written: medicines.length, skipped });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();

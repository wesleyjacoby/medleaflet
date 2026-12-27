import { search } from './search.js';

const view = document.getElementById('view');
// Add ?preview=1 to the address to see headings that have not been checked yet.
const preview = new URLSearchParams(location.search).has('preview');
let data = { medicines: [] };
let listMissing = false;
const LIMIT = 40;
const LIST_MISSING = 'The full medicine list could not be loaded, so most medicines are missing here. Check your connection and try again, or ask a pharmacist.';
let lastQuery = '';

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}
// Leaflet links open in a new tab, by way of a waiting screen.
const external = ({ href, ...props }, ...c) =>
  el('a', { target: '_blank', rel: 'noopener', href: `opening.html#${encodeURIComponent(href)}`, ...props }, ...c);
const NOT_FOUND = 'No leaflet found here. This app does not list every medicine, and neither does the SAHPRA leaflet repository, so this says nothing about the medicine. Check the paper leaflet in the box, or ask a pharmacist.';

// Short names for the six standard sections, so tiles stay readable. Page numbers come from the data.
const SECTIONS = ['What it is for', 'Before you take it', 'How to take it', 'Side effects', 'How to store it', 'Pack and other information'];
const sectionName = (title) => SECTIONS[parseInt(title, 10) - 1] ?? title;

function showSearch() {
  const input = el('input', { id: 'q', type: 'search', value: lastQuery, placeholder: 'Brand or ingredient', autocomplete: 'off' });
  const results = el('div', { className: 'results' });
  const update = () => {
    lastQuery = input.value;
    const found = search(data.medicines, lastQuery);
    if (lastQuery.trim().length < 2) return results.replaceChildren();
    if (!found.length) return results.replaceChildren(el('p', { className: 'warn' }, listMissing ? LIST_MISSING : NOT_FOUND));
    results.replaceChildren(...[el('ul', {}, ...found.slice(0, LIMIT).map((m) =>
      el('li', {}, el('a', { href: `#/m/${encodeURIComponent(m.id)}` },
        el('strong', {}, m.brand),
        el('small', {}, `${m.strength}, ${m.form}`),
        el('small', {}, [m.holder, m.approved && `approved ${m.approved}`].filter(Boolean).join(', ')))))),
      found.length > LIMIT ? el('p', { className: 'note' }, `Showing ${LIMIT} of ${found.length}. Type more of the name, or add the strength.`) : null,
      listMissing ? el('p', { className: 'warn' }, LIST_MISSING) : null,
    ].filter(Boolean));
  };
  input.addEventListener('input', update);
  view.replaceChildren(
    el('div', { className: 'card' }, el('label', { htmlFor: 'q' }, 'Type the name on your box'), input),
    results);
  update();
}

function showMedicine(id) {
  const m = data.medicines.find((x) => x.id === id);
  const back = el('a', { href: '#/', className: 'back' }, '‹ Back to search');
  if (!m) return view.replaceChildren(back, el('p', { className: 'warn' }, NOT_FOUND));

  const headings = (m.checked || preview) ? m.headings ?? [] : [];
  const chip = (label, value) => el('div', {}, label, el('strong', {}, value));
  view.replaceChildren(...[
    back,
    el('div', { className: 'card' },
      el('h2', {}, m.brand),
      m.ingredients?.length ? el('p', {}, m.ingredients.join(', ')) : null,
      m.holder ? el('p', {}, m.holder) : null,
      el('div', { className: 'chips' }, chip('Strength', m.strength), chip('Form', m.form))),
    el('p', { className: 'match' }, 'Check that the name, strength and form match your box or bottle.',
      el('span', {}, 'Check the expiry date. Old or opened medicine may no longer be safe to use.')),
    m.checked ? null : el('p', { className: 'warn' }, 'MedLeaflet has not checked this entry, so it may contain mistakes. Open the leaflet and confirm the name, strength and form before you rely on it.'),
    !m.checked && preview && headings.length ? el('p', { className: 'warn' }, 'PREVIEW: these page numbers have not been checked.') : null,
    headings.length ? el('ul', { className: 'tiles' }, ...headings.map((h) =>
      el('li', {}, external({ href: `${m.pdf}#page=${h.page}`, className: /how to (take|use|give)/i.test(h.title) ? 'dose' : '' },
        sectionName(h.title), el('span', { className: 'page' }, 'page', el('b', {}, String(h.page))))))) : null,
    headings.length ? el('p', { className: 'note' }, 'If the PDF opens at page 1, scroll to the page number shown.') : null,
    external({ className: 'btn', href: m.pdf }, 'Open the whole leaflet (PDF)'),
    el('p', { className: 'note' }, `Leaflet approved: ${m.approved ?? 'date not recorded'}`),
  ].filter(Boolean));
  window.scrollTo(0, 0);
}

function route() {
  const match = location.hash.match(/^#\/m\/(.+)$/);
  // The large masthead is for the search screen; on a medicine page the medicine's name leads.
  document.body.classList.toggle('home', !match);
  match ? showMedicine(decodeURIComponent(match[1])) : showSearch();
}

const load = async (path) => {
  const response = await fetch(path);
  if (!response.ok) throw new Error(response.status);
  return response.json();
};
try {
  const [checked, listed] = await Promise.all([
    load('data/leaflets.json'),
    load('data/listed.json').catch(() => null),
  ]);
  listMissing = !listed;
  // A checked entry replaces the imported one for the same file.
  const own = new Set(checked.medicines.flatMap((m) => [m.pdf, ...(m.replaces ?? [])]));
  const holders = new Map((listed?.medicines ?? []).map((m) => [m.pdf, m.holder]));
  data = { medicines: [...checked.medicines.map((m) => ({ holder: holders.get(m.pdf), ...m })), ...(listed?.medicines ?? []).filter((m) => !own.has(m.pdf))
    .map((m) => ({ ...m, listed: true, checked: false, headings: [] }))] };
  window.addEventListener('hashchange', route);
  route();
} catch {
  view.replaceChildren(el('p', { className: 'warn' }, 'The medicine list could not be loaded. Check your connection and try again, or ask a pharmacist.'));
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

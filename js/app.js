import { search } from './search.js';

const view = document.getElementById('view');
// Add ?preview=1 to the address to see headings that have not been checked yet.
const preview = new URLSearchParams(location.search).has('preview');
let data = { medicines: [] };
let lastQuery = '';

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}
const external = (props, ...c) => el('a', { target: '_blank', rel: 'noopener', ...props }, ...c);
const NOT_FOUND = 'No leaflet found here. This app does not list every medicine, and neither does the SAHPRA leaflet repository, so this says nothing about the medicine. Check the paper leaflet in the box, or ask a pharmacist.';

function showSearch() {
  const input = el('input', { type: 'search', value: lastQuery, placeholder: 'Brand or ingredient', ariaLabel: 'Brand or ingredient' });
  const results = el('div');
  const update = () => {
    lastQuery = input.value;
    const found = search(data.medicines, lastQuery);
    if (lastQuery.trim().length < 2) return results.replaceChildren();
    if (!found.length) return results.replaceChildren(el('p', { className: 'warn' }, NOT_FOUND));
    results.replaceChildren(el('ul', {}, ...found.map((m) =>
      el('li', {}, el('a', { href: `#/m/${encodeURIComponent(m.id)}` },
        el('strong', {}, m.brand), el('small', {}, `${m.strength}, ${m.form}`))))));
  };
  input.addEventListener('input', update);
  view.replaceChildren(input, results);
  update();
}

function showMedicine(id) {
  const m = data.medicines.find((x) => x.id === id);
  if (!m) return view.replaceChildren(el('p', { className: 'warn' }, NOT_FOUND));

  const headings = (m.checked || preview) ? m.headings ?? [] : [];
  view.replaceChildren(
    el('p', {}, el('a', { href: '#/' }, '‹ Back to search')),
    el('h2', {}, m.brand),
    el('p', {}, `${m.strength}, ${m.form}`),
    el('p', {}, `Leaflet approved: ${m.approved ?? 'date not recorded'}`),
    el('p', { className: 'warn' }, 'Check that the name, strength and form match your bottle or box. Check the expiry date. Old or opened medicine may no longer be safe to use.'),
    external({ className: 'btn', href: m.pdf }, 'Open leaflet (PDF)'),
    !m.checked && preview ? el('p', { className: 'warn' }, 'PREVIEW: these page numbers have not been checked.') : null,
    headings.length ? el('ul', {}, ...headings.map((h) =>
      el('li', {}, external({ href: `${m.pdf}#page=${h.page}`, className: /how to (take|use|give)/i.test(h.title) ? 'dose' : '' },
        el('span', { className: 'page' }, `p. ${h.page}`), h.title)))) : null,
    headings.length ? el('p', {}, 'If the PDF opens at page 1, scroll to the page number shown.') : null,
  );
  window.scrollTo(0, 0);
}

function route() {
  const match = location.hash.match(/^#\/m\/(.+)$/);
  match ? showMedicine(decodeURIComponent(match[1])) : showSearch();
}

try {
  const response = await fetch('data/leaflets.json');
  if (!response.ok) throw new Error(response.status);
  data = await response.json();
  window.addEventListener('hashchange', route);
  route();
} catch {
  view.replaceChildren(el('p', { className: 'warn' }, 'The medicine list could not be loaded. Check your connection and try again, or ask a pharmacist.'));
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

export const normalise = (s) =>
  s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();

const hays = new WeakMap();
function hay(m) {
  if (!hays.has(m)) hays.set(m, normalise([m.brand, ...(m.ingredients ?? []), m.strength, m.form].join(' ')));
  return hays.get(m);
}

/** Every word typed must appear in the brand, ingredients, strength or form. Names that start with the query come first. */
export function search(medicines, query) {
  const q = normalise(query);
  if (q.length < 2) return [];
  const words = q.split(' ');
  const rank = (m) => (normalise(m.brand).startsWith(q) ? 0 : 1);
  return medicines
    .filter((m) => words.every((w) => hay(m).includes(w)))
    .sort((a, b) => rank(a) - rank(b) || a.brand.localeCompare(b.brand));
}

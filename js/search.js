export const normalise = (s) =>
  s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Every word typed must appear in the brand, ingredients, strength or form. */
export function search(medicines, query) {
  const words = normalise(query).split(' ').filter(Boolean);
  if (normalise(query).length < 2) return [];
  return medicines
    .filter((m) => {
      const hay = normalise([m.brand, ...(m.ingredients ?? []), m.strength, m.form].join(' '));
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => a.brand.localeCompare(b.brand));
}

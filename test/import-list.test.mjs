import assert from 'node:assert/strict';
import test from 'node:test';
import { approval, liveOnly, tidy, toEntries } from '../scripts/import-list.mjs';

const host = 'https://pi-pil-repository.sahpra.org.za/';
const row = ({ name = 'EXAMPLE', strength = '2.5 mg', date = '10/03/2022', pil = 'a-pil.pdf', form = 'Tablets' }) => ({
  ninja_column_1: 'x', ninja_column_2: name, ninja_column_3: 'Holder', ninja_column_4: form,
  ninja_column_5: strength, ninja_column_7: `<a href="${pil.startsWith('http') ? pil : host + pil}">Download</a>`,
  ninja_column_8: date,
});
const run = (...rows) => toEntries(rows.map(row), '2026-12-27');

test('keeps the newest version and never merges strengths', () => {
  const { medicines } = run({}, { date: '28/11/2023', pil: 'b-pil.pdf' }, { strength: '25 mg' });
  assert.deepEqual(medicines.map((m) => [m.strength, m.approved]),
    [['2.5 mg', '28 November 2023'], ['25 mg', '10 March 2022']]);
});

test('leaves out foreign links, professional documents and vague strengths', () => {
  assert.equal(run({ pil: 'https://example.com/a-pil.pdf' }, { pil: 'approved-PI.pdf' }, { strength: '5 ml' }).medicines.length, 0);
  assert.equal(run({ name: 'EXAMPLE 120 mg', strength: '5 ml' }).medicines[0].strength, 'See the name');
});

test('repairs mistyped links, and merges one company typed two ways', () => {
  const rows = [row({ pil: 'httpss://www.sahpra.org.za/a-pil.pdf' }), row({ date: '28/11/2023', pil: 'b-pil.pdf' })];
  rows[0].ninja_column_3 = 'Holder &amp;amp, Co (Pty) Ltd';
  rows[1].ninja_column_3 = 'Holder & Co';
  assert.equal(toEntries(rows, '2026-12-27').medicines.length, 1);
  assert.equal(run({ pil: 'httpss://www.sahpra.org.za/a-pil.pdf' }).medicines[0].pdf, 'https://www.sahpra.org.za/a-pil.pdf');
});

test('rejects impossible and future dates, and repairs symbols', () => {
  assert.equal(approval('31/09/2020', '2026-12-27'), null);
  assert.equal(approval('10/13/2020', '2026-12-27'), null);
  assert.equal(approval('01/01/2030', '2026-12-27'), null);
  assert.equal(tidy('XEFOÂ¨ RAPID &amp, more.'), 'XEFO® RAPID & more');
});

test('leaves out dead links and pages that are not PDFs', async () => {
  const get = async (url) => new Response(null, {
    status: url.includes('dead') ? 404 : 200,
    headers: { 'content-type': url.includes('page') ? 'text/html' : 'application/pdf' },
  });
  const list = ['a', 'dead', 'page'].map((n) => ({ pdf: `${host}${n}.pdf` }));
  assert.deepEqual(await liveOnly(list, get, 0), [list[0]]);
});

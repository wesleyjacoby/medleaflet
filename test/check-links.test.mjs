import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { checkFile, compareWithList, isLeafletAddress, isoDate } from '../scripts/check-links.mjs';

const base = 'https://pi-pil-repository.sahpra.org.za/';
const row = (name, form, strength, date, file) => ({
  ninja_column_2: name, ninja_column_4: form, ninja_column_5: strength, ninja_column_8: date,
  ninja_column_7: `<a href="${base}${file}">Download</a>`,
});
const entry = { pdf: `${base}old.pdf`, approved: '10 March 2022' };
const mine = row('EXAMPLE® 2 mg', 'Tablets.', '2 mg', '10/03/2022', 'old.pdf');

test('dates in both formats', () => {
  assert.equal(isoDate('10/03/2022'), '2022-03-10');
  assert.equal(isoDate('30 June 2026'), '2026-06-30');
  assert.equal(isoDate('soon'), null);
});

test('reports a newer leaflet for the same product', () => {
  const found = compareWithList(entry, [mine, row('EXAMPLE 2 mg', 'Tablets', '2 mg', '28/11/2023', 'new.pdf')]);
  assert.equal(found.length, 1);
  assert.match(found[0], /new\.pdf/);
});

test('ignores other forms, strengths and older versions', () => {
  assert.deepEqual(compareWithList(entry, [
    mine,
    row('EXAMPLE 2 mg', 'Syrup', '2 mg', '28/11/2023', 'a.pdf'),
    row('EXAMPLE 2 mg', 'Tablets', '4 mg', '28/11/2023', 'b.pdf'),
    row('EXAMPLE 2 mg', 'Tablets', '2 mg', '01/01/2020', 'c.pdf'),
  ]), []);
});

test('a decimal point changes the strength', () => {
  const list = [row('EXAMPLE', 'Tablets', '2,5 mg', '10/03/2022', 'old.pdf'), row('EXAMPLE', 'Tablets', '25 mg', '28/11/2023', 'new.pdf')];
  assert.deepEqual(compareWithList(entry, list), []);
});

test('reports a link that left the list', () => {
  assert.equal(compareWithList(entry, []).length, 1);
});

test('detects missing, replaced and changed files', async () => {
  const body = '%PDF-1.4 example';
  const sha256 = createHash('sha256').update(body).digest('hex');
  const get = (text, status = 200) => async () => new Response(text, { status });
  assert.deepEqual(await checkFile({ ...entry, sha256 }, get(body)), []);
  assert.match((await checkFile({ ...entry, sha256 }, get('', 404)))[0], /404/);
  assert.match((await checkFile({ ...entry, sha256 }, get('<html>')))[0], /no longer returns a PDF/);
  assert.match((await checkFile({ ...entry, sha256 }, get(`${body}!`)))[0], /changed/);
});

test('accepts only patient leaflet addresses on MedsInfo', () => {
  assert.ok(isLeafletAddress('https://medsinfoportal.sahpra.org.za/pil/a.pdf'));
  assert.ok(!isLeafletAddress('https://medsinfoportal.sahpra.org.za/pi/a.pdf'));
  assert.ok(!isLeafletAddress('https://example.com/pil/a.pdf'));
});

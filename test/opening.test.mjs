import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { leafletAddress } from '../js/leaflet-address.js';

test('forwards only to SAHPRA patient leaflets, keeping the page number', () => {
  const ok = 'https://pi-pil-repository.sahpra.org.za/a.pdf#page=3';
  assert.equal(leafletAddress(encodeURIComponent(ok)), ok);
  for (const bad of ['https://example.com/a.pdf', 'javascript:alert(1)', 'https://medsinfoportal.sahpra.org.za/pi/a.pdf', '%', '']) {
    assert.equal(leafletAddress(encodeURIComponent(bad)), null);
  }
});

test('accepts every link in the data', () => {
  for (const file of ['leaflets', 'listed']) {
    for (const m of JSON.parse(readFileSync(`data/${file}.json`)).medicines) assert.ok(leafletAddress(encodeURIComponent(m.pdf)), m.pdf);
  }
});

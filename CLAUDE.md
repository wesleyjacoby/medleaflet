# MedLeaflet

Public PWA: search a medicine sold in South Africa and open its patient leaflet.
Domain considered: medleaflet.co.za. Hosting: GitHub Pages.

## Decisions already made
- Link to the PDF on the SAHPRA repository, or for a few products it lacks, on SAHPRA MedsInfo
  (never bulk-copy MedsInfo: its disclaimer is a condition of use). Never republish leaflet text or host copies of PDFs.
  (Company copyright in package inserts is likely: Biotech v Beecham, SCA 2002. Not legal advice.)
- Table of contents per leaflet; each heading opens the PDF at `#page=N`.
  Page numbers are always visible because some viewers (seen on an iPad in testing) ignore `#page`.
- A standalone app for the general public. No aviation content here.
- Web app first. Native Android only if Android testing shows links download the file
  or ignore the page number.

## Safety rules (do not weaken)
1. Never extract, summarise or calculate doses. No dose calculator.
2. A leaflet matches an exact product, strength and form. Never substitute a similar one.
3. No leaflet found: say so and "Ask a pharmacist". Absence says nothing about safety.
4. Headings show only when `checked: true`, meaning a person compared every page number
   with the PDF. If extraction is doubtful, store no headings.
5. Show the approval date, the old-medicine warning and the poisons helpline (0861 555 777).
6. Do not imply a link with SAHPRA or any medicine company.
7. No analytics or logging of what people search for without the owner's decision (health data, POPIA).

## Public repository
This repo will become public. Keep names, contact details, local paths and anything about the
owner or their household out of files and commit messages.

## Layout
- `index.html`, `styles.css`, `js/app.js` (views), `js/search.js`, `sw.js`. No build step.
- `scripts/check-links.mjs` (`npm run check`) reports broken, changed or superseded links; tests in `test/`.
- `PRODUCT.md` and `DESIGN.md`: product facts and design rules.
- `data/listed.json`: link-only entries from the repository list (`npm run import`), unchecked, never
  with headings. Owner decided (Dec 2026) to publish it without asking SAHPRA first.
- `data/leaflets.json`: hand-added entries, which override listed ones. `scripts/add-leaflet.mjs` adds entries (needs `pdfjs-dist`).
- `?preview=1` shows unchecked headings for checking. Testing aid only.

## State
Live on GitHub Pages. Hand-added entries with tiles have had their page numbers checked by a person.
Heading detection has been tried on three real leaflets.
The SAHPRA repository does not hold every registered medicine. The registered products database
(https://medapps.sahpra.org.za:6006/) confirms registrations but has no leaflets.

## Next, in order
1. Try more real leaflets (five wanted) and fix detection; a person checks each before release.
2. Done: stale link check (`npm run check`). Run it before each release.
3. No terms of use found for the repository (Dec 2026). Ask SAHPRA in writing before any bulk
   collection; fetch slowly, and only what is needed. Its homepage carried a hidden spam link.
4. Done: design pass (see PRODUCT.md and DESIGN.md). Impeccable's independent finish review not run.
5. Test on Android: open, jump to page, add to home screen, offline.
6. Before public release: contact address (privacy note is in the footer), "report a wrong leaflet" link.

# MedLeaflet

    npm install pdfjs-dist     # once
    npm start                  # http://localhost:8000  (add ?preview=1 to check headings)
    npm run add -- --url <SAHPRA pdf> --brand "Name" --strength "X mg" --form Tablet --ingredients "a,b" --approved "1 May 2025"

Leaflet links open through `opening.html`, a waiting screen. An entry's `replaces` list hides older imported leaflets.

Add `--dry-run` to preview without saving. `--replace` overwrites an existing entry and marks it unchecked.

`npm run import` rebuilds data/listed.json (link-only, unchecked entries) from the repository list; it takes over an hour.

`npm run check` reports links that are broken, changed or have a newer leaflet. `npm test` runs offline tests.

After checking page numbers against the PDF, set `"checked": true` in data/leaflets.json.

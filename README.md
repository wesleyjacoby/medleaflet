# MedLeaflet

    npm install pdfjs-dist     # once
    npm start                  # http://localhost:8000  (add ?preview=1 to check headings)
    npm run add -- --url <SAHPRA pdf> --brand "Name" --strength "X mg" --form Tablet --ingredients "a,b" --approved "1 May 2025"

After checking page numbers against the PDF, set `"checked": true` in data/leaflets.json.

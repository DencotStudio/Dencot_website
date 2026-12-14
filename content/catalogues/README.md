# Work catalogues

Drop each catalogue here as a **numbered folder**. The site shows them in folder order.

## Add a catalogue

1. Create a folder: `01-brand-name`, `02-another`, `03-…`
2. Put the PDF inside as `catalogue.pdf` (any `.pdf` name also works)
3. Optional: add `meta.json` for titles/copy (see example below)
4. Run:

```bash
npm run catalogues
```

Then refresh the site. Work updates automatically.

By default only **new or changed** catalogues are rebuilt. Unchanged ones are skipped.

```bash
npm run catalogues -- --force   # rebuild everything
```

## Folder example

```
content/catalogues/
  01-dj-signature/
    catalogue.pdf
    meta.json
  02-italian-channel/
    catalogue.pdf
    meta.json
```

## Optional meta.json

```json
{
  "brand": "Brand Name",
  "title": "Catalogue Title",
  "headline": ["Line one", "line two."],
  "year": "2026",
  "role": "Catalogue design · Art direction",
  "channels": "Print · Digital · Retail",
  "caseText": "Short description of the work.",
  "colour": "#1a1714",
  "ink": "#FFF8F0",
  "stats": [
    { "value": "32", "label": "pages" },
    { "value": "5", "label": "chapters" }
  ]
}
```

If `meta.json` is missing, brand/title are taken from the folder name and page count is filled in for you.

## Notes

- Order = folder name sort (`01` before `02`)
- Only **hero + a few lookbook spreads** are exported for the site; the full PDF opens on click
- Re-run `npm run catalogues` after every add/rename/delete

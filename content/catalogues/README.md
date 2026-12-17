# Work items (catalogues + Instagram reels)

```bash
npm run catalogues              # build only new/changed
npm run catalogues:force        # rebuild everything
```

**Order = sorted by id / folder name** (`01` before `02` before `03`…).  
PDFs and reels share the same numbering, so a reel can sit between catalogues.

---

## Mix PDFs and reels (recommended)

### Folders

```
content/catalogues/
  01-dj-signature/          ← PDF
    catalogue.pdf
  02-bridal-reel/           ← Instagram (link only)
    meta.json
  03-italian-channel/       ← PDF
    catalogue.pdf
```

`02-bridal-reel/meta.json`:

```json
{
  "type": "instagram",
  "instagram": "https://www.instagram.com/reel/XXXXXXXX/",
  "brand": "Client Name",
  "title": "Bridal Reel",
  "headline": ["Every moment", "in motion."]
}
```

Resulting order: **D&J → Bridal Reel → Italian Channel**

---

## Or use `content/reels.json` with numbered ids

```json
[
  {
    "id": "02-bridal-reel",
    "instagram": "https://www.instagram.com/reel/XXXXXXXX/",
    "brand": "Client Name",
    "title": "Bridal Reel"
  },
  {
    "id": "04-product-reel",
    "instagram": "https://www.instagram.com/reel/YYYYYYYY/",
    "brand": "Another Client",
    "title": "Product Reel"
  }
]
```

If you omit `id`, reels default to `90-…` and land **near the end**.  
Set `id` to `02-…`, `05-…`, etc. to place them between PDFs.

---

## PDF catalogue meta (optional)

```json
{
  "brand": "Brand Name",
  "title": "Catalogue Title",
  "headline": ["Line one", "line two."]
}
```

---

## Notes

- No thumbnail required for reels — auto thumb or branded REEL card
- Open case shows details + **Watch on Instagram ↗** (no in-page video player)
- Re-run `npm run catalogues` after add/rename/delete

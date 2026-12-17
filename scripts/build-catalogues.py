#!/usr/bin/env python3
"""
Build Work spiral entries from content/catalogues/*/

Usage:
  python scripts/build-catalogues.py          # only new / changed
  python scripts/build-catalogues.py --force  # rebuild everything
  npm run catalogues
  npm run catalogues -- --force
"""

from __future__ import annotations

import json
import re
import shutil
import sys
import urllib.error
import urllib.parse
import urllib.request
from io import BytesIO
from pathlib import Path

try:
    import fitz  # PyMuPDF
except ImportError:
    print("Missing PyMuPDF. Install with: pip install pymupdf pillow")
    sys.exit(1)

try:
    from PIL import Image
except ImportError:
    print("Missing Pillow. Install with: pip install pillow")
    sys.exit(1)

ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = ROOT / "content" / "catalogues"
REELS_JSON = ROOT / "content" / "reels.json"
OUT_IMG = ROOT / "public" / "images" / "work"
OUT_PDF = ROOT / "public" / "catalogues"
OUT_JS = ROOT / "src" / "data" / "catalogue.generated.js"
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
)

HERO_W = 1600
HERO_H = 1000
SPREAD_W = 1400
MAX_GALLERY = 8
FORCE = "--force" in sys.argv or "-f" in sys.argv


def slugify(name: str) -> str:
    s = name.strip().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-") or "catalogue"


def title_from_slug(slug: str) -> str:
    parts = re.sub(r"^\d+-", "", slug).split("-")
    return " ".join(p.upper() if len(p) <= 2 else p.capitalize() for p in parts if p)


def read_raw_meta(folder: Path) -> dict:
    meta_path = folder / "meta.json"
    if not meta_path.exists():
        return {}
    return json.loads(meta_path.read_text(encoding="utf-8"))


def find_pdf(folder: Path) -> Path | None:
    preferred = folder / "catalogue.pdf"
    if preferred.exists():
        return preferred
    pdfs = sorted(folder.glob("*.pdf"))
    return pdfs[0] if pdfs else None


def find_thumbnail(folder: Path) -> Path | None:
    for name in (
        "thumbnail.jpg",
        "thumbnail.jpeg",
        "thumbnail.png",
        "thumbnail.webp",
        "cover.jpg",
        "cover.jpeg",
        "cover.png",
        "hero.jpg",
        "hero.jpeg",
        "hero.png",
    ):
        path = folder / name
        if path.exists():
            return path
    images = sorted(
        [
            *folder.glob("*.jpg"),
            *folder.glob("*.jpeg"),
            *folder.glob("*.png"),
            *folder.glob("*.webp"),
        ]
    )
    return images[0] if images else None


def is_instagram_folder(folder: Path, raw_meta: dict) -> bool:
    kind = str(raw_meta.get("type") or raw_meta.get("kind") or "").lower()
    if kind in {"instagram", "reel", "reels", "video"}:
        return True
    if raw_meta.get("instagram"):
        return True
    # No PDF + (thumbnail or meta-only reel folder)
    if find_pdf(folder) is None and (find_thumbnail(folder) or raw_meta):
        return bool(raw_meta.get("instagram") or find_thumbnail(folder))
    return False


def instagram_shortcode(url: str) -> str | None:
    m = re.search(r"instagram\.com/(?:reel|reels|p|tv)/([^/?#]+)", url, re.I)
    return m.group(1) if m else None


def instagram_embed_url(url: str) -> str:
    code = instagram_shortcode(url)
    if not code:
        return url.rstrip("/") + "/embed"
    kind = "reel" if "/reel" in url.lower() else "p"
    return f"https://www.instagram.com/{kind}/{code}/embed"


def fetch_instagram_image(url: str) -> Image.Image | None:
    """Best-effort thumbnail from Instagram (og:image / oEmbed). May fail if IG blocks."""
    headers = {"User-Agent": UA, "Accept": "text/html,application/json"}

    def get(u: str) -> bytes | None:
        try:
            req = urllib.request.Request(u, headers=headers)
            with urllib.request.urlopen(req, timeout=12) as res:
                return res.read()
        except (urllib.error.URLError, TimeoutError, ValueError):
            return None

    # 1) oEmbed
    oembed = (
        "https://www.instagram.com/api/v1/oembed/"
        f"?url={urllib.parse.quote(url, safe='')}"
    )
    raw = get(oembed)
    if raw:
        try:
            data = json.loads(raw.decode("utf-8", errors="ignore"))
            thumb = data.get("thumbnail_url")
            if thumb:
                img_bytes = get(thumb)
                if img_bytes:
                    return Image.open(BytesIO(img_bytes)).convert("RGB")
        except (json.JSONDecodeError, OSError):
            pass

    # 2) Page og:image
    html = get(url)
    if html:
        text = html.decode("utf-8", errors="ignore")
        m = re.search(
            r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
            text,
            re.I,
        ) or re.search(
            r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']',
            text,
            re.I,
        )
        if m:
            img_bytes = get(m.group(1))
            if img_bytes:
                try:
                    return Image.open(BytesIO(img_bytes)).convert("RGB")
                except OSError:
                    pass
    return None


def make_reel_placeholder(brand: str, title: str, colour: str) -> Image.Image:
    """Branded card when Instagram won't give a thumbnail."""
    from PIL import ImageDraw, ImageFont

    bg = colour if isinstance(colour, str) and colour.startswith("#") else "#1a1714"
    im = Image.new("RGB", (HERO_W, HERO_H), bg)
    draw = ImageDraw.Draw(im)
    draw.ellipse(
        (int(HERO_W * 0.55), int(-HERO_H * 0.2), int(HERO_W * 1.15), int(HERO_H * 0.7)),
        fill="#2a241e",
    )
    cx, cy, r = HERO_W // 2, HERO_H // 2 - 20, 70
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill="#f7f1e8")
    draw.polygon([(cx - 18, cy - 28), (cx - 18, cy + 28), (cx + 32, cy)], fill="#1a1714")
    try:
        font_b = ImageFont.truetype("arial.ttf", 42)
        font_t = ImageFont.truetype("arial.ttf", 28)
    except OSError:
        font_b = ImageFont.load_default()
        font_t = font_b
    draw.text((64, HERO_H - 140), (brand or "DENCOT")[:28], fill="#f7f1e8", font=font_b)
    draw.text((64, HERO_H - 88), (title or "Instagram Reel")[:40], fill="#d9d0c3", font=font_t)
    draw.text((64, 48), "REEL", fill="#a89268", font=font_t)
    return im


def load_meta(folder: Path, slug: str, *, page_count: int = 0, instagram: bool = False) -> dict:
    meta = read_raw_meta(folder)

    brand = meta.get("brand") or title_from_slug(slug).split(" ")[0]
    title = meta.get("title") or title_from_slug(slug)
    headline = meta.get("headline") or [title, ""]
    if isinstance(headline, str):
        headline = [headline]
    headline = [h for h in headline if h][:3] or [title]

    stats = meta.get("stats")
    if not stats:
        if instagram:
            stats = [
                {"value": "Reel", "label": "format"},
                {"value": "IG", "label": "platform"},
            ]
        else:
            stats = [
                {"value": str(page_count), "label": "pages"},
                {"value": "1", "label": "lookbook"},
            ]

    if instagram:
        role = meta.get("role") or "Reels · Social content"
        channels = meta.get("channels") or "Instagram"
        case_text = meta.get("caseText") or (
            f"{brand} — {title}. Watch the full reel on Instagram."
        )
    else:
        role = meta.get("role") or "Catalogue design · Art direction"
        channels = meta.get("channels") or "Print · Digital · Retail"
        case_text = meta.get("caseText") or (
            f"{brand} lookbook — {title}. Designed for print and digital retail."
        )

    return {
        "brand": brand,
        "title": title,
        "headline": headline,
        "year": str(meta.get("year") or "2026"),
        "role": role,
        "channels": channels,
        "caseText": case_text,
        "colour": meta.get("colour") or "#1a1714",
        "ink": meta.get("ink") or "#FFF8F0",
        "layout": meta.get("layout") or "full",
        "fy": float(meta.get("fy") or 0.4),
        "stats": stats,
        "instagram": meta.get("instagram") or "",
    }


def render_page(page, width: int) -> Image.Image:
    zoom = width / page.rect.width
    pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
    return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)


def make_hero(im: Image.Image) -> Image.Image:
    w, h = im.size
    target_aspect = HERO_W / HERO_H

    if w / h > 1.2:
        left_w = int(w * 0.485)
        panel = im.crop((0, 0, left_w, h))
        pw, ph = panel.size
        ch = int(pw / target_aspect)
        if ch > ph:
            ch = ph
            pw = int(ch * target_aspect)
        left = (panel.size[0] - pw) // 2
        top = max(0, int((ph - ch) * 0.22))
        crop = panel.crop((left, top, left + pw, top + ch))
    else:
        ch = int(w / target_aspect)
        if ch > h:
            ch = h
            w = int(ch * target_aspect)
        top = max(0, int(h * 0.1))
        if top + ch > h:
            top = h - ch
        crop = im.crop((0, top, w, top + ch))

    return crop.resize((HERO_W, HERO_H), Image.Resampling.LANCZOS)


def gallery_indices(page_count: int) -> list[int]:
    if page_count <= 0:
        return []
    if page_count <= MAX_GALLERY:
        return list(range(page_count))
    picks = {0}
    steps = MAX_GALLERY - 1
    for i in range(1, steps + 1):
        picks.add(min(page_count - 1, round(i * (page_count - 1) / steps)))
    return sorted(picks)[:MAX_GALLERY]


def js_string(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


def emit_js(entries: list[dict]) -> str:
    lines = [
        "/* AUTO-GENERATED by scripts/build-catalogues.py — do not edit by hand */",
        "/* Run: npm run catalogues */",
        "",
        "export const generatedCatalogues = [",
    ]
    for e in entries:
        lines.append("  {")
        lines.append(f"    id: {js_string(e['id'])},")
        lines.append(f"    brand: {js_string(e['brand'])},")
        lines.append(f"    title: {js_string(e['title'])},")
        hl = ", ".join(js_string(x) for x in e["headline"])
        lines.append(f"    headline: [{hl}],")
        lines.append(f"    layout: {js_string(e['layout'])},")
        lines.append(f"    colour: {js_string(e['colour'])},")
        lines.append(f"    ink: {js_string(e['ink'])},")
        lines.append(f"    fy: {e['fy']},")
        lines.append(f"    role: {js_string(e['role'])},")
        lines.append(f"    channels: {js_string(e['channels'])},")
        lines.append(f"    year: {js_string(e['year'])},")
        lines.append("    stats: [")
        for s in e["stats"]:
            lines.append(
                f"      {{ value: {js_string(str(s['value']))}, label: {js_string(s['label'])} }},"
            )
        lines.append("    ],")
        lines.append(f"    caseText: {js_string(e['caseText'])},")
        lines.append(f"    image: {js_string(e['image'])},")
        lines.append("    gallery: [")
        for g in e.get("gallery") or []:
            lines.append(
                f"      {{ src: {js_string(g['src'])}, label: {js_string(g['label'])} }},"
            )
        lines.append("    ],")
        if e.get("pdf"):
            lines.append(f"    pdf: {js_string(e['pdf'])},")
        if e.get("instagram"):
            lines.append(f"    instagram: {js_string(e['instagram'])},")
        if e.get("embed"):
            lines.append(f"    embed: {js_string(e['embed'])},")
        if e.get("kind"):
            lines.append(f"    kind: {js_string(e['kind'])},")
        lines.append("  },")
    lines.append("]")
    lines.append("")
    return "\n".join(lines)


def source_files(folder: Path, *, instagram: bool) -> list[Path]:
    files: list[Path] = []
    meta = folder / "meta.json"
    if meta.exists():
        files.append(meta)
    if instagram:
        thumb = find_thumbnail(folder)
        if thumb:
            files.append(thumb)
    else:
        pdf = find_pdf(folder)
        if pdf:
            files.append(pdf)
    return files


def latest_source_mtime(folder: Path, *, instagram: bool) -> float:
    files = source_files(folder, instagram=instagram)
    return max((f.stat().st_mtime for f in files), default=0)


def is_up_to_date(folder: Path, slug: str, *, instagram: bool) -> bool:
    if FORCE:
        return False
    img_dir = OUT_IMG / slug
    hero = img_dir / "hero.jpg"
    manifest = img_dir / "manifest.json"
    if not (hero.exists() and manifest.exists()):
        return False
    if not instagram and not (OUT_PDF / f"{slug}.pdf").exists():
        return False
    built = max(hero.stat().st_mtime, manifest.stat().st_mtime)
    return built >= latest_source_mtime(folder, instagram=instagram)


def load_manifest(slug: str) -> dict | None:
    path = OUT_IMG / slug / "manifest.json"
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return None


def save_manifest(slug: str, entry: dict) -> None:
    path = OUT_IMG / slug / "manifest.json"
    path.write_text(json.dumps(entry, ensure_ascii=False, indent=2), encoding="utf-8")


def build_instagram_entry(slug: str, raw_meta: dict, *, label: str, thumb: Path | None = None) -> dict | None:
    ig_url = str(raw_meta.get("instagram") or raw_meta.get("url") or "").strip()
    if not ig_url:
        print(f"  skip {label}: needs an Instagram reel/post URL")
        return None

    # Fake a folder-like meta loader for reels.json items
    brand = raw_meta.get("brand") or title_from_slug(slug).split(" ")[0]
    title = raw_meta.get("title") or title_from_slug(slug)
    headline = raw_meta.get("headline") or [title]
    if isinstance(headline, str):
        headline = [headline]
    headline = [h for h in headline if h][:3] or [title]
    colour = raw_meta.get("colour") or "#1a1714"
    ink = raw_meta.get("ink") or "#FFF8F0"
    year = str(raw_meta.get("year") or "2026")
    role = raw_meta.get("role") or "Reels · Social content"
    channels = raw_meta.get("channels") or "Instagram"
    case_text = raw_meta.get("caseText") or (
        f"{brand} — {title}. Watch the full reel on Instagram."
    )
    stats = raw_meta.get("stats") or [
        {"value": "Reel", "label": "format"},
        {"value": "IG", "label": "platform"},
    ]

    img_dir = OUT_IMG / slug
    if img_dir.exists():
        shutil.rmtree(img_dir)
    img_dir.mkdir(parents=True, exist_ok=True)

    im = None
    source_note = "placeholder"
    if thumb and thumb.exists():
        try:
            im = Image.open(thumb).convert("RGB")
            source_note = thumb.name
        except OSError:
            im = None
    if im is None:
        print(f"  fetch thumb {label} …")
        im = fetch_instagram_image(ig_url)
        if im is not None:
            source_note = "instagram og:image"
    if im is None:
        im = make_reel_placeholder(brand, title, colour)
        source_note = "generated placeholder"

    print(f"  build {label} ← Instagram ({source_note})")
    hero = make_hero(im)
    hero.save(img_dir / "hero.jpg", quality=88, optimize=True)

    entry = {
        "id": slug,
        "kind": "instagram",
        "brand": brand,
        "title": title,
        "headline": headline,
        "layout": raw_meta.get("layout") or "full",
        "colour": colour,
        "ink": ink,
        "fy": float(raw_meta.get("fy") or 0.4),
        "role": role,
        "channels": channels,
        "year": year,
        "stats": stats,
        "caseText": case_text,
        "image": f"/images/work/{slug}/hero.jpg",
        "gallery": [],
        "instagram": ig_url,
        "embed": instagram_embed_url(ig_url),
    }
    save_manifest(slug, entry)
    return entry


def process_instagram(folder: Path, slug: str, raw_meta: dict) -> dict | None:
    ig_url = str(raw_meta.get("instagram") or raw_meta.get("url") or "").strip()
    if not ig_url:
        print(f"  skip {folder.name}: add instagram URL in meta.json")
        return None

    if is_up_to_date(folder, slug, instagram=True):
        cached = load_manifest(slug)
        if cached:
            # Ensure older manifests get embed field
            if not cached.get("embed") and cached.get("instagram"):
                cached["embed"] = instagram_embed_url(cached["instagram"])
                save_manifest(slug, cached)
            print(f"  cached {folder.name}")
            return cached

    return build_instagram_entry(
        slug,
        raw_meta,
        label=folder.name,
        thumb=find_thumbnail(folder),
    )


def load_reels_json() -> list[dict]:
    if not REELS_JSON.exists():
        return []
    try:
        data = json.loads(REELS_JSON.read_text(encoding="utf-8"))
    except json.JSONDecodeError as err:
        print(f"  warn: invalid content/reels.json ({err})")
        return []
    if not isinstance(data, list):
        print("  warn: content/reels.json must be a JSON array")
        return []
    return [item for item in data if isinstance(item, dict)]


def process_reels_json(existing_ids: set[str]) -> list[dict]:
    items = load_reels_json()
    if not items:
        return []
    print(f"Processing {len(items)} reel link(s) from content/reels.json")
    out: list[dict] = []
    for i, raw in enumerate(items, start=1):
        ig = str(raw.get("instagram") or raw.get("url") or "").strip()
        # Use a numbered id to place reels between PDFs, e.g. "02-bridal-reel"
        base = raw.get("id") or raw.get("order") or f"90-reel-{i:02d}-{instagram_shortcode(ig) or 'item'}"
        slug = slugify(str(base))
        if slug in existing_ids:
            slug = slugify(f"{slug}-{i}")
        # Cache: treat reels.json mtime as source
        if not FORCE:
            cached = load_manifest(slug)
            hero = OUT_IMG / slug / "hero.jpg"
            if (
                cached
                and hero.exists()
                and cached.get("instagram") == ig
                and hero.stat().st_mtime >= REELS_JSON.stat().st_mtime
            ):
                if not cached.get("embed"):
                    cached["embed"] = instagram_embed_url(ig)
                    save_manifest(slug, cached)
                print(f"  cached {slug}")
                out.append(cached)
                existing_ids.add(slug)
                continue
        entry = build_instagram_entry(slug, raw, label=slug)
        if entry:
            out.append(entry)
            existing_ids.add(slug)
    return out


def process_pdf(folder: Path, slug: str) -> dict | None:
    pdf = find_pdf(folder)
    if not pdf:
        print(f"  skip {folder.name}: no PDF found")
        return None

    if is_up_to_date(folder, slug, instagram=False):
        cached = load_manifest(slug)
        if cached:
            print(f"  cached {folder.name}")
            return cached
        print(f"  rebuild {folder.name}: missing manifest")

    print(f"  build {folder.name} ← {pdf.name}")
    doc = fitz.open(pdf)
    page_count = doc.page_count
    meta = load_meta(folder, slug, page_count=page_count)

    img_dir = OUT_IMG / slug
    if img_dir.exists():
        shutil.rmtree(img_dir)
    img_dir.mkdir(parents=True, exist_ok=True)
    OUT_PDF.mkdir(parents=True, exist_ok=True)

    pdf_out = OUT_PDF / f"{slug}.pdf"
    shutil.copy2(pdf, pdf_out)

    cover_im = render_page(doc[0], 2000)
    hero = make_hero(cover_im)
    hero.save(img_dir / "hero.jpg", quality=88, optimize=True)

    gallery = []
    for n, idx in enumerate(gallery_indices(page_count)):
        im = render_page(doc[idx], SPREAD_W)
        name = "cover" if idx == 0 else f"look-{n:02d}"
        im.save(img_dir / f"{name}.jpg", quality=85, optimize=True)
        if idx == 0:
            label = "Cover"
        elif n == 1:
            label = "Intro"
        else:
            label = f"Look {n - 1:02d}"
        gallery.append({"src": f"/images/work/{slug}/{name}.jpg", "label": label})

    doc.close()

    entry = {
        "id": slug,
        "kind": "catalogue",
        "brand": meta["brand"],
        "title": meta["title"],
        "headline": meta["headline"],
        "layout": meta["layout"],
        "colour": meta["colour"],
        "ink": meta["ink"],
        "fy": meta["fy"],
        "role": meta["role"],
        "channels": meta["channels"],
        "year": meta["year"],
        "stats": meta["stats"],
        "caseText": meta["caseText"],
        "image": f"/images/work/{slug}/hero.jpg",
        "gallery": gallery,
        "pdf": f"/catalogues/{slug}.pdf",
    }
    save_manifest(slug, entry)
    return entry


def process_folder(folder: Path) -> dict | None:
    slug = slugify(folder.name)
    raw_meta = read_raw_meta(folder)
    if is_instagram_folder(folder, raw_meta):
        return process_instagram(folder, slug, raw_meta)
    return process_pdf(folder, slug)


def cleanup_removed(active_slugs: set[str]) -> None:
    if OUT_IMG.exists():
        for path in OUT_IMG.iterdir():
            if path.is_dir() and path.name not in active_slugs:
                shutil.rmtree(path)
                print(f"  removed stale images/{path.name}")
    if OUT_PDF.exists():
        for path in OUT_PDF.glob("*.pdf"):
            if path.stem not in active_slugs:
                path.unlink()
                print(f"  removed stale pdf/{path.name}")


def main() -> int:
    SRC_DIR.mkdir(parents=True, exist_ok=True)
    folders = sorted(
        [p for p in SRC_DIR.iterdir() if p.is_dir() and not p.name.startswith(".")],
        key=lambda p: p.name.lower(),
    )

    mode = "FORCE rebuild all" if FORCE else "incremental (new/changed only)"
    print(f"Building from {SRC_DIR.relative_to(ROOT)} — {mode}")
    entries = []
    active = set()
    built = 0
    cached = 0
    for folder in folders:
        slug = slugify(folder.name)
        raw_meta = read_raw_meta(folder)
        ig = is_instagram_folder(folder, raw_meta)
        was_cached = bool(
            is_up_to_date(folder, slug, instagram=ig) and load_manifest(slug)
        )
        entry = process_folder(folder)
        if entry:
            entries.append(entry)
            active.add(entry["id"])
            if was_cached:
                cached += 1
            else:
                built += 1

    reel_entries = process_reels_json(active)
    for entry in reel_entries:
        entries.append(entry)
        active.add(entry["id"])

    # One shared order: sort by id so 02-reel can sit between 01-pdf and 03-pdf.
    entries.sort(key=lambda e: str(e.get("id") or "").lower())

    if not entries:
        print("No work items found.")
        print("Add content/catalogues/01-brand/catalogue.pdf or links in content/reels.json")
        OUT_JS.write_text(
            "/* AUTO-GENERATED — empty */\nexport const generatedCatalogues = []\n",
            encoding="utf-8",
        )
        cleanup_removed(set())
        return 0

    cleanup_removed(active)

    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    OUT_JS.write_text(emit_js(entries), encoding="utf-8")
    print(
        f"Wrote {OUT_JS.relative_to(ROOT)} "
        f"({len(entries)} items · built {built} · cached {cached})"
    )
    print("Order: " + " → ".join(e["id"] for e in entries))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

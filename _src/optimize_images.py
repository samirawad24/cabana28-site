"""Shrink site photos and write WebP copies at responsive widths.

Run once after adding or replacing photos: python _src/optimize_images.py
- JPGs keep their names (OG/schema links stay valid): max 1600px wide, quality 80, progressive.
  Files already at or under that are skipped, so re-running does not keep recompressing.
- WebP siblings: name-480.webp, name-800.webp ... (never upscaled). build.py finds them
  and writes <picture> + srcset for every <img> that has them.
"""
import io
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "images"
MAX_W = 1600
WIDTHS = (480, 800, 1200, 1600)
THUMB_WIDTHS = (240, 360)  # menu thumbnails, shown at 84-104px
OG = "cabana28-og.jpg"  # social card: JPG only, 1200 wide (the size Facebook/X use), under ~200 KB
OPTIMIZED_TAG = b"c28opt"  # written into the JPEG comment so we never re-encode twice


def save_jpg(im, path, quality=80):
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=quality, optimize=True, progressive=True, comment=OPTIMIZED_TAG)
    return buf.getvalue()


def widths_for(path, w):
    if path.parent.name == "menu" and w <= 400:
        ws = [x for x in THUMB_WIDTHS if x <= w]
    else:
        ws = [x for x in WIDTHS if x <= w]
    if not ws or ws[-1] != w and w < WIDTHS[-1] and w - ws[-1] > 80:
        ws.append(w)  # keep the native width as the top candidate (e.g. 760, 1000)
    return ws


def main():
    before = after = 0
    for p in sorted(IMG.rglob("*.jpg")):
        raw = p.read_bytes()
        before += len(raw)
        with Image.open(p) as im:
            done = OPTIMIZED_TAG in (im.info.get("comment") or b"")
            im = ImageOps.exif_transpose(im).convert("RGB")
        max_w = 1200 if p.name == OG else MAX_W
        if im.width > max_w:
            im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
        if not done:
            q = 80
            data = save_jpg(im, p, q)
            while p.name == OG and len(data) > 200_000 and q > 60:
                q -= 4
                data = save_jpg(im, p, q)
            if len(data) < len(raw) or im.width != Image.open(io.BytesIO(raw)).width:
                p.write_bytes(data)
        after += p.stat().st_size
        if p.name == OG:
            continue
        for w in widths_for(p, im.width):
            out = p.with_name(f"{p.stem}-{w}.webp")
            if out.exists():
                after += out.stat().st_size
                continue
            r = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            r.save(out, "WEBP", quality=78, method=6)
            after += out.stat().st_size
    icon = IMG / "cabana28-icon.png"  # 180px app icon, shown at 28-34px in the order buttons
    with Image.open(icon) as im:
        for w in (56, 84):
            out = icon.with_name(f"{icon.stem}-{w}.webp")
            if not out.exists():
                im.resize((w, w), Image.LANCZOS).save(out, "WEBP", quality=90, method=6)
    print(f"jpg before {before / 1024:,.0f} KiB; jpg + webp after {after / 1024:,.0f} KiB")


if __name__ == "__main__":
    main()

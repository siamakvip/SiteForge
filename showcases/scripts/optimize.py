# Converts PNG source images to optimized WebP for the web.
# Usage: python3 scripts/optimize.py <dir> [--wide]
# Rules: --wide (screenshots) -> max width 1440 q72; hero -> 1600; cards -> 900; q78.
import sys
from pathlib import Path

from PIL import Image

QUALITY = 78


def optimize(png: Path, wide: bool) -> None:
    webp = png.with_suffix(".webp")
    img = Image.open(png).convert("RGB")
    w, h = img.size
    max_w = 1440 if wide else (1600 if "hero" in png.stem or w / h >= 1.9 else 900)
    if w > max_w:
        img = img.resize((max_w, round(h * max_w / w)), Image.LANCZOS)
    q = 72 if wide else QUALITY
    img.save(webp, "WEBP", quality=q, method=6)
    kb = webp.stat().st_size // 1024
    print(f"{webp.name}: {img.size[0]}x{img.size[1]} {kb}KB")
    png.unlink()


if __name__ == "__main__":
    root = Path(sys.argv[1])
    wide = "--wide" in sys.argv
    pngs = [p for p in root.rglob("*.png") if p.with_suffix(".webp").parent == p.parent]
    if not pngs:
        print("no png found under", root)
    for p in sorted(pngs):
        optimize(p, wide)

"""Rebuilds data/images.js from img/ so "Export image" can use new pictures.

Run after adding or replacing pictures:   python tools/make_images.py
"""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
images = {}
for path in sorted((root / "img").rglob("*")):
    kind = path.suffix.lower().lstrip(".")
    if kind not in ("webp", "png"):
        continue
    key = path.relative_to(root / "img").with_suffix("").as_posix()
    data = base64.b64encode(path.read_bytes()).decode()
    images[key] = f"data:image/{kind};base64,{data}"

header = """// Copies of the pictures in img/, used only by "Export image".
// A page opened straight from a folder can't save pictures loaded from img/.
// Made by tools/make_images.py - run it after changing pictures.
"""
(root / "data" / "images.js").write_text(
    header + "const IMAGE_DATA = " + json.dumps(images, indent=1) + ";\n", encoding="utf-8"
)
print(f"Wrote {len(images)} pictures to data/images.js")

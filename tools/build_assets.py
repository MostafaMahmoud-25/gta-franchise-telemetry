"""Run python tools/build_assets.py after editing website CSS or JavaScript."""
from pathlib import Path
import hashlib
import re

root = Path(__file__).resolve().parents[1]
release = root / "assets" / "releases"
release.mkdir(exist_ok=True)
index = root / "index.html"
html = index.read_text(encoding="utf-8")
for name in ["style.css", "main.js", "charts.js", "report-data.js"]:
    source = root / "assets" / name
    data = source.read_bytes()
    fingerprint = hashlib.sha256(data).hexdigest()[:12]
    target = f"assets/releases/{source.stem}.{fingerprint}{source.suffix}"
    (root / target).write_bytes(data)
    pattern = r"assets/(?:releases/)?" + re.escape(source.stem) + r"(?:\.[0-9a-f]{12})?" + re.escape(source.suffix) + r"(?:\?[^\"]*)?"
    html = re.sub(pattern, target, html)
index.write_text(html, encoding="utf-8", newline="\n")

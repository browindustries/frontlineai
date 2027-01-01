"""Put the shared header, footer and demo form on every page. Change them in this folder, then run: python3 partials/stamp.py"""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PARTS = (("header", r'<header class="bar">.*?</header>'), ("footer", r'<footer class="site">.*?</footer>'),
         ("demo-form", r'<form class="form demo-form" hidden>.*?</form>\s*<p class="demo-plain">.*?</p>'))


def pages():
    return [p for p in ROOT.glob("*/index.html") if p.parent.name != "dist"] + [ROOT / "index.html", ROOT / "404.html"]


def stamped(page, text):
    here = "/" if page.parent == ROOT and page.name == "index.html" else f"/{page.parent.name}/" if page.name == "index.html" else None
    for name, pattern in PARTS:
        part = (HERE / f"{name}.html").read_text().strip()
        if here and name != "demo-form":
            part = re.sub(rf'(<a (?:class="(?!btn)[^"]*" )?href="{re.escape(here)}"(?: aria-label="[^"]*")?)>', r'\1 aria-current="page">', part)
        text = re.sub(pattern, lambda _: part, text, flags=re.S)
    return text


if __name__ == "__main__":
    for page in pages():
        text = page.read_text()
        if (new := stamped(page, text)) != text:
            page.write_text(new)
            print("updated", page.relative_to(ROOT))

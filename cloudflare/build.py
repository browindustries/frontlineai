"""Package public web files only. Keep tooling and the GitHub Pages CNAME out."""
from pathlib import Path
import shutil
from urllib.parse import urlsplit
from xml.etree import ElementTree

root = Path(__file__).resolve().parent.parent
out = root / "dist"
domain = (root / "CNAME").read_text().strip()


def copy(source, target):
    dest = out / target
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / source, dest)


if out.exists():
    shutil.rmtree(out)
sitemap = ElementTree.parse(root / "sitemap.xml")
ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
for loc in sitemap.findall("s:url/s:loc", ns):
    url = urlsplit(loc.text)
    if url.hostname != domain or ".." in url.path.split("/") or not url.path.endswith("/"):
        raise ValueError(f"Unexpected sitemap URL: {loc.text}")
    page = Path(url.path.lstrip("/")) / "index.html"
    copy(page, page)
for name in ("account.html", "audit.html", "admin.html", "admin.css", "admin.js", "join.html", ".well-known/apple-app-site-association", "404.html", "style.css", "consent.js", "contact.js", "studio.js", "demo.js", "robots.txt", "indexnow.txt", "sitemap.xml", "llms.txt"):
    copy(name, name)
for pattern in ("img/*.webp", "img/*.jpg", "img/*.png", "img/*.svg", "fonts/*.woff2", "fonts/*-OFL.txt"):
    for source in root.glob(pattern):
        copy(source, source.relative_to(root))
for name in ("_headers", "_redirects"):
    copy(Path("cloudflare") / name, name)

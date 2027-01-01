"""Check the public site as a crawler that does not run JavaScript."""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = (ROOT / "CNAME").read_text().strip()
BASE = f"https://{DOMAIN}/"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9",
      "i": "http://www.google.com/schemas/sitemap-image/1.1"}


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.ids = set()
        self.urls = set()
        self.images = set()
        self.meta = {}
        self.canonical = None
        self.headings = 0
        self.title = ""
        self.in_title = self.in_json = False
        self.data = []
        self.feed(file.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        for attr in ("href", "src"):
            if attr in a:
                self.urls.add(a[attr])
        if tag == "img":
            assert "alt" in a, a["src"]
            if "noindex" not in self.meta.get("robots", ""):
                assert a.get("width") and a.get("height"), a["src"]
            self.images.add(a["src"])
            for candidate in a.get("srcset", "").split(","):
                if candidate.strip():
                    self.urls.add(candidate.split()[0])
        elif tag == "meta":
            self.meta[a.get("property", a.get("name"))] = a.get("content", "")
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical = a["href"]
        elif tag == "h1":
            self.headings += 1
        elif tag == "title":
            self.in_title = True
        elif tag == "script" and a.get("type") == "application/ld+json":
            self.in_json = True

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag == "script":
            self.in_json = False

    def handle_data(self, text):
        if self.in_title:
            self.title += text
        if self.in_json:
            data = json.loads(text)
            assert data["@context"] == "https://schema.org"
            self.data.extend(data.get("@graph", [data]))


def check():
    pages = {urljoin(BASE, p.parent.relative_to(ROOT).as_posix() + "/"): Page(p)
             for p in ROOT.rglob("index.html")
             if p.relative_to(ROOT).parts[0] not in {"dist", "node_modules", ".wrangler"}}
    sys.path.insert(0, str(ROOT / "partials"))
    import stamp
    for file in stamp.pages():
        assert stamp.stamped(file, file.read_text()) == file.read_text(), f"{file}: run python3 partials/stamp.py"
    sitemap = ElementTree.parse(ROOT / "sitemap.xml")
    entries = sitemap.findall("s:url", NS)
    listed = [entry.findtext("s:loc", namespaces=NS) for entry in entries]
    assert len(listed) == len(set(listed)) and set(listed) == set(pages), listed
    assert f"Sitemap: {BASE}sitemap.xml" in (ROOT / "robots.txt").read_text()
    assert set(re.findall(r"\]\((https://[^)]+)\)", (ROOT / "llms.txt").read_text())) == set(pages)
    for file in ("account.html", "audit.html", "admin.html", "join.html", "404.html"):
        assert "noindex" in Page(ROOT / file).meta["robots"], file

    for entry, url in zip(entries, listed):
        page = pages[url]
        assert page.headings == 1 and page.title and page.meta["description"], url
        assert page.canonical == page.meta["og:url"] == url, url
        assert page.title == page.meta["og:title"], url
        assert page.meta["description"] == page.meta["og:description"], url
        assert "noindex" not in page.meta.get("robots", ""), url
        if page.data:
            assert any(item.get("url") == url and item.get("name") == page.title
                       for item in page.data), url
        for loc in entry.findall("i:image/i:loc", NS):
            assert loc.text in {urljoin(url, src) for src in page.images}, loc.text
        for href in page.urls | {page.meta["og:image"]}:
            link = urlsplit(urljoin(url, href))
            if link.hostname != DOMAIN:
                continue
            target = link._replace(query="", fragment="").geturl()
            if target in pages:
                assert not link.fragment or link.fragment in pages[target].ids, (url, href)
            else:
                assert (ROOT / link.path.lstrip("/")).is_file(), (url, href)

    assert len({p.title for p in pages.values()}) == len(pages)
    assert len({p.meta["description"] for p in pages.values()}) == len(pages)
    assert set(pages) <= {urljoin(BASE, href) for href in pages[BASE].urls}
    print(f"OK: {len(pages)} public pages, metadata, sitemap, links and images")


if __name__ == "__main__":
    check()

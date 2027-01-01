"""Tell Bing and other IndexNow search engines which pages changed. Run after a deploy: python3 cloudflare/indexnow.py
The key in indexnow.txt is public on purpose: it only proves the site asked."""
import json
import re
from pathlib import Path
from urllib.request import Request, urlopen

root = Path(__file__).resolve().parent.parent
host, key = (root / "CNAME").read_text().strip(), (root / "indexnow.txt").read_text().strip()
pages = re.findall(r"<loc>(https://[^<]+/)</loc>", (root / "sitemap.xml").read_text())
body = json.dumps({"host": host, "key": key, "keyLocation": f"https://{host}/indexnow.txt", "urlList": pages}).encode()
with urlopen(Request("https://api.indexnow.org/indexnow", body, {"Content-Type": "application/json; charset=utf-8"}), timeout=20) as answer:
    print(answer.status, len(pages), "pages sent")

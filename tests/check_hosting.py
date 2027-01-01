"""Compare a deployed Cloudflare site to the local build. Never sign in or pay."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPSConnection, HTTPConnection
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = (ROOT / "CNAME").read_text().strip()
DIST = ROOT / "dist"


def fetch(url):
    target = urlsplit(url)
    connection = HTTPSConnection if target.scheme == "https" else HTTPConnection
    client = connection(target.netloc, timeout=20)
    try:
        client.request("GET", target.path + ("?" + target.query if target.query else ""))
        response = client.getresponse()
        return response.status, response.headers, response.read()
    finally:
        client.close()


BEACON = re.compile(rb'<script type="module" src="https://static\.cloudflareinsights\.com/[^>]*></script>\n?')


BOT_CHECK = re.compile(rb"<script>\(function\(\)\{function c\(\)\{var b=a\.contentDocument.*?</script>\n?", re.S)


def strip_beacon(body):
    """Cloudflare's analytics and bot check may inject their own scripts into HTML; they are not part of our build."""
    return BOT_CHECK.sub(b"", BEACON.sub(b"", body))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default=DOMAIN, help="Use a staging hostname to skip public redirects")
    host = parser.parse_args().host
    base = f"https://{host}"
    assert (DIST / "index.html").is_file(), "Run python3 cloudflare/build.py before checking hosting"
    urls = {"/" + str(file.relative_to(DIST)).removesuffix("index.html").replace("join.html", "join").replace("admin.html", "admin"): file
            for file in DIST.rglob("*") if file.is_file() and file.name not in
            {"_headers", "_redirects", "404.html"}}
    for query in ("?new", "?paid=1"):
        urls["/account.html" + query] = DIST / "account.html"

    def check(path):
        status, headers, body = fetch(base + path)
        assert status == 200 and headers.get("CF-Ray"), (path, status, "check Cloudflare routing")
        assert strip_beacon(body) == urls[path].read_bytes(), (path, "different content")
        if path.startswith(("/account.html", "/audit.html", "/join", "/admin")):
            assert "noindex" in headers.get("X-Robots-Tag", ""), path
            assert "no-store" in headers.get("Cache-Control", ""), path
            if path.startswith("/admin"):
                assert "script-src 'self'" in headers.get("Content-Security-Policy", ""), path
        elif host == DOMAIN:
            assert "noindex" not in headers.get("X-Robots-Tag", ""), path

    with ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(check, urls))
    status, _, body = fetch(base + "/frontline-check-missing-page")
    assert status == 404 and strip_beacon(body) == (DIST / "404.html").read_bytes(), status
    if host == DOMAIN:
        for origin in (f"http://{DOMAIN}", f"https://www.{DOMAIN}", f"http://www.{DOMAIN}"):
            for path in ("/", "/account.html?paid=1", "/pricing/?ref=dealer"):
                status, headers, _ = fetch(origin + path)
                assert status in (301, 308) and headers.get("Location") == base + path, (origin, path, status)
    print(f"OK: {host}, {len(urls)} public files and account URLs, custom 404")


if __name__ == "__main__":
    main()

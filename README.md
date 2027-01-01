# Frontline AI

[frontlinestudiousa.com](https://frontlinestudiousa.com/) is the dealership website for Frontline AI. It serves plain HTML, CSS, local fonts and WebP photos from the domain root. The website runs without a JavaScript framework. Cloudflare deploys a directory containing only public files.

## Dealer pages

- [How it works](how-it-works/index.html) follows a vehicle from VIN scan through upload to vAuto Provision.
- [Studio examples](car-photo-backgrounds/index.html) compares the same truck in all three backgrounds and shows original and edited SUV photos.
- [Photo checklist](dealership-photo-checklist/index.html) works on a phone or a single printed sheet. Only checkmarks are stored in the current browser tab.
- [Pricing](pricing/index.html) compares the monthly plans, including extra cars. Keep prices in sync with the homepage, the account page and the server.

## Owner's dashboard

`/admin` (`admin.html`, `admin.js`, `admin.css`) shows the owner every account, its team and recent activity. It is not linked from anywhere. The app's server decides who may see it (`docs/admin.md` in the app's repo); the page holds no data of its own. Cars are listed by name, never with photos.

- [Features](features/index.html), [small lots](used-car-lots/index.html) and the guides each answer one question dealers search for. Keep it to a few strong pages: no city pages, and no second page for the same question.
- [Free demo](demo/index.html) and the home page share one form. It posts to `/v1/demo/request` on the app's server, which saves the request and emails the owner.

The header, footer and demo form live in `partials/`. Change them there and run `python3 partials/stamp.py`. Numbers from other companies carry a link and a year. Don't claim to be the cheapest or the only one.

## Check changes

Run `python3 tests/check_site.py` from the repo root. It checks the sitemap, local links, fragment targets, page metadata and images without running JavaScript. If you add a public page, link to it in the navigation and update both `sitemap.xml` and `llms.txt`. The account and error pages stay out of the sitemap and use `noindex`.

Before publishing, check the gallery controls, phone navigation and checklist print layout. Each login after the first adds $30 (`SEAT` on the server, `seatPrice` on the pricing page). With one login: at 8 cars Basic costs $79. At 24 cars it costs $239. At 25 cars Basic and Pro both cost $249 and the calculator shows Pro. At 120 cars Pro and Max both cost $599. At 180 cars Max costs $616.50. Avoid making a real purchase while testing.

The public pages include all essential copy and links in the HTML. Keep the original vehicle photos and studio edits clearly labeled. Only use photos cleared for public display.


## Cloudflare hosting

The main Worker serves static assets on `frontlinestudiousa.com`. A separate redirect Worker sends `www` and plain HTTP requests to the same path and query on the HTTPS site. The app server and Stripe integration stay on their existing services.

The root Wrangler configuration runs `python3 cloudflare/build.py` to copy pages listed in the sitemap, account and error pages, public assets and Cloudflare rules into `dist/`. Keep `/account.html?new` and `/account.html?paid=1` working. The internal rewrite lets both URLs open without dropping the query string or redirecting the user.

Check the deployment locally with Python 3.9+ and Wrangler 4.

```sh
python3 tests/check_site.py
npx wrangler@4.176.0 deploy --dry-run
npx wrangler@4.176.0 deploy --config cloudflare/redirect.toml --dry-run
```

With owner approval, deploy the main Worker with `npx wrangler@4.176.0 deploy`. Deploy the second Worker with `npx wrangler@4.176.0 deploy --config cloudflare/redirect.toml` when setting up the domains or changing redirect behavior. These commands update the zone routes (`frontlinestudiousa.com/*` and `www`/HTTP redirects) as well as the code. The apex and `www` DNS records stay proxied (orange cloud) in Cloudflare, because Cloudflare refuses Custom Domains while the old GitHub Pages records exist. Use the Cloudflare account that owns the zone.

Run `python3 tests/check_hosting.py` after deployment, then `python3 cloudflare/indexnow.py` so Bing hears about changed pages. It checks files, account URLs, the custom 404 and redirects without signing in. For a staging deployment, pass `--host` followed by its hostname.

Keep the GitHub Pages configuration available during cutover. For an asset regression, roll back to the prior version in Cloudflare. To revert hosting entirely, remove the Worker routes, turn the proxy off, and restore the recorded GitHub Pages DNS records while the Pages site and certificate are still available.

## Cookies and analytics

`consent.js` loads Google Analytics only after a visitor accepts. The GA4 Measurement ID is `ID` at the top of the file. The account page does not load it.

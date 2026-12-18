# Frontline AI

[frontlinestudiousa.com](https://frontlinestudiousa.com/) is the dealership website for Frontline AI. It serves plain HTML, CSS, local fonts and WebP photos from the domain root. No build step is required.

## Dealer pages

- [How it works](how-it-works/index.html) follows a vehicle from VIN scan through upload to vAuto Provision.
- [Studio examples](car-photo-backgrounds/index.html) compares the same truck in all three backgrounds and shows original and edited SUV photos.
- [Photo checklist](dealership-photo-checklist/index.html) works on a phone or a single printed sheet. Only checkmarks are stored in the current browser tab.
- [Pricing](pricing/index.html) compares the monthly plans, including extra cars. Keep prices in sync with the homepage, the account page and the server.

## Check changes

Run `python3 tests/check_site.py` from the repo root. It checks the sitemap, local links, fragment targets, page metadata and images without running JavaScript. If you add a public page, link to it in the navigation and update both `sitemap.xml` and `llms.txt`. The account and error pages stay out of the sitemap and use `noindex`.

Before publishing, check the gallery controls, phone navigation and checklist print layout. At 120 cars both plans cost $599. At 180 cars Max costs $616.50. Avoid making a real purchase while testing.

The public pages include all essential copy and links in the HTML. Keep the original vehicle photos and AI edits clearly labeled. Only use photos cleared for public display.

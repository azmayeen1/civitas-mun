# GISMUN 2026

Website for GISMUN 2026, the second Model United Nations conference hosted by Glenrich International School in Shatakul.

## Pages

- Home
- About GISMUN
- Committees
- Conference information
- Delegate FAQ
- Application information

The site links to the official [GISMUN 2026 application form](https://docs.google.com/forms/d/e/1FAIpQLSdjZAJ1Atesb4ifEY-903GmnD1aWiOqV5-BR5kBVNXierEv7w/viewform).
Dates, schedule, eligibility, and committee assignments should be updated when confirmed by the organizers.

The GISMUN emblem is a local SVG interpretation of the supplied logo reference; the interface icon sprite and conference illustrations are also local SVG assets in `assets/`. The navy, electric-blue, and neon-orange theme uses SVG icons instead of emoji glyphs. Scroll reveals and decorative motion respect the visitor's reduced-motion preference.

## Conference content

Edit the `GISMUN_CONFIG` object at the top of `script.js` to update dates, venue, fees, deadline, dress code, committee topics, Secretariat profiles, first-conference stats and photos, sponsor logos, resource files, and social links. Replace each bracketed placeholder with confirmed information. Set `event.dateTime` to an ISO date/time with timezone (for example `2026-12-01T09:00:00+06:00`) to enable the live countdown. Add resource PDFs under `assets/resources/` and sponsor logos under `assets/sponsors/`.

Open Graph and Twitter cards on each page use the 1200 × 630 PNG at `assets/gismun-social-preview.png`; update it if the conference branding changes.

## Preview locally

Run `python3 -m http.server 8000` from this directory and open `http://localhost:8000`.

## Deployment

GitHub Actions deploys the static site to GitHub Pages when changes are pushed to `main`.
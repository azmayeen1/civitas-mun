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

## Preview locally

Run `python3 -m http.server 8000` from this directory and open `http://localhost:8000`.

## Deployment

GitHub Actions deploys the static site to GitHub Pages when changes are pushed to `main`.
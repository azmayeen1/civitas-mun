# GISMUN 2026

Website for GISMUN 2026, Glenrich International School's second Model United Nations conference.

## Pages

- Home
- About GISMUN
- Committees
- Conference information
- Delegate FAQ
- Application information

The static staff dashboard preview is at `admin.html`. It is a public, display-only preview with no login verification, connected data, or sample delegate records; do not use it to manage real student information.

The site links to the official [GISMUN 2026 application form](https://docs.google.com/forms/d/e/1FAIpQLSdjZAJ1Atesb4ifEY-903GmnD1aWiOqV5-BR5kBVNXierEv7w/viewform).
The conference takes place on 10, 11 and 12 December 2026 at Glenrich International School. The external Google Form remains the official application route.
The official contact email is `gismunofficial26@gmail.com`.

The site uses a paper-passport visual theme with navy, neon blue and orange, plus local SVG illustrations and icons. Google Fonts load DM Sans for body text and Playfair Display for headlines. The committee cards reveal their topic on hover or focus, and the apply button has a small stamp interaction; reduced-motion preferences are respected.

## Conference content

Edit the `GISMUN_CONFIG` object at the top of `script.js` to update the event facts, committee mandate summaries and agendas, Secretariat profiles, first-conference stats and photos, sponsor logos, resource files, and social links. Replace bracketed placeholders only with confirmed information. The countdown targets the start of 10 December 2026 in the visitor's local time; update `event.dateTime` if an official start time and timezone are confirmed. Add resource PDFs under `assets/resources/` and sponsor logos under `assets/sponsors/`.
The agenda topics supplied so far are listed in the committee configuration. Mandate summaries and the crisis committee agenda lists remain explicit placeholders until confirmed.

Open Graph and Twitter cards on each page use the 1200 × 630 PNG at `assets/gismun-social-preview.png`; update it if the conference branding changes.

## Preview locally

Run `python3 -m http.server 8000` from this directory and open `http://localhost:8000`.

## Deployment

GitHub Actions deploys the static site to GitHub Pages when changes are pushed to `main`.
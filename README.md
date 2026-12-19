# DENCOT Designing Studio website

Marketing website for DENCOT Designing Studio, a creative and brand growth partner based in Fort, Mumbai. Built with React and Vite.

- WhatsApp: 9867417887
- Email: dencotdesigningstudio@gmail.com

## Tech stack

| Area | Tool |
| --- | --- |
| Framework | React 19 |
| Build tool | Vite 8 |
| Scroll animation | GSAP + ScrollTrigger |
| Smooth scrolling | Lenis |
| 3D work spiral | three.js |
| Enquiry form | Web3Forms |
| Linting | Oxlint |

## Getting started

You need Node.js (a recent LTS version) and npm. Python 3 is only needed to rebuild the work catalogue.

```bash
npm install
cp .env.example .env     # then add your Web3Forms key (see below)
npm run dev
```

The dev server runs at http://localhost:5173.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_WEB3FORMS_ACCESS_KEY` | Access key for the enquiry and contact forms. Get a free key at https://web3forms.com using dencotdesigningstudio@gmail.com. |

Without the key the forms cannot send messages. After changing `.env`, restart the dev server.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Production build, then pre-renders the page text into `dist/index.html` for SEO |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run Oxlint |
| `npm run catalogues` | Rebuild only new or changed work items |
| `npm run catalogues:force` | Rebuild every work item |

## Project structure

```
index.html                 Page shell, fonts, title and description
public/                    Static files: images, catalogue PDFs, robots.txt, sitemap.xml
content/
  catalogues/              Source folders for the Work section (PDFs and reels)
  reels.json               Optional list of Instagram reels
scripts/
  build-catalogues.py      Builds work items from content/ into the site
  prerender.mjs            Puts the rendered page text into dist/index.html
src/
  main.jsx                 Client entry (hydrates the pre-rendered page)
  entry-server.jsx         Server entry used by the pre-render step
  App.jsx                  Page layout and section order
  components/              One file per section (Hero, Built, Services, Work, Why, ...)
  data/                    Site copy (content.js) and catalogue data
  hooks/                   Lenis smooth scroll, reveal animations
  lib/                     Form sending, scroll refresh helper, vortex scene
  index.css                Global styles
```

Page sections, in order: Hero, Built, Trusted, Intro, Services, Work, Testimonials, Why DENCOT, Contact, Footer.

## Editing content

- **Text, services, testimonials, contact details:** `src/data/content.js`.
- **Layout and animations:** the matching file in `src/components/` and `src/index.css`.
- **Colours and spacing:** CSS variables at the top of `src/index.css`.

## Adding work (catalogues and reels)

The Work section is a 3D spiral built from the folders in `content/catalogues/`. Items are ordered by folder name (`01-`, `02-`, `03-`, and so on).

1. Add a folder such as `content/catalogues/08-new-brand/` with a `catalogue.pdf`, or a `meta.json` for an Instagram reel.
2. Run `npm run catalogues`.
3. The script generates the page images and `src/data/catalogue.generated.js`. Do not edit that file by hand.

Full details and `meta.json` examples are in [`content/catalogues/README.md`](content/catalogues/README.md).

## How the build works

`npm run build` does three things:

1. Builds the client bundle into `dist/`.
2. Builds a server bundle from `src/entry-server.jsx`.
3. Runs `scripts/prerender.mjs`, which renders the page to HTML and writes it into `dist/index.html`, then removes the server bundle.

Search engines and link previews therefore see the full page text. In the browser, React hydrates that HTML, so the look and behaviour are the same as in development.

## Deploying

Upload or serve the contents of `dist/` on any static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages or your own server). Set `VITE_WEB3FORMS_ACCESS_KEY` in the host's environment before building, because Vite reads it at build time.

Before going live, check that the domain in `public/robots.txt` and `public/sitemap.xml` matches your real domain. Both currently use `https://dencot.studio/`.

## Notes

- The site is built for phones, tablets and desktops. Scroll effects are tuned for touch devices, and `prefers-reduced-motion` is respected.
- Chromium-based browsers get a refraction effect behind the navbar. Other browsers get a plain frosted blur.
- On touch devices the faint grain texture overlay is hidden for smoother scrolling.

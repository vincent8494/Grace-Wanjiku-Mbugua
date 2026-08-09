# Grace Wanjiku Mbugua — Portfolio

Personal portfolio site for Grace Wanjiku Mbugua, a Bachelor of Commerce in Finance
graduate specialising in financial analysis, accounting support, banking operations
and customer service.

## Stack

Plain static site — no build step, no dependencies. HTML, CSS and vanilla JavaScript.

```
index.html
assets/
  css/style.css     — design system, layout, responsive rules
  js/main.js        — reveals, typewriter, counters, menu, form
  grace.png         — portrait (background removed)
  logo.png          — circular mark, also the favicon source
  favicon.ico, favicon-16.png, favicon-32.png, apple-touch-icon.png
  docs/             — downloadable CV
```

## Local preview

Any static server works:

```bash
python3 -m http.server 5500
# → http://localhost:5500
```

## Deploying on Vercel

Import the repository in Vercel and deploy with:

- **Framework preset:** Other
- **Build command:** *(leave empty)*
- **Output directory:** `.` *(repository root)*

Vercel serves `index.html` directly; no configuration file is required.

## Notes

- Fully responsive from 320px phones to ultrawide displays, with a fluid type scale.
- Respects `prefers-reduced-motion`; all animation is disabled for visitors who ask for it.
- Text contrast meets WCAG AAA against the dark background.
- The contact form opens the visitor's own mail client via `mailto:` — there is no backend.

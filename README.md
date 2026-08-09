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

## Contact form

`api/contact.js` is a Vercel serverless function that delivers form submissions
by email through [Resend](https://resend.com). The API key lives only in
environment variables — it is never shipped to the browser.

Set these in **Vercel → Settings → Environment Variables**:

| Variable | Required | Notes |
| --- | --- | --- |
| `RESEND_API_KEY` | yes | From the Resend dashboard |
| `CONTACT_TO` | no | Inbox for enquiries. Defaults to `mbuguagrace433@gmail.com` |
| `CONTACT_FROM` | no | Defaults to `Portfolio <onboarding@resend.dev>` |

> **On `CONTACT_FROM`:** Resend's shared `onboarding@resend.dev` sender works
> without verifying a domain, but it will **only deliver to the email address
> registered on the Resend account**. To accept mail at any address — or to send
> from your own domain — verify a domain in Resend and set `CONTACT_FROM` to an
> address on it.

Replies go straight to the sender: the function sets `reply_to` to whatever
address the visitor typed.

Spam handling is a hidden honeypot field plus server-side length and format
limits. The route only accepts `POST`.

For local testing, `npm i -g vercel && vercel dev` runs the function with a
`.env.local` file. A plain static server has no `/api` route, so the form will
report that it only sends on the live site.

## Notes

- Fully responsive from 320px phones to ultrawide displays, with a fluid type scale.
- Respects `prefers-reduced-motion`; all animation is disabled for visitors who ask for it.
- Text contrast meets WCAG AAA against the dark background.
- The contact form opens the visitor's own mail client via `mailto:` — there is no backend.

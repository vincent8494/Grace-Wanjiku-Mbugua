# Grace Wanjiku Mbugua — Portfolio

Personal portfolio site for Grace Wanjiku Mbugua, a Bachelor of Commerce in Finance
graduate specialising in financial analysis, accounting support, banking operations
and customer service.

## Stack

Plain static site — no build step, no dependencies. HTML, CSS and vanilla JavaScript.

```
index.html
vercel.json         — security headers (CSP, clickjacking, nosniff, …)
api/contact.js      — contact form email function (see below)
assets/
  css/style.css     — design system, light + dark themes, responsive rules
  js/theme-init.js  — applies the saved / system theme before first paint
  js/main.js        — reveals, typewriter, counters, menu, theme toggle, form
  grace.webp        — hero portrait (background removed)
  logo.png          — circular mark with the same portrait, also the favicon source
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

Vercel serves `index.html` directly. `vercel.json` only adds security headers:
a strict Content-Security-Policy (no inline script, fonts from Google only),
`X-Frame-Options: DENY`, `nosniff`, a referrer policy and a permissions policy.
If you add an inline `<script>` or load something from a new domain, update the
policy there or the browser will block it.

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

Spam and abuse handling:

- The route only accepts `POST`, and only from the site's own pages (the
  `Origin` must match the host), so other websites cannot submit to it.
- At most 5 submissions per IP per 10 minutes (best-effort, per warm instance);
  further attempts get `429`.
- A hidden honeypot field silently drops bots.
- Fields are length-capped, control characters are stripped (no mail-header
  injection) and everything is HTML-escaped in the email body.

For local testing, `npm i -g vercel && vercel dev` runs the function with a
`.env.local` file. A plain static server has no `/api` route, so the form will
report that it only sends on the live site.

## Notes

- Fully responsive from 320px phones to ultrawide displays, with a fluid type scale.
- Phones keep the desktop's side-by-side compositions (portrait beside the greeting,
  paired cards, diploma beside its timeline) rather than one long column. Below 981px
  the links and the CV button sit behind a three-line menu button, which opens a
  small dropdown panel under the header rather than a full-height drawer.
- Light and dark themes: follows the visitor's system setting by default; the
  small sun/moon button in the nav overrides it and the choice is remembered.
- Respects `prefers-reduced-motion`; all animation is disabled for visitors who ask for it.
- Body text contrast meets WCAG AA or better in both themes.

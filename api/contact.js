/**
 * POST /api/contact — delivers the portfolio contact form via Resend.
 *
 * Runs as a Vercel serverless function so the API key stays on the server;
 * it is never shipped to the browser. Configure in the Vercel dashboard:
 *
 *   RESEND_API_KEY  (required)  your Resend key
 *   CONTACT_TO      (optional)  inbox that receives enquiries
 *   CONTACT_FROM    (optional)  verified sender, see note below
 *
 * CONTACT_FROM defaults to Resend's shared onboarding address, which sends
 * without domain verification but ONLY delivers to the address registered on
 * the Resend account. Verify a domain in Resend to send from your own.
 *
 * No npm dependencies: uses the Resend REST API through global fetch.
 */

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const TO = process.env.CONTACT_TO || 'mbuguagrace433@gmail.com';
const FROM = process.env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Abuse guard: at most MAX_PER_WINDOW submissions per IP per window.
// Serverless instances are short-lived and not shared, so this is a
// best-effort cap on bursts from one address on a warm instance rather than a
// global limit, but it stops a script hammering the form and burning the
// Resend quota.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map();

function clientIp(req) {
  // Vercel overwrites x-forwarded-for with the real client address.
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || 'unknown';
}

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(function (t) { return now - t < WINDOW_MS; });
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    hits.forEach(function (times, key) {
      if (!times.some(function (t) { return now - t < WINDOW_MS; })) hits.delete(key);
    });
  }
  return recent.length > MAX_PER_WINDOW;
}

// Only accept posts made from this site's own pages. Browsers always send
// Origin on a fetch POST, so another website cannot submit on a visitor's
// behalf. Comparing against the request's own host keeps preview deployments
// and any future custom domain working without a hard-coded list.
function sameOrigin(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const source = req.headers.origin || req.headers.referer;
  if (!host || !source) return false;
  try { return new URL(source).host === host; } catch (e) { return false; }
}

function clean(value, max) {
  if (typeof value !== 'string') return '';
  // Strip control characters (CR/LF included) so they cannot be used to
  // inject extra mail headers through the name or subject fields.
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  if (!sameOrigin(req)) {
    return res.status(403).json({ error: 'Please use the contact form on the website.' });
  }

  if (rateLimited(clientIp(req))) {
    res.setHeader('Retry-After', String(WINDOW_MS / 1000));
    return res.status(429).json({
      error: 'Too many messages in a short time. Please wait a few minutes, or email mbuguagrace433@gmail.com directly.'
    });
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error('RESEND_API_KEY is not set');
    return res.status(500).json({ error: 'Email is not configured on the server yet.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  body = body || {};

  // Honeypot: real people never see this field, bots fill it. Accept and drop.
  if (clean(body.company, 100)) return res.status(200).json({ ok: true });

  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const subject = clean(body.subject, 200);
  const message = clean(body.message, 5000);

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Please fill in your name, email and message.' });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'That email address does not look right.' });
  }

  // The visitor's own subject becomes the email subject, so the inbox list
  // reads the way they wrote it.
  const heading = subject || 'Portfolio enquiry from ' + name;

  // Label above value, blank line between blocks.
  const fields = [['Name', name], ['Email', email]];
  if (subject) fields.push(['Subject', subject]);
  fields.push(['Message', message]);

  const text = fields
    .map(function (f) { return f[0] + ':\n' + f[1]; })
    .join('\n\n');

  const html =
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#202124">' +
    fields
      .map(function (f) {
        const label = f[0];
        const value =
          label === 'Email'
            ? '<a href="mailto:' + escapeHtml(f[1]) + '" style="color:#1a73e8">' + escapeHtml(f[1]) + '</a>'
            : escapeHtml(f[1]);
        return (
          '<p style="margin:0 0 4px">' + label + ':</p>' +
          '<p style="margin:0 0 22px;white-space:pre-wrap">' + value + '</p>'
        );
      })
      .join('') +
    '</div>';

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: email, // replying in the inbox goes straight to the sender
        subject: heading,
        text: text,
        html: html
      })
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error('Resend responded ' + response.status + ': ' + detail);
      return res.status(502).json({
        error: 'Could not send your message right now. Please email mbuguagrace433@gmail.com directly.'
      });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Contact form failed', err);
    return res.status(502).json({
      error: 'Could not send your message right now. Please email mbuguagrace433@gmail.com directly.'
    });
  }
};

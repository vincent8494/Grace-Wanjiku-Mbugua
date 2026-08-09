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

  const heading = subject
    ? 'Portfolio enquiry: ' + subject
    : 'Portfolio enquiry from ' + name;

  const text =
    message +
    '\n\n—\nFrom: ' + name +
    '\nEmail: ' + email +
    (subject ? '\nSubject: ' + subject : '') +
    '\nSent from your portfolio contact form.';

  const html =
    '<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.6;color:#1a1a1a">' +
    '<h2 style="margin:0 0 4px;font-size:18px">' + escapeHtml(heading) + '</h2>' +
    '<p style="margin:0 0 16px;color:#666;font-size:13px">Sent from your portfolio contact form</p>' +
    '<p style="white-space:pre-wrap;margin:0 0 20px">' + escapeHtml(message) + '</p>' +
    '<hr style="border:0;border-top:1px solid #e5e5e5;margin:20px 0">' +
    '<p style="margin:0;font-size:14px"><strong>' + escapeHtml(name) + '</strong><br>' +
    '<a href="mailto:' + escapeHtml(email) + '">' + escapeHtml(email) + '</a></p>' +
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

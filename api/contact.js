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

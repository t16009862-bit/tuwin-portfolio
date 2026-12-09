import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { del, head, put } from '@vercel/blob';
import { Resend } from 'resend';

const SITE = 'https://tuwinh.com';

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

function config() {
  const { RESEND_API_KEY, NEWSLETTER_SENDER, NEWSLETTER_SEGMENT_ID, NEWSLETTER_TOKEN_SECRET,
    NEWSLETTER_PUBLISH_SECRET } = process.env;
  if (!RESEND_API_KEY || !NEWSLETTER_SENDER || !NEWSLETTER_SEGMENT_ID ||
      !NEWSLETTER_TOKEN_SECRET || !NEWSLETTER_PUBLISH_SECRET || !process.env.BLOB_READ_WRITE_TOKEN) return null;
  return {
    resend: new Resend(RESEND_API_KEY), sender: NEWSLETTER_SENDER,
    segmentId: NEWSLETTER_SEGMENT_ID, publishSecret: NEWSLETTER_PUBLISH_SECRET,
    tokenKey: createHash('sha256').update(NEWSLETTER_TOKEN_SECRET).digest(),
  };
}

function confirmationToken(email: string, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const payload = JSON.stringify({ email, expires: Date.now() + 86400000 });
  const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}

function confirmedEmail(token: string, key: Buffer) {
  if (token.length > 1024) return null;
  try {
    const bytes = Buffer.from(token, 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    const plaintext = Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]);
    const payload = JSON.parse(plaintext.toString('utf8'));
    return payload.expires > Date.now() && typeof payload.email === 'string' ? payload.email : null;
  } catch {
    return null;
  }
}

function page(message: string, form = '', status = 200) {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tuwin Herath News</title><body><main><h1>Tuwin Herath News</h1><p>${message}</p>${form}<p><a href="/media">Back to Media</a></p></main></body></html>`, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  });
}

export async function GET(request: Request) {
  const settings = config();
  const token = new URL(request.url).searchParams.get('confirm');
  if (!token) return Response.json({ enabled: Boolean(settings) }, {
    headers: { 'Cache-Control': 'no-store' },
  });
  if (!settings || !confirmedEmail(token, settings.tokenKey)) {
    return page('This link has expired or is invalid. Please sign up again.', '', 400);
  }
  // Email security scanners may follow the link. Only the button confirms consent.
  return page('Confirm that you want to receive news, press releases and sponsor announcements.',
    `<form method="post" action="/api/newsletter"><input type="hidden" name="token" value="${escapeHtml(token)}"><button>Confirm subscription</button></form>`);
}

export async function POST(request: Request) {
  const settings = config();
  if (!settings) return Response.json({ error: 'Subscriptions are temporarily unavailable.' }, { status: 503 });

  if (request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) {
    const form = await request.formData().catch(() => null);
    const token = String(form?.get('token') ?? '');
    const email = confirmedEmail(token, settings.tokenKey);
    if (!email) return page('This link has expired or is invalid. Please sign up again.', '', 400);

    const receipt = `newsletter/confirmations/${createHash('sha256').update(token).digest('hex')}.json`;
    try {
      await put(receipt, '{}', { access: 'private', addRandomSuffix: false, allowOverwrite: false });
    } catch {
      if (await head(receipt).catch(() => null)) return page('This confirmation link has already been used.');
      return page('We could not confirm your subscription. Please try again.', '', 503);
    }

    const { error } = await settings.resend.contacts.create({
      email, unsubscribed: false, segments: [{ id: settings.segmentId }],
    });
    if (error) {
      await del(receipt).catch(() => {});
      return page('We could not confirm your subscription. Please try again.', '', 502);
    }
    return page('You’re subscribed. Every update includes a link to unsubscribe.');
  }

  const body = await request.json().catch(() => null);
  if (!body) return Response.json({ error: 'Invalid request.' }, { status: 400 });

  if (body.action === 'publish') {
    const supplied = createHash('sha256').update(request.headers.get('authorization') ?? '').digest();
    const expected = createHash('sha256').update(`Bearer ${settings.publishSecret}`).digest();
    if (!timingSafeEqual(supplied, expected)) return new Response(null, { status: 401 });
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : '';
    const excerpt = typeof body.description === 'string' ? body.description.trim().slice(0, 420) : '';
    const slug = typeof body.slug === 'string' && /^[a-z0-9-]+$/.test(body.slug) ? body.slug : '';
    const articleUrl = slug ? `${SITE}/media/newspaper/${slug}` : `${SITE}/media`;
    if (!title) return Response.json({ error: 'Missing headline.' }, { status: 400 });
    const { data, error } = await settings.resend.broadcasts.create({
      from: settings.sender, segmentId: settings.segmentId, subject: title, send: true,
      html: `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(excerpt)}</p><p><a href="${articleUrl}">Read the full story</a></p><p><a href="{{{RESEND_UNSUBSCRIBE_URL}}}">Unsubscribe</a></p>`,
    });
    if (error) return Response.json({ error: 'Email provider did not accept the broadcast.' }, { status: 502 });
    return Response.json({ id: data?.id });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  if (body.website) return Response.json({ ok: true });
  const url = `${SITE}/api/newsletter?confirm=${confirmationToken(email, settings.tokenKey)}`;
  const key = createHash('sha256').update(email + Math.floor(Date.now() / 900000)).digest('hex');
  const { error } = await settings.resend.emails.send({
    from: settings.sender, to: email, subject: 'Confirm your Tuwin Herath news subscription',
    text: `Confirm your subscription: ${url}\n\nIf you did not request this, you can ignore this email.`,
  }, { idempotencyKey: `newsletter-confirm/${key}` });
  if (error && error.name !== 'invalid_idempotent_request' && error.name !== 'concurrent_idempotent_requests') {
    return Response.json({ error: 'We could not send the confirmation. Please try again.' }, { status: 502 });
  }
  return Response.json({ ok: true });
}

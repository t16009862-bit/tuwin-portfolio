import { head, put } from '@vercel/blob';
import { createHmac } from 'node:crypto';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ ready: Boolean(process.env.BLOB_READ_WRITE_TOKEN), delivery: 'private-inbox' });
}

export async function POST(request: Request) {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return Response.json({ error: 'The inquiry inbox is unavailable.' }, { status: 503 });

  const raw = await request.text();
  if (Buffer.byteLength(raw) > 24_000) return Response.json({ error: 'Inquiry is too long.' }, { status: 413 });
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'Invalid inquiry.' }, { status: 400 });
  }
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !message || message.length > 5000) {
    return Response.json({ error: 'Enter your name, a valid email address and a message up to 5,000 characters.' }, { status: 400 });
  }
  if (body.website) return Response.json({ error: 'Inquiry could not be accepted.' }, { status: 400 });

  const now = new Date();
  const source = body.source === 'sponsorship' ? 'sponsorship' : 'contact';
  const receipt = createHmac('sha256', token)
    .update(JSON.stringify([name, email, message, source, Math.floor(now.getTime() / 60000)]))
    .digest('hex').slice(0, 32);
  const pathname = `inquiries/${now.toISOString().slice(0, 10)}/${receipt}.json`;
  try {
    await put(pathname, JSON.stringify({ name, email, message, source, receivedAt: now.toISOString() }), {
      access: 'private', addRandomSuffix: false, allowOverwrite: false, contentType: 'application/json',
    });
  } catch {
    if (!await head(pathname).catch(() => null)) {
      return Response.json({ error: 'The inquiry could not be saved.' }, { status: 503 });
    }
  }
  return Response.json({ success: true, delivery: 'private-inbox' }, { status: 201 });
}

import { head, put } from '@vercel/blob';
import { createHmac } from 'node:crypto';
import nodemailer from 'nodemailer';

const INBOX = 'tuwinosanda@gmail.com';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ ready: Boolean(process.env.BLOB_READ_WRITE_TOKEN), delivery: process.env.GMAIL_APP_PASSWORD ? 'gmail' : 'private-inbox' });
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
  let isNew = true;
  try {
    await put(pathname, JSON.stringify({ name, email, message, source, receivedAt: now.toISOString() }), {
      access: 'private', addRandomSuffix: false, allowOverwrite: false, contentType: 'application/json',
    });
  } catch {
    if (!await head(pathname).catch(() => null)) {
      return Response.json({ error: 'The inquiry could not be saved.' }, { status: 503 });
    }
    isNew = false;
  }

  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  if (isNew && appPassword) {
    try {
      const smtp = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: { user: INBOX, pass: appPassword },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 8000,
      });
      await smtp.sendMail({
        from: { name: 'Tuwin Herath Website', address: INBOX },
        to: INBOX,
        replyTo: email,
        subject: source === 'sponsorship' ? 'New sponsorship inquiry' : 'New website inquiry',
        text: `Name: ${name}\nEmail: ${email}\nReceived: ${now.toISOString()}\n\n${message}`,
      });
      return Response.json({ success: true, delivery: 'gmail' }, { status: 201 });
    } catch {
      console.error('Inquiry saved but Gmail delivery failed', { receipt });
    }
  }
  return Response.json({ success: true, delivery: 'private-inbox' }, { status: 201 });
}

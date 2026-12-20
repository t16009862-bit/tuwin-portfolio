import { head, put } from '@vercel/blob';
import { createHmac } from 'node:crypto';
import nodemailer from 'nodemailer';
import { getPackages, localDate, money, coachingLimitText, validCourtVenue, venueLabel, venueDailyFee, venuePackageFee } from '@/lib/coaching';
import { getCoachingSettings } from '@/lib/coaching-server';
import { approvalSignature } from '@/lib/coaching-approval';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const INBOX = 'tuwinosanda@gmail.com';
const tidy = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const plain = (value: string) => value.replace(/[\r\n\t]+/g, ' ');
function error(message: string, status = 400) { return Response.json({ error: message }, { status }); }

export async function GET() {
  try {
    const settings = await getCoachingSettings();
    return Response.json({ ready: Boolean(process.env.BLOB_READ_WRITE_TOKEN && process.env.GMAIL_APP_PASSWORD), settings }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return error('Coaching fees are temporarily unavailable.', 503); }
}

export async function POST(request: Request) {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  if (!token || !appPassword) return error('Booking requests are temporarily unavailable. Please email Tuwin directly.', 503);
  const raw = await request.text();
  if (Buffer.byteLength(raw) > 8000) return error('Request too long.', 413);
  let body;
  try { body = JSON.parse(raw); } catch { return error('Invalid request.'); }
  if (!body || typeof body !== 'object' || body.website) return error('Request could not be accepted.');
  const name = plain(tidy(body.name)), email = tidy(body.email).toLowerCase(), phone = plain(tidy(body.phone)), otherCourt = plain(tidy(body.court));
  if(!validCourtVenue(body.venue))return error('Select your court location to review the current package price.',409);
  const venue=body.venue,court=venue==='other'?otherCourt:venueLabel(venue);
  if(!court)return error('Enter the name of your preferred court.');
  const date = tidy(body.date), time = tidy(body.time);
  if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length > 40 || court.length > 160 || body.terms !== true) {
    return error('Enter your name and a valid email, and accept the booking terms.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return error('Choose a valid date and time.');
  const start = new Date(date + 'T' + time + ':00+05:30');
  if (!Number.isFinite(start.getTime()) || localDate(start) !== date || start.getTime() <= Date.now()) return error('Choose a future date and time in Sri Lanka time.');
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  if (localDate(start) !== localDate(new Date(end.getTime() - 1))) return error('Choose a session that finishes on the same Sri Lankan calendar day.');
  let settings;
  try { settings = await getCoachingSettings(); } catch { return error('Could not verify current coaching rates. Try again shortly.', 503); }
  const pkg = getPackages(settings).find(p => p.key === body.package);
  if (!pkg) return error('Choose one of the listed coaching packages.');
  const isJunior = pkg.program !== 'adult';
  if (isJunior && body.guardianConsent !== true) return error('Junior requests must be made by a parent, guardian, or authorised adult.');
  const travelPerDay = venueDailyFee(settings,venue),total=venuePackageFee(settings,pkg,venue);
  if (body.fee !== pkg.fee || body.total !== total) return error('Rates were updated. Refresh the page and review the new fees before requesting.', 409);
  const now = new Date();
  const receipt = createHmac('sha256', token).update(JSON.stringify([email, pkg.key, date, time])).digest('hex').slice(0,32);
  const pathname = 'inquiries/' + date + '/' + receipt + '.json';
  const record = { source: 'coaching', receipt, name, email, phone, court, package: pkg.name, program: pkg.program, guardianRequest: isJunior, sessions: pkg.sessions, fee: pkg.fee, venue, travelPerDay, total, start: start.toISOString(), end: end.toISOString(), timeZone: 'Asia/Colombo', status: 'pending', receivedAt: now.toISOString() };
  const summary = [
    'PENDING COACHING REQUEST — not confirmed',
    (isJunior ? 'Parent / guardian contact: ' : 'Name: ') + name, 'Email: ' + email, 'Phone: ' + (phone || 'Not supplied'),
    'Requested first session: ' + date + ' at ' + time + ' (Sri Lanka time, 60 minutes)',
    'Preferred court: ' + (court || 'To be agreed'), 'Package: ' + pkg.name + (isJunior ? '' : ' (' + pkg.sessions + ' sessions)'),
    'Estimated venue-inclusive package total (one session per day): ' + money(total) + ' — court rental is separate and paid by client.',
    'Receipt: ' + receipt, coachingLimitText, 'Review your calendar (including sessions arranged outside the website), reserve each session in the approval page, and respond to the client before confirming.'
  ].join('\n');
  try {
    await put(pathname, JSON.stringify({ ...record, message: summary }), { access: 'private', addRandomSuffix: false, allowOverwrite: false, contentType: 'application/json' });
  } catch {
    if (await head(pathname).catch(() => null)) return Response.json({ success: true, delivery: 'already-received', receipt });
    return error('Could not save your booking request. Please try again.', 503);
  }
  const params = new URLSearchParams({ date, receipt, sig: approvalSignature(token, date, receipt) });
  const approvalLink = 'https://tuwinh.com/api/coaching/approve?' + params.toString();
  try {
    const smtp = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: INBOX, pass: appPassword }, connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 8000 });
    await smtp.sendMail({
      from: { name: 'Tuwin Herath Website', address: INBOX }, to: INBOX, replyTo: email,
      subject: 'TH Coaching Request — ' + receipt,
      text: summary + '\n\nTH_COACHING_REQUEST_V1\n' + JSON.stringify(record) + '\n\nOpen the private approval page to reserve each session within the daily/weekly limits, then add it to Google Calendar. Review any other calendar bookings before confirming:\n' + approvalLink + '\n\nReply directly to this email to contact the client. No confirmation has been sent.'
    });
    return Response.json({ success: true, delivery: 'gmail', receipt }, { status: 201 });
  } catch {
    console.error('Coaching request saved; email delivery failed', { receipt });
    return Response.json({ success: true, delivery: 'private-inbox', receipt }, { status: 201 });
  }
}

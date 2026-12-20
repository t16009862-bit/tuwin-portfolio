import { getBooking, getReservedSessions, changeReservation, validApproval } from '@/lib/coaching-approval';
import { coachingLimitText, localDate, type ReservedSession } from '@/lib/coaching';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const response = (body: string, status = 200) => new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Private coaching approval</title><style>body{font:16px/1.5 system-ui;color:#e7edf5;background:#080d14;max-width:720px;margin:40px auto;padding:0 20px}h1,h2{color:white}a{color:#5de6e6}input,button{font:inherit;padding:12px;margin:6px 0;border-radius:8px}button{background:#5de6e6;color:#080d14;border:0;font-weight:bold;cursor:pointer}fieldset,article{border:1px solid #354452;padding:18px;border-radius:12px;margin:16px 0}label{display:block}.warning{color:#fcd58a}.small{color:#b7c2ce;font-size:14px}</style></head><body>' + body + '</body></html>', { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
const getField = (data: URLSearchParams | FormData, key: string) => String(data.get(key) ?? '');
const time = (date: Date) => new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Colombo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

async function handle(request: Request, post: boolean) {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  let data: URLSearchParams | FormData;
  try { data = post ? await request.formData() : new URL(request.url).searchParams; } catch { return response('<h1>Invalid request.</h1>',400); }
  const requestedDate = getField(data,'date'), receipt = getField(data,'receipt'), sig = getField(data,'sig');
  if (!token || !validApproval(token,requestedDate,receipt,sig)) return response('<h1>Invalid or unavailable private approval link.</h1>',403);
  try {
    const record = await getBooking(requestedDate,receipt);
    if (!record) return response('<h1>Booking request not found.</h1>',404);
    let message = '';
    if (post) {
      const action = getField(data,'action'), day = getField(data,'sessionDate'), startTime = getField(data,'sessionTime');
      if (!['reserve','release'].includes(action) || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) return response('<h1>Invalid session.</h1>',400);
      const start = new Date(day + 'T' + startTime + ':00+05:30'), end = new Date(+start + 3600000);
      if (!Number.isFinite(+start) || localDate(start) !== day || (action === 'reserve' && +start <= Date.now())) return response('<h1>Choose a valid future date and time.</h1>',400);
      const candidate: ReservedSession = { receipt, start:start.toISOString(), end:end.toISOString() };
      const error = await changeReservation(record,candidate,action === 'reserve' ? 'reserve' : 'release');
      message = error || (action === 'reserve' ? 'Session reserved. Add it in Google Calendar and contact the client to confirm.' : 'Reservation released. If already saved in Google Calendar, remove that event manually.');
    }
    const reserved = await getReservedSessions(receipt);
    const auth = '<input type="hidden" name="date" value="' + esc(requestedDate) + '"><input type="hidden" name="receipt" value="' + esc(receipt) + '"><input type="hidden" name="sig" value="' + esc(sig) + '">';
    const records = reserved.map(s => {
      const start = new Date(s.start), end = new Date(s.end);
      const calendar = new URLSearchParams({ action:'TEMPLATE', text:'Coaching — ' + record.name + ' [' + receipt.slice(0,8) + ']', dates:utc(start)+'/'+utc(end), details:record.package+'; verify the client and calendar before confirming. Reference: '+receipt, ctz:'Asia/Colombo', location:record.court||'' });
      return '<article><strong>' + esc(localDate(start)+' at '+time(start)) + '</strong><p><a rel="noreferrer" target="_blank" href="https://calendar.google.com/calendar/render?' + esc(calendar.toString()) + '">Add to Google Calendar</a></p><form method="post">' + auth + '<input type="hidden" name="sessionDate" value="'+esc(localDate(start))+'"><input type="hidden" name="sessionTime" value="'+esc(time(start))+'"><button name="action" value="release" type="submit">Release this reservation</button></form></article>';
    }).join('');
    const initial = new Date(record.start);
    return response('<h1>Private coaching approval</h1><p><strong>'+esc(record.name)+'</strong> · '+esc(record.package)+'</p><p>Requested: '+esc(localDate(initial)+' at '+time(initial))+' (Sri Lanka time)</p><p>'+esc(coachingLimitText)+'</p><p class="warning">This limit covers sessions reserved through this approval page. Check existing Google Calendar events and any sessions arranged outside this website before reserving. No automatic confirmation is sent to the client.</p>'+(message?'<p role="status"><strong>'+esc(message)+'</strong></p>':'')+'<h2>Reserved sessions ('+reserved.length+' / '+esc(record.sessions)+')</h2>'+(records||'<p>No sessions reserved yet.</p>')+(reserved.length<record.sessions?'<form method="post"><fieldset><legend>Reserve a 60-minute session</legend>'+auth+'<label>Date<input type="date" name="sessionDate" min="'+esc(localDate(new Date()))+'" value="'+esc(reserved.length?'':localDate(initial))+'" required></label><label>Start time<input type="time" name="sessionTime" value="'+esc(reserved.length?'':time(initial))+'" required></label><button name="action" value="reserve" type="submit">Check capacity &amp; reserve</button></fieldset></form>':'')+'<p class="small">A reservation does not create a calendar event. Save each event via the Calendar link and confirm arrangements directly with the client. Keep this private link for scheduling the remaining package sessions.</p>');
  } catch { return response('<h1>Coaching schedule unavailable</h1><p>No new session was confirmed. Please retry the private approval link.</p>',503); }
}
export async function GET(request: Request) { return handle(request,false); }
export async function POST(request: Request) { return handle(request,true); }

import { get, put } from '@vercel/blob';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { capacityError, type ReservedSession } from './coaching';

const path = 'coaching-private/approved-sessions.json';
const options = { access: 'private' as const, useCache: false };
export function approvalSignature(token: string, date: string, receipt: string) {
  return createHmac('sha256', token).update('coaching-approval-v1:' + date + ':' + receipt).digest('hex');
}
export function validApproval(token: string, date: string, receipt: string, sig: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && /^[a-f0-9]{32}$/.test(receipt) && /^[a-f0-9]{64}$/.test(sig) &&
    timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(approvalSignature(token, date, receipt), 'hex'));
}
export type BookingRecord = { source: string; receipt: string; name: string; email: string; court: string; package: string; sessions: number; fee: number; start: string; end: string };
export async function getBooking(date: string, receipt: string): Promise<BookingRecord | null> {
  const result = await get('inquiries/' + date + '/' + receipt + '.json', options);
  if (result?.statusCode !== 200) return null;
  const record = await new Response(result.stream).json() as BookingRecord;
  return record.source === 'coaching' && record.receipt === receipt ? record : null;
}
async function readLedger() {
  const result = await get(path, options);
  if (!result) return { sessions: [] as ReservedSession[], etag: null };
  if (result.statusCode !== 200) throw Error('Could not read coaching schedule.');
  const sessions: unknown = await new Response(result.stream).json();
  if (!Array.isArray(sessions) || !sessions.every(s => s && typeof s.receipt === 'string' && Number.isFinite(Date.parse(s.start)) && Number.isFinite(Date.parse(s.end)))) throw Error('Invalid coaching schedule.');
  return { sessions: sessions as ReservedSession[], etag: result.blob.etag };
}
export async function getReservedSessions(receipt: string) {
  return (await readLedger()).sessions.filter(s => s.receipt === receipt).sort((a,b) => a.start.localeCompare(b.start));
}
// Serialize simultaneous approvals through a conditional write on the same private ledger.
export async function changeReservation(record: BookingRecord, candidate: ReservedSession, action: 'reserve' | 'release') {
  for (let i = 0; i < 5; i++) {
    const { sessions, etag } = await readLedger();
    const existing = sessions.some(s => s.receipt === candidate.receipt && s.start === candidate.start);
    if (action === 'reserve') {
      if (existing) return null;
      if (sessions.filter(s => s.receipt === record.receipt).length >= record.sessions) return 'All sessions in this package have already been reserved.';
      const error = capacityError(sessions, candidate);
      if (error) return error;
    } else if (!existing) return null;
    const next = action === 'reserve' ? [...sessions, candidate] : sessions.filter(s => !(s.receipt === candidate.receipt && s.start === candidate.start));
    try {
      await put(path, JSON.stringify(next), { access: 'private', addRandomSuffix: false, contentType: 'application/json', ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }) });
      return null;
    } catch {
      // A racing approval may have won. Read again and recheck the limits.
    }
  }
  throw Error('Schedule changed or could not be saved. Please try again.');
}

import { createDecipheriv, hkdfSync } from 'node:crypto';
import original from './sealed.json';
import { fetchWorkbook } from '@/lib/sheet';
import * as XLSX from 'xlsx';

async function currentTemplate(): Promise<typeof original> {
  const sheet = (await fetchWorkbook()).Sheets.EncryptedLetterheads;
  if (!sheet) return original;
  const rows = XLSX.utils.sheet_to_json<string[]>(sheet,{header:1,blankrows:false});
  if (!rows.length) return original;
  const chunks = rows[rows.length - 1].slice(1);
  return JSON.parse(chunks.map(chunk => chunk.slice(1)).join(''));
}

export async function POST(req: Request) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff' };
  try {
    if (!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) throw Error();
    const password = (await req.formData()).get('password');
    if (typeof password !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(password)) throw Error();
    const bytes = (s: string) => Buffer.from(s,'base64');
    const sealed = await currentTemplate().catch(() => null);
    if (!sealed) return new Response("Template temporarily unavailable. Please retry.",{status:503,headers});
    const key = hkdfSync('sha256', Buffer.from(password),bytes(sealed.salt),'owner-letterhead',32);
    const cipher = createDecipheriv('aes-256-gcm',Buffer.from(key),bytes(sealed.iv));
    cipher.setAuthTag(bytes(sealed.tag));
    const pdf = Buffer.concat([cipher.update(bytes(sealed.data)),cipher.final()]);
    return new Response(new Uint8Array(pdf),{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="Tuwin_Herath_Brand_Blank_Letterhead.pdf"'}});
  } catch {
    return new Response('Download locked. Go back and enter your letterhead password.',{status:403,headers});
  }
}

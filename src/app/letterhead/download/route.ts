import { isBrandOwner } from '@/lib/brand-owner';
import { createDecipheriv, hkdfSync } from 'node:crypto';
import letterhead from './sealed.json';
import logo from './sealed-logo.json';
import { fetchWorkbook } from '@/lib/sheet';
import * as XLSX from 'xlsx';

type Sealed = { salt: string; iv: string; tag: string; data: string; issuedAt?: string };
const assets = {
  letterhead: { original: letterhead as Sealed, sheet: 'EncryptedLetterheads', filename: 'Tuwin_Herath_Brand_Blank_Letterhead.pdf', type: 'application/pdf' },
  logo: { original: logo as Sealed, sheet: 'EncryptedLogoPacks', filename: 'TH_Official_Logo_Pack.zip', type: 'application/zip' },
};
const bytes = (s: string) => Buffer.from(s,'base64');
function decrypt(password: string, sealed: Sealed) {
  const key = hkdfSync('sha256', Buffer.from(password),bytes(sealed.salt),'owner-letterhead',32);
  const cipher = createDecipheriv('aes-256-gcm',Buffer.from(key),bytes(sealed.iv));
  cipher.setAuthTag(bytes(sealed.tag));
  return Buffer.concat([cipher.update(bytes(sealed.data)),cipher.final()]);
}
async function currentTemplate(asset: typeof assets.letterhead): Promise<Sealed> {
  const sheet = (await fetchWorkbook()).Sheets[asset.sheet];
  if (!sheet) return asset.original;
  const rows = XLSX.utils.sheet_to_json<string[]>(sheet,{header:1,blankrows:false});
  if (!rows.length) return asset.original;
  const row = rows[rows.length - 1];
  if (asset.original.issuedAt && !(Date.parse(row[0]) > Date.parse(asset.original.issuedAt))) return asset.original;
  return JSON.parse(row.slice(1).map(chunk => chunk.slice(1)).join('')) as Sealed;
}
export async function POST(req: Request) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff' };
  if (!(await isBrandOwner())) return new Response('Owner sign-in required.', { status: 401, headers });
  try {
    if (!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) throw Error();
    const form = await req.formData();
    const password = form.get('password');
    const selection = form.get('asset');
    if (selection !== null && selection !== 'logo') throw Error();
    const asset = selection === 'logo' ? assets.logo : assets.letterhead;
    if (typeof password !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(password)) throw Error();
    // Validate the asset-specific high-entropy password before consulting the workbook.
    const bundled = decrypt(password, asset.original);
    const sealed = await currentTemplate(asset).catch(() => null);
    if (!sealed) return new Response("Asset temporarily unavailable. Please retry.",{status:503,headers});
    const data = sealed === asset.original ? bundled : decrypt(password, sealed);
    return new Response(new Uint8Array(data),{headers:{...headers,'Content-Type':asset.type,'Content-Disposition':'attachment; filename="'+asset.filename+'"'}});
  } catch {
    return new Response('Download locked. Go back and enter your download password.',{status:403,headers});
  }
}

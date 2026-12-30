import 'server-only';
import { cookies } from 'next/headers';

export const OWNER_COOKIE = 'th_brand_owner';

// Reuse the admin panel's server-side owner check so access-code changes
// also revoke website access. The code never enters the public JS bundle.
export async function verifyBrandOwner(key: string): Promise<boolean> {
  if (!key || key.length > 256) return false;
  try {
    const response = await fetch('https://tuwinadmin.vercel.app/api/letterhead', {
      headers: { 'X-Admin-Key': key },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function isBrandOwner(): Promise<boolean> {
  const key = (await cookies()).get(OWNER_COOKIE)?.value;
  return key ? verifyBrandOwner(key) : false;
}

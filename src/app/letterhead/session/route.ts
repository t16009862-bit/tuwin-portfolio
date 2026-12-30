import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { isBrandOwner, OWNER_COOKIE, verifyBrandOwner } from '@/lib/brand-owner';

const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };

export async function GET() {
  return NextResponse.json({ owner: await isBrandOwner() }, { headers });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) {
    return new Response('Please use the owner sign-in form on this website.', { status: 403, headers });
  }
  const cookieStore = await cookies();
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/letterhead',
    maxAge: 60 * 60,
  };
  if (url.searchParams.has('signout')) {
    cookieStore.set(OWNER_COOKIE, '', { ...options, maxAge: 0 });
    return NextResponse.redirect(new URL('/', url), { status: 303, headers });
  }
  const form = await request.formData();
  const key = form.get('key');
  if (typeof key !== 'string' || !(await verifyBrandOwner(key.trim()))) {
    cookieStore.set(OWNER_COOKIE, '', { ...options, maxAge: 0 });
    return NextResponse.redirect(new URL('/letterhead?locked=1', url), { status: 303, headers });
  }
  cookieStore.set(OWNER_COOKIE, key.trim(), options);
  return NextResponse.redirect(new URL('/letterhead', url), { status: 303, headers });
}

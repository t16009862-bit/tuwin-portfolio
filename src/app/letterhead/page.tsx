import { isBrandOwner } from '@/lib/brand-owner';
import Image from 'next/image';
import Link from 'next/link';
export const metadata = {title: 'Private brand assets | Tuwin Herath',robots:{index:false,follow:false}};
export default async function Letterhead({ searchParams }: { searchParams: Promise<{ locked?: string }> }) {
  if (!(await isBrandOwner())) {
    const { locked } = await searchParams;
    return <main className="mx-auto max-w-xl px-6 py-16 text-white">
      <Link href="/" className="inline-flex mb-8"><Image src="/th-monogram.svg" alt="Back to homepage" width={1279} height={970} className="h-auto w-20" /></Link>
      <p className="text-sm uppercase tracking-widest text-neutral-400">Owner access only</p>
      <h1 className="mt-3 text-3xl font-bold">Private Brand Assets</h1>
      <p className="mt-4 text-neutral-400">Sign in with your existing admin access code to open your brand files.</p>
      {locked && <p role="alert" className="mt-4 text-red-300">Access could not be verified. Check your admin access code and try again.</p>}
      <form action="/letterhead/session" method="post" className="mt-8">
        <label htmlFor="owner-key">Admin access code</label>
        <input id="owner-key" name="key" type="password" autoComplete="current-password" required maxLength={256} className="my-3 block w-full rounded border border-neutral-500 bg-black p-3" />
        <button className="rounded bg-white px-5 py-3 font-bold text-black">Open private assets</button>
      </form>
      <a href="https://tuwinadmin.vercel.app/letterhead" className="mt-8 inline-block underline">Open admin panel</a>
    </main>;
  }
  return <main className="mx-auto max-w-xl px-6 py-16 text-white">
    <Link href="/" className="inline-flex mb-8"><Image src="/th-monogram.svg" alt="Back to homepage" width={1279} height={970} className="h-auto w-20" /></Link>
    <h1 className="text-3xl font-bold">Private brand assets</h1>
    <p className="mt-2 text-neutral-400">Owner access verified. Enter the separate password assigned to each official file.</p>
    <div className="mt-6 flex flex-wrap items-center gap-4">
      <a href="https://tuwinadmin.vercel.app/letterhead" className="underline">Manage assets in admin</a>
      <form action="/letterhead/session?signout=1" method="post"><button className="rounded border border-white/40 px-4 py-2">Sign out of private assets</button></form>
    </div>
    <section className="my-10 border-y border-white/20 py-8">
      <h2 className="mb-2 text-2xl font-semibold">Official letterhead</h2>
      <p className="mb-5 text-sm text-neutral-400">A4 blank PDF · monochrome identity</p>
      <form action="/letterhead/download" method="post">
        <label htmlFor="letterhead-password">Letterhead password</label>
        <input className="my-3 block w-full rounded border border-neutral-500 bg-black p-3" type="password" id="letterhead-password" name="password" autoComplete="current-password" required />
        <button className="rounded bg-white px-5 py-3 font-bold text-black">Download blank PDF</button>
      </form>
    </section>
    <section id="logo-download" className="scroll-mt-8 pb-8">
      <h2 className="mb-2 text-2xl font-semibold">Official logo files</h2>
      <p className="mb-5 text-sm text-neutral-400">White and black vector SVGs and transparent, high-resolution PNGs in a ZIP archive.</p>
      <form action="/letterhead/download" method="post">
        <input type="hidden" name="asset" value="logo" />
        <label htmlFor="logo-password">Logo pack password</label>
        <input className="my-3 block w-full rounded border border-neutral-500 bg-black p-3" type="password" id="logo-password" name="password" autoComplete="current-password" required />
        <button className="rounded bg-white px-5 py-3 font-bold text-black">Download logo pack</button>
      </form>
    </section>
  </main>;
}

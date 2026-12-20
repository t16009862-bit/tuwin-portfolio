import type { Metadata } from 'next';
import Link from 'next/link';
import CoachingBooking from './CoachingBooking';
import CoachingServices, { WhatsAppLink } from './CoachingServices';
import { defaultCoaching } from '@/lib/coaching';
import { getCoachingSettings } from '@/lib/coaching-server';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Squash, Strength & Online Coaching | Tuwin Herath',
  description: 'Private one-to-one squash coaching with professional PSA athlete and WSF Level 1 coach Tuwin Herath. Adult recreational and junior squash, strength and conditioning, and online coaching programmes.',
  alternates: { canonical: '/coaching' },
};
export default async function CoachingPage() {
  const settings = await getCoachingSettings().catch(() => defaultCoaching);
  return (
    <main className="min-h-screen bg-[#080d14] text-white">
      <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8 md:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link href="/" className="text-sm font-bold uppercase tracking-widest text-white hover:text-cyan-accent">Tuwin Herath</Link>
          <div className="flex flex-wrap items-center gap-4"><Link href="/" className="text-sm font-semibold text-cyan-accent hover:text-white">← Back to homepage</Link><Link href="/coaching/portal" className="text-sm font-bold text-cyan-accent hover:text-white">Client Login</Link><WhatsAppLink compact /><a href="#booking" className="rounded-full bg-cyan-accent px-4 py-2 text-xs font-black uppercase tracking-wide text-black hover:bg-white">Get Coaching</a></div>
        </div>
        <section className="grid gap-8 py-10 md:grid-cols-[1.2fr_0.8fr] md:items-center md:py-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-accent">PSA professional · WSF Level 1 coach</p>
            <h1 className="mt-4 text-4xl font-black uppercase leading-tight sm:text-6xl">Private squash <span className="text-cyan-accent">coaching</span></h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">Learn the game, build your technique and develop your on-court confidence through structured one-to-one sessions with Sri Lankan national team athlete Tuwin Herath.</p>
            <div className="mt-5 border-l-2 border-cyan-accent pl-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-accent">World-class training experience</h2>
              <p className="mt-2 max-w-xl text-base leading-relaxed text-slate-300">{settings.EliteExperience}</p>
            </div>
            <a href="#rates" className="mt-7 inline-flex rounded-full bg-cyan-accent px-7 py-3 text-sm font-bold uppercase tracking-wider text-black hover:bg-white">Recreational Play & Coaching</a>
            <a href="#junior-programme" className="mt-3 ml-0 inline-flex rounded-full border border-cyan-accent px-7 py-3 text-sm font-bold uppercase tracking-wider text-cyan-accent hover:bg-cyan-accent hover:text-black sm:ml-3">Junior programme</a>
            <a href="#strength-conditioning" className="mt-3 ml-0 inline-flex rounded-full border border-cyan-accent px-7 py-3 text-sm font-bold uppercase tracking-wider text-cyan-accent hover:bg-cyan-accent hover:text-black sm:ml-3">Strength & Conditioning</a>
            <a href="#online-coaching" className="mt-3 ml-0 inline-flex rounded-full border border-cyan-accent px-7 py-3 text-sm font-bold uppercase tracking-wider text-cyan-accent hover:bg-cyan-accent hover:text-black sm:ml-3">Online Coaching</a>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={settings.HeroPhotoURL} alt="Tuwin Herath during his international squash experience" className="aspect-[5/4] w-full object-cover object-[center_68%]" />
          </div>
        </section>
        <CoachingBooking />
        <CoachingServices settings={settings} />
        <footer className="mt-12 border-t border-white/10 py-7 text-sm text-slate-400">Contact: <a href="mailto:tuwinosanda@gmail.com" className="text-cyan-accent underline">tuwinosanda@gmail.com</a> · <Link href="/" className="hover:text-white">tuwinh.com</Link></footer>
      </div>
    </main>
  );
}

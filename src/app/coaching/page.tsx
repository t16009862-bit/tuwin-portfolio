import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import SquashProShop from './SquashProShop';
import CoachingBooking from './CoachingBooking';
import MeetingBooking from './MeetingBooking';
import CoachingServices, { WhatsAppLink } from './CoachingServices';
import { defaultCoaching } from '@/lib/coaching';
import { getCoachingSettings } from '@/lib/coaching-server';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Squash Pro Shop & Coaching | Tuwin Herath',
  description: 'Private one-to-one squash coaching with professional PSA athlete and WSF Level 1 coach Tuwin Herath. Adult recreational and junior squash, strength and conditioning, online coaching and squash gear including rackets, grips and shoes.',
  alternates: { canonical: '/coaching' },
};
export default async function CoachingPage() {
  const settings = await getCoachingSettings().catch(() => defaultCoaching);
  return (
    <main className="min-h-screen bg-[#101010] text-white [&_#rates]:scroll-mt-40 [&_#junior-programme]:scroll-mt-40 [&_#strength-conditioning]:scroll-mt-40 [&_#online-coaching]:scroll-mt-40 [&_#booking]:scroll-mt-40 md:[&_#rates]:scroll-mt-24 md:[&_#junior-programme]:scroll-mt-24 md:[&_#strength-conditioning]:scroll-mt-24 md:[&_#online-coaching]:scroll-mt-24 md:[&_#booking]:scroll-mt-24">
      <header className="sticky top-0 z-[60] border-b border-white/10 bg-[#101010] shadow-lg shadow-black/20">
        <nav aria-label="Coaching navigation" className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-2 px-3 py-3 sm:px-8 md:flex md:justify-between md:gap-4 md:py-5">
          <Link href="/" className="text-sm font-bold uppercase tracking-widest text-white hover:text-cyan-accent"><Image src="/th-monogram.svg" alt="Tuwin Herath home" width={1279} height={970} className="h-auto w-11 shrink-0 sm:w-12" /></Link>
          <Link href="/" className="whitespace-nowrap text-xs font-semibold text-cyan-accent hover:text-white md:ml-auto md:text-sm">← Back to homepage</Link>
          <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 md:flex-nowrap md:gap-4">
            <Link href="/coaching/portal" className="inline-flex min-h-10 items-center whitespace-nowrap text-sm font-bold text-cyan-accent hover:text-white">Client Login</Link>
            <WhatsAppLink compact />
            <a href="#booking" className="inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-full bg-cyan-accent px-3 text-xs font-black uppercase tracking-wide text-black hover:bg-white sm:px-4">Get Coaching</a>
          </div>
        </nav>
      </header>
      <div className="mx-auto max-w-6xl px-5 pb-7 sm:px-8 md:pb-12">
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
            <a href="#meeting" className="mt-3 ml-0 inline-flex rounded-full border border-cyan-accent px-7 py-3 text-sm font-bold uppercase tracking-wider text-cyan-accent hover:bg-cyan-accent hover:text-black sm:ml-3">Book a meeting</a>
            <a href="#online-coaching" className="mt-3 ml-0 inline-flex rounded-full border border-cyan-accent px-7 py-3 text-sm font-bold uppercase tracking-wider text-cyan-accent hover:bg-cyan-accent hover:text-black sm:ml-3">Online Coaching</a>
          </div>
          <div className="relative overflow-hidden rounded-2xl border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={settings.HeroPhotoURL} alt="Tuwin Herath during his international squash experience" className="aspect-[5/4] w-full object-cover object-[center_68%]" />
            <a href="#pro-shop" className="absolute inset-x-3 bottom-3 flex min-h-12 items-center justify-between rounded-xl border border-cyan-accent/60 bg-[#07111b]/95 px-4 py-2 text-sm font-bold text-white hover:border-white focus-visible:outline-2 focus-visible:outline-white">
              <span className="flex items-center gap-2"><svg aria-hidden="true" width="19" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-cyan-accent"><path d="M4 7h16l1 14H3L4 7Z M8 10V6a4 4 0 0 1 8 0v4"/></svg>Squash Pro Shop</span>
              <span className="text-cyan-accent">Shop gear ↓</span>
            </a>
          </div>
        </section>
        <CoachingBooking />
        <MeetingBooking title={settings.JuniorMeetingTitle} description={settings.JuniorMeetingDescription}/>
        <section id="setmore-booking" aria-labelledby="setmore-booking-title" className="mt-12 scroll-mt-40 rounded-2xl border border-cyan-accent/30 bg-white/5 p-5 sm:p-8 md:scroll-mt-24">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <h2 id="setmore-booking-title" className="text-2xl font-black uppercase tracking-wide sm:text-3xl">Book through Setmore</h2>
              <p className="mt-3 leading-relaxed text-slate-300">Choose a service and available time directly in Tuwin’s Setmore scheduler. Direct bookings are recorded in Setmore, not in the consultation request form above.</p>
              <p className="mt-3 text-sm text-orange-300">Direct Setmore bookings are automatically scheduled. For a consultation requiring Tuwin’s approval, use the request form above instead.</p>
            </div>
            <a href="https://rsbytuwin.setmore.com" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-cyan-accent px-5 py-3 text-sm font-bold text-cyan-accent hover:bg-cyan-accent hover:text-black">Open in new tab</a>
          </div>
          <details className="mt-6 overflow-hidden rounded-xl border border-white/15 bg-[#111c2b]">
            <summary className="cursor-pointer select-none px-5 py-4 font-bold text-cyan-accent focus-visible:outline-2 focus-visible:outline-cyan-accent">Open booking form</summary>
            <iframe src="https://rsbytuwin.setmore.com" title="Tuwin’s Setmore booking form" loading="lazy" allow="web-share" referrerPolicy="strict-origin-when-cross-origin" className="h-[min(900px,85dvh)] min-h-[540px] w-full border-0 bg-white" />
          </details>
        </section>
        <CoachingServices settings={settings} />
        <SquashProShop />
        <footer className="mt-12 border-t border-white/10 py-7 text-sm text-slate-400">Contact: <a href="mailto:tuwinosanda@gmail.com" className="text-cyan-accent underline">tuwinosanda@gmail.com</a> · <Link href="/" className="hover:text-white">tuwinh.com</Link></footer>
      </div>
    </main>
  );
}

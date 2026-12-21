'use client';

import { useHoliday } from "./components/ChristmasTheme";
import defaults from "./sections.json";
import CoveragePhoto from '@/app/components/CoveragePhoto';
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import SponsorLogo from './components/SponsorLogo';
import SponsorMarquee from './components/SponsorMarquee';
import Link from 'next/link';
import RankingChart from './components/RankingChart';
import RollingNumber from './components/RollingNumber';
import ArticleComments from './components/ArticleComments';
import NationalsCountdown from './components/NationalsCountdown';
import { articleCommentKey, START_SATELLITE_ARTICLE } from '@/lib/article-comments';

import WavingFlag from './components/WavingFlag';

type Spotlight = { name: string; logo: string; caption: string; website: string };

type BiographyHighlight = { title: string; heading: string; description: string };
type Testimonial = {
  name: string;
  quote: string;
  credentials: string;
  relationship: string;
  imageUrl: string;
  sortOrder: number;
  featured: boolean;
};

type LatestNewsItem = {
  title: string;
  description: string;
  date: string;
  imageUrl?: string;
  pageUrl?: string;
  source?: string;
  url: string;
  category: string;
};

function formatTournamentDateRange(startDate: string, endDate: string): string {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime())) return startDate;
  if (Number.isNaN(end.getTime()) || endDate === startDate) {
    return start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  const startLabel = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endLabel = sameMonth
    ? end.toLocaleDateString('en-US', { day: 'numeric' })
    : end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${startLabel}–${endLabel}, ${end.getFullYear()}`;
}

export default function Home() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedYearIndex, setSelectedYearIndex] = useState(0);
  const [inquiryForm, setInquiryForm] = useState({ name: '', email: '', message: '' });
  const [inquiryStatus, setInquiryStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [bio, setBio] = useState({
    name: 'Tuwin Herath',
    worldRank: '316',
    age: '26',
    description: 'PSA Touring Professional. Deshabandu Awardee. Fueling the game with the best. Representing the Sri Lankan flag on the international stage, pushing the physical and mental limits of competitive squash.',
    profileImage: '/tuwin-profile-2026.jpg',
  });
  const [recentUpdates, setRecentUpdates] = useState<LatestNewsItem[]>([]);
  const [recentUpdatesLoaded, setRecentUpdatesLoaded] = useState(false);
  const [spotlightRotation, setSpotlightRotation] = useState<Spotlight[]>([]);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [spotlightPaused, setSpotlightPaused] = useState(false);
  const [spotlightFocused, setSpotlightFocused] = useState(false);
  const spotlight = spotlightRotation[spotlightIndex];
  const [sponsors, setSponsors] = useState<{ name: string; imageUrl: string; status: string; description: string }[]>([]);
  const [rankings, setRankings] = useState<{ date: string; ranking: number }[]>([]);
  const [tournaments, setTournaments] = useState<{
    name: string;
    venue: string;
    tournamentSize: string;
    startDate: string;
    endDate: string;
    category: string;
    status: string;
    logos: string[];
    drawDetails?: string;
  }[]>([]);
  const [additionalTopFiveFinishes, setAdditionalTopFiveFinishes] = useState<{ name: string; venue: string; date: string; position: number }[]>([]);
  const [coaches, setCoaches] = useState<{ name: string; profile: string[]; biography: string; imageUrl: string }[]>([]);
  const [expandedBios, setExpandedBios] = useState<Set<number>>(new Set());
  const [careerAchievements, setCareerAchievements] = useState<{ title: string; heading: string; description: string; footer: string }[]>([]);
  const [timelineData, setTimelineData] = useState<{ year: string; title: string; description: string; tag: string; icon: string }[]>([]);
  const [competencyPoints, setCompetencyPoints] = useState<string[]>([]);
  const [trainingHistory, setTrainingHistory] = useState<{ title: string; heading: string; description: string }[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([
    {
      name: 'Saurav Ghosal',
      quote: "I extend my utmost congratulations to Tuwin, who has recently embarked upon a promising journey in the professional squash circuit. Notably, Tuwin had the privilege of representing Sri Lanka at the prestigious Asian Squash Championships held in Hong Kong in 2023. It is my sincere wish that Tuwin excels in numerous tournaments within the professional arena, ultimately ascending to the pinnacle of the sport and securing a top-ranking position in the global squash rankings. I offer my best wishes and unwavering support for Tuwin's continued success in this remarkable endeavor.",
      credentials: 'World #10 • India #1',
      relationship: 'Fellow PSA professional',
      imageUrl: 'https://res.cloudinary.com/wi6dhwga/image/upload/v1795113707/testimonials/qnhk6bs3dc0oohvlgzfr.webp',
      sortOrder: 1,
      featured: true,
    },
  ]);
  const [biography, setBiography] = useState<{ description: string; highlights: BiographyHighlight[] }>({
    description: 'Representing the Sri Lankan flag on the international stage, Tuwin has spent over a decade pushing the physical and mental limits of competitive squash. A former Head Boy and Best Sportsman of D.S. Senanayake College, he was awarded the Deshabandu title at age 21 for his outstanding athletic achievements and community service during the global pandemic. Currently competing on the PSA Squash Tour, Tuwin continues to elevate the standard of Sri Lankan squash globally, backed by professional training regimes, clean sport practices, and active community outreach.',
    highlights: [],
  });
  const [contact, setContact] = useState({
    locations: 'Malabe, Sri Lanka / Shanghai, China',
    email: 'tuwinosanda@gmail.com',
    phoneNumbers: ['+94771182429', '+8613002144061'],
  });
  const holiday = useHoliday();
  const [settings,setSettings] = useState(defaults);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [introStarted, setIntroStarted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const newsCategories = new Set(['news', 'press release', 'recent update', 'report', 'interview', 'interviews', 'sinhala']);

    fetch('/api/media', { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error('Media unavailable');
        return response.json();
      })
      .then((items: LatestNewsItem[]) => {
        if (cancelled) return;
        if (!Array.isArray(items)) throw new Error('Invalid media response');

        const seen = new Set<string>();
        const news = items
          .filter((item) => item.title && item.url && newsCategories.has(item.category?.trim().toLowerCase()))
          .filter((item) => {
            const key = item.url.replace(/^https?:\/\/(?:www\.)?tuwinh\.com/i, '').replace(/\/$/, '').toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          })
          .slice(0, 2);
        setRecentUpdates(news);
      })
      .catch(() => { if (!cancelled) setRecentUpdates([]); })
      .finally(() => { if (!cancelled) setRecentUpdatesLoaded(true); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const startedAt = performance.now();
    setIntroStarted(true);
    const minimumIntroTime = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2100;
    const controller = new AbortController();
    const introDeadline = window.setTimeout(() => controller.abort(), 15000);
    let introFinish: number | undefined;

    fetch('/api/home', { cache: 'no-store', signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load homepage');
        return res.json();
      })
      .then((data: {
        bio?: Partial<typeof bio>;
        sponsors?: typeof sponsors;
        spotlightRotation?: Spotlight[];
        rankings?: typeof rankings;
        tournaments?: typeof tournaments;
        additionalTopFiveFinishes?: typeof additionalTopFiveFinishes;
        coaches?: typeof coaches;
        contact?: Partial<typeof contact>;
        careerAchievements?: typeof careerAchievements;
        settings?: typeof defaults;
        timelineData?: typeof timelineData;
        competencyPoints?: typeof competencyPoints;
        trainingHistory?: typeof trainingHistory;
        testimonials?: typeof testimonials;
        biography?: Partial<typeof biography>;
      }) => {
        if (cancelled) return;
        setBio((prev) => ({
          name: data.bio?.name || prev.name,
          worldRank: data.bio?.worldRank || prev.worldRank,
          age: data.bio?.age || prev.age,
          description: data.bio?.description || prev.description,
          profileImage: data.bio?.profileImage || prev.profileImage,
        }));
        setSponsors(data.sponsors ?? []);
        setSpotlightRotation(data.spotlightRotation ?? []);
        setRankings(data.rankings ?? []);
        setTournaments(data.tournaments ?? []);
        setAdditionalTopFiveFinishes(data.additionalTopFiveFinishes ?? []);
        setCoaches(data.coaches ?? []);
        setContact((prev) => ({
          locations: data.contact?.locations || prev.locations,
          email: data.contact?.email || prev.email,
          phoneNumbers: data.contact?.phoneNumbers?.length ? data.contact.phoneNumbers : prev.phoneNumbers,
        }));
        setCareerAchievements(data.careerAchievements ?? []);
        if(data.settings) setSettings({ ...defaults, ...data.settings });
        setTimelineData(data.timelineData ?? []);
        setCompetencyPoints(data.competencyPoints ?? []);
        setTrainingHistory(data.trainingHistory ?? []);
        setTestimonials(data.testimonials ?? []);
        setBiography((prev) => ({
          description: data.biography?.description || prev.description,
          highlights: data.biography?.highlights?.length ? data.biography.highlights : prev.highlights,
        }));
      })
      .catch(() => {
        // Keep the embedded fallback content if the live workbook is unavailable.
      })
      .finally(() => {
        if (cancelled) return;
        window.clearTimeout(introDeadline);
        const remaining = Math.max(0, minimumIntroTime - (performance.now() - startedAt));
        introFinish = window.setTimeout(() => setIsPageLoading(false), remaining);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(introDeadline);
      controller.abort();
      window.clearTimeout(introFinish);
    };
  }, []);

  useEffect(() => {
    if (isPageLoading) return;
    const hash = window.location.hash;
    if (hash !== '#contact' && hash !== '#contact-form') return;

    // The intro locks scrolling, so retry the contact anchor once it unlocks.
    const frame = window.requestAnimationFrame(() => {
      if (window.location.hash === hash) {
        document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isPageLoading]);

  useEffect(() => {
    if (spotlightRotation.length < 2 || spotlightPaused || spotlightFocused) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setSpotlightIndex((index) => (index + 1) % spotlightRotation.length);
      }
    }, 5_000);
    return () => window.clearInterval(timer);
  }, [spotlightRotation.length, spotlightPaused, spotlightFocused]);

  const [bioFirstName, ...bioLastNameParts] = bio.name.trim().split(' ');
  const bioLastName = bioLastNameParts.join(' ');

  const handleInquirySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setInquiryStatus('sending');
    try {
      const body = JSON.stringify({
        source: 'contact',
        website: String(new FormData(e.currentTarget).get('bot-field') ?? ''),
        name: inquiryForm.name,
        email: inquiryForm.email,
        message: inquiryForm.message,
      });
      const res = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
      if (!res.ok) throw new Error('Request failed');
      setInquiryStatus('success');
      setInquiryForm({ name: '', email: '', message: '' });
    } catch {
      setInquiryStatus('error');
    }
  };

  // Navigation Links
  const navLinks = [
    { name: 'About', href: '#about' },
    { name: 'Career', href: '#career' },
    { name: 'Tournaments', href: '/tournaments' },
    { name: 'Media', href: '/media' },
    { name: 'Gallery', href: '/gallery' },
    { name: 'Testimonials', href: '#testimonials' },
    { name: 'Partners', href: '/sponsors' },
    { name: 'Contact', href: '#contact' },
  ];

  return (
    <div className={`relative min-h-screen bg-[#06070a] text-white font-sans selection:bg-cyan-accent selection:text-black ${isPageLoading ? 'h-[100svh] overflow-hidden' : ''}`}>
      <div
        className="homepage-intro fixed inset-0 z-[200] grid place-items-center"
        role="status"
        aria-label="Opening Tuwin Herath’s website"
        aria-hidden={!isPageLoading}
        data-started={introStarted}
      >
        <div className="homepage-intro-wordmark" aria-hidden="true">
          <span className="homepage-intro-ball" />
          {holiday && <span className="th-holiday-message">{settings.Holiday[holiday]}</span>}
          <Image
            src="/th-monogram.svg"
            alt=""
            width={1279}
            height={970}
            loading="eager"
            className="pointer-events-none absolute bottom-full left-1/2 z-[1] mb-5 h-auto w-[clamp(3rem,10vw,6rem)] -translate-x-1/2 sm:mb-7"
          />
          <span className="homepage-intro-name">TUWIN</span>{' '}
          <span className="homepage-intro-name text-cyan-accent">HERATH</span>
        </div>
      </div>

      {/* Kept in the page bundle so mobile performance fixes cannot be masked by a stale global CSS cache. */}
      <style jsx global>{`
        @media (max-width: 767px) {
          html { scroll-behavior: auto; }
          body {
            overscroll-behavior-y: none;
            -webkit-overflow-scrolling: touch;
          }
          .site-header {
            -webkit-backdrop-filter: none !important;
            backdrop-filter: none !important;
            background: rgba(6, 7, 10, 0.97) !important;
          }
          .aurora-bg,
          .grid-overlay,
          .wave-contour-pattern {
            display: none !important;
          }
          .glass-card-layered,
          .glass-card-layered-orange {
            -webkit-backdrop-filter: none !important;
            backdrop-filter: none !important;
            background: rgba(13, 17, 26, 0.96) !important;
            box-shadow: none !important;
            transition: none !important;
          }
          main > section:not(.sponsor-marquee-section) {
            content-visibility: auto;
            contain-intrinsic-block-size: auto 900px;
          }
          main *:not(.sponsor-marquee):not(.hero-tagline-pulse),
          .site-header * {
            animation: none !important;
            transition-duration: 0s !important;
          }
          main * { filter: none !important; }
        }
      `}</style>

      {/* Background aurora gradients */}
      <div className="aurora-bg"></div>

      <WavingFlag />

      {/* Subtle overlay grid */}
      <div className="absolute inset-0 grid-overlay opacity-[0.15] pointer-events-none z-0"></div>

      {/* Repeating organic wave contour lines texture */}
      <div className="wave-contour-pattern"></div>

      {/* Header & Navigation */}
      <header className="site-header animate-slide-down sticky top-0 z-50 border-b border-white/5 bg-[#06070a]/80 backdrop-blur-md transition-all duration-300">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 py-4 sm:px-6 md:px-3 lg:gap-3 lg:px-6 xl:max-w-7xl xl:px-4">
          <a href="#home" className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-sm max-[359px]:text-xs font-bold uppercase tracking-widest text-white transition-colors hover:text-cyan-accent sm:gap-3 sm:text-xl md:gap-2 md:text-sm lg:text-base xl:gap-3 xl:text-xl">
            <Image src="/th-monogram.svg" alt="" width={1279} height={970} className="h-auto w-7 shrink-0 sm:w-8 md:w-6 lg:w-7 xl:w-8" />
            <span>{bioFirstName} <span className="text-cyan-accent text-gradient-cyan-solid font-extrabold">{bioLastName}</span></span>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden min-w-0 flex-1 items-center justify-evenly gap-1.5 whitespace-nowrap text-[10px] font-semibold uppercase text-slate-300 md:flex lg:gap-2 lg:text-xs lg:tracking-[0.08em] xl:gap-2 xl:tracking-[0.1em]">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="hover:text-cyan-accent transition-colors relative py-2 group"
              >
                {link.name}
                <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-cyan-accent transition-all duration-300 group-hover:w-full"></span>
              </a>
            ))}
          </nav>

          <a
            href="#contact-form"
            className="hidden shrink-0 items-center whitespace-nowrap rounded-full border border-cyan-accent/50 bg-cyan-accent/5 px-2 py-2 text-[10px] font-bold uppercase tracking-wider text-cyan-accent shadow-sm transition-all duration-300 hover:bg-cyan-accent hover:text-black hover:shadow-cyan-accent/20 xl:inline-flex lg:px-3 lg:text-xs xl:px-4 xl:tracking-widest"
          >
            Get In Touch
          </a>

          <Link
            href="/coaching"
            className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-cyan-accent px-3 py-2 text-[10px] font-black uppercase tracking-wide text-black shadow-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-accent sm:px-4 lg:text-xs"
          >
            Get Coaching
          </Link>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-200 hover:text-cyan-accent transition-colors md:hidden"
            aria-expanded={isMobileMenuOpen}
            aria-controls="homepage-mobile-navigation"
            aria-label="Toggle Navigation Menu"
          >
            <span className="max-[359px]:sr-only">{isMobileMenuOpen ? 'Close' : 'Menu'}</span>
            <span className="text-lg">{isMobileMenuOpen ? '✕' : '☰'}</span>
          </button>
        </div>

        {/* Mobile Navigation Dropdown */}
        <div
          id="homepage-mobile-navigation"
          className={`absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] overflow-y-auto md:hidden border-t border-white/5 bg-[#06070a] px-6 py-6 ${isMobileMenuOpen ? 'block opacity-100' : 'hidden opacity-0'
            }`}
        >
          <div className="flex flex-col gap-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-200">
            <Link href="/coaching" onClick={() => setIsMobileMenuOpen(false)} className="inline-flex w-full items-center justify-center rounded-full bg-cyan-accent px-5 py-3 text-xs font-black uppercase tracking-widest text-black hover:bg-white">Get Coaching</Link>
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className="hover:text-cyan-accent py-2 transition-colors border-b border-white/5"
              >
                {link.name}
              </a>
            ))}
            <a
              href="#contact-form"
              onClick={() => setIsMobileMenuOpen(false)}
              className="mt-2 inline-flex w-full items-center justify-center rounded-full border border-cyan-accent bg-cyan-accent/10 px-5 py-3 text-xs font-bold uppercase tracking-widest text-cyan-accent hover:bg-cyan-accent hover:text-black transition-all"
            >
              Get In Touch
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="homepage-main relative z-10 mx-auto w-full max-w-6xl px-6">
        <NationalsCountdown tournaments={tournaments} />

        {/* 1. Hero Section */}
        <section id="home" className="relative overflow-hidden flex min-h-[90vh] flex-col items-center justify-center pt-24 pb-16 lg:pt-28 lg:pb-24 lg:flex-row lg:justify-between gap-12 border-b border-white/5">

          <div className="absolute inset-x-0 top-0 border-b border-cyan-accent/20 bg-gradient-to-r from-transparent via-cyan-accent/10 to-transparent px-3 py-4 text-center text-balance text-sm font-black italic uppercase tracking-wider text-white sm:text-xl">
            {settings.Introduction.Banner}
            {holiday && <span className="th-holiday-message">{settings.Holiday[holiday]}</span>}
          </div>

          <div className="order-2 lg:order-1 flex-1 space-y-6 text-center lg:text-left animate-fade-in z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-accent/30 bg-cyan-accent/5 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-accent shadow-sm">
              <span aria-hidden="true" className="hero-tagline-pulse h-2 w-2 shrink-0 animate-ping rounded-full bg-cyan-accent motion-reduce:animate-none" />
              {settings.Introduction.Tagline}
            </div>

            <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl md:text-8xl text-white leading-none uppercase">
              {bioFirstName} <br />
              <span className="text-gradient-cyan-solid font-black">{bioLastName}</span>
            </h1>

            <h2 className="text-xl font-bold uppercase tracking-[0.15em] text-orange-accent sm:text-2xl">
              {settings.Introduction.Role} <span className="text-white">•</span> {settings.Introduction.Tour}
            </h2>

            <p className="mx-auto lg:mx-0 max-w-lg text-center sm:text-justify text-base text-white/90 leading-relaxed md:text-lg">
              {bio.description}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap justify-center lg:justify-start gap-4 pt-4">
              <a
                href="#career"
                className="inline-flex items-center justify-center rounded-full bg-orange-accent px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] text-white hover:bg-orange-600 hover:scale-[1.03] transition-all duration-300 shadow-lg shadow-orange-accent/35 cursor-pointer"
              >
                View Achievements
              </a>
              <Link
                href="/packages"
                className="inline-flex items-center justify-center rounded-full bg-cyan-accent px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] text-black hover:bg-cyan-300 hover:scale-[1.03] transition-all duration-300 shadow-lg shadow-cyan-accent/35 cursor-pointer"
              >
                Partner With Tuwin
              </Link>
              <Link
                href="/media#press-kit"
                className="inline-flex items-center justify-center rounded-full border border-white/20 px-6 py-4 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:border-cyan-accent/50"
              >
                View Press Kit
              </Link>
              <Link
                href="/media#sponsorship-proposal"
                className="inline-flex items-center justify-center rounded-full border border-white/20 px-6 py-4 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:border-cyan-accent/50"
              >
                Sponsorship Proposal
              </Link>
            
            </div>
            <div className="flex justify-center lg:justify-start pt-1">
              <Link href="/coaching" className="inline-flex items-center justify-center rounded-full border border-cyan-accent/60 px-6 py-3 text-xs font-bold uppercase tracking-wider text-cyan-accent transition-colors hover:bg-cyan-accent hover:text-black">
                Book Squash Coaching
              </Link>
            </div>
          </div>

          {/* Headshot/Action pose container */}
          <div className="order-1 lg:order-2 flex-1 flex justify-center items-center lg:justify-end z-10 relative">
            <div className="relative group">
              {/* Floating Badge 2 - Peak WR */}
              <div className="absolute -bottom-6 right-0 z-20 animate-float-delayed glass-card-layered-orange px-5 py-3 border border-orange-accent/20 flex items-center gap-3">
                <span className="text-2xl text-orange-accent">🏆</span>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-orange-accent">Peak World Rank</div>
                  <div className="text-sm font-black text-white">WR No. <RollingNumber value={bio.worldRank} /></div>
                </div>
              </div>

              {/* Glowing aura rings */}
              <div className="absolute -inset-4 rounded-full bg-radial from-cyan-accent/15 to-transparent blur-xl opacity-75 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="absolute -inset-1 rounded-full border border-cyan-accent/20 scale-105 opacity-50 group-hover:scale-110 group-hover:border-cyan-accent/40 transition-all duration-500"></div>
              <div className="absolute -inset-2 rounded-full border border-orange-accent/10 scale-110 opacity-30 group-hover:scale-120 transition-all duration-500"></div>

              {/* Racket abstract shapes behind */}
              <div className="absolute -top-10 -right-10 w-32 h-32 border border-white/5 rounded-full rotate-45 pointer-events-none opacity-20"></div>
              <div className="absolute -bottom-10 -left-10 w-24 h-24 border border-white/5 rounded-full pointer-events-none opacity-20"></div>

              {/* Stylized Image Frame */}
              <div className="relative h-80 w-80 sm:h-[400px] sm:w-[400px] overflow-hidden rounded-full border border-white/10 bg-gradient-to-b from-[#0e121d] to-[#06070a] p-3 shadow-2xl">
  <Image
    src={bio.profileImage}
    alt="Tuwin Herath Squash Athlete Profile Photo"
    fill
    className="rounded-full object-cover object-[42%_20%] transition-transform duration-500 group-hover:scale-105"    sizes="(max-width: 640px) 296px, 380px"
    priority
  />
</div>
            </div>
          </div>
        </section>

        {spotlight && (
          <section id="partner-spotlight" aria-labelledby="partner-spotlight-title" className="relative z-10 border-b border-white/5 py-10 sm:py-14">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="partner-spotlight-title" className="text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl">Partner Spotlight</h2>
              <div className="flex flex-wrap items-center gap-4">
                {spotlightRotation.length > 1 && (
                  <button type="button" onClick={() => setSpotlightPaused((paused) => !paused)} className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white">
                    {spotlightPaused ? 'Resume rotation' : 'Pause rotation'}
                  </button>
                )}
                <Link href="/sponsors" className="text-sm font-bold text-cyan-accent hover:text-white">Meet all my partners <span aria-hidden="true">→</span></Link>
              </div>
            </div>
            <article
              onFocus={() => setSpotlightFocused(true)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setSpotlightFocused(false);
              }}
              className="overflow-hidden rounded-3xl border border-cyan-accent/30 bg-gradient-to-br from-[#122935] via-[#0c1721] to-[#0a1018] shadow-xl shadow-black/25">
              <div className="grid items-center gap-2 px-6 py-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-6 md:px-10 md:py-9">
                <a href={spotlight.website || "/sponsors"} target={spotlight.website ? "_blank" : undefined} rel={spotlight.website ? "noopener noreferrer" : undefined} aria-label={spotlight.website ? `Visit ${spotlight.name} website` : `View partners including ${spotlight.name}`} className="mx-auto flex h-36 w-full max-w-72 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-cyan-accent md:h-48">
                  <SponsorLogo src={spotlight.logo} alt="" width={288} height={192} unoptimized className="h-full w-full object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.5)]" />
                </a>
                <div className="min-w-0 pb-2 text-center md:py-0 md:text-left">
                  <h3 className="text-balance text-3xl font-black leading-tight text-white sm:text-4xl">{spotlight.name}</h3>
                  {spotlight.caption && <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-slate-200 md:mx-0">{spotlight.caption}</p>}
                  <a href={spotlight.website || "/sponsors"} target={spotlight.website ? "_blank" : undefined} rel={spotlight.website ? "noopener noreferrer" : undefined} className="mt-5 inline-flex items-center rounded-full bg-cyan-accent px-5 py-2.5 text-sm font-bold text-black hover:bg-white">
                    {spotlight.website ? "Visit Partner Website" : "View Partners"} <span aria-hidden="true" className="ml-2">{spotlight.website ? "↗" : "→"}</span>
                  </a>
                </div>
              </div>
              {sponsors.some((sponsor) => sponsor.name && sponsor.name !== spotlight.name) && (
                <div className="border-t border-white/10 bg-black/15 px-6 py-5 md:px-10">
                  <p className="mb-3 text-xs font-bold uppercase tracking-widest text-cyan-accent">Also supporting my tour</p>
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {sponsors.filter((sponsor) => sponsor.name && sponsor.name !== spotlight.name).map((sponsor) => (
                      <li key={sponsor.name} className="flex min-w-0 items-center gap-3">
                        <SponsorLogo src={sponsor.imageUrl} alt="" width={48} height={40} unoptimized className="h-10 w-12 shrink-0 object-contain" />
                        <span className="text-sm font-semibold text-slate-200">{sponsor.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          </section>
        )}

        {/* The two newest published news items appear here automatically; older stories stay in Media & Press. */}
        <section id="recent-updates" className="relative z-10 border-b border-white/5 py-12 sm:py-16">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-accent">Latest from the circuit</p>
              <h2 className="text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl">{settings.Introduction.News}</h2>
            </div>
            <Link href="/media" className="text-xs font-bold uppercase tracking-widest text-cyan-accent hover:text-white">All Media &amp; News →</Link>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {!recentUpdatesLoaded && recentUpdates.length === 0 ? (
              <p className="col-span-full py-8 text-sm text-slate-400" role="status">Loading latest news…</p>
            ) : recentUpdates.length === 0 ? (
              <p className="col-span-full py-8 text-sm text-slate-400" role="status">Latest updates are unavailable.</p>
            ) : recentUpdates.slice(0, 2).map((item) => (
              <article key={item.url} className="flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0c131d] p-4 shadow-lg transition-colors hover:border-cyan-accent/40 sm:p-5">
                <div>
                  <div className="mb-3 flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                    <span className="rounded-full bg-cyan-accent/10 px-2.5 py-1 text-cyan-accent">{item.source || 'Latest News'}</span>
                    <span className="text-slate-400">{item.date || 'Recent'}</span>
                  </div>
                  <a
                    href={item.pageUrl || item.url}
                    target={(item.pageUrl || item.url).startsWith('http') ? '_blank' : undefined}
                    rel={(item.pageUrl || item.url).startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="group mb-4 block overflow-hidden rounded-xl border border-white/10 bg-[#080d15] p-1 text-center transition-colors hover:border-cyan-accent/60"
                    aria-label={item.pageUrl ? `Open full newspaper page: ${item.title}` : `Read ${item.title}`}
                  >
                    <CoveragePhoto
                      src={item.imageUrl || '/tuwin-profile-2026.jpg'}
                      alt={item.pageUrl ? `Original full-page newspaper clipping: ${item.title}` : `Photograph accompanying ${item.title}`}
                      className={item.pageUrl ? 'mx-auto block h-auto max-h-[475px] w-auto max-w-full object-contain' : 'mx-auto block h-56 w-full object-contain sm:h-64'}
                      loading="lazy"
                      onError={(event) => {
                        if (!event.currentTarget.src.endsWith('/tuwin-profile-2026.jpg')) event.currentTarget.src = '/tuwin-profile-2026.jpg';
                      }}
                    />
                    {item.pageUrl && <span className="block bg-[#0b111b] px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-cyan-accent">Tap to read the full newspaper page</span>}
                  </a>
                  <h3 className="text-base font-extrabold uppercase leading-snug text-white sm:text-lg">{item.title}</h3>
                  {!item.pageUrl && <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-300 sm:text-sm">{item.description}</p>}
                </div>
                <div className="mt-5">
                  <a
                    href={item.pageUrl || item.url}
                    target={(item.pageUrl || item.url).startsWith('http') ? '_blank' : undefined}
                    rel={(item.pageUrl || item.url).startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="inline-flex text-xs font-bold uppercase tracking-wider text-cyan-accent hover:text-white"
                  >
                    {item.pageUrl ? 'View Full Newspaper →' : 'Read Article →'}
                  </a>
                  {articleCommentKey(item.pageUrl || item.url) === START_SATELLITE_ARTICLE ? (
                    <Link href={START_SATELLITE_ARTICLE + '#comments'} className="mt-4 block border-t border-white/10 pt-3 text-xs font-bold uppercase tracking-wider text-cyan-300 hover:text-white">Comments →</Link>
                  ) : (
                    <ArticleComments article={articleCommentKey(item.pageUrl || item.url)} compact />
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Impact Beyond Competition */}
        <section className="py-20 border-b border-white/5 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,211,238,0.08),transparent_42%)] pointer-events-none"></div>

          <div className="relative z-10 overflow-hidden rounded-3xl border border-cyan-accent/20 bg-[#0b111b] shadow-2xl shadow-cyan-950/20">
            <div className="absolute right-0 top-0 select-none text-[5rem] sm:text-[8rem] font-black uppercase leading-none tracking-tighter text-white/[0.025] pointer-events-none">
              IMPACT
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.65fr]">
              <div className="p-7 sm:p-10 lg:p-12">
                <div className="flex flex-wrap items-center gap-3 mb-6">
                  <span className="inline-flex items-center rounded-full bg-cyan-accent px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-black">
                    {settings.Recognition.Heading}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    {settings.Recognition.Date}
                  </span>
                </div>

                <p className="text-xs font-bold uppercase tracking-[0.28em] text-cyan-accent mb-3">
                  {settings.Recognition.Subtitle}
                </p>
                <h3 className="max-w-3xl text-2xl sm:text-3xl lg:text-4xl font-extrabold uppercase leading-tight tracking-tight text-white">
                  {settings.Recognition.Title}
                </h3>

                <p className="mt-6 max-w-3xl text-sm sm:text-base leading-relaxed text-slate-300">
                  {settings.Recognition.Description}
                </p>

                <div className="mt-7 flex flex-col sm:flex-row gap-3">
                  <a
                    href={settings.Recognition.LetterURL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-accent px-5 py-3 text-xs font-black uppercase tracking-wider text-black transition-all hover:bg-cyan-300 hover:-translate-y-0.5"
                  >
                    View Official Letter
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 3h7m0 0v7m0-7L10 14M5 7v12h12v-5" />
                    </svg>
                  </a>
                  <a
                    href={settings.Recognition.CoverageURL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-xs font-black uppercase tracking-wider text-white transition-all hover:border-cyan-accent/40 hover:bg-cyan-accent/5"
                  >
                    View Tournament Coverage
                  </a>
                </div>
              </div>

              <div className="border-t border-white/5 bg-white/[0.025] p-7 sm:p-10 lg:border-l lg:border-t-0 lg:p-12 flex flex-col justify-between gap-8">
                <div>
                  <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-accent/20 bg-cyan-accent/10 text-cyan-accent">
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">Recognition issued by</p>
                  <p className="mt-2 text-lg font-extrabold uppercase tracking-wide text-white">{settings.Recognition.Issuer}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{settings.Recognition.Signatory}</p>
                </div>

                <Image
                  unoptimized={settings.Recognition.PhotoURL.startsWith("https://")} src={settings.Recognition.PhotoURL}
                  alt={settings.Recognition.Caption}
                  width={1440}
                  height={1920}
                  sizes="(max-width: 1023px) 100vw, 350px"
                  className="h-auto w-full rounded-xl"
                />

                <dl className="space-y-4 border-t border-white/5 pt-6 text-xs">
                  <div>
                    <dt className="font-bold uppercase tracking-widest text-slate-500">Championship</dt>
                    <dd className="mt-1 font-semibold text-slate-200">{settings.Recognition.Championship}</dd>
                  </div>
                  <div>
                    <dt className="font-bold uppercase tracking-widest text-slate-500">Dates</dt>
                    <dd className="mt-1 font-semibold text-slate-200">{settings.Recognition.Dates}</dd>
                  </div>
                  <div>
                    <dt className="font-bold uppercase tracking-widest text-slate-500">Venue</dt>
                    <dd className="mt-1 font-semibold text-slate-200">{settings.Recognition.Venue}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        <section id="podiums" className="border-b border-white/5 py-16">
          <h2 className="mb-6 text-3xl font-extrabold uppercase tracking-tight text-white">
            {settings.Podiums.length} International Podium Finishes
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {settings.Podiums.map(({Event:event,Location:location,Result}, index) => (
              <article key={event+index} className="glass-card-layered rounded-2xl p-5">
                <p className="text-sm font-bold text-cyan-accent">{Result}</p>
                <h3 className="mt-2 text-lg font-bold text-white">{event}</h3>
                <p className="mt-2 text-sm text-slate-300">{location}</p>
              </article>
            ))}
          </div>
          {additionalTopFiveFinishes.length > 0 && (
            <div className="mt-10">
              <h3 className="mb-4 text-xl font-extrabold uppercase tracking-tight text-white">More Top-Five Finishes</h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {additionalTopFiveFinishes.map(({ name, venue, date, position }) => (
                  <li key={JSON.stringify([name, date, venue])} className="flex items-start gap-4 rounded-xl border border-white/10 p-4">
                    <span className="shrink-0 text-sm font-bold text-cyan-accent">{position}th place</span>
                    <div>
                      <p className="font-bold text-white">{name}</p>
                      <p className="mt-1 text-sm text-slate-300">
                        {[venue, date.slice(0, 4)].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* 2. Stats Section */}
        <section id="about" className="py-16 border-b border-white/5 relative">
          <div className="grid gap-6 grid-cols-2 sm:grid-cols-3">

            {/* Age Card */}
            <div className="glass-card-layered p-6 text-center relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-accent/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="absolute inset-0 opacity-[0.03] wave-contour-pattern pointer-events-none"></div>

              <p className="text-xs uppercase tracking-[0.25em] text-slate-400 mb-1 z-10 relative">Age</p>
              <p className="text-4xl font-extrabold text-cyan-accent tracking-tight md:text-5xl z-10 relative"><RollingNumber value={bio.age} /></p>
            </div>

            {/* Height Card */}
            <div className="glass-card-layered-orange p-6 text-center relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-orange-accent/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="absolute inset-0 opacity-[0.03] wave-contour-pattern pointer-events-none"></div>

              <p className="text-xs uppercase tracking-[0.25em] text-slate-400 mb-1 z-10 relative">Height</p>
              <p className="text-4xl font-extrabold text-orange-accent text-gradient-orange tracking-tight md:text-5xl z-10 relative">171<span className="text-lg">cm</span></p>
            </div>

            {/* PSA Joined Card */}
            <div className="glass-card-layered p-6 text-center relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-accent/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="absolute inset-0 opacity-[0.03] wave-contour-pattern pointer-events-none"></div>

              <p className="text-xs uppercase tracking-[0.25em] text-slate-400 mb-1 z-10 relative">PSA Joined</p>
              <p className="text-4xl font-extrabold text-white tracking-tight md:text-5xl z-10 relative">2023</p>
              <div className="mt-2 text-[9px] uppercase font-bold text-cyan-accent tracking-[0.1em] z-10 relative">Touring Professional</div>
            </div>

          </div>
        </section>

        {/* Upcoming Tournaments */}
        {tournaments.length > 0 && (
          <section className="py-16 border-b border-white/5 relative z-10">
            <div className="text-center md:text-left mb-10">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-accent mb-2">Tour Calendar</p>
              <Link href="/tournaments" className="inline-block group">
                <h3 className="text-3xl font-extrabold tracking-tight text-white uppercase md:text-4xl group-hover:text-cyan-accent transition-colors">
                  Upcoming Tournaments
                </h3>
              </Link>
            </div>

            <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {tournaments.slice(0, 3).map((t, idx) => (
                <div
                  key={`${t.name}-${idx}`}
                  className="glass-card-layered p-6 relative overflow-hidden group flex flex-col gap-4"
                >
                  <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-accent/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-lg font-bold uppercase tracking-wide text-white leading-snug">{t.name}</h4>
                    {t.logos.length > 0 && (
                      <div className="flex-shrink-0 flex items-center gap-1.5">
                        {t.logos.map((logo, logoIdx) => (
                          <div key={logoIdx} className="relative h-7 w-7 rounded-md overflow-hidden bg-white/95">
                            <Image
                              src={logo}
                              alt={`${t.name} logo ${logoIdx + 1}`}
                              fill
                              sizes="28px"
                              className="object-contain p-0.5"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {t.venue && (
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0 text-cyan-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {t.venue}
                    </div>
                  )}

                  <div className="text-xs text-slate-400">
                    {formatTournamentDateRange(t.startDate, t.endDate)}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-auto pt-2 border-t border-white/5">
                    {t.category && (
                      <span className="inline-block rounded-full bg-orange-accent/10 text-orange-accent px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest">
                        {t.category}
                      </span>
                    )}
                    {t.tournamentSize && (
                      <span className="inline-block rounded-full bg-white/5 text-slate-300 px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest">
                        {t.tournamentSize}
                      </span>
                    )}
                    <span className="inline-block rounded-full bg-cyan-accent/10 text-cyan-accent px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest">
                      Upcoming
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Biography Section */}
        <section id="bio" className="py-24 border-b border-white/5 relative overflow-hidden">

          {/* Large Ghosted Background Text */}
          <div className="absolute top-1/4 right-0 select-none pointer-events-none opacity-[0.015] text-[8rem] sm:text-[12rem] font-black uppercase tracking-widest text-white z-0">
            THE JOURNEY
          </div>

          <div className="flex flex-col lg:flex-row gap-12 items-start relative z-10">
            {/* Bio Column */}
            <div className="flex-1 space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-accent mb-2">Biography</p>
                <h3 className="text-3xl font-extrabold tracking-tight text-white uppercase md:text-4xl">
                  The Journey &amp; Legacy
                </h3>
              </div>
              <div className="h-[3px] w-16 bg-cyan-accent rounded-full"></div>

              <div className="space-y-4 text-justify text-slate-300 leading-relaxed text-sm sm:text-base">
                <p>{biography.description}</p>
              </div>

              {/* Languages Subgrid */}
              <div className="pt-4 grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-white/5 bg-white/5 p-4 relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-full h-[2px] bg-cyan-accent opacity-30"></div>
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">English</div>
                  <div className="text-sm font-bold text-cyan-accent">Fluent</div>
                </div>
                <div className="rounded-xl border border-white/5 bg-white/5 p-4 relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-full h-[2px] bg-cyan-accent opacity-30"></div>
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Sinhala</div>
                  <div className="text-sm font-bold text-cyan-accent">Fluent</div>
                </div>
              </div>
            </div>

            {/* Special Highlights */}
            <div className="flex-1 w-full space-y-6">
              {biography.highlights.map((highlight, idx) => {
                const isOrange = idx % 2 === 1;
                const icons = [
                  'M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222',
                  'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
                  'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
                ];
                return (
                  <div
                    key={`${highlight.heading}-${idx}`}
                    className={`relative overflow-hidden p-8 border bg-gradient-to-br to-transparent ${isOrange ? 'glass-card-layered-orange border-orange-accent/20 from-orange-accent/5' : 'glass-card-layered border-cyan-accent/20 from-cyan-accent/5'}`}
                  >
                    <div className="absolute right-4 top-2 text-7xl font-black text-white/5 select-none pointer-events-none">
                      #{String(idx + 1).padStart(2, '0')}
                    </div>

                    <div className="flex items-start gap-4">
                      <div className={`rounded-full p-3 ring-1 flex-shrink-0 ${isOrange ? 'bg-orange-accent/10 text-orange-accent ring-orange-accent/30' : 'bg-cyan-accent/10 text-cyan-accent ring-cyan-accent/30'}`}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d={icons[idx % icons.length]} />
                        </svg>
                      </div>

                      <div className="space-y-3">
                        {highlight.title && (
                          <span className={`inline-block rounded-full px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest ${isOrange ? 'bg-orange-accent text-white' : 'bg-cyan-accent text-black'}`}>
                            {highlight.title}
                          </span>
                        )}
                        <h4 className="text-xl font-bold tracking-tight text-white uppercase">
                          {highlight.heading}
                        </h4>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {highlight.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* World Ranking Chart */}
        {rankings.length > 0 && (
          <section id="rankings" className="scroll-mt-24 py-16 border-b border-white/5 relative z-10">
            <RankingChart rankings={rankings} />
          </section>
        )}

        {/* Coach & Club */}
        {coaches.length > 0 && (
          <section className="py-16 border-b border-white/5 relative z-10">
            <div className="text-center md:text-left mb-10">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-accent mb-2">Behind The Game</p>
              <h3 className="text-3xl font-extrabold tracking-tight text-white uppercase md:text-4xl">
                Coach &amp; Club
              </h3>
            </div>

            <div className="space-y-8">
              {coaches.map((coach, idx) => (
                <div
                  key={`${coach.name}-${idx}`}
                  className="glass-card-layered p-8 relative overflow-hidden grid grid-cols-1 md:grid-cols-2 gap-8"
                >
                  <div className="absolute inset-0 opacity-[0.02] wave-contour-pattern pointer-events-none"></div>

                  {/* Left: Image + Name + Biography */}
                  <div className="relative z-10 space-y-4 text-center md:text-left">
                    {coach.imageUrl && (
                      <div className="relative h-48 w-48 md:h-64 md:w-64 mx-auto md:mx-0 rounded-2xl overflow-hidden border border-cyan-accent/20 bg-white/5">
                        <Image
                          src={coach.imageUrl}
                          alt={coach.name}
                          fill
                          sizes="(max-width: 768px) 192px, 256px"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <h4 className="text-lg font-bold uppercase tracking-wide text-white">{coach.name}</h4>
                    {coach.biography && (
                      <div>
                        <p className={`text-sm text-slate-300 leading-relaxed text-justify ${expandedBios.has(idx) ? '' : 'line-clamp-5'}`}>
                          {coach.biography}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedBios((prev) => {
                              const next = new Set(prev);
                              if (next.has(idx)) {
                                next.delete(idx);
                              } else {
                                next.add(idx);
                              }
                              return next;
                            });
                          }}
                          className="mt-1 text-xs font-bold uppercase tracking-widest text-cyan-accent hover:text-cyan-300 transition-colors cursor-pointer"
                        >
                          {expandedBios.has(idx) ? 'See Less' : 'See More'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Right: Profile Points */}
                  {coach.profile.length > 0 && (
                    <div className="relative z-10">
                      <h5 className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-accent mb-4">Profile</h5>
                      <ul className="space-y-2.5">
                        {coach.profile.map((point, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-2 text-sm text-slate-300">
                            <svg
                              className="h-4 w-4 flex-shrink-0 mt-0.5 text-cyan-accent"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2.5}
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                            <span className="text-justify">{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4. Career Timeline & Achievements */}
        <section id="career" className="py-24 border-b border-white/5 space-y-16 relative overflow-hidden">

          {/* Large Ghosted Background Text */}
          <div className="absolute top-1/2 left-0 -translate-y-1/2 select-none pointer-events-none opacity-[0.015] text-[7rem] sm:text-[10rem] font-black uppercase tracking-widest text-white z-0">
            PSA WORLD TOUR
          </div>

          <div className="text-center relative z-10">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-accent mb-2">Tour Highlights</p>
            <h3 className="text-3xl font-extrabold tracking-tight text-white uppercase md:text-4xl">
              Career Achievements
            </h3>
            <p className="mx-auto mt-2 max-w-xl text-xs text-slate-400 uppercase tracking-widest">
              Proven results across international circuits and national representations.
            </p>
          </div>

          <div className="grid gap-6 grid-cols-1 md:grid-cols-3 relative z-10">
            {careerAchievements.map((achievement, idx) => {
              const isOrange = idx % 2 === 1;
              const icons = [
                'M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9',
                'M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222',
                'M13 10V3L4 14h7v7l9-11h-7z',
              ];
              return (
                <div
                  key={`${achievement.title}-${idx}`}
                  className={`p-6 relative overflow-hidden group flex flex-col justify-between ${isOrange ? 'glass-card-layered-orange' : 'glass-card-layered'}`}
                >
                  <div className={`absolute top-0 left-0 w-[4px] h-full ${isOrange ? 'bg-orange-accent' : 'bg-cyan-accent'}`}></div>
                  <div className={`absolute right-4 top-4 ${isOrange ? 'text-orange-accent/20' : 'text-cyan-accent/20'}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                      <path strokeLinecap="round" strokeLinejoin="round" d={icons[idx % icons.length]} />
                    </svg>
                  </div>

                  <div className="space-y-4">
                    <span className={`inline-block rounded-full px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest ${isOrange ? 'bg-orange-accent/10 text-orange-accent' : 'bg-cyan-accent/10 text-cyan-accent'}`}>
                      {achievement.title}
                    </span>
                    <h4 className="text-xl font-bold uppercase tracking-wide text-white">{achievement.heading}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {achievement.description}
                    </p>
                  </div>
                  {achievement.footer && (
                    <div className="mt-6 border-t border-white/5 pt-4 text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                      {achievement.footer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Competency & Timeline Highlights */}
          <div className="pt-8 grid gap-8 grid-cols-1 md:grid-cols-2 relative z-10">
            <div>
              <h4 className="text-lg font-extrabold uppercase tracking-wider text-white mb-4">Competency Blueprint</h4>
              <div className="space-y-3">
                {competencyPoints.map((point, idx) => (
                  <div key={idx} className="flex items-center gap-3 rounded-xl border border-white/5 bg-[#0d111a] px-4 py-3.5 hover:border-cyan-accent/30 transition-all duration-300">
                    <div className="h-2.5 w-2.5 rounded-full bg-cyan-accent shadow-sm shadow-cyan-accent"></div>
                    <span className="text-xs uppercase font-bold tracking-wider text-slate-200">{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-lg font-extrabold uppercase tracking-wider text-white mb-4">Elite Training History</h4>
              <div className="border-l-2 border-cyan-accent/20 pl-6 space-y-6 py-2">
                {trainingHistory.map((item, idx) => (
                  <div key={idx} className="relative group">
                    <div className="absolute -left-[31px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#06070a] border-2 border-cyan-accent">
                      <div className="h-1.5 w-1.5 rounded-full bg-cyan-accent"></div>
                    </div>
                    <div>
                      {item.title && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-orange-accent">{item.title}</span>
                      )}
                      <h5 className="text-sm font-bold text-white uppercase">{item.heading}</h5>
                      <p className="text-xs text-slate-400 mt-1">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Career Highlights Horizontal Interactive Timeline */}
        {timelineData.length > 0 && (
        <section id="timeline" className="py-20 border-b border-white/5 relative z-10">
          <div className="text-center mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-accent mb-2">Milestones</p>
            <h3 className="text-3xl font-extrabold tracking-tight text-white uppercase md:text-4xl">
              Career Highlights
            </h3>
            <p className="mx-auto mt-2 max-w-xl text-xs text-slate-400 uppercase tracking-widest">
              An interactive roadmap of Tuwin&apos;s professional squash journey.
            </p>
          </div>

          <div className="max-w-4xl mx-auto px-4">
            {/* Timeline Horizontal Line and Dots */}
            <div className="relative mb-12 flex items-center justify-between">
              {/* Connecting Line */}
              <div className="absolute left-0 right-0 top-1/2 h-[2px] bg-white/10 -translate-y-1/2 z-0"></div>
              <div
                className="absolute left-0 top-1/2 h-[2px] bg-gradient-to-r from-cyan-accent to-orange-accent -translate-y-1/2 z-0 transition-all duration-500 ease-out"
                style={{ width: `${(selectedYearIndex / (timelineData.length - 1)) * 100}%` }}
              ></div>

              {timelineData.map((item, idx) => {
                const isActive = idx === selectedYearIndex;
                const isVisited = idx < selectedYearIndex;
                return (
                  <button
                    key={item.year}
                    onClick={() => setSelectedYearIndex(idx)}
                    className="relative z-10 flex flex-col items-center group focus:outline-none cursor-pointer"
                  >
                    {/* Node Dot */}
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${isActive
                        ? 'bg-[#06070a] border-cyan-accent scale-110 shadow-lg shadow-cyan-accent/20'
                        : isVisited
                          ? 'bg-cyan-accent/10 border-cyan-accent/60 hover:border-cyan-accent'
                          : 'bg-[#06070a] border-white/20 hover:border-white/50'
                        }`}
                    >
                      <span className={`text-xs font-black transition-colors ${isActive ? 'text-cyan-accent font-black' : 'text-slate-400 group-hover:text-white'
                        }`}>
                        {item.year.substring(2)}
                      </span>

                      {/* Active Pulse Ring */}
                      {isActive && (
                        <span className="absolute -inset-1 rounded-full border border-cyan-accent/40 animate-ping opacity-75"></span>
                      )}
                    </div>
                    {/* Year Label */}
                    <span
                      className={`mt-2 text-xs font-bold uppercase tracking-wider transition-colors ${isActive ? 'text-cyan-accent' : 'text-slate-500 group-hover:text-slate-300'
                        }`}
                    >
                      {item.year}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Highlight Detail Card */}
            <div className="relative overflow-hidden">
              <div className="glass-card-layered p-8 border border-cyan-accent/20 bg-gradient-to-br from-cyan-accent/5 via-[#0d111a] to-transparent rounded-2xl shadow-xl transition-all duration-500 transform hover:scale-[1.01]">
                <div className="absolute right-6 top-4 text-7xl font-black text-white/5 select-none pointer-events-none">
                  {timelineData[selectedYearIndex].year}
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-4">
                  <div className="rounded-full bg-cyan-accent/10 p-3 text-cyan-accent ring-1 ring-cyan-accent/30 text-2xl">
                    {timelineData[selectedYearIndex].icon}
                  </div>
                  <div>
                    <span className="inline-block rounded-full bg-cyan-accent/10 text-cyan-accent px-3.5 py-0.5 text-[9px] font-extrabold uppercase tracking-widest mb-1">
                      {timelineData[selectedYearIndex].tag}
                    </span>
                    <h4 className="text-xl font-bold tracking-tight text-white uppercase font-sans">
                      {timelineData[selectedYearIndex].title}
                    </h4>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-sans">
                  {timelineData[selectedYearIndex].description}
                </p>
              </div>
            </div>
          </div>
        </section>
        )}

        {(testimonials.length > 0 || settings.Recommendations.length > 0) && (
          <section id="testimonials" className="relative overflow-hidden border-b border-white/5 py-24">
            <div className="pointer-events-none absolute -right-28 top-6 h-72 w-72 rounded-full bg-cyan-accent/10 blur-3xl" />
            <div className="relative mx-auto max-w-5xl px-6">
              <div className="mb-12 max-w-2xl">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-cyan-accent">Testimonials</p>
                <h2 className="text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl">
                  What the game says
                </h2>
              </div>

              <div className="grid gap-6">
                {testimonials.map((testimonial) => (
                  <article
                    key={`${testimonial.name}-${testimonial.sortOrder}`}
                    className="glass-card-layered relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] via-[#0d111a] to-cyan-accent/[0.04] p-6 sm:p-9"
                  >
                    <div className="absolute right-6 top-0 select-none font-serif text-[9rem] leading-none text-cyan-accent/10" aria-hidden="true">
                      &ldquo;
                    </div>
                    <div className="relative grid items-center gap-8 md:grid-cols-[220px_1fr]">
                      <div className="mx-auto w-full max-w-[220px]">
                        <div className="relative aspect-[18/19] overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl">
                          {testimonial.imageUrl ? (
                            <Image
                              src={testimonial.imageUrl}
                              alt={testimonial.name}
                              fill
                              sizes="(max-width: 767px) 220px, 220px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-5xl font-black text-cyan-accent/50">
                              {testimonial.name.charAt(0)}
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <blockquote className="text-base leading-8 text-slate-200 sm:text-lg">
                          {testimonial.quote}
                        </blockquote>
                        <div className="mt-7 border-t border-white/10 pt-5">
                          <h3 className="text-lg font-extrabold uppercase tracking-wide text-white">{testimonial.name}</h3>
                          {testimonial.credentials && (
                            <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-cyan-accent">
                              {testimonial.credentials}
                            </p>
                          )}
                          {testimonial.relationship && (
                            <p className="mt-2 text-sm text-slate-500">{testimonial.relationship}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              {settings.Recommendations.length > 0 && (
                <div id="recommendations" className="mt-12">
                  <h3 className="mb-6 text-xl font-extrabold uppercase tracking-tight text-white sm:text-2xl">Recommendation letters</h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {settings.Recommendations.map((letter) => (
                      <article key={letter.LetterURL} className="glass-card-layered flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                        <p className="text-xs font-bold uppercase tracking-wider text-cyan-accent">{letter.Date}</p>
                        <h4 className="mt-2 text-lg font-extrabold text-white">{letter.Name}</h4>
                        <p className="mt-1 text-sm leading-relaxed text-slate-400">{letter.Credentials}</p>
                        <blockquote className="my-5 flex-1 text-sm leading-relaxed text-slate-200">&ldquo;{letter.Quote}&rdquo;</blockquote>
                        <div className="flex flex-wrap items-center gap-3">
                          <a href={letter.LetterURL} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-2 rounded-lg border border-cyan-accent/30 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-cyan-accent transition hover:border-cyan-accent hover:bg-cyan-accent/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-accent">
                            {letter.Format === 'Redacted letter' || defaults.Recommendations.some(original => original.LetterURL === letter.LetterURL) ? 'View full letter' : letter.Format === 'Public excerpt' ? 'View letter excerpt' : 'View recommendation'} · PDF
                          </a>
                          {letter.LetterURL.startsWith('/') && !letter.LetterURL.startsWith('//') && (
                            <a href={letter.LetterURL} download className="inline-flex w-fit items-center rounded-lg border border-white/15 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-slate-200 hover:border-cyan-accent hover:text-cyan-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-accent">
                              Download PDF
                            </a>
                          )}
                        </div>
                        {(letter.Format === 'Redacted letter' || defaults.Recommendations.some(original => original.LetterURL === letter.LetterURL)) && (
                          <p className="mt-2 text-xs text-slate-400">Complete letter · private details redacted</p>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 5. Sponsors Section */}
        <section id="partners" className="sponsor-marquee-section py-24 border-b border-white/5 text-center px-6">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-slate-500 mb-12">
              Current Sponsors & Partners
            </h2>

            {sponsors.length > 0 && (
              <SponsorMarquee sponsors={sponsors} className="relative w-full overflow-hidden py-4" />
            )}
          </div>
        </section>

        {/* 6. Contact Section */}
        <section id="contact" className="py-24 border-b border-white/5 space-y-16">
          <div className="flex flex-col lg:flex-row gap-12 items-stretch">

            {/* Contact Details Card */}
            <div className="flex-1 glass-card-layered p-8 space-y-8 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute inset-0 opacity-[0.02] wave-contour-pattern pointer-events-none"></div>

              <div className="z-10 relative">
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-accent mb-2">Get In Touch</p>
                <h3 className="text-3xl font-extrabold tracking-tight text-white uppercase">
                  Let&apos;s Connect
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed mt-2">
                  For sponsorships, brand partnerships, coaching or media inquiries, contact Tuwin directly.
                </p>
              </div>

              <div className="space-y-4 z-10 relative">
                {/* Location */}
                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-cyan-accent/10 p-2.5 text-cyan-accent ring-1 ring-cyan-accent/30">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Locations</div>
                    <div className="text-sm text-slate-200 font-semibold">{contact.locations}</div>
                  </div>
                </div>

                {/* Email */}
                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-cyan-accent/10 p-2.5 text-cyan-accent ring-1 ring-cyan-accent/30">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Email Address</div>
                    <a href={`mailto:${contact.email}`} className="text-sm text-slate-200 hover:text-cyan-accent transition-colors font-semibold">
                      {contact.email}
                    </a>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-cyan-accent/10 p-2.5 text-cyan-accent ring-1 ring-cyan-accent/30">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.94.725l.548 2.2a1 1 0 01-.321.988l-1.305.98a10.582 10.582 0 004.872 4.872l.98-1.305a1 1 0 01.988-.321l2.2.548a1 1 0 01.725.94V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Phone Numbers</div>
                    <div className="text-sm text-slate-200 font-semibold">
                      {contact.phoneNumbers.map((phone, idx) => (
                        <React.Fragment key={phone}>
                          {idx > 0 && <span className="mx-2 text-slate-600">/</span>}
                          <a href={`tel:${phone}`} className="hover:text-cyan-accent transition-colors">{phone}</a>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* References note */}
              <div className="border-t border-white/5 pt-4 text-xs text-slate-400 italic z-10 relative">
                * References available upon request (CrossFit Ceylon Directors).
              </div>
            </div>

            {/* Quick Contact Form */}
            <div id="contact-form" className="scroll-mt-24 flex-1 glass-card-layered p-8 shadow-xl flex flex-col justify-between relative overflow-hidden">
              <div className="absolute inset-0 opacity-[0.02] wave-contour-pattern pointer-events-none"></div>

              <form
                name="tuwin-inquiry"
                method="POST"
                className="space-y-4 z-10 relative"
                onSubmit={handleInquirySubmit}
              >
                <p className="hidden" aria-hidden="true">
                  <label>
                    Do not fill this out: <input name="bot-field" tabIndex={-1} autoComplete="off" />
                  </label>
                </p>
                <div>
                  <label htmlFor="name" className="block text-[9px] uppercase font-bold text-slate-400 tracking-widest mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={inquiryForm.name}
                    onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#06070a] px-4 py-3 text-sm text-white focus:border-cyan-accent focus:ring-1 focus:ring-cyan-accent focus:outline-none transition-all duration-300"
                    placeholder="Enter your name"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-[9px] uppercase font-bold text-slate-400 tracking-widest mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={inquiryForm.email}
                    onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#06070a] px-4 py-3 text-sm text-white focus:border-cyan-accent focus:ring-1 focus:ring-cyan-accent focus:outline-none transition-all duration-300"
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="message" className="block text-[9px] uppercase font-bold text-slate-400 tracking-widest mb-1.5">
                    Message Details
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={4}
                    value={inquiryForm.message}
                    onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#06070a] px-4 py-3 text-sm text-white focus:border-cyan-accent focus:ring-1 focus:ring-cyan-accent focus:outline-none transition-all duration-300 resize-none"
                    placeholder="Specify sponsorship, coaching, or press details..."
                    required
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={inquiryStatus === 'sending'}
                  className="w-full items-center justify-center rounded-full bg-orange-accent py-4 text-xs font-bold uppercase tracking-widest text-white hover:bg-orange-600 transition-colors duration-300 shadow-md shadow-orange-accent/25 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {inquiryStatus === 'sending' ? 'Sending...' : 'Send Inquiry'}
                </button>

                {inquiryStatus === 'success' && (
                  <p className="text-center text-xs font-semibold uppercase tracking-widest text-cyan-accent">
                    Inquiry received. Thank you!
                  </p>
                )}
                {inquiryStatus === 'error' && (
                  <p className="text-center text-xs font-semibold uppercase tracking-widest text-red-400">
                    The form couldn’t send your inquiry. <a className="underline" href="mailto:tuwinosanda@gmail.com?subject=Website%20inquiry">Email Tuwin directly</a>.
                  </p>
                )}
              </form>
            </div>

          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-[#06070a] py-12 relative z-10">
        <div className="mx-auto w-full max-w-6xl px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="text-base font-bold uppercase tracking-widest text-white">
              {bioFirstName} <span className="text-cyan-accent">{bioLastName}</span>
            </p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">
              Professional Squash Athlete Portfolio
            </p>
            <a href="/letterhead" rel="nofollow" aria-label="Official Letterhead, password required"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg border border-cyan-accent/50 px-4 py-2 text-sm font-semibold text-cyan-accent hover:bg-cyan-accent hover:text-black focus-visible:outline-2">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="5" y="10" width="14" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
              </svg>
              Official Letterhead
            </a>
            <div className="flex gap-4 mt-3">
              <a href="https://www.instagram.com/tuwin.herath?igsh=MjZmNG84NDF5dGdn
" className="p-2 bg-white/5 rounded-full text-cyan-accent hover:bg-cyan-accent hover:text-black transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-instagram" viewBox="0 0 16 16">
                  <path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.9 3.9 0 0 0-1.417.923A3.9 3.9 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04 1.23.328 1.97.772 2.392A3.9 3.9 0 0 0 1.417 14.6c.51.198 1.09.333 1.942.372C5.555 14.99 5.827 15 8.001 15s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.9 3.9 0 0 0 1.416-.923c.445-.42.773-1.16.772-2.392.04-.852.048-1.124.048-3.297 0-2.174-.01-2.446-.048-3.297-.04-1.23-.328-1.97-.772-2.392a3.9 3.9 0 0 0-1.417-.923c-.51-.198-1.09-.333-1.942-.372C10.443.01 10.172 0 7.999 0zm-.08 1.44h.08c2.113 0 2.36.007 3.194.045.765.035 1.18.164 1.457.272.369.144.632.316.91.593s.45.541.592.91c.108.277.237.692.272 1.457.038.834.045 1.077.045 3.193v.08c0 2.113-.007 2.36-.045 3.194-.035.765-.164 1.18-.272 1.457a3.9 3.9 0 0 1-.91.593c-.277.108-.692.237-1.457.272-.834.038-1.077.045-3.193.045h-.08c-2.113 0-2.36-.007-3.194-.045-.765-.035-1.18-.164-1.457-.272a3.9 3.9 0 0 1-.91-.593c-.277-.108-.692-.237-1.457-.272-.834-.038-1.077-.045-3.193-.045h-.08c-2.113 0-2.36.007-3.194.045-.765.035-1.18.164-1.457.272-.369.144-.632.316-.91.593s-.45.541-.592.91c-.108.277-.237.692-.272 1.457-.038.834-.045 1.077-.045 3.193v.08c0 2.113.007 2.36.045 3.194.035.765.164 1.18.272 1.457.144.369.316.632.593.91s.541.45.91.592c.277.108.692.237 1.457.272.834.038 1.077.045 3.193.045zm0 2.456a3.906 3.906 0 1 0 0 7.812 3.906 3.906 0 0 0 0-7.812m0 5.837a1.931 1.931 0 1 1 0-3.862 1.931 1.931 0 0 1 0 3.862m4.93-4.831a1.156 1.156 0 1 1-2.31 0 1.156 1.156 0 0 1 2.31 0" />
                </svg>
              </a>
              <a
                href="https://wa.me/94784162429"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contact Tuwin Herath on WhatsApp"
                title="WhatsApp: +94 78 416 2429"
                className="p-2 bg-white/5 rounded-full text-cyan-accent hover:bg-[#25D366] hover:text-white transition-all"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93a7.898 7.898 0 0 0-2.327-5.607M7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.25a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.1-1.17-.578-1.353-.646-.182-.067-.315-.1-.445.1-.133.197-.513.646-.627.775-.116.133-.232.148-.43.05-1.17-.578-1.94-1.033-2.717-2.328-.205-.353.205-.329.59-1.096.067-.133.033-.247-.017-.346-.05-.1-.445-1.076-.61-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.197-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.1.133 1.398 2.137 3.39 2.997.473.205.842.327 1.129.418.474.151.905.129 1.246.078.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.047-.084-.18-.133-.38-.232"/>
                </svg>
              </a>
              <a href="mailto:tuwinosanda@gmail.com" className="p-2 bg-white/5 rounded-full text-cyan-accent hover:bg-cyan-accent hover:text-black transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-envelope" viewBox="0 0 16 16">
                  <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v.217l7 4.2 7-4.2V4a1 1 0 0 0-1-1zm13 2.383-4.708 2.825L15 11.105zm-.034 6.876-5.64-3.471L8 9.583l-1.326-.795-5.64 3.47A1 1 0 0 0 2 13h12a1 1 0 0 0 .966-.741M1 11.105l4.708-2.897L1 5.383z" />
                </svg>
              </a>
            </div>
            <p className="text-[10px] text-slate-500 mt-3">
              Designed with precision, focus, and clean athletic style.
            </p>
          </div>

          <div className="flex flex-col gap-1 text-xs text-slate-400 md:text-right">
            <p>© {new Date().getFullYear()} {bio.name}. Designed &amp; Developed by Zerone.</p>
            <p className="text-cyan-accent text-[10px] uppercase tracking-widest font-bold">
              ADEL &amp; WADA Certified Competitor
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

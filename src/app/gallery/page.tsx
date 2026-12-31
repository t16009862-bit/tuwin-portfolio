'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface GalleryCategory {
  key: string;
  label: string;
  images: string[];
}

export default function Gallery() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/gallery')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load gallery');
        return res.json();
      })
      .then((data: { categories: GalleryCategory[] }) => {
        // Newest column in the sheet is shown first
        if (!cancelled) setCategories([...data.categories].reverse());
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const allImages = categories.flatMap((category) =>
    category.images.map((src, idx) => ({
      src,
      alt: `${category.label} gallery photo ${idx + 1}`,
    }))
  );

  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i === null ? i : (i + 1) % allImages.length));
      if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i === null ? i : (i - 1 + allImages.length) % allImages.length));
    };

    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [lightboxIndex, allImages.length]);

  // Navigation Links - points back to homepage hashes
  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'About', href: '/#about' },
    { name: 'Career', href: '/#career' },
    { name: 'Tournaments', href: '/tournaments' },
    { name: 'Media', href: '/media' },
    { name: 'Gallery', href: '/gallery' },
    { name: 'Partners', href: '/sponsors' },
    { name: 'Contact', href: '/#contact' },
  ];

  return (
    <div className="relative min-h-screen bg-[#000000] text-white font-sans selection:bg-cyan-accent selection:text-black">
      {/* Background aurora gradients */}
      <div className="aurora-bg"></div>

      {/* Subtle overlay grid */}
      <div className="absolute inset-0 grid-overlay opacity-[0.15] pointer-events-none z-0"></div>

      {/* Repeating organic wave contour lines texture */}
      <div className="wave-contour-pattern"></div>

      {/* Header & Navigation */}
      <header className="animate-slide-down sticky top-0 z-50 border-b border-white/5 bg-[#000000]/80 backdrop-blur-md transition-all duration-300">
        <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 md:px-3 lg:px-6 xl:max-w-7xl flex items-center justify-between gap-2 py-4">
          <Link href="/" className="shrink-0 whitespace-nowrap text-sm max-[359px]:text-xs sm:text-xl md:text-sm lg:text-base xl:text-xl font-bold uppercase tracking-widest text-white hover:text-cyan-accent transition-colors">
            <Image src="/th-monogram.svg" alt="Tuwin Herath home" width={1279} height={970} className="h-auto w-11 shrink-0 sm:w-12" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden min-w-0 flex-1 items-center justify-evenly gap-1.5 whitespace-nowrap text-[10px] font-semibold uppercase text-slate-300 md:flex lg:gap-2 lg:text-xs lg:tracking-[0.08em] xl:gap-3 xl:tracking-[0.1em]">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className={`hover:text-cyan-accent transition-colors relative py-2 group ${link.href === '/gallery' ? 'text-cyan-accent' : ''}`}
              >
                {link.name}
                <span className={`absolute bottom-0 left-0 h-[2px] bg-cyan-accent transition-all duration-300 group-hover:w-full ${link.href === '/gallery' ? 'w-full' : 'w-0'}`}></span>
              </Link>
            ))}
          </nav>

          {/* CTA Header Button */}
          <Link
            href="/#contact-form"
            className="hidden rounded-full border border-cyan-accent/50 bg-cyan-accent/5 px-6 py-2 text-xs font-bold uppercase tracking-widest text-cyan-accent hover:bg-cyan-accent hover:text-black transition-all duration-300 xl:inline-flex shadow-sm hover:shadow-cyan-accent/20"
          >
            Get In Touch
          </Link>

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
            aria-label="Toggle Navigation Menu"
          >
            <span className="max-[359px]:sr-only">{isMobileMenuOpen ? 'Close' : 'Menu'}</span>
            <span className="text-lg">{isMobileMenuOpen ? '✕' : '☰'}</span>
          </button>
        </div>

        {/* Mobile Navigation Dropdown */}
        <div
          className={`md:hidden border-t border-white/5 bg-[#000000]/95 backdrop-blur-lg px-6 py-6 transition-all duration-300 ${isMobileMenuOpen ? 'block opacity-100' : 'hidden opacity-0'
            }`}
        >
          <div className="flex flex-col gap-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-200">
            <Link href="/coaching" onClick={() => setIsMobileMenuOpen(false)} className="inline-flex w-full items-center justify-center rounded-full bg-cyan-accent px-5 py-3 text-xs font-black uppercase tracking-widest text-black hover:bg-white">Get Coaching</Link>
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className="hover:text-cyan-accent py-2 transition-colors border-b border-white/5"
              >
                {link.name}
              </Link>
            ))}
            <Link
              href="/#contact-form"
              onClick={() => setIsMobileMenuOpen(false)}
              className="mt-4 inline-flex w-full items-center justify-center rounded-full border border-cyan-accent bg-cyan-accent/10 px-5 py-3 text-xs font-bold uppercase tracking-widest text-cyan-accent hover:bg-cyan-accent hover:text-black transition-all"
            >
              Get In Touch
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-6xl px-6 py-12 space-y-16">

        {/* Title Header */}
        <div className="text-center md:text-left py-6 relative z-10">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-accent mb-2">Gallery</p>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight text-white uppercase leading-none">
            ON &amp; OFF THE <span className="text-gradient-cyan-solid">COURT</span>
          </h1>
          <div className="mt-4 h-[3px] w-24 bg-[#00E5FF] rounded-full"></div>
        </div>

        {isLoading ? (
          <div className="py-20 text-center text-sm text-slate-400 uppercase tracking-widest font-bold">
            Loading gallery…
          </div>
        ) : loadError ? (
          <div className="py-20 text-center text-sm text-orange-accent uppercase tracking-widest font-bold">
            Unable to load gallery right now. Please try again later.
          </div>
        ) : categories.length === 0 ? (
          <div className="py-20 text-center text-sm text-slate-400 uppercase tracking-widest font-bold">
            No gallery categories yet.
          </div>
        ) : (
          <>
            {(() => {
              let imageCursor = 0;
              return categories.map((category, catIdx) => {
              const isOrange = catIdx % 2 === 1;
              const categoryStart = imageCursor;
              imageCursor += category.images.length;
              return (
                <section key={category.key} className="relative z-10 space-y-6">
                  <div className="flex items-center gap-4">
                    <h2 className="text-2xl font-extrabold tracking-tight text-white uppercase">
                      {category.label}
                    </h2>
                    <div className="h-px flex-1 bg-white/10"></div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500">
                      {category.images.length} Photos
                    </span>
                  </div>

                  {category.images.length > 0 ? (
                    <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                      {category.images.map((src, idx) => (
                        <button
                          key={`${category.key}-${idx}`}
                          type="button"
                          onClick={() => setLightboxIndex(categoryStart + idx)}
                          className={`relative aspect-square overflow-hidden rounded-2xl group cursor-pointer ${isOrange ? 'glass-card-layered-orange' : 'glass-card-layered'}`}
                        >
                          <Image
                            src={src}
                            alt={`${category.label} gallery photo ${idx + 1}`}
                            fill
                            sizes="(max-width: 768px) 50vw, 25vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className={`p-8 text-center text-sm text-slate-400 ${isOrange ? 'glass-card-layered-orange' : 'glass-card-layered'}`}>
                      No {category.label.toLowerCase()} photos yet.
                    </div>
                  )}
                </section>
              );
              });
            })()}
          </>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-[#000000] py-12 relative z-10">
        <div className="mx-auto w-full max-w-6xl px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <Link href="/" className="inline-flex"><Image src="/th-monogram.svg" alt="Tuwin Herath home" width={1279} height={970} className="h-auto w-16" /></Link>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-sans">
              Professional Squash Athlete Portfolio
            </p>
            <div className="flex gap-4 mt-3">
              <a href="https://www.instagram.com/tuwin.herath?igsh=MjZmNG84NDF5dGdn" className="p-2 bg-white/5 rounded-full text-cyan-accent hover:bg-cyan-accent hover:text-black transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-instagram" viewBox="0 0 16 16">
                  <path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.9 3.9 0 0 0-1.417.923A3.9 3.9 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04 1.23.328 1.97.772 2.392A3.9 3.9 0 0 0 1.417 14.6c.51.198 1.09.333 1.942.372C5.555 14.99 5.827 15 8.001 15s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.9 3.9 0 0 0 1.416-.923c.445-.42.773-1.16.772-2.392.04-.852.048-1.124.048-3.297 0-2.174-.01-2.446-.048-3.297-.04-1.23-.328-1.97-.772-2.392a3.9 3.9 0 0 0-1.417-.923c-.51-.198-1.09-.333-1.942-.372C10.443.01 10.172 0 7.999 0zm-.08 1.44h.08c2.113 0 2.36.007 3.194.045.765.035 1.18.164 1.457.272.369.144.632.316.91.593s.45.541.592.91c.108.277.237.692.272 1.457.038.834.045 1.077.045 3.193v.08c0 2.113-.007 2.36-.045 3.194-.035.765-.164 1.18-.272 1.457a3.9 3.9 0 0 1-.91.593c-.277.108-.692.237-1.457.272-.834.038-1.077.045-3.193.045h-.08c-2.113 0-2.36-.007-3.194-.045-.765-.035-1.18-.164-1.457-.272a3.9 3.9 0 0 1-.91-.593c-.277-.108-.692-.237-1.457-.272-.834-.038-1.077-.045-3.193-.045zm0 2.456a3.906 3.906 0 1 0 0 7.812 3.906 3.906 0 0 0 0-7.812m0 5.837a1.931 1.931 0 1 1 0-3.862 1.931 1.931 0 0 1 0 3.862M4.93-4.831a1.156 1.156 0 1 1-2.31 0 1.156 1.156 0 0 1 2.31 0" />
                </svg>
              </a>
              <a href="mailto:tuwinosanda@gmail.com" className="p-2 bg-white/5 rounded-full text-cyan-accent hover:bg-cyan-accent hover:text-black transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-envelope" viewBox="0 0 16 16">
                  <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v.217l7 4.2 7-4.2V4a1 1 0 0 0-1-1zm13 2.383-4.708 2.825L15 11.105zm-.034 6.876-5.64-3.471L8 9.583l-1.326-.795-5.64 3.47A1 1 0 0 0 2 13h12a1 1 0 0 0 .966-.741M1 11.105l4.708-2.897L1 5.383z" />
                </svg>
              </a>
            </div>
            <p className="text-[10px] text-slate-500 mt-3 font-sans">
              Designed with precision, focus, and clean athletic style.
            </p>
          </div>

          <div className="flex flex-col gap-1 text-xs text-slate-400 md:text-right font-sans">
            <p>© {new Date().getFullYear()} Tuwin Herath. Designed &amp; Developed by Zerone.</p>
            <p className="text-[10px] text-slate-500">All rights reserved. Unauthorized reproduction is prohibited.</p>
          </div>
        </div>
      </footer>

      {/* Lightbox */}
      {lightboxIndex !== null && allImages[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-sm p-4 sm:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <Image src="/th-monogram.svg" alt="TH emblem" width={183} height={139} className="pointer-events-none absolute left-4 top-4 z-10 h-auto w-11 sm:left-6 sm:top-6 sm:w-12" />
          {/* Close button */}
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close"
            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Prev button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((i) => (i === null ? i : (i - 1 + allImages.length) % allImages.length));
            }}
            aria-label="Previous image"
            className="absolute left-2 sm:left-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* Next button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((i) => (i === null ? i : (i + 1) % allImages.length));
            }}
            aria-label="Next image"
            className="absolute right-2 sm:right-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Image */}
          <div
            className="relative h-full max-h-[min(85vh,calc(100dvh_-_8rem))] w-full max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={allImages[lightboxIndex].src}
              alt={allImages[lightboxIndex].alt}
              fill
              sizes="100vw"
              className="object-contain"
              priority
            />
          </div>

          {/* Counter */}
          <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 text-xs font-bold uppercase tracking-widest text-white/60">
            {lightboxIndex + 1} / {allImages.length}
          </div>
        </div>
      )}
    </div>
  );
}

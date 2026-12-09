'use client';

import { type FormEvent, useEffect, useId, useState } from 'react';

export default function NewsletterSignup() {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const inputId = useId();

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/newsletter', { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((status) => setEnabled(status?.enabled === true))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fields.get('email'), website: fields.get('website') }),
      });
      const data = await response.json();
      setMessage(response.ok ? 'Check your inbox to confirm your subscription.' : data.error);
    } catch {
      setMessage('Could not connect. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!enabled) return null;
  return (
    <section className="mx-auto mb-8 w-full max-w-6xl rounded-2xl border border-cyan-accent/20 bg-[#0e121a] p-5 sm:p-8">
      <h2 className="text-xl font-bold text-white sm:text-2xl">Get Tuwin’s latest news</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">Get press releases, tournament news and sponsor announcements by email. Unsubscribe anytime.</p>
      <form className="mt-4 flex max-w-xl flex-col gap-3 sm:flex-row" onSubmit={subscribe}>
        <label className="sr-only" htmlFor={inputId}>Email address</label>
        <input id={inputId} name="email" type="email" autoComplete="email" placeholder="Email address" required maxLength={254} className="min-w-0 grow rounded-lg border border-white/20 bg-black/30 px-4 py-3 text-base text-white" />
        <input name="website" hidden tabIndex={-1} autoComplete="off" />
        <button disabled={busy} className="rounded-lg bg-cyan-accent px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? 'Sending…' : 'Subscribe'}</button>
      </form>
      <p role="status" className="mt-2 text-sm text-slate-300">{message}</p>
    </section>
  );
}

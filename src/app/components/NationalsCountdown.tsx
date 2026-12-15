import { useEffect, useState } from 'react';
import Link from 'next/link';

const MINUTES_PER_DAY = 24 * 60;
const DAY_MS = MINUTES_PER_DAY * 60_000;
const sriLankaDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Colombo',
});

export default function NationalsCountdown({ startDate, endDate }: { startDate: string; endDate: string }) {
  const [now, setNow] = useState<number | null>(null);
  const start = Date.parse(`${startDate}T00:00:00+05:30`);
  const lastDay = Date.parse(`${endDate}T00:00:00+05:30`);
  const expires = (Number.isFinite(lastDay) && lastDay >= start ? lastDay : start) + DAY_MS;

  useEffect(() => {
    const firstTick = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(firstTick);
      window.clearInterval(interval);
    };
  }, []);

  if (!Number.isFinite(start) || (now !== null && now >= expires)) return null;

  const minutesRemaining = now === null ? null : Math.max(0, Math.ceil((start - now) / 60_000));
  const units = minutesRemaining ? [
    { label: 'Days', value: Math.floor(minutesRemaining / MINUTES_PER_DAY) },
    { label: 'Hours', value: Math.floor((minutesRemaining % MINUTES_PER_DAY) / 60) },
    { label: 'Minutes', value: minutesRemaining % 60 },
  ] : [];

  return (
    <section
      aria-labelledby="nationals-countdown-title"
      className="mt-4 mb-3 flex flex-col items-center gap-3 rounded-2xl border border-cyan-accent/30 bg-[#0d1721] px-4 py-3 text-center sm:flex-row sm:justify-between sm:gap-5 sm:px-6 sm:text-left"
    >
      <div>
        <h2 id="nationals-countdown-title" className="text-base font-extrabold text-white sm:text-lg">
          Sri Lanka Squash Nationals
        </h2>
        <p className="mt-0.5 text-xs text-slate-200 sm:text-sm">
          {minutesRemaining === 0 ? 'Tournament dates ' : 'Starts '}
          <time dateTime={startDate}>{sriLankaDate.format(start)}</time>
          {minutesRemaining === 0 && expires > start + DAY_MS && (
            <> – <time dateTime={endDate}>{sriLankaDate.format(lastDay)}</time></>
          )}
        </p>
      </div>
      {units.length > 0 && (
        <dl role="timer" aria-label="Time until the first day in Sri Lanka" className="grid grid-cols-3 gap-2">
          {units.map(({ label, value }) => (
            <div key={label} className="min-w-16 rounded-lg bg-[#152732] px-2.5 py-1.5 text-center">
              <dt className="text-[11px] text-slate-200">{label}</dt>
              <dd className="text-xl leading-tight font-black text-cyan-accent tabular-nums sm:text-2xl">
                {String(value).padStart(2, '0')}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <Link href="/tournaments" className="shrink-0 text-sm font-semibold text-cyan-accent underline-offset-4 hover:underline">
        View tournaments
      </Link>
    </section>
  );
}

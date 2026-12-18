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

type CountdownTournament = {
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  drawDetails?: string;
};

export function selectCountdownTournament(tournaments: CountdownTournament[], now: number) {
  return tournaments
    .filter(({ status }) => status.trim().toLowerCase() === 'upcoming')
    .map((tournament) => {
      const start = Date.parse(`${tournament.startDate}T00:00:00+05:30`);
      const lastDay = Date.parse(`${tournament.endDate}T00:00:00+05:30`);
      const expires = (Number.isFinite(lastDay) && lastDay >= start ? lastDay : start) + DAY_MS;
      return { tournament, start, lastDay, expires };
    })
    .filter(({ start, expires }) => Number.isFinite(start) && now < expires)
    .sort((a, b) => a.start - b.start)[0];
}

export default function NationalsCountdown({ tournaments }: { tournaments: CountdownTournament[] }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const firstTick = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(firstTick);
      window.clearInterval(interval);
    };
  }, []);

  if (now === null) return null;
  const selected = selectCountdownTournament(tournaments, now);
  if (!selected) return null;
  const { tournament, start, lastDay, expires } = selected;
  const { name, startDate, endDate, drawDetails } = tournament;
  const title = name === 'Sri Lanka National Squash Championship 2026' ? 'Sri Lanka Squash Nationals' : name;
  const firstMatch = drawDetails?.split('\n')[0];
  const minutesRemaining = Math.max(0, Math.ceil((start - now) / 60_000));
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
          {title}
        </h2>
        <p className="mt-0.5 text-xs text-slate-200 sm:text-sm">
          {minutesRemaining === 0 ? 'Tournament dates ' : 'Starts '}
          <time dateTime={startDate}>{sriLankaDate.format(start)}</time>
          {minutesRemaining === 0 && expires > start + DAY_MS && (
            <> – <time dateTime={endDate}>{sriLankaDate.format(lastDay)}</time></>
          )}
        </p>
        {firstMatch && <p className="mt-1 text-xs text-slate-200 sm:text-sm">{firstMatch}</p>}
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

'use client';
import { useEffect, useState } from 'react';

const starts = Date.parse('2026-12-20T00:00:00+05:30');
const ends = Date.parse('2027-01-08T00:00:00+05:30');
const changeover = Date.parse('2026-12-26T00:00:00+05:30');
const colors = ['#facd79','#e65c62','#77c6a0','#f5e6bb'];
export function useHoliday() {
  const [phase, setPhase] = useState<'Christmas' | 'NewYear' | null>(null);
  useEffect(() => {
    const update = () => {
      const now = Date.now();
      setPhase(now < starts || now >= ends ? null : now < changeover ? 'Christmas' : 'NewYear');
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return phase;
}
export default function ChristmasTheme() {
  const active = useHoliday();
  const palette = active === 'NewYear' ? ['#facd79','#00e6f0','#fff0c7','#83c9ed'] : colors;
  if (!active) return null;
  return (
    <div className="th-christmas" data-season={active} aria-hidden="true">
      <div className="th-christmas-lights">
        {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: (i + 0.5) * 100 / 24 + '%', background: palette[i % palette.length], color: palette[i % palette.length], top: (i % 2 ? 7 : 2) + 'px' }} />)}
      </div>
      {Array.from({ length: 12 }, (_, i) => <span className="th-christmas-snow" key={i} style={{ left: ((i * 37 + 5) % 100) + '%', animationDuration: (15 + (i % 5) * 4) + 's', animationDelay: (-i * 2.7) + 's', width: (2 + i % 3) + 'px', height: (2 + i % 3) + 'px' }} />)}
    </div>
  );
}

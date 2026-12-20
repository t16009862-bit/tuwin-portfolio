'use client';
import { useEffect, useState } from 'react';

const starts = Date.parse('2026-12-20T00:00:00+05:30');
const ends = Date.parse('2026-12-27T00:00:00+05:30');
const colors = ['#facd79','#e65c62','#77c6a0','#f5e6bb'];
export default function ChristmasTheme() {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const update = () => setActive(Date.now() >= starts && Date.now() < ends);
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  if (!active) return null;
  return (
    <div className="th-christmas" aria-hidden="true">
      <div className="th-christmas-lights">
        {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: (i + 0.5) * 100 / 24 + '%', background: colors[i % colors.length], color: colors[i % colors.length], top: (i % 2 ? 7 : 2) + 'px' }} />)}
      </div>
      {Array.from({ length: 12 }, (_, i) => <span className="th-christmas-snow" key={i} style={{ left: ((i * 37 + 5) % 100) + '%', animationDuration: (15 + (i % 5) * 4) + 's', animationDelay: (-i * 2.7) + 's', width: (2 + i % 3) + 'px', height: (2 + i % 3) + 'px' }} />)}
    </div>
  );
}

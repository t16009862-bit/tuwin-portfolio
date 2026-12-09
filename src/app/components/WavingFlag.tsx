'use client';

import { type CSSProperties, useEffect, useRef } from 'react';

const FLAG_WIDTH = 720;
const FLAG_HEIGHT = 360;
const PADDING = 50;
const MOBILE_FOLDS = 24;


export default function WavingFlag() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const stripWidth = window.matchMedia('(max-width: 767px)').matches ? 8 : 4;
    const texture = new Image();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let lastPaint = 0;

    function surface(x: number, time: number) {
      const progress = x / FLAG_WIDTH;
      const phase = progress * 10 - time * 2.1;
      const depth = Math.sin(phase) * 0.75 + Math.sin(phase * 0.57 + 1.4) * 0.25;
      return {
        y: depth * progress * 33 + progress * 8,
        scale: 1 + depth * progress * 0.075,
        light: Math.cos(phase) * (0.28 + progress * 0.35),
      };
    }

    function paint(now: number) {
      if (now - lastPaint >= 32 || lastPaint === 0) {
        lastPaint = now;
        const time = motion.matches ? 0 : now / 1000;
        context!.resetTransform();
        context!.clearRect(0, 0, FLAG_WIDTH, FLAG_HEIGHT + PADDING * 2);

        for (let x = 0; x < FLAG_WIDTH; x += stripWidth) {
          const left = surface(x, time);
          const right = surface(x + stripWidth, time);
          const height = FLAG_HEIGHT * left.scale;
          const top = PADDING + left.y + (FLAG_HEIGHT - height) / 2;
          const slope = (right.y - left.y - FLAG_HEIGHT * (right.scale - left.scale) / 2) / stripWidth;
          const width = Math.min(stripWidth + 1, FLAG_WIDTH - x);
          context!.setTransform(1, slope, 0, 1, x, top);
          context!.drawImage(texture, x * texture.width / FLAG_WIDTH, 0,
            width * texture.width / FLAG_WIDTH, texture.height, 0, 0, width, height);
          context!.fillStyle = left.light < 0
            ? `rgba(10, 4, 2, ${-left.light})`
            : `rgba(255, 243, 215, ${left.light * 0.34})`;
          context!.fillRect(0, 0, width, height);
        }
        canvas!.dataset.painted = 'true';
      }
      if (!motion.matches) frame = requestAnimationFrame(paint);
    }

    function restart() {
      cancelAnimationFrame(frame);
      if (window.matchMedia('(max-width: 767px)').matches) return;
      if (!texture.complete || !texture.naturalWidth) return;
      lastPaint = 0;
      if (document.visibilityState === 'visible') frame = requestAnimationFrame(paint);
    }

    texture.onload = restart;
    texture.src = '/sri-lanka-flag.png';
    motion.addEventListener('change', restart);
    window.addEventListener('pageshow', restart);
    const phone = window.matchMedia('(max-width: 767px)');
    phone.addEventListener('change', restart);
    document.addEventListener('visibilitychange', restart);
    return () => {
      texture.onload = null;
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', restart);
      window.removeEventListener('pageshow', restart);
      phone.removeEventListener('change', restart);
      document.removeEventListener('visibilitychange', restart);
    };
  }, []);

  return (
    <div className="homepage-flag-background" aria-hidden="true">
      <div className="homepage-flag-cloth">
        <canvas ref={canvasRef} width={FLAG_WIDTH} height={FLAG_HEIGHT + PADDING * 2} />
      </div>
      <div className="homepage-flag-mobile">
        {Array.from({ length: MOBILE_FOLDS }, (_, index) => (
          <span key={index} style={{
            '--fold-width': `${100 / MOBILE_FOLDS}%`,
            '--flag-texture-width': `${MOBILE_FOLDS * 100}%`,
            '--flag-texture-position': `${100 * index / (MOBILE_FOLDS - 1)}%`,
            '--fold-delay': `${-0.14 * index}s`,
          } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}

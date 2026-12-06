import type { ComponentProps } from 'react';

type Props = ComponentProps<'img'> & { src: string; alt: string };

export default function CoveragePhoto({ src, alt, className, ...props }: Props) {
  return (
    <div className="relative isolate overflow-hidden bg-slate-800">
      <img
        src={src}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-xl"
      />
      <img {...props} src={src} alt={alt} className={`relative ${className ?? ''}`} />
    </div>
  );
}

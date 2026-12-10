'use client';

import Image from 'next/image';
import { useId, type ComponentProps } from 'react';

const SCYLLA_ASSET = '/sponsors/c3y6pm5spnw10t8tabem.png';

export default function SponsorLogo(props: ComponentProps<typeof Image>) {
  const maskId = useId();
  const { src, alt, width, height, fill, className } = props;
  if (typeof src !== 'string' || !src.endsWith(SCYLLA_ASSET)) return <Image {...props} />;

  return (
    <svg
      viewBox="0 0 440 220"
      width={fill ? '100%' : width}
      height={fill ? '100%' : height}
      className={fill ? `absolute inset-0 ${className ?? ''}` : className}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      <defs>
        <mask id={maskId} style={{ maskType: "luminance" }} maskUnits="userSpaceOnUse" x="0" y="0" width="440" height="220">
          <image href="/sponsors/scylla-zelus-wordmark-source.png" width="440" height="220" />
        </mask>
      </defs>
      <rect width="440" height="220" fill="white" mask={`url(#${maskId})`} />
    </svg>
  );
}

import Image from 'next/image';
import Link from 'next/link';

export default function ArticleNavigation({ backHref = '/media', backLabel = '← Media & Press' }: { backHref?: string; backLabel?: string }) {
  return (
    <nav aria-label="Article navigation" className="flex items-center justify-between gap-4 border-b border-white/15 pb-4">
      <Link href="/" aria-label="Tuwin Herath home" className="inline-flex min-h-11 shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-white">
        <Image src="/th-monogram.svg" alt="" width={183} height={139} className="h-auto w-11 sm:w-12" />
      </Link>
      <Link href={backHref} className="text-right text-sm text-cyan-accent hover:underline">{backLabel}</Link>
    </nav>
  );
}

'use client';

import { useEffect, useState } from 'react';

export default function OwnerBrandAccess() {
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/letterhead/session', { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => setOwner(data?.owner === true))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return <a href="/letterhead" rel="nofollow" className="mt-5 inline-flex min-h-11 items-center rounded-lg border border-white/30 px-4 py-2 text-sm font-semibold text-white hover:bg-white hover:text-black focus-visible:outline-2">
    {owner ? 'Private Brand Assets' : 'Owner sign-in'}
  </a>;
}

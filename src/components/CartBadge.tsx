'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/** Cart count is fetched client-side so pages themselves stay statically cacheable. Refreshes on every navigation. */
export default function CartBadge() {
  const [n, setN] = useState(0);
  const pathname = usePathname();
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch('/api/cart/count', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => alive && setN(Number(d.count) || 0))
        .catch(() => {});
    load();
    window.addEventListener('focus', load);
    return () => { alive = false; window.removeEventListener('focus', load); };
  }, [pathname]);
  return n > 0 ? <span className="badge">{n}</span> : null;
}

'use client';

import { useEffect } from 'react';

/**
 * Fades the home page sections in as they scroll into view. Content is visible without JavaScript:
 * the hidden starting state is only applied once this has run (html.hx-js).
 */
export default function Reveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.hx .reveal'));
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.documentElement.classList.add('hx-js');
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el, i) => {
      // Anything already on screen shows at once; the rest animates in, with a small stagger per row.
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in');
      else { el.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(el); }
    });
    return () => { io.disconnect(); document.documentElement.classList.remove('hx-js'); };
  }, []);
  return null;
}

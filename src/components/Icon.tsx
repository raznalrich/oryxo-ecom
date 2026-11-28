import type { SVGProps } from 'react';

export type IconName = 'search' | 'cart' | 'user' | 'pin' | 'phone' | 'whatsapp' | 'calendar' | 'mail' | 'gift' | 'percent' | 'truck' | 'google' | 'sparkle' | 'menu' | 'smile';

/** Small stroke icons (24x24). Decorative: aria-hidden. */
export default function Icon({ name, size = 20, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, focusable: false, ...rest };
  switch (name) {
    case 'search': return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.6-4.6" /></svg>;
    case 'cart': return <svg {...common}><path d="M3 9h18l-1.6 11H4.6L3 9z" /><path d="M8 9l3-5M16 9l-3-5" /></svg>;
    case 'user': return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>;
    case 'pin': return <svg {...common}><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>;
    case 'phone': return <svg {...common}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" /></svg>;
    case 'whatsapp': return <svg {...common}><path d="M3 21l1.6-4.8A9 9 0 1112 21a9 9 0 01-4.3-1.1L3 21z" /><path d="M9 9.5c.5 2.5 2.5 4.5 5 5l1.2-1.2-1.8-1-.9.7a4 4 0 01-1.9-1.9l.7-.9-1-1.8L9 9.5z" /></svg>;
    case 'calendar': return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>;
    case 'mail': return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>;
    case 'gift': return <svg {...common}><rect x="3" y="8" width="18" height="4" /><path d="M5 12h14v9H5zM12 8v13" /><path d="M12 8C10 4 6 5 7 8c.5 1.5 3 1 5 0zm0 0c2-4 6-3 5 0-.5 1.5-3 1-5 0z" /></svg>;
    case 'percent': return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M9 15l6-6" /><circle cx="9.5" cy="9.5" r="1" /><circle cx="14.5" cy="14.5" r="1" /></svg>;
    case 'truck': return <svg {...common}><path d="M2 6h11v10H2zM13 9h4l3 3v4h-7z" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></svg>;
    case 'sparkle': return <svg {...common}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z" /></svg>;
    case 'smile': return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M8 14.5c1.2 1.6 2.4 2.3 4 2.3s2.8-.7 4-2.3" /><path d="M9 10h.01M15 10h.01" strokeWidth="2.6" /></svg>;
    case 'menu': return <svg {...common}><path d="M4 6h16M4 12h16M4 18h16" /></svg>;
    case 'google':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...rest}>
          <defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4285f4" /><stop offset=".4" stopColor="#ea4335" /><stop offset=".7" stopColor="#fbbc05" /><stop offset="1" stopColor="#34a853" /></linearGradient></defs>
          <text x="12" y="19" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="22" fill="url(#gg)">G</text>
        </svg>
      );
  }
}

import Link from 'next/link';
import type { Locale, Product } from '@/lib/types';
import { href, money } from '@/lib/i18n';
import { mediaUrl } from '@/lib/media';
import { catCopy } from '@/lib/site-copy';

export function Price({ p, l }: { p: Product; l: Locale }) {
  return (
    <span className="price">
      {money(p.price, p.currency, l)}
      {p.price !== null && p.regularPrice !== null && p.regularPrice > p.price ? <del>{money(p.regularPrice, p.currency, l)}</del> : null}
    </span>
  );
}

/** Shop card: soft grey stage, "BEST SELLER" badge, name and price. */
export default function ProductCard({ p, l }: { p: Product; l: Locale }) {
  const img = mediaUrl(p.images[0]);
  const best = p.categories.includes('best-sellers');
  return (
    <Link className="pc" href={href(l, `/customize/${p.slug}`)}>
      {best ? <span className="pc-badge">{catCopy.bestSeller[l]}</span> : null}
      <span className="pc-img">{img ? <img src={img} alt={p.name} loading="lazy" /> : <span className="pc-noimg">{l === 'ar' ? 'الصورة قريباً' : 'Image coming soon'}</span>}</span>
      <span className="pc-body">
        <h3>{p.name}</h3>
        <Price p={p} l={l} />
      </span>
    </Link>
  );
}

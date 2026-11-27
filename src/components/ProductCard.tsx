import Link from 'next/link';
import type { Locale, Product } from '@/lib/types';
import { href, money } from '@/lib/i18n';
import { mediaUrl } from '@/lib/media';

export function Price({ p, l }: { p: Product; l: Locale }) {
  return (
    <span className="price">
      {money(p.price, p.currency, l)}
      {p.price !== null && p.regularPrice !== null && p.regularPrice > p.price ? <del>{money(p.regularPrice, p.currency, l)}</del> : null}
    </span>
  );
}

export default function ProductCard({ p, l }: { p: Product; l: Locale }) {
  const img = mediaUrl(p.images[0]);
  return (
    <Link className="card" href={href(l, `/customize/${p.slug}`)}>
      <div className="thumb">{img ? <img src={img} alt={p.name} loading="lazy" /> : null}</div>
      <div className="body">
        <h3>{p.name}</h3>
        <Price p={p} l={l} />
      </div>
    </Link>
  );
}

import type { Locale } from '@/lib/types';
import Icon, { type IconName } from './Icon';

interface Item { icon: string; title: Record<Locale, string>; sub: Record<Locale, string> }

/** Trust strip (customers, products, prices, shipping, support). */
export default function TrustBar({ items, l }: { items: Item[]; l: Locale }) {
  return (
    <section className="hp-trust" aria-label="Why Merchlist">
      <ul className="mh-wrap">
        {items.map((x) => (
          <li key={x.icon}>
            <span className="ico"><Icon name={x.icon as IconName} size={26} /></span>
            <span><strong>{x.title[l]}</strong><small className={x.icon === 'google' ? 'stars' : ''}>{x.sub[l]}</small></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

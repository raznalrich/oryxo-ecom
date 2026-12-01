'use client';

import Link from 'next/link';
import { useState } from 'react';

export interface BestsellerCard {
  slug: string; group: 'apparel' | 'bags' | 'more'; name: string; category: string; image: string;
  price: string; regular: string | null; discount: number | null; swatches: string[]; href: string; designHref: string;
}

type Tab = 'all' | BestsellerCard['group'];

/** Home page bestseller grid with filter tabs. */
export default function Bestsellers({ cards, labels }: {
  cards: BestsellerCard[];
  labels: { all: string; apparel: string; bags: string; more: string; customize: string; bestseller: string; filter: string };
}) {
  const [tab, setTab] = useState<Tab>('all');
  const tabs: [Tab, string][] = [['all', labels.all], ['apparel', labels.apparel], ['bags', labels.bags], ['more', labels.more]];
  const present = new Set(cards.map((c) => c.group));
  return (
    <>
      <div className="hx-tabs" role="tablist" aria-label={labels.filter}>
        {tabs.filter(([k]) => k === 'all' || present.has(k as BestsellerCard['group'])).map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      <div className="hx-grid" role="tabpanel">
        {cards.map((c, i) => (
          <article key={c.slug} className="hx-card" hidden={tab !== 'all' && c.group !== tab}>
            <div className="hx-media">
              {c.discount ? <span className="hx-badge">-{c.discount}%</span> : null}
              {i === 0 ? <span className="hx-badge alt">{labels.bestseller}</span> : null}
              <img src={c.image} alt="" loading="lazy" />
              <Link className="hx-quick" href={c.designHref} tabIndex={-1}>✦ {labels.customize}</Link>
            </div>
            <div className="hx-body">
              <span className="hx-catname">{c.category}</span>
              <h3><Link href={c.href}>{c.name}</Link></h3>
              <div className="hx-row">
                <span className="hx-price" dir="ltr">{c.price}{c.regular ? <s>{c.regular}</s> : null}</span>
                {c.swatches.length ? <span className="hx-sw" aria-hidden="true">{c.swatches.map((s) => <i key={s} style={{ background: s }} />)}</span> : null}
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

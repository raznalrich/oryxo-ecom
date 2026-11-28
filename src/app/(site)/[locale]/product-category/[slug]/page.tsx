import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCategories, getProducts, getTags, termName } from '@/lib/catalog';
import { categoryBanner, categoryMeta } from '@/lib/asset-folders';
import { COLOUR_HEX } from '@/lib/design-config';
import { href, isLocale } from '@/lib/i18n';
import { TILES, catCopy, categoryTrust } from '@/lib/site-copy';
import { mediaUrl } from '@/lib/media';
import type { Locale, Product } from '@/lib/types';
import ProductCard from '@/components/ProductCard';
import Pager from '@/components/Pager';
import SortSelect from '@/components/SortSelect';
import TrustBar from '@/components/TrustBar';

export const revalidate = 60;
const PER = 24;

type SP = { page?: string; sort?: string; tag?: string; color?: string };
const SORTS = ['best', 'new', 'price-asc', 'price-desc', 'name'] as const;
type Sort = (typeof SORTS)[number];

const colourOf = (p: Product): string[] => {
  const k = Object.keys(p.attributes).find((a) => ['color', 'colour', 'لون'].includes(a.trim().toLowerCase()));
  return k ? p.attributes[k].split(/[,،|/]/).map((x) => x.trim()).filter(Boolean) : [];
};

export async function generateMetadata({ params }: { params: { locale: string; slug: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const cat = (await getCategories()).find((c) => c.slug === params.slug);
  const meta = categoryMeta()[params.slug];
  const l = params.locale;
  const title = meta ? `${l === 'ar' ? meta.eyebrowAr : meta.eyebrow} ${l === 'ar' ? meta.titleAr : meta.title}` : cat ? termName(cat, l) : '';
  return cat ? { title, description: cat.description || undefined, alternates: { canonical: href(l, `/product-category/${cat.slug}`) } } : {};
}

export default async function Category({ params, searchParams }: { params: { locale: string; slug: string }; searchParams: SP }) {
  if (!isLocale(params.locale)) notFound();
  const l: Locale = params.locale;
  const [cats, all, tags] = await Promise.all([getCategories(), getProducts(l), getTags()]);
  const cat = cats.find((c) => c.slug === params.slug);
  if (!cat) notFound();

  const meta = categoryMeta()[cat.slug];
  const banner = categoryBanner(cat.slug);
  const eyebrow = meta ? (l === 'ar' ? meta.eyebrowAr : meta.eyebrow) : '';
  const title = meta ? (l === 'ar' ? meta.titleAr : meta.title) : termName(cat, l);

  const inCat = all.filter((p) => p.categories.includes(cat.slug));
  const tag = searchParams.tag ?? '';
  const color = (searchParams.color ?? '').toLowerCase();
  const sort: Sort = (SORTS as readonly string[]).includes(searchParams.sort ?? '') ? (searchParams.sort as Sort) : 'best';

  // Filters offered: tags and colours that actually occur in this category.
  const tagCount = new Map<string, number>();
  const colourCount = new Map<string, number>();
  for (const p of inCat) {
    p.tags.forEach((t) => tagCount.set(t, (tagCount.get(t) ?? 0) + 1));
    colourOf(p).forEach((c) => colourCount.set(c.toLowerCase(), (colourCount.get(c.toLowerCase()) ?? 0) + 1));
  }
  const chips = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([slug]) => ({ slug, name: termName(tags.find((t) => t.slug === slug) ?? { slug, names: {} }, l) }));
  const swatches = [...colourCount.entries()].filter(([c]) => COLOUR_HEX[c]).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([c]) => c);

  let list = inCat.filter((p) => (!tag || p.tags.includes(tag)) && (!color || colourOf(p).some((c) => c.toLowerCase() === color)));
  const rank = (p: Product, c: string) => (p.categories.includes(c) ? 0 : 1);
  list = [...list].sort((a, b) => {
    if (sort === 'price-asc') return (a.price ?? 1e9) - (b.price ?? 1e9);
    if (sort === 'price-desc') return (b.price ?? -1) - (a.price ?? -1);
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'new') return rank(a, 'new-arrivals') - rank(b, 'new-arrivals');
    return rank(a, 'best-sellers') - rank(b, 'best-sellers');
  });

  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number(searchParams.page) || 1));
  const items = list.slice((page - 1) * PER, page * PER);

  const base = href(l, `/product-category/${cat.slug}`);
  const q = (over: Partial<Record<keyof SP, string | null>>) => {
    const p = new URLSearchParams();
    const cur: SP = { sort: sort === 'best' ? undefined : sort, tag: tag || undefined, color: color || undefined, ...over } as SP;
    (Object.keys(cur) as (keyof SP)[]).forEach((k) => { const v = cur[k]; if (v) p.set(k, v); });
    const s = p.toString();
    return base + (s ? `?${s}` : '');
  };
  const filtered = !!(tag || color);
  const sortOptions = [
    { value: 'best', label: catCopy.sortBest[l] }, { value: 'new', label: catCopy.sortNew[l] },
    { value: 'price-asc', label: catCopy.sortPriceAsc[l] }, { value: 'price-desc', label: catCopy.sortPriceDesc[l] }, { value: 'name', label: catCopy.sortName[l] },
  ];

  return (
    <>
      <section className="cat-hero">
        {banner ? <img src={mediaUrl(banner)} alt="" fetchPriority="high" /> : null}
        <div className="cat-hero-copy">
          <h1>{eyebrow ? <span>{eyebrow}</span> : null}<strong>{title}</strong></h1>
          <i aria-hidden="true" />
        </div>
      </section>

      <TrustBar items={categoryTrust as never} l={l} />

      <div className="cat-wrap">
        <aside className="cat-side" aria-label={catCopy.merchandise[l]}>
          <div className="side-box">
            <h2>{catCopy.merchandise[l]}</h2>
            <ul>
              {TILES.slice(0, 5).map((t) => <li key={t.slug}><Link className={t.slug === cat.slug ? 'on' : ''} href={href(l, `/product-category/${t.slug}`)}>{t.label[l]}</Link></li>)}
            </ul>
            <details open={TILES.slice(5).some((t) => t.slug === cat.slug)}>
              <summary><span className="more">{catCopy.showAll[l]}</span><span className="less">{catCopy.showLess[l]}</span></summary>
              <ul>
                {TILES.slice(5).map((t) => <li key={t.slug}><Link className={t.slug === cat.slug ? 'on' : ''} href={href(l, `/product-category/${t.slug}`)}>{t.label[l]}</Link></li>)}
              </ul>
            </details>
          </div>

          {swatches.length > 0 && (
            <div className="side-box">
              <h2>{catCopy.color[l]}</h2>
              <div className="swatches">
                {swatches.map((c) => (
                  <Link key={c} href={q({ color: color === c ? null : c, page: null })} className={`sw ${color === c ? 'on' : ''}`} style={{ background: COLOUR_HEX[c] }} title={c} aria-label={c} aria-pressed={color === c} />
                ))}
              </div>
            </div>
          )}
        </aside>

        <section className="cat-main">
          {chips.length > 0 && (
            <ul className="chips">
              {chips.map((c) => (
                <li key={c.slug}><Link className={tag === c.slug ? 'on' : ''} href={q({ tag: tag === c.slug ? null : c.slug, page: null })}>{c.name}</Link></li>
              ))}
            </ul>
          )}
          <div className="cat-bar">
            <p><strong>{total}</strong> {catCopy.products[l]}{filtered ? <> · <Link href={q({ tag: null, color: null, page: null })}>{catCopy.clear[l]}</Link></> : null}</p>
            <SortSelect value={sort} options={sortOptions} label={catCopy.sort[l]} />
          </div>
          {items.length === 0 ? <p>{catCopy.empty[l]}</p> : <div className="pgrid">{items.map((p) => <ProductCard key={p.key} p={p} l={l} />)}</div>}
          <Pager page={page} pages={pages} url={(n) => q({ page: n > 1 ? String(n) : null })} />
        </section>
      </div>
    </>
  );
}

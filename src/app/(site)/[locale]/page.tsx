import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { href, isLocale, money } from '@/lib/i18n';
import { TILES } from '@/lib/site-copy';
import { mediaUrl } from '@/lib/media';
import { brandLogos, categoryImage } from '@/lib/asset-folders';
import { getProduct } from '@/lib/catalog';
import { COLOUR_HEX } from '@/lib/design-config';
import { BESTSELLERS, DESIGN_PRODUCT, HERO_PRODUCTS, HOME_CATEGORIES, homeCopy as c } from '@/lib/home-copy';
import type { Locale, Product } from '@/lib/types';
import Bestsellers, { type BestsellerCard } from '@/components/home/Bestsellers';
import Reveal from '@/components/home/Reveal';
import '@/app/home-v2.css';

export const revalidate = 60;

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const ar = params.locale === 'ar';
  return {
    title: { absolute: ar ? 'oryxo - تيشرتات وهدايا ومنتجات ترويجية مخصصة' : 'oryxo - Custom T-shirts, Gifts, Merch And Promotional Products' },
    alternates: { canonical: href(ar ? 'ar' : 'en', '/'), languages: { en: '/', ar: '/ar' } },
  };
}

/** Best picture for a card: a local (assets folder) photo, else the first editor view, else the catalogue photo. */
function picture(p: Product): string {
  const local = p.images.find((s) => s.startsWith('/assets/') || s.startsWith('/img/'));
  return mediaUrl(local ?? p.customizeImages?.[0] ?? p.images[0] ?? '');
}

const swatches = (p: Product) =>
  (p.attributes.color ?? p.attributes.Color ?? '').split(',').map((s) => COLOUR_HEX[s.trim().toLowerCase()]).filter(Boolean).slice(0, 4) as string[];

const categoryLabel = (p: Product, l: Locale) => TILES.find((t) => p.categories.includes(t.slug))?.label[l] ?? '';

function Arrow() {
  return <svg className="hx-arr" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
}

const STEP_ICONS = [
  <path key="a" d="M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0Z" />,
  <path key="b" d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />,
  <g key="c"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7z" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></g>,
];
const STEP_BG = ['#fff3b8', '#ffd6e4', '#d6ebff'];

export default async function Home({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const brands = brandLogos();
  const designHref = (slug: string) => `${href(l, '/design')}?product=${encodeURIComponent(slug)}`;

  const [hero, best] = await Promise.all([
    Promise.all(HERO_PRODUCTS.map((s) => getProduct(l, s))),
    Promise.all(BESTSELLERS.map(async (b) => ({ b, p: await getProduct(l, b.slug) }))),
  ]);
  const heroPics = hero.filter((p): p is Product => !!p).map(picture);

  const cards: BestsellerCard[] = best
    .filter((x): x is { b: (typeof BESTSELLERS)[number]; p: Product } => !!x.p && x.p.price !== null)
    .map(({ b, p }) => ({
      slug: p.slug, group: b.group, name: p.name, category: categoryLabel(p, l), image: picture(p),
      price: money(p.price, p.currency, l),
      regular: p.regularPrice && p.regularPrice > (p.price ?? 0) ? money(p.regularPrice, p.currency, l) : null,
      discount: p.regularPrice && p.price !== null && p.regularPrice > p.price ? Math.round((1 - p.price / p.regularPrice) * 100) : null,
      swatches: swatches(p), href: href(l, `/customize/${p.slug}`), designHref: designHref(p.slug),
    }));

  return (
    <div className="hx">
      <Reveal />

      {/* ------------------------------------------------ hero */}
      <section className="hx-hero">
        <div className="hx-wrap hx-hero-grid">
          <div>
            <span className="hx-eyebrow"><b>{c.eyebrowTag[l]}</b> {c.eyebrow[l]}</span>
            <h1>
              {c.h1a[l]}<br />
              {c.h1b[l]} <span className="hx-hl">{c.h1hl[l]}</span><br />
              <span className="hx-grad">{c.h1c[l]}</span>
            </h1>
            <p className="hx-lead">{c.lead[l]}</p>
            <div className="hx-ctas">
              <Link className="hx-btn sun" href={designHref(DESIGN_PRODUCT)}>{c.startDesigning[l]} <Arrow /></Link>
              <Link className="hx-btn ghost" href={href(l, '/products')}>{c.browse[l]}</Link>
            </div>
            <p className="hx-proof"><span className="hx-stars" aria-hidden="true">★★★★★</span> {c.proof[l]}</p>
          </div>

          <div className="hx-stage" aria-hidden="true">
            {heroPics.map((src, i) => <div key={src} className={`hx-tile t${i + 1}`}><img src={src} alt="" {...(i === 0 ? { fetchPriority: 'high' as const } : {})} /></div>)}
            <div className="hx-chip c1"><i>✓</i><div>{c.chip1[l]}<small>{c.chip1s[l]}</small></div></div>
            <div className="hx-chip c2"><i>⚡</i><div>{c.chip2[l]}<small>{c.chip2s[l]}</small></div></div>
            <div className="hx-chip c3"><i>🎨</i><div>{c.chip3[l]}<small>{c.chip3s[l]}</small></div></div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ brands */}
      {brands.length ? (
        <section className="hx-brands" aria-label={c.brands[l]}>
          <div className="hx-brands-label">{c.brands[l]}</div>
          <div className="hx-marquee" dir="ltr">
            {[0, 1].map((copy) => brands.map((b) => (
              <span key={`${copy}-${b.src}`} aria-hidden={copy === 1 || undefined}><img src={mediaUrl(b.src)} alt={copy === 0 ? b.name : ''} loading="lazy" /></span>
            )))}
          </div>
        </section>
      ) : null}

      {/* ------------------------------------------------ categories */}
      <section className="hx-block">
        <div className="hx-wrap">
          <div className="hx-head reveal">
            <div>
              <span className="hx-kicker">{c.catKicker[l]}</span>
              <h2>{c.catTitle[l]}</h2>
              <p>{c.catSub[l]}</p>
            </div>
            <Link className="hx-more" href={href(l, '/products')}>{c.allCats[l]} <Arrow /></Link>
          </div>
          <div className="hx-bento">
            {HOME_CATEGORIES.map((cat) => {
              const img = categoryImage(cat.slug) ?? TILES.find((t) => t.slug === cat.slug)?.img;
              return (
                <Link key={cat.slug} className={`hx-cat reveal ${cat.size ?? ''}`} style={{ background: cat.bg }} href={href(l, `/product-category/${cat.slug}`)}>
                  <div><h3>{cat.label[l]}</h3><div className="hx-n">{cat.sub[l]}</div></div>
                  <span className="hx-go"><Arrow /></span>
                  {img ? <img src={mediaUrl(img)} alt="" loading="lazy" /> : null}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ how it works */}
      <section className="hx-block hx-steps-sec">
        <div className="hx-wrap">
          <div className="hx-head reveal">
            <div>
              <span className="hx-kicker">{c.howKicker[l]}</span>
              <h2>{c.howTitle[l]}</h2>
            </div>
            <Link className="hx-btn ink" href={designHref(DESIGN_PRODUCT)}>{c.tryDesigner[l]} <Arrow /></Link>
          </div>
          <ol className="hx-steps">
            {c.steps.map((s, i) => (
              <li key={i} className="hx-step reveal" data-n={`0${i + 1}`}>
                <div className="hx-ico" style={{ background: STEP_BG[i] }}>
                  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{STEP_ICONS[i]}</svg>
                </div>
                <h3>{s.t[l]}</h3>
                <p>{s.d[l]}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ------------------------------------------------ bestsellers */}
      {cards.length ? (
        <section className="hx-block">
          <div className="hx-wrap">
            <div className="hx-head hx-head-tabs reveal">
              <div>
                <span className="hx-kicker">{c.bestKicker[l]}</span>
                <h2>{c.bestTitle[l]}</h2>
              </div>
            </div>
            <Bestsellers
              cards={cards}
              labels={{ all: c.tabAll[l], apparel: c.tabApparel[l], bags: c.tabBags[l], more: c.tabMore[l], customize: c.customizeNow[l], bestseller: c.bestseller[l], filter: c.bestTitle[l] }}
            />
          </div>
        </section>
      ) : null}

      {/* ------------------------------------------------ promos */}
      <section className="hx-wrap hx-last">
        <div className="hx-split">
          <Link className="hx-promo corp reveal" href={href(l, '/product-category/corporate-gifting')}>
            {categoryImage('corporate-gifting') ? <img src={mediaUrl(categoryImage('corporate-gifting'))} alt="" loading="lazy" /> : null}
            <span className="hx-tag">{c.corpTag[l]}</span>
            <h2>{c.corpTitle[l]}</h2>
            <p>{c.corpText[l]}</p>
            <ul className="hx-perks">{c.corpPerks.map((x, i) => <li key={i}>{x[l]}</li>)}</ul>
            <span className="hx-btn sun">{c.corpCta[l]} <Arrow /></span>
          </Link>
          <Link className="hx-promo eco reveal" href={href(l, '/product-category/eco-friendly')}>
            {categoryImage('eco-friendly') ? <img src={mediaUrl(categoryImage('eco-friendly'))} alt="" loading="lazy" /> : null}
            <span className="hx-tag">{c.ecoTag[l]}</span>
            <h2>{c.ecoTitle[l]}</h2>
            <p>{c.ecoText[l]}</p>
            <span className="hx-btn ink">{c.ecoCta[l]} <Arrow /></span>
          </Link>
        </div>
      </section>
    </div>
  );
}

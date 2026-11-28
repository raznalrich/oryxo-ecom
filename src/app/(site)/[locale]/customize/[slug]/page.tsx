import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProduct, getProducts } from '@/lib/catalog';
import { COLOUR_HEX } from '@/lib/design-config';
import { href, isLocale, t } from '@/lib/i18n';
import { mediaUrl, rewriteMedia } from '@/lib/media';
import { TILES, WHATSAPP, prodCopy } from '@/lib/site-copy';
import type { Locale } from '@/lib/types';
import { addToCart } from '@/app/actions';
import ProductCard from '@/components/ProductCard';
import ProductGallery from '@/components/ProductGallery';
import Icon from '@/components/Icon';

export const revalidate = 60;

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const fmt = (n: number, cur: string) => `${cur} ${Number.isInteger(n) ? n : n.toFixed(2)}`;
const attr = (a: Record<string, string>, names: string[]) => {
  const k = Object.keys(a).find((x) => names.includes(x.trim().toLowerCase()));
  return k ? { key: k, value: a[k] } : undefined;
};

export async function generateMetadata({ params }: { params: { locale: string; slug: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const p = await getProduct(params.locale, params.slug);
  if (!p) return {};
  const img = mediaUrl(p.images[0]);
  return {
    title: p.seoTitle || p.name,
    description: p.seoDescription || undefined,
    alternates: { canonical: href(params.locale, `/customize/${p.slug}`) },
    openGraph: { title: p.name, images: img ? [img] : undefined, type: 'website' },
  };
}

export default async function ProductPage({ params }: { params: { locale: string; slug: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l: Locale = params.locale;
  const d = t(l);
  const p = await getProduct(l, params.slug);
  if (!p) notFound();
  const all = await getProducts(l);

  const tile = TILES.find((x) => p.categories.includes(x.slug));
  const colourAttr = attr(p.attributes, ['color', 'colour', 'لون']);
  const colours = (colourAttr?.value ?? '').split(/[,،|/]/).map((x) => x.trim()).filter(Boolean);
  const extra = attr(p.attributes, ['extra info', 'معلومات إضافية']);
  const specs = Object.entries(p.attributes).filter(([k]) => k !== extra?.key);
  const related = all.filter((x) => x.key !== p.key && x.categories.includes(tile?.slug ?? '__none__')).slice(0, 4);
  const images = p.images.map(mediaUrl);
  const hasDiscount = p.price !== null && p.regularPrice !== null && p.regularPrice > p.price;
  const designHref = `${href(l, '/design')}?product=${encodeURIComponent(p.slug)}`;
  const wa = `${WHATSAPP}?text=${encodeURIComponent(`${prodCopy.whatsappText[l]} ${p.name} ${SITE}${href(l, `/customize/${p.slug}`)}`)}`;

  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku || undefined,
    image: images.length ? images : undefined, description: p.seoDescription || undefined,
    offers: p.price === null ? undefined : { '@type': 'Offer', price: p.price, priceCurrency: p.currency, availability: 'https://schema.org/InStock' },
  };

  return (
    <div className="pp-wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <nav className="pp-crumbs" aria-label="Breadcrumb">
        <Link href={href(l, '/products')}>{prodCopy.allMerch[l]}</Link>
        {tile ? <> / <Link href={href(l, `/product-category/${tile.slug}`)}>{tile.label[l]}</Link></> : null} /
      </nav>

      <div className="pp-grid">
        <ProductGallery images={images} alt={p.name} label={prodCopy.gallery[l]} />

        <section className="pp-info">
          <h1>{p.name}</h1>
          <p className="pp-rating"><Icon name="google" size={18} /><span className="stars" aria-hidden="true">★★★★★</span><span>{prodCopy.reviews[l]}</span></p>

          {p.price !== null && (
            <p className="pp-price">
              <strong>{fmt(p.price, p.currency)}</strong>
              {hasDiscount ? <del>{fmt(p.regularPrice as number, p.currency)}</del> : null}
              <span className="pp-pill">{prodCopy.promoPill[l]}</span>
            </p>
          )}

          {colours.length > 0 && (
            <ul className="pp-colours" aria-label={colourAttr?.key}>
              {colours.map((c) => {
                const hex = COLOUR_HEX[c.toLowerCase()];
                return hex ? <li key={c} title={c} style={{ background: hex }} /> : null;
              })}
            </ul>
          )}
          {extra ? <p className="pp-extra">{extra.value}</p> : null}

          {p.price !== null && (
            <div className="pp-cta">
              <Link className="btn-dark lg pp-customize" href={designHref}>{prodCopy.customizeNow[l]} <Icon name="sparkle" size={16} /></Link>
              <a className="pp-wa" href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><Icon name="whatsapp" size={28} /></a>
            </div>
          )}
          {p.price !== null && (
            <form className="pp-plain" action={addToCart}>
              <input type="hidden" name="locale" value={l} />
              <input type="hidden" name="key" value={p.key} />
              <label className="sr" htmlFor="qty">{d.quantity}</label>
              <span>{prodCopy.buyPlain[l]}</span>
              <input id="qty" type="number" name="qty" min={1} defaultValue={1} />
              <button type="submit">{d.addToCart}</button>
            </form>
          )}

          {p.shortDescription ? (
            <>
              <h2 className="pp-h">{prodCopy.highlights[l]}</h2>
              <div className="pp-hl" dangerouslySetInnerHTML={{ __html: rewriteMedia(p.shortDescription) }} />
            </>
          ) : null}

          {p.description ? (
            <details className="pp-acc">
              <summary><Icon name="menu" size={20} /><span>{prodCopy.description[l]}</span><i className="plus" aria-hidden="true" /></summary>
              <div className="prose wide" dangerouslySetInnerHTML={{ __html: rewriteMedia(p.description) }} />
            </details>
          ) : null}
          {specs.length > 0 || p.sku ? (
            <details className="pp-acc">
              <summary><Icon name="menu" size={20} /><span>{prodCopy.specs[l]}</span><i className="plus" aria-hidden="true" /></summary>
              <table className="attrs"><tbody>
                {p.sku ? <tr><th>{d.sku}</th><td>{p.sku}</td></tr> : null}
                {specs.map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}
              </tbody></table>
            </details>
          ) : null}
        </section>
      </div>

      {related.length ? (
        <section className="section">
          <h2 className="pp-rel">{d.relatedProducts}</h2>
          <div className="pgrid pgrid4">{related.map((x) => <ProductCard key={x.key} p={x} l={l} />)}</div>
        </section>
      ) : null}
    </div>
  );
}

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCategories, getProduct, getProducts, termName } from '@/lib/catalog';
import { href, isLocale, t } from '@/lib/i18n';
import { mediaUrl, rewriteMedia } from '@/lib/media';
import { addToCart } from '@/app/actions';
import { Price } from '@/components/ProductCard';
import ProductCard from '@/components/ProductCard';
import SafeImg from '@/components/SafeImg';

export const revalidate = 3600;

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
  const l = params.locale;
  const d = t(l);
  const p = await getProduct(l, params.slug);
  if (!p) notFound();
  const [cats, all] = await Promise.all([getCategories(), getProducts(l)]);
  const myCats = cats.filter((c) => p.categories.includes(c.slug) && c.slug !== 'uncategorized');
  const related = all.filter((x) => x.key !== p.key && x.categories.some((c) => c !== 'best-sellers' && c !== 'new-arrivals' && p.categories.includes(c))).slice(0, 4);
  const images = p.images.map(mediaUrl);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    sku: p.sku || undefined,
    image: images.length ? images : undefined,
    description: p.seoDescription || undefined,
    offers: p.price === null ? undefined : { '@type': 'Offer', price: p.price, priceCurrency: p.currency, availability: 'https://schema.org/InStock' },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="product">
        <div className="gallery">
          <div className="main">{images[0] ? <img src={images[0]} alt={p.name} /> : null}</div>
          {images.length > 1 ? (
            <div className="thumbs">{images.slice(0, 6).map((src, i) => <SafeImg key={i} src={src} loading="lazy" />)}</div>
          ) : null}
        </div>
        <div>
          <h1>{p.name}</h1>
          <p style={{ fontSize: 22, margin: '4px 0 12px' }}><Price p={p} l={l} /></p>
          {p.shortDescription ? <div className="prose wide" dangerouslySetInnerHTML={{ __html: rewriteMedia(p.shortDescription) }} /> : null}

          {p.price !== null ? (
            <form className="buy" action={addToCart}>
              <input type="hidden" name="locale" value={l} />
              <input type="hidden" name="key" value={p.key} />
              <label className="sr" htmlFor="qty">{d.quantity}</label>
              <input id="qty" type="number" name="qty" min={1} defaultValue={1} />
              <button className="btn" type="submit">{d.addToCart}</button>
              <Link className="btn accent" href={`${href(l, '/design')}?product=${encodeURIComponent(p.slug)}`}>{d.customize}</Link>
            </form>
          ) : null}

          <p className="meta">
            {p.sku ? <>{d.sku}: {p.sku}<br /></> : null}
            {myCats.length ? <>{d.categories}: {myCats.map((c, i) => (
              <span key={c.slug}>{i ? ', ' : ''}<Link href={href(l, `/product-category/${c.slug}`)}>{termName(c, l)}</Link></span>
            ))}</> : null}
          </p>
          {Object.keys(p.attributes).length ? (
            <table className="attrs"><tbody>
              {Object.entries(p.attributes).map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}
            </tbody></table>
          ) : null}
        </div>
      </div>

      {p.description ? (
        <section className="section">
          <h2>{d.description}</h2>
          <div className="prose" dangerouslySetInnerHTML={{ __html: rewriteMedia(p.description) }} />
        </section>
      ) : null}

      {related.length ? (
        <section className="section">
          <h2>{d.relatedProducts}</h2>
          <div className="grid">{related.map((x) => <ProductCard key={x.key} p={x} l={l} />)}</div>
        </section>
      ) : null}
    </>
  );
}

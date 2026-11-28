import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { href, isLocale } from '@/lib/i18n';
import { BRAND_LOGOS, TILES, TRUSTED_LOGOS, copy } from '@/lib/site-copy';
import { mediaUrl } from '@/lib/media';
import { brandLogos, categoryImage } from '@/lib/asset-folders';
import Icon, { type IconName } from '@/components/Icon';

export const revalidate = 60;

/** Home banners: web/assets/mainbanner.png (desktop) and web/assets/main-banner-mobile.png (phones). */
const BANNER_DESKTOP = '/assets/mainbanner.png';
const BANNER_MOBILE = '/assets/main-banner-mobile.png';

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const ar = params.locale === 'ar';
  return {
    title: { absolute: ar ? 'ميرشليست - تيشرتات وهدايا ومنتجات ترويجية مخصصة' : 'Merchlist - Custom T shirts, Gifts, Merch And Promotional Products' },
    alternates: { canonical: href(ar ? 'ar' : 'en', '/'), languages: { en: '/', ar: '/ar' } },
  };
}

/** Home page following the structure of the original homepage. */
export default function Home({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const brands = brandLogos();
  const heroLines = copy.heroTitle[l].split(', '); // "Custom T-shirts," / "Merch & Gifts" on two lines
  return (
    <>
      <section className="hp-banner">
        <picture>
          <source media="(max-width: 760px)" srcSet={`${BANNER_MOBILE}?w=800 800w, ${BANNER_MOBILE}?w=1200 1200w`} sizes="100vw" />
          <img
            src={`${BANNER_DESKTOP}?w=2400`}
            srcSet={`${BANNER_DESKTOP}?w=1600 1600w, ${BANNER_DESKTOP}?w=2400 2400w, ${BANNER_DESKTOP}?w=3000 3000w`}
            sizes="100vw"
            alt=""
            fetchPriority="high"
          />
        </picture>
        <div className="hp-banner-copy">
          <h1>{heroLines[1] ? <>{heroLines[0]},<br />{heroLines[1]}</> : copy.heroTitle[l]}</h1>
          <p>{copy.heroSub[l]}</p>
          <Link className="btn-dark lg" href={href(l, '/products')}>
            {copy.customizeNow[l].toUpperCase()} <Icon name="sparkle" size={18} />
          </Link>
        </div>
      </section>

      <section className="hp-trust" aria-label="Why Merchlist">
        <ul className="mh-wrap">
          {copy.trust.map((x) => (
            <li key={x.icon}>
              <span className="ico"><Icon name={x.icon as IconName} size={26} /></span>
              <span><strong>{x.title[l]}</strong><small className={x.icon === 'google' ? 'stars' : ''}>{x.sub[l]}</small></span>
            </li>
          ))}
        </ul>
      </section>

      <section className="hp-create">
        <h2>{copy.createTitle[l]}</h2>
        <ul className="tiles">
          {TILES.map((t) => (
            <li key={t.slug} style={{ background: t.bg }}>
              <Link className="tile-link" href={href(l, `/product-category/${t.slug}`)} aria-label={t.label[l]}>
                <span className="tile-img"><img src={mediaUrl(categoryImage(t.slug) ?? t.img)} alt="" loading="lazy" width={300} height={300} /></span>
                <span className="tile-label">{t.label[l]}</span>
              </Link>
              <Link className="btn-dark xs" href={href(l, `/product-category/${t.slug}`)} tabIndex={-1} aria-hidden="true">{copy.customize[l].toUpperCase()}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="hp-brands">
        <h2>{copy.brandsTitle[l]}</h2>
        <ul className="logo-row mh-wrap">
          {(brands.length ? brands : BRAND_LOGOS.map((src) => ({ src, name: '' }))).map((b) => <li key={b.src}><img src={mediaUrl(b.src)} alt={b.name} loading="lazy" /></li>)}
        </ul>
      </section>

      <section className="hp-elevate">
        <div className="mh-wrap">
          <h2>{copy.elevateTitle[l].toUpperCase()}</h2>
          <Link className="btn-dark lg" href={href(l, '/products')}>{copy.customizeNow[l].toUpperCase()}</Link>
        </div>
      </section>

      <section className="hp-trusted">
        <h2>{copy.trustedPre[l]}<mark>{copy.trustedHi[l]}</mark>{copy.trustedPost[l]}</h2>
        <ul className="logo-row mh-wrap">
          {TRUSTED_LOGOS.map((src) => <li key={src}><img src={mediaUrl(src)} alt="" loading="lazy" /></li>)}
        </ul>
      </section>
    </>
  );
}

import Link from 'next/link';
import type { Locale } from '@/lib/types';
import { href, t } from '@/lib/i18n';
import { CHIPS, PHONE, TRACK_PATH, copy } from '@/lib/site-copy';
import CartBadge from './CartBadge';
import Icon from './Icon';

/** Header in the style of the original site: promo strip, black main bar with centred logo, category chips. */
export default function Header({ l }: { l: Locale }) {
  const d = t(l);
  const other: Locale = l === 'ar' ? 'en' : 'ar';
  return (
    <header className="mh">
      <div className="mh-top">
        <div className="mh-wrap mh-top-row">
          <Link className="mh-lang" href={href(other, '/')} hrefLang={other} lang={other}>{d.language}</Link>
          <p className="mh-promo">
            <span className="pill">{copy.promo1[l]}</span>
            <span>{copy.promo2[l]}</span>
            <span className="pill">{copy.promoCode}</span>
            <span aria-hidden="true">🎉</span>
          </p>
          <div className="mh-top-right">
            <Link className="mh-track" href={href(l, TRACK_PATH)}><Icon name="pin" size={16} /> {copy.track[l]}</Link>
            <a className="pill mh-phone" href={PHONE.href} dir="ltr"><Icon name="phone" size={15} /> {PHONE.label}</a>
          </div>
        </div>
      </div>

      <div className="mh-main">
        <div className="mh-wrap mh-main-row">
          <nav className="mh-nav" aria-label="Main">
            <Link className="active" href={href(l, '/products')}>{copy.navCustomize[l]}</Link>
            <Link href={href(l, '/product-category/corporate-gifting')}>{copy.navCorporate[l]}</Link>
          </nav>
          <Link className="mh-logo" href={href(l, '/')} aria-label={d.siteName}>
            <img src="/brand/merchlist-logo.svg" alt={d.siteName} width={234} height={44} />
          </Link>
          <div className="mh-tools">
            <form className="mh-search" action={href(l, '/products')} role="search">
              <label className="sr" htmlFor="q">{d.search}</label>
              <Icon name="search" size={18} />
              <input id="q" name="q" type="search" placeholder={copy.searchPlaceholder[l]} />
            </form>
            <Link className="mh-icon" href={href(l, '/cart')} aria-label={d.cart}><Icon name="cart" size={24} /><CartBadge /></Link>
            <Link className="mh-icon" href={href(l, '/account')} aria-label={d.account}><Icon name="user" size={24} /></Link>
          </div>
        </div>
      </div>

      <div className="mh-chips">
        <div className="mh-wrap mh-chips-row">
          <ul>
            {CHIPS.map((c) => (
              <li key={c.slug}>
                <Link className={`chip ${c.tone}`} href={href(l, `/product-category/${c.slug}`)}>{c.label[l]}</Link>
              </li>
            ))}
          </ul>
          <Link className="btn-dark sm" href={href(l, '/products')}>{copy.customizeNow[l].toUpperCase()}</Link>
        </div>
      </div>
    </header>
  );
}

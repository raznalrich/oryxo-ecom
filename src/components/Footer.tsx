import Link from 'next/link';
import type { Locale } from '@/lib/types';
import { href } from '@/lib/i18n';
import { FOOTER_COLUMNS, SOCIALS, copy } from '@/lib/site-copy';
import Icon, { type IconName } from './Icon';

export default function Footer({ l }: { l: Locale }) {
  return (
    <footer className="mf">
      <section className="mf-cta">
        <div className="mh-wrap">
          <h2>
            {copy.ctaLine1[l]}<br />
            <span className="green">{copy.ctaLine2[l]}</span><br />
            {copy.ctaLine3[l]}
          </h2>
          <p>{copy.ctaSub[l]}</p>
          <ul className="mf-cards">
            {copy.contact.map((c) => (
              <li key={c.icon}>
                <a href={c.href} {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                  <span className="ico"><Icon name={c.icon as IconName} size={22} /></span>
                  <strong>{c.title[l]}</strong>
                  <small>{c.sub[l]}</small>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mf-main">
        <div className="mh-wrap mf-grid">
          <div className="mf-about">
            <p>{copy.about[l]}</p>
            <p><a href={copy.officeMap} target="_blank" rel="noopener noreferrer"><u>{copy.officeLabel[l]}</u><br /><strong>{copy.office[l]}</strong></a></p>
            <p><a href={copy.factoryMap} target="_blank" rel="noopener noreferrer"><u>{copy.factoryLabel[l]}</u><br /><strong>{copy.factory[l]}</strong></a></p>
            <ul className="mf-social" aria-label="Social media">
              {SOCIALS.map((s) => (
                <li key={s.name}><a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name} title={s.name}>{s.name.slice(0, 2)}</a></li>
              ))}
            </ul>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title.en} aria-label={col.title.en}>
              <h3>{col.title[l]}</h3>
              <ul>
                {col.links.map(([label, to]) => (
                  <li key={to}><Link href={href(l, to)}>{label[l]}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </section>

      <section className="mf-bottom">
        <div className="mh-wrap mf-bottom-row">
          <span>{copy.rights[l]}</span>
          <span className="pay" aria-label="Payment methods">
            <b>VISA</b><b>Mastercard</b><b>Apple Pay</b><b>G Pay</b>
          </span>
        </div>
      </section>
    </footer>
  );
}

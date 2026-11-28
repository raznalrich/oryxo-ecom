import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '../../globals.css';
import '../../home.css';
import '../../category.css';
import '../../product.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { LOCALES, dirOf, isLocale, t } from '@/lib/i18n';

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const l = isLocale(params.locale) ? params.locale : 'en';
  const d = t(l);
  return {
    metadataBase: new URL(SITE),
    title: { default: `${d.siteName} - ${d.tagline}`, template: `%s | ${d.siteName}` },
    description: d.tagline,
    alternates: { languages: { en: '/', ar: '/ar' } },
  };
}

export default function SiteLayout({ children, params }: { children: React.ReactNode; params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  return (
    <html lang={l} dir={dirOf(l)}>
      <body>
        <Header l={l} />
        <main>{children}</main>
        <Footer l={l} />
      </body>
    </html>
  );
}

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '../../globals.css';
import '../../designer.css';
import { dirOf, isLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'Design your product', robots: { index: false, follow: false } };

/** The designer is a full-screen editor: its own root layout, without the storefront header/footer. */
export default function EditorLayout({ children, params }: { children: React.ReactNode; params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  return (
    <html lang={params.locale} dir={dirOf(params.locale)}>
      <body className="dz-page">{children}</body>
    </html>
  );
}

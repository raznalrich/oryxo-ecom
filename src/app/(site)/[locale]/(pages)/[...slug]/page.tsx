import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPage } from '@/lib/catalog';
import { isLocale } from '@/lib/i18n';
import { rewriteMedia } from '@/lib/media';

export const revalidate = 3600;

const keyOf = (l: 'en' | 'ar', slug: string[]) => [l === 'ar' ? 'ar' : '', ...slug].filter(Boolean).join('/');

export async function generateMetadata({ params }: { params: { locale: string; slug: string[] } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const p = await getPage(params.locale, keyOf(params.locale, params.slug));
  return p ? { title: p.title, description: p.description || undefined } : {};
}

/** Content pages (About, policies, landing pages ...) imported from the original site. */
export default async function ContentPage({ params }: { params: { locale: string; slug: string[] } }) {
  if (!isLocale(params.locale)) notFound();
  const p = await getPage(params.locale, keyOf(params.locale, params.slug));
  if (!p) notFound();
  return (
    <article>
      <h1 className="page-title">{p.title}</h1>
      <div className="prose" dangerouslySetInnerHTML={{ __html: rewriteMedia(p.html) }} />
    </article>
  );
}

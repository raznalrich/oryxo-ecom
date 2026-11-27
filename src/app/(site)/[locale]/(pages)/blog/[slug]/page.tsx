import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPost } from '@/lib/catalog';
import { href, isLocale } from '@/lib/i18n';
import { mediaUrl, rewriteMedia } from '@/lib/media';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: { locale: string; slug: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const p = await getPost(params.locale, params.slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.description || undefined,
    alternates: { canonical: href(params.locale, `/blog/${p.slug}`) },
    openGraph: { type: 'article', title: p.title, publishedTime: p.date || undefined, images: p.image ? [mediaUrl(p.image)] : undefined },
  };
}

export default async function Post({ params }: { params: { locale: string; slug: string } }) {
  if (!isLocale(params.locale)) notFound();
  const p = await getPost(params.locale, params.slug);
  if (!p) notFound();
  return (
    <article>
      <h1 className="page-title">{p.title}</h1>
      <p className="meta">{p.date}</p>
      <div className="prose" dangerouslySetInnerHTML={{ __html: rewriteMedia(p.html) }} />
    </article>
  );
}

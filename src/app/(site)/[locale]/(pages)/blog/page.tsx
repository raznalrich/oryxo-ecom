import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPostCategories, getPosts, termName } from '@/lib/catalog';
import { href, isLocale, t } from '@/lib/i18n';
import { mediaUrl } from '@/lib/media';
import Pager from '@/components/Pager';

export const revalidate = 3600;
const PER = 12;

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  return { title: isLocale(params.locale) ? t(params.locale).blog : 'Blog' };
}

export default async function Blog({ params, searchParams }: { params: { locale: string }; searchParams: { category?: string; page?: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const d = t(l);
  const cat = (searchParams.category ?? '').slice(0, 80);
  const [posts, cats] = await Promise.all([getPosts(l), getPostCategories()]);
  const used = new Set(posts.flatMap((p) => p.categories));
  const filtered = cat ? posts.filter((p) => p.categories.includes(cat)) : posts;
  const pages = Math.max(1, Math.ceil(filtered.length / PER));
  const page = Math.min(pages, Math.max(1, Number(searchParams.page) || 1));
  const items = filtered.slice((page - 1) * PER, page * PER);
  const url = (n: number) => {
    const q = new URLSearchParams();
    if (cat) q.set('category', cat);
    if (n > 1) q.set('page', String(n));
    const s = q.toString();
    return href(l, '/blog') + (s ? `?${s}` : '');
  };
  return (
    <>
      <h1 className="page-title">{d.blog}</h1>
      <div className="row" style={{ margin: '12px 0 24px' }}>
        <Link className={`btn ${cat ? 'ghost' : ''}`} href={href(l, '/blog')}>{d.all}</Link>
        {cats.filter((c) => used.has(c.slug)).map((c) => (
          <Link key={c.slug} className={`btn ${c.slug === cat ? '' : 'ghost'}`} href={`${href(l, '/blog')}?category=${c.slug}`}>{termName(c, l)}</Link>
        ))}
      </div>
      <div className="grid">
        {items.map((p) => (
          <Link key={p.key} className="card" href={href(l, `/blog/${p.slug}`)}>
            {p.image ? <div className="thumb"><img src={mediaUrl(p.image)} alt="" loading="lazy" /></div> : null}
            <div className="body"><h3>{p.title}</h3><span className="meta">{p.date}</span></div>
          </Link>
        ))}
      </div>
      <Pager page={page} pages={pages} url={url} />
    </>
  );
}

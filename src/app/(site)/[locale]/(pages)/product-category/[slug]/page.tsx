import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCategories, queryProducts, termName } from '@/lib/catalog';
import { href, isLocale, t } from '@/lib/i18n';
import ProductCard from '@/components/ProductCard';
import Pager from '@/components/Pager';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: { locale: string; slug: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const cat = (await getCategories()).find((c) => c.slug === params.slug);
  return cat ? { title: termName(cat, params.locale), description: cat.description || undefined } : {};
}

export default async function Category({ params, searchParams }: { params: { locale: string; slug: string }; searchParams: { page?: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const d = t(l);
  const cats = await getCategories();
  const cat = cats.find((c) => c.slug === params.slug);
  if (!cat) notFound();
  const res = await queryProducts(l, { category: cat.slug, page: Number(searchParams.page) || 1 });
  return (
    <div className="layout">
      <aside className="filters">
        <h3>{d.categories}</h3>
        {cats.filter((c) => c.slug !== 'uncategorized').map((c) => (
          <Link key={c.slug} href={href(l, `/product-category/${c.slug}`)} className={c.slug === cat.slug ? 'active' : undefined}>{termName(c, l)}</Link>
        ))}
      </aside>
      <section>
        <h1 className="page-title" style={{ marginTop: 0 }}>{termName(cat, l)}</h1>
        {cat.description && l === 'en' ? <p className="meta">{cat.description}</p> : null}
        <p className="meta">{res.total}</p>
        {res.items.length === 0 ? <p>{d.noResults}</p> : <div className="grid">{res.items.map((p) => <ProductCard key={p.key} p={p} l={l} />)}</div>}
        <Pager page={res.page} pages={res.pages} url={(n) => href(l, `/product-category/${cat.slug}`) + (n > 1 ? `?page=${n}` : '')} />
      </section>
    </div>
  );
}

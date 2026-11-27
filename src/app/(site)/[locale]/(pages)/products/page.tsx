import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCategories, getTags, queryProducts, termName } from '@/lib/catalog';
import { href, isLocale, t } from '@/lib/i18n';
import ProductCard from '@/components/ProductCard';
import Pager from '@/components/Pager';

type SP = { q?: string; tag?: string; page?: string };

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  return { title: isLocale(params.locale) ? t(params.locale).allProducts : 'Products' };
}

export default async function Products({ params, searchParams }: { params: { locale: string }; searchParams: SP }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const d = t(l);
  const q = (searchParams.q ?? '').slice(0, 80);
  const tag = (searchParams.tag ?? '').slice(0, 80);
  const [res, cats, tags] = await Promise.all([queryProducts(l, { q: q || undefined, tag: tag || undefined, page: Number(searchParams.page) || 1 }), getCategories(), getTags()]);
  const tagTerm = tags.find((x) => x.slug === tag);
  const qs = (page: number) => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (tag) p.set('tag', tag);
    if (page > 1) p.set('page', String(page));
    const s = p.toString();
    return href(l, '/products') + (s ? `?${s}` : '');
  };
  return (
    <div className="layout">
      <aside className="filters">
        <h3>{d.categories}</h3>
        {cats.filter((c) => c.slug !== 'uncategorized').map((c) => (
          <Link key={c.slug} href={href(l, `/product-category/${c.slug}`)}>{termName(c, l)}</Link>
        ))}
      </aside>
      <section>
        <h1 className="page-title" style={{ marginTop: 0 }}>{q ? `${d.search}: ${q}` : tagTerm ? `${d.filterTag}: ${termName(tagTerm, l)}` : d.allProducts}</h1>
        <p className="meta">{res.total}</p>
        {res.items.length === 0 ? <p>{d.noResults}</p> : <div className="grid">{res.items.map((p) => <ProductCard key={p.key} p={p} l={l} />)}</div>}
        <Pager page={res.page} pages={res.pages} url={qs} />
      </section>
    </div>
  );
}

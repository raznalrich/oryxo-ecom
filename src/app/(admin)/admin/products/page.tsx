import Link from 'next/link';
import { getCategories, getProducts, termName } from '@/lib/catalog';
import { mediaUrl } from '@/lib/media';
import { href } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';
const PER = 40;

export default async function Products({ searchParams }: { searchParams: { lang?: string; q?: string; page?: string; added?: string; saved?: string; deleted?: string; error?: string } }) {
  const lang: Locale = searchParams.lang === 'ar' ? 'ar' : 'en';
  const q = (searchParams.q ?? '').trim().toLowerCase().slice(0, 80);
  const [all, cats] = await Promise.all([getProducts(lang), getCategories()]);
  const catName = new Map(cats.map((c) => [c.slug, termName(c, 'en')]));
  const list = q ? all.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) : all;
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const page = Math.min(pages, Math.max(1, Number(searchParams.page) || 1));
  const items = list.slice((page - 1) * PER, page * PER);
  const url = (n: number, l = lang) => `/admin/products?lang=${l}${q ? `&q=${encodeURIComponent(q)}` : ''}${n > 1 ? `&page=${n}` : ''}`;

  return (
    <>
      <div className="adm-head">
        <h1>Products</h1>
        <Link className="adm-btn" href="/admin/products/new">+ Add product</Link>
      </div>
      {searchParams.added ? <div className="adm-ok">Product added. It is now live on the website.</div> : null}
      {searchParams.saved ? <div className="adm-ok">Product saved.</div> : null}
      {searchParams.deleted ? <div className="adm-ok">Product deleted.</div> : null}
      {searchParams.error ? <div className="adm-alert">{searchParams.error}</div> : null}

      <div className="adm-toolbar">
        <div className="adm-tabs">
          <Link className={lang === 'en' ? 'on' : ''} href={url(1, 'en')}>English</Link>
          <Link className={lang === 'ar' ? 'on' : ''} href={url(1, 'ar')}>Arabic</Link>
        </div>
        <form action="/admin/products" className="adm-inline">
          <input type="hidden" name="lang" value={lang} />
          <input name="q" defaultValue={q} placeholder="Search name or SKU" />
          <button className="adm-btn sm" type="submit">Search</button>
        </form>
        <span className="adm-muted">{list.length} products</span>
      </div>

      <table className="adm-table">
        <thead><tr><th></th><th>Product</th><th>SKU</th><th>Price</th><th>Categories</th><th>Views</th><th></th></tr></thead>
        <tbody>
          {items.map((p) => {
            const custom = /^(ar\/)?custom\//.test(p.key);
            return (
              <tr key={p.key}>
                <td>{p.images[0] ? <img className="adm-thumb" src={mediaUrl(p.images[0])} alt="" loading="lazy" /> : <span className="adm-thumb empty" />}</td>
                <td><a href={href(lang, `/customize/${p.slug}`)} target="_blank" rel="noopener">{p.name}</a> {custom ? <span className="adm-badge">Added here</span> : null}</td>
                <td>{p.sku || '–'}</td>
                <td>{p.price === null ? '–' : `${p.currency} ${p.price.toFixed(2)}`}{p.regularPrice ? <><br /><del className="adm-muted">{p.regularPrice.toFixed(2)}</del></> : null}</td>
                <td className="adm-muted">{p.categories.filter((c) => c !== 'uncategorized').map((c) => catName.get(c) ?? c).slice(0, 3).join(', ')}</td>
                <td><span title="Images available for the designer: front, back, right, left">{Math.min(4, p.images.length)}/4</span></td>
                <td>{custom ? <Link className="adm-btn sm" href={`/admin/products/edit?key=${encodeURIComponent(p.key)}`}>Edit</Link> : null}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {pages > 1 && (
        <nav className="adm-pager" aria-label="Pages">
          {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2).map((n) => (n === page ? <span key={n} className="on">{n}</span> : <Link key={n} href={url(n)}>{n}</Link>))}
        </nav>
      )}
    </>
  );
}

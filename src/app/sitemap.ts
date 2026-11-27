import type { MetadataRoute } from 'next';
import { getCategories, getPages, getPosts, getProducts } from '@/lib/catalog';
import { href } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const out: MetadataRoute.Sitemap = [];
  const cats = await getCategories();
  for (const l of ['en', 'ar'] as Locale[]) {
    const [products, pages, posts] = await Promise.all([getProducts(l), getPages(l), getPosts(l)]);
    out.push({ url: site + href(l, '/'), changeFrequency: 'daily', priority: 1 });
    out.push({ url: site + href(l, '/products') }, { url: site + href(l, '/blog') });
    for (const c of cats) out.push({ url: site + href(l, `/product-category/${c.slug}`), changeFrequency: 'weekly' });
    for (const p of products) out.push({ url: site + href(l, `/customize/${p.slug}`), changeFrequency: 'weekly', priority: 0.8 });
    for (const p of posts) out.push({ url: site + href(l, `/blog/${p.slug}`), lastModified: p.date || undefined });
    for (const p of pages) {
      if (p.type === 'home' || p.type === 'blog_index') continue;
      out.push({ url: site + '/' + p.slug.replace(/^\/+/, '') });
    }
  }
  return out;
}

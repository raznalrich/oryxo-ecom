// Loads web/data/*.json into Supabase.   Usage:  node --env-file=.env.local scripts/import-supabase.mjs
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Safe to re-run (upserts on primary key).
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. node --env-file=.env.local scripts/import-supabase.mjs)');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const read = (f) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', f), 'utf8'));

async function upsert(table, rows, onConflict) {
  const size = 100;
  for (let i = 0; i < rows.length; i += size) {
    const { error } = await db.from(table).upsert(rows.slice(i, i + size), { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  console.log(`${table}: ${rows.length} rows`);
}

const term = (t) => ({ slug: t.slug, names: t.names, ...(t.description !== undefined ? { description: t.description || null } : {}) });
await upsert('categories', read('categories.json').map(term), 'slug');
await upsert('tags', read('tags.json').map(term), 'slug');
await upsert('post_categories', read('post-categories.json').map(term), 'slug');

for (const lang of ['en', 'ar']) {
  await upsert('products', read(`products-${lang}.json`).map((p) => ({
    key: p.key, lang, slug: p.slug, sku: p.sku || null, name: p.name, price: p.price, regular_price: p.regularPrice, currency: p.currency,
    description: p.description, short_description: p.shortDescription, categories: p.categories, tags: p.tags,
    attributes: p.attributes, images: p.images, seo_title: p.seoTitle, seo_description: p.seoDescription,
  })), 'key');
  await upsert('pages', read(`pages-${lang}.json`).map((p) => ({
    key: p.key, lang, slug: p.slug, title: p.title, type: p.type, description: p.description, html: p.html, image: p.image,
  })), 'key');
  await upsert('posts', read(`posts-${lang}.json`).map((p) => ({
    key: p.key, lang, slug: p.slug, title: p.title, description: p.description, html: p.html, image: p.image, date: p.date || null, categories: p.categories,
  })), 'key');
}
console.log('done');

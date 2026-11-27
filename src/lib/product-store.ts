import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import type { Locale, Product } from './types';
import { supabaseAdmin } from './supabase/admin';
import { storeMode } from './orders';

/**
 * Admin-created products ("custom/..." keys) and their images.
 * - Supabase mode: rows in public.products, images in the public Storage bucket "media" (products/...).
 * - Local mode (development only): ./.data/custom-products.json, images in ./public/uploads.
 */
export const isCustomKey = (key: string) => /^(ar\/)?custom\//.test(key);
export const customKey = (lang: Locale, slug: string) => (lang === 'ar' ? `ar/custom/${slug}/` : `custom/${slug}/`);

const dataFile = () => path.join(process.cwd(), '.data', 'custom-products.json');
interface LocalRow { lang: Locale; product: Product }

function readLocal(): LocalRow[] {
  try { return JSON.parse(fs.readFileSync(dataFile(), 'utf8')) as LocalRow[]; } catch { return []; }
}
function writeLocal(rows: LocalRow[]) {
  if (process.env.NODE_ENV === 'production') throw new Error('Supabase is required to add products in production.');
  fs.mkdirSync(path.dirname(dataFile()), { recursive: true });
  fs.writeFileSync(dataFile(), JSON.stringify(rows, null, 1));
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const fromRow = (r: any): Product => ({
  key: r.key, slug: r.slug, name: r.name, sku: r.sku ?? '', price: r.price === null ? null : Number(r.price),
  regularPrice: r.regular_price === null ? null : Number(r.regular_price), currency: r.currency ?? 'AED',
  description: r.description ?? '', shortDescription: r.short_description ?? '', categories: r.categories ?? [], tags: r.tags ?? [],
  attributes: r.attributes ?? {}, images: r.images ?? [], seoTitle: r.seo_title ?? '', seoDescription: r.seo_description ?? '',
});

export async function listCustomProducts(lang: Locale): Promise<Product[]> {
  if (storeMode() === 'local') return readLocal().filter((r) => r.lang === lang).map((r) => r.product);
  const db = supabaseAdmin();
  if (!db) return [];
  const { data } = await db.from('products').select('*').eq('lang', lang).like('key', lang === 'ar' ? 'ar/custom/%' : 'custom/%').eq('active', true);
  return (data ?? []).map(fromRow);
}

/* ---------------- images ---------------- */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export type ImgExt = 'png' | 'jpg' | 'webp';

/** Accepts PNG / JPEG / WebP only, verified by magic bytes (the browser-supplied type is not trusted). */
export function sniffImage(buf: Buffer): ImgExt | null {
  if (buf.length < 12) return null;
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

const MIME: Record<ImgExt, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

/** Stores one product image and returns the URL that goes into product.images. */
export async function saveProductImage(slug: string, view: number, buf: Buffer, ext: ImgExt): Promise<string> {
  const name = `${slug.replace(/[^a-z0-9-]/gi, '').slice(0, 60) || 'product'}-${view + 1}-${randomBytes(4).toString('hex')}.${ext}`;
  if (storeMode() === 'supabase') {
    const db = supabaseAdmin();
    if (!db) throw new Error('Supabase is not configured');
    const p = `products/${name}`;
    const up = await db.storage.from('media').upload(p, buf, { contentType: MIME[ext], upsert: false, cacheControl: '31536000' });
    if (up.error) throw new Error(`image upload failed: ${up.error.message}`);
    return db.storage.from('media').getPublicUrl(p).data.publicUrl;
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Supabase is required to upload images in production.');
  const dir = path.join(process.cwd(), 'public', 'uploads');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), buf);
  return `/uploads/${name}`;
}

/* ---------------- CRUD ---------------- */
export async function insertProduct(lang: Locale, p: Product): Promise<void> {
  if (storeMode() === 'local') {
    const rows = readLocal();
    rows.unshift({ lang, product: p });
    writeLocal(rows);
    return;
  }
  const db = supabaseAdmin();
  if (!db) throw new Error('Supabase is not configured');
  const { error } = await db.from('products').insert({
    key: p.key, lang, slug: p.slug, sku: p.sku || null, name: p.name, price: p.price, regular_price: p.regularPrice, currency: p.currency,
    description: p.description, short_description: p.shortDescription, categories: p.categories, tags: p.tags, attributes: p.attributes,
    images: p.images, seo_title: p.seoTitle, seo_description: p.seoDescription, active: true,
  });
  if (error) throw new Error(error.message);
}

export async function updateProductRow(p: Product): Promise<void> {
  if (storeMode() === 'local') {
    const rows = readLocal();
    const r = rows.find((x) => x.product.key === p.key);
    if (r) { r.product = p; writeLocal(rows); }
    return;
  }
  const db = supabaseAdmin();
  if (!db) throw new Error('Supabase is not configured');
  const { error } = await db.from('products').update({
    sku: p.sku || null, name: p.name, price: p.price, regular_price: p.regularPrice, description: p.description,
    short_description: p.shortDescription, categories: p.categories, images: p.images, seo_title: p.seoTitle,
  }).eq('key', p.key);
  if (error) throw new Error(error.message);
}

export async function removeProduct(key: string): Promise<void> {
  if (!isCustomKey(key)) return; // catalogue products imported from the old site are never deleted here
  if (storeMode() === 'local') { writeLocal(readLocal().filter((r) => r.product.key !== key)); return; }
  await supabaseAdmin()?.from('products').delete().eq('key', key);
}

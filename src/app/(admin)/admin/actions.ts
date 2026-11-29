'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { devLoginCheck, devLoginCookie, devLogout, requireAdmin } from '@/lib/admin-auth';
import { clearCatalogCache, getCategories, getProducts } from '@/lib/catalog';
import { ORDER_STATUSES, removeTrackingEvent, setOrderStatus, updateTracking, type OrderStatus } from '@/lib/orders';
import { MAX_IMAGE_BYTES, customKey, insertProduct, isCustomKey, removeProduct, saveProductImage, sniffImage, updateProductRow } from '@/lib/product-store';
import type { Locale, Product } from '@/lib/types';

/* ------------------------------------------------------------ dev login (development builds only) */
export async function devLoginAction(formData: FormData) {
  const ok = devLoginCheck(String(formData.get('user') ?? ''), String(formData.get('pass') ?? ''));
  if (ok) {
    const c = devLoginCookie();
    cookies().set(c.name, c.value, c.options);
  }
  redirect('/admin');
}
export async function devLogoutAction() {
  devLogout();
  redirect('/admin');
}

/* ------------------------------------------------------------ orders */
export async function setStatusAction(formData: FormData) {
  await requireAdmin(); // server actions are public endpoints: always re-check
  const status = String(formData.get('status') ?? '') as OrderStatus;
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) return;
  await setOrderStatus(String(formData.get('id') ?? ''), status);
  revalidatePath('/admin/orders', 'layout');
  revalidatePath('/admin');
}

const field = (formData: FormData, name: string, max: number) => String(formData.get(name) ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Order screen: status + current location + customer-visible note + carrier details. */
export async function updateTrackingAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get('id') ?? '');
  if (!UUID.test(id)) redirect('/admin/orders');
  const page = `/admin/orders/${id}`;
  const status = String(formData.get('status') ?? '') as OrderStatus;
  const url = field(formData, 'url', 500);
  const eta = field(formData, 'eta', 10);
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) redirect(`${page}?error=${encodeURIComponent('Choose a valid status.')}`);
  if (url && !/^https?:\/\/[^\s]+$/i.test(url)) redirect(`${page}?error=${encodeURIComponent('The tracking link must start with http:// or https://')}`);
  if (eta && !/^\d{4}-\d{2}-\d{2}$/.test(eta)) redirect(`${page}?error=${encodeURIComponent('The estimated delivery date is not valid.')}`);
  try {
    await updateTracking(id, {
      status, url, eta,
      location: field(formData, 'location', 200),
      note: field(formData, 'note', 500),
      carrier: field(formData, 'carrier', 100),
      number: field(formData, 'number', 100),
    });
  } catch (e) {
    console.error('[admin] updateTracking failed:', e);
    redirect(`${page}?error=${encodeURIComponent(e instanceof Error ? e.message : 'Could not save the update.')}`);
  }
  revalidatePath('/admin/orders', 'layout');
  revalidatePath('/admin');
  redirect(`${page}?saved=1`);
}

export async function removeTrackingEventAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get('id') ?? '');
  if (!UUID.test(id)) redirect('/admin/orders');
  await removeTrackingEvent(id, Number(formData.get('index')));
  revalidatePath(`/admin/orders/${id}`);
  redirect(`/admin/orders/${id}`);
}

/* ------------------------------------------------------------ products */
const VIEW_FIELDS = ['image0', 'image1', 'image2', 'image3'] as const;

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Plain text from the form -> safe paragraphs (no raw HTML is accepted). */
const toHtml = (s: string) => s.replace(/\r\n?/g, '\n').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const price = (v: FormDataEntryValue | null): number | null | 'bad' => {
  const t = String(v ?? '').trim().replace(/,/g, '');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n < 1e7 ? Math.round(n * 100) / 100 : 'bad';
};

class FormError extends Error {}

/** Reads the four view images. Returns buffers per slot (null = not provided). Validates size and real file type. */
async function readImages(formData: FormData) {
  const out: ({ buf: Buffer; ext: NonNullable<ReturnType<typeof sniffImage>> } | null)[] = [];
  for (let i = 0; i < VIEW_FIELDS.length; i++) {
    const f = formData.get(VIEW_FIELDS[i]);
    if (!(f instanceof File) || f.size === 0) { out.push(null); continue; }
    if (f.size > MAX_IMAGE_BYTES) throw new FormError(`Image ${i + 1} is larger than 5 MB.`);
    const buf = Buffer.from(await f.arrayBuffer());
    const ext = sniffImage(buf);
    if (!ext) throw new FormError(`Image ${i + 1} must be a PNG, JPG or WebP file.`);
    out.push({ buf, ext });
  }
  return out;
}

async function parseCommon(formData: FormData) {
  const name = String(formData.get('name') ?? '').trim();
  if (name.length < 2 || name.length > 200) throw new FormError('Enter a product name (2-200 characters).');
  const p = price(formData.get('price'));
  if (p === null || p === 'bad') throw new FormError('Enter a valid price (0 or more).');
  const reg = price(formData.get('regularPrice'));
  if (reg === 'bad') throw new FormError('The regular price is not a valid number.');
  const sku = String(formData.get('sku') ?? '').trim();
  if (sku && !/^[A-Za-z0-9._\-/ ]{1,100}$/.test(sku)) throw new FormError('SKU may only contain letters, numbers and . _ - /');
  const known = new Set((await getCategories()).map((c) => c.slug));
  const categories = formData.getAll('categories').map(String).filter((c) => known.has(c));
  return {
    name, price: p, regularPrice: reg !== null && reg > p ? reg : null, sku, categories,
    short: toHtml(String(formData.get('shortDescription') ?? '').slice(0, 1000)),
    description: toHtml(String(formData.get('description') ?? '').slice(0, 10000)),
  };
}

const back = (path: string, error: string): never => redirect(`${path}?error=${encodeURIComponent(error)}`);

export async function createProductAction(formData: FormData) {
  await requireAdmin();
  let target = '/admin/products?added=1';
  try {
    const lang: Locale = formData.get('lang') === 'ar' ? 'ar' : 'en';
    const c = await parseCommon(formData);
    const imgs = await readImages(formData);
    if (!imgs[0]) throw new FormError('The front image is required.');
    const firstGap = imgs.findIndex((x) => !x);
    if (firstGap !== -1 && imgs.slice(firstGap).some(Boolean)) throw new FormError('Upload the images in order: front, then back, right, left (no gaps).');

    const existing = new Set((await getProducts(lang)).map((p) => p.slug));
    const base = slugify(String(formData.get('slug') || c.name)) || `product-${Date.now().toString(36)}`;
    let slug = base, n = 2;
    while (existing.has(slug)) slug = `${base}-${n++}`;

    const images: string[] = [];
    for (let i = 0; i < imgs.length; i++) {
      const im = imgs[i];
      if (im) images.push(await saveProductImage(slug, i, im.buf, im.ext));
    }
    const product: Product = {
      key: customKey(lang, slug), slug, name: c.name, sku: c.sku, price: c.price as number, regularPrice: c.regularPrice, currency: 'AED',
      description: c.description, shortDescription: c.short, categories: c.categories, tags: [], attributes: {}, images, seoTitle: c.name, seoDescription: '',
    };
    await insertProduct(lang, product);
    clearCatalogCache();
    revalidatePath('/', 'layout');
  } catch (e) {
    if (e instanceof FormError) return back('/admin/products/new', e.message);
    console.error('[admin] createProduct failed:', e);
    return back('/admin/products/new', 'Could not save the product. Check the server log.');
  }
  redirect(target);
}

export async function updateProductAction(formData: FormData) {
  await requireAdmin();
  const key = String(formData.get('key') ?? '');
  if (!isCustomKey(key)) return back('/admin/products', 'Only products created in the admin can be edited.');
  const editPath = `/admin/products/edit`;
  try {
    const lang: Locale = key.startsWith('ar/') ? 'ar' : 'en';
    const current = (await getProducts(lang)).find((p) => p.key === key);
    if (!current) throw new FormError('Product not found.');
    const c = await parseCommon(formData);
    const imgs = await readImages(formData);
    const images = [...current.images];
    for (let i = 0; i < imgs.length; i++) {
      const im = imgs[i];
      if (!im) continue;
      if (i > images.length) throw new FormError('Upload the images in order: front, back, right, left (no gaps).');
      images[i] = await saveProductImage(current.slug, i, im.buf, im.ext);
    }
    await updateProductRow({ ...current, name: c.name, sku: c.sku, price: c.price as number, regularPrice: c.regularPrice, categories: c.categories, shortDescription: c.short, description: c.description, images, seoTitle: c.name });
    clearCatalogCache();
    revalidatePath('/', 'layout');
  } catch (e) {
    const msg = e instanceof FormError ? e.message : 'Could not save the product. Check the server log.';
    if (!(e instanceof FormError)) console.error('[admin] updateProduct failed:', e);
    return redirect(`${editPath}?key=${encodeURIComponent(key)}&error=${encodeURIComponent(msg)}`);
  }
  redirect('/admin/products?saved=1');
}

export async function deleteProductAction(formData: FormData) {
  await requireAdmin();
  await removeProduct(String(formData.get('key') ?? ''));
  clearCatalogCache();
  revalidatePath('/', 'layout');
  redirect('/admin/products?deleted=1');
}

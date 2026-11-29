'use server';

import { redirect } from 'next/navigation';
import type Stripe from 'stripe';
import { readCart, writeCart, priceCart, isDesignId, cleanOptions } from '@/lib/cart';
import { getProductByKey } from '@/lib/catalog';
import { href, isLocale } from '@/lib/i18n';
import { createPendingOrder, markOrderPaid } from '@/lib/orders';
import { getStripe, SHIP_TO } from '@/lib/stripe';
import { currentUser } from '@/lib/supabase/server';
import { mediaUrl } from '@/lib/media';

const loc = (v: FormDataEntryValue | null) => (typeof v === 'string' && isLocale(v) ? v : 'en');
const qty = (v: FormDataEntryValue | null) => Math.min(100000, Math.max(1, Math.floor(Number(v)) || 1));

export async function addToCart(formData: FormData) {
  const l = loc(formData.get('locale'));
  const key = String(formData.get('key') ?? '');
  const design = formData.get('design');
  const product = await getProductByKey(key);
  if (product && product.price !== null) {
    const lines = readCart();
    const d = typeof design === 'string' && isDesignId(design) ? design : undefined;
    const existing = lines.find((x) => x.k === key && x.d === d);
    if (existing) existing.q = Math.min(100000, existing.q + qty(formData.get('qty')));
    else lines.push({ k: key, q: qty(formData.get('qty')), ...(d ? { d } : {}) });
    writeCart(lines);
  }
  redirect(href(l, '/cart'));
}

export async function updateCart(formData: FormData) {
  const l = loc(formData.get('locale'));
  const index = Number(formData.get('index'));
  const lines = readCart();
  if (Number.isInteger(index) && lines[index]) {
    lines[index].q = qty(formData.get('qty'));
    writeCart(lines);
  }
  redirect(href(l, '/cart'));
}

export async function removeFromCart(formData: FormData) {
  const l = loc(formData.get('locale'));
  const index = Number(formData.get('index'));
  const lines = readCart();
  if (Number.isInteger(index) && lines[index]) {
    lines.splice(index, 1);
    writeCart(lines);
  }
  redirect(href(l, '/cart'));
}

export async function startCheckout(formData: FormData) {
  const l = loc(formData.get('locale'));
  const stripe = getStripe();
  // DEVELOPMENT ONLY: with ALLOW_TEST_ORDERS=true and no Stripe keys, place a "paid" test order so the admin flow can be tried.
  if (!stripe && process.env.NODE_ENV !== 'production' && process.env.ALLOW_TEST_ORDERS === 'true') {
    const priced = await priceCart(readCart());
    if (priced.lines.length === 0) redirect(href(l, '/cart'));
    const u = await currentUser();
    const id = await createPendingOrder({ lines: priced.lines, subtotal: priced.subtotal, currency: priced.currency, userId: u?.id, email: u?.email ?? 'test.customer@example.com', locale: l });
    if (id) await markOrderPaid(id, { email: u?.email ?? 'test.customer@example.com', phone: '+971500000000', total: priced.subtotal, shipping: { name: 'Test Customer', address: { line1: 'Test address 1', city: 'Dubai', country: 'AE' } } });
    writeCart([]);
    redirect(href(l, '/checkout/success') + (id ? `?order=${id}` : ''));
  }
  if (!stripe) redirect(href(l, '/cart') + '?checkout=off');

  const { lines, subtotal, currency } = await priceCart(readCart());
  if (lines.length === 0) redirect(href(l, '/cart'));

  const user = await currentUser();
  const orderId = await createPendingOrder({ lines, subtotal, currency, userId: user?.id, email: user?.email, locale: l });
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

  const session = await stripe!.checkout.sessions.create({
    mode: 'payment',
    line_items: lines.map((p) => {
      const img = mediaUrl(p.product.images[0]);
      return {
        quantity: p.line.q,
        price_data: {
          currency: currency.toLowerCase(),
          unit_amount: Math.round(p.unit * 100),
          product_data: {
            name: p.product.name,
            description: [p.product.sku ? `SKU ${p.product.sku}` : '', p.line.o?.s ?? '', p.line.o?.c ?? '', p.line.o?.m ?? ''].filter(Boolean).join(' · ') || undefined,
            ...(img.startsWith('https://') ? { images: [img] } : {}),
            ...(p.line.d ? { metadata: { design_id: p.line.d } } : {}),
          },
        },
      };
    }),
    success_url: `${site}${href(l, '/checkout/success')}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site}${href(l, '/cart')}`,
    client_reference_id: orderId ?? undefined,
    metadata: orderId ? { order_id: orderId } : {},
    ...(user?.email ? { customer_email: user.email } : {}),
    shipping_address_collection: { allowed_countries: [...SHIP_TO] as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[] },
    phone_number_collection: { enabled: true },
    locale: l === 'ar' ? 'auto' : 'en', // Stripe Checkout has no Arabic locale; 'auto' follows the browser
  });
  redirect(session.url!);
}

/** Called by the designer after a design was saved. */
export async function addDesignToCart(key: string, designId: string, quantity: number, locale: string, options?: unknown) {
  const l = isLocale(locale) ? locale : 'en';
  const product = await getProductByKey(key);
  if (!product || product.price === null || !isDesignId(designId)) return { ok: false as const };
  const lines = readCart();
  const o = cleanOptions(options);
  lines.push({ k: key, q: Math.min(100000, Math.max(1, Math.floor(quantity) || 1)), d: designId, ...(o ? { o } : {}) });
  writeCart(lines);
  return { ok: true as const, next: href(l, '/cart'), count: lines.reduce((n, x) => n + x.q, 0) };
}

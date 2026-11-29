'use server';

import { headers } from 'next/headers';
import { findOrderForTracking, orderNumber } from '@/lib/orders';
import type { PublicTracking, TrackResult } from '@/lib/tracking-copy';

/* Best-effort brute-force brake: 12 lookups per 10 minutes per IP (per server instance). */
const WINDOW = 10 * 60 * 1000, LIMIT = 12;
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > LIMIT;
}

export async function trackOrderAction(_prev: TrackResult, formData: FormData): Promise<TrackResult> {
  const ref = String(formData.get('order') ?? '').slice(0, 64);
  const email = String(formData.get('email') ?? '').slice(0, 200);
  if (!/^[#\s]*[0-9a-f-]{8,36}\s*$/i.test(ref) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return { ok: false, error: 'invalid' };
  const ip = (headers().get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local';
  if (limited(ip)) return { ok: false, error: 'busy' };

  let o;
  try {
    o = await findOrderForTracking(ref, email);
  } catch (e) {
    console.error('[track] lookup failed:', e);
    return { ok: false, error: 'unavailable' };
  }
  if (!o) return { ok: false, error: 'notFound' };

  const t = o.tracking;
  const a = o.shipping?.address;
  const order: PublicTracking = {
    number: orderNumber(o.id),
    status: o.status,
    placedAt: o.paid_at ?? o.created_at,
    items: o.order_items.map((i) => ({ name: i.name, quantity: i.quantity })),
    destination: [a?.city, a?.country].filter(Boolean).join(', '),
    carrier: t?.carrier ?? null,
    trackingNumber: t?.number ?? null,
    trackingUrl: t?.url && /^https?:\/\//i.test(t.url) ? t.url : null,
    location: t?.location ?? null,
    eta: t?.eta ?? null,
    events: (t?.events ?? []).map((e) => ({ at: e.at, status: e.status, location: e.location ?? null, note: e.note ?? null })).reverse(),
  };
  return { ok: true, order };
}

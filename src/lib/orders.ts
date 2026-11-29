import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { PricedLine } from './types';
import { supabaseAdmin } from './supabase/admin';

export const ORDER_STATUSES = ['pending', 'paid', 'in_production', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'refunded'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
/** Statuses that count as revenue. */
export const REVENUE_STATUSES: OrderStatus[] = ['paid', 'in_production', 'shipped', 'out_for_delivery', 'delivered'];

/** One entry of the delivery history shown to the customer on the tracking page. */
export interface TrackingEvent { at: string; status: OrderStatus; location?: string; note?: string }
/** Delivery tracking, stored in orders.tracking (jsonb). */
export interface Tracking {
  carrier?: string; number?: string; url?: string; location?: string; eta?: string; events: TrackingEvent[];
}

export interface OrderItemRow {
  product_key: string;
  name: string;
  sku: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
  design_id: string | null;
  options: { s?: string; c?: string; m?: string; n?: string; printing_fee?: number } | null;
}
export interface OrderRow {
  id: string;
  status: OrderStatus;
  email: string | null;
  phone: string | null;
  subtotal: number;
  total: number;
  currency: string;
  locale: string;
  shipping: { name?: string; address?: { line1?: string; line2?: string; city?: string; state?: string; postal_code?: string; country?: string } } | null;
  created_at: string;
  paid_at: string | null;
  tracking: Tracking | null;
  order_items: OrderItemRow[];
}

/**
 * Storage mode: Supabase when configured (STORE_MODE=supabase or a service-role key is present), otherwise a local
 * JSON file under ./.data - meant for development only (a serverless host has a read-only file system).
 */
export function storeMode(): 'supabase' | 'local' {
  const m = process.env.STORE_MODE;
  if (m === 'local' || m === 'supabase') return m;
  return supabaseAdmin() ? 'supabase' : 'local';
}

function assertLocalAllowed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Supabase is not configured: orders cannot be stored in production without it.');
}

const localFile = () => path.join(process.cwd(), '.data', 'orders.json');
function readLocal(): OrderRow[] {
  try { return JSON.parse(fs.readFileSync(localFile(), 'utf8')) as OrderRow[]; } catch { return []; }
}
function writeLocal(rows: OrderRow[]) {
  assertLocalAllowed();
  fs.mkdirSync(path.dirname(localFile()), { recursive: true });
  fs.writeFileSync(localFile(), JSON.stringify(rows, null, 1));
}

const num = (v: unknown) => Number(v ?? 0);
const normaliseOrder = (o: OrderRow): OrderRow => ({
  ...o, subtotal: num(o.subtotal), total: num(o.total),
  tracking: o.tracking ? { ...o.tracking, events: Array.isArray(o.tracking.events) ? o.tracking.events : [] } : null,
  order_items: (o.order_items ?? []).map((i) => ({ ...i, unit_price: num(i.unit_price), line_total: num(i.line_total), quantity: num(i.quantity) })),
});

/** Creates an order in status "pending" before the customer is sent to Stripe. Returns its id. */
export async function createPendingOrder(opts: { lines: PricedLine[]; subtotal: number; currency: string; userId?: string | null; email?: string | null; locale: string }): Promise<string | null> {
  const items: OrderItemRow[] = opts.lines.map((l) => ({
    product_key: l.product.key, name: l.product.name, sku: l.product.sku || null, quantity: l.line.q,
    unit_price: l.unit, line_total: l.total, design_id: l.line.d ?? null,
    options: l.line.o ? { ...l.line.o, printing_fee: l.fee } : null,
  }));
  if (storeMode() === 'local') {
    const id = randomUUID();
    const rows = readLocal();
    rows.push({ id, status: 'pending', email: opts.email ?? null, phone: null, subtotal: opts.subtotal, total: opts.subtotal, currency: opts.currency, locale: opts.locale, shipping: null, created_at: new Date().toISOString(), paid_at: null, tracking: null, order_items: items });
    writeLocal(rows);
    return id;
  }
  const db = supabaseAdmin();
  if (!db) return null;
  const { data: order, error } = await db
    .from('orders')
    .insert({ user_id: opts.userId ?? null, email: opts.email ?? null, status: 'pending', subtotal: opts.subtotal, total: opts.subtotal, currency: opts.currency, locale: opts.locale })
    .select('id')
    .single();
  if (error || !order) throw new Error(`could not create order: ${error?.message}`);
  const { error: e2 } = await db.from('order_items').insert(items.map((i) => ({ ...i, order_id: order.id })));
  if (e2) throw new Error(`could not create order items: ${e2.message}`);
  return order.id as string;
}

export interface PaidDetails { email?: string | null; phone?: string | null; shipping?: OrderRow['shipping']; total?: number; stripeSessionId?: string | null }

/** Marks a pending order as paid (idempotent: only pending orders change). */
export async function markOrderPaid(orderId: string, d: PaidDetails): Promise<void> {
  if (storeMode() === 'local') {
    const rows = readLocal();
    const o = rows.find((x) => x.id === orderId && x.status === 'pending');
    if (o) { Object.assign(o, { status: 'paid', paid_at: new Date().toISOString(), email: d.email ?? o.email, phone: d.phone ?? o.phone, shipping: d.shipping ?? o.shipping, total: d.total ?? o.total }); writeLocal(rows); }
    return;
  }
  const db = supabaseAdmin();
  if (!db) return;
  const { error } = await db.from('orders').update({
    status: 'paid', email: d.email ?? null, phone: d.phone ?? null, shipping: d.shipping ?? null, total: d.total, stripe_session_id: d.stripeSessionId ?? null, paid_at: new Date().toISOString(),
  }).eq('id', orderId).eq('status', 'pending');
  if (error) throw new Error(error.message);
}

const ORDER_COLUMNS = 'id,status,email,phone,subtotal,total,currency,locale,shipping,created_at,paid_at,tracking,order_items(product_key,name,sku,quantity,unit_price,line_total,design_id,options)';
const MISSING_TRACKING = 'The orders.tracking column is missing: run supabase/migrations/0003_order_tracking.sql in the Supabase SQL editor.';
const dbError = (m: string) => new Error(/tracking|out_for_delivery|status_check/.test(m) ? MISSING_TRACKING : m);

export async function listOrders(limit = 200): Promise<OrderRow[]> {
  if (storeMode() === 'local') {
    return readLocal().filter((o) => o.status !== 'pending').sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit).map(normaliseOrder);
  }
  const db = supabaseAdmin();
  if (!db) return [];
  const { data, error } = await db
    .from('orders')
    .select(ORDER_COLUMNS)
    .neq('status', 'pending').order('created_at', { ascending: false }).limit(limit);
  if (error) throw dbError(error.message);
  return ((data ?? []) as unknown as OrderRow[]).map(normaliseOrder);
}

export async function getOrder(id: string): Promise<OrderRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (storeMode() === 'local') {
    const o = readLocal().find((x) => x.id === id);
    return o ? normaliseOrder(o) : null;
  }
  const db = supabaseAdmin();
  if (!db) return null;
  const { data, error } = await db
    .from('orders')
    .select(ORDER_COLUMNS)
    .eq('id', id).maybeSingle();
  if (error) throw dbError(error.message);
  return data ? normaliseOrder(data as unknown as OrderRow) : null;
}

/** Applies a change to one order (local file or Supabase). `fn` returns the fields to change, or null for none. */
async function patchOrder(id: string, fn: (o: OrderRow) => Partial<Pick<OrderRow, 'status' | 'tracking'>> | null): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  if (storeMode() === 'local') {
    const rows = readLocal();
    const o = rows.find((x) => x.id === id);
    if (!o) return;
    const p = fn(normaliseOrder(o));
    if (p) { Object.assign(o, p); writeLocal(rows); }
    return;
  }
  const db = supabaseAdmin();
  const o = db ? await getOrder(id) : null;
  if (!db || !o) return;
  const p = fn(o);
  if (!p) return;
  const { error } = await db.from('orders').update(p).eq('id', id);
  if (error) throw dbError(error.message);
}

const emptyTracking = (): Tracking => ({ events: [] });

/** Changes the status; a real change is also added to the customer-visible delivery history. */
export async function setOrderStatus(id: string, status: OrderStatus): Promise<void> {
  if (!ORDER_STATUSES.includes(status)) return;
  await patchOrder(id, (o) => {
    if (o.status === status) return null;
    const t = o.tracking ?? emptyTracking();
    return { status, tracking: { ...t, events: [...t.events, { at: new Date().toISOString(), status, location: t.location || undefined }] } };
  });
}

export interface TrackingUpdate {
  status: OrderStatus; location: string; note: string; carrier: string; number: string; url: string; eta: string;
}

/**
 * Saves the shipment details (carrier, tracking number/link, ETA, current location) and, when the status or the
 * location changed or a note was written, adds an entry to the delivery history.
 */
export async function updateTracking(id: string, u: TrackingUpdate): Promise<void> {
  if (!ORDER_STATUSES.includes(u.status)) return;
  await patchOrder(id, (o) => {
    const t = o.tracking ?? emptyTracking();
    const next: Tracking = {
      ...t, carrier: u.carrier || undefined, number: u.number || undefined, url: u.url || undefined, eta: u.eta || undefined, location: u.location || undefined,
    };
    if (u.status !== o.status || (u.location && u.location !== t.location) || u.note) {
      next.events = [...t.events, { at: new Date().toISOString(), status: u.status, location: u.location || undefined, note: u.note || undefined }];
    }
    return { status: u.status, tracking: next };
  });
}

/** Removes one entry from the delivery history (e.g. one added by mistake). */
export async function removeTrackingEvent(id: string, index: number): Promise<void> {
  await patchOrder(id, (o) => {
    const t = o.tracking;
    if (!t || !Number.isInteger(index) || index < 0 || index >= t.events.length) return null;
    return { tracking: { ...t, events: t.events.filter((_, k) => k !== index) } };
  });
}

/** The order number customers see: the first 8 characters of the id. */
export const orderNumber = (id: string) => id.slice(0, 8).toUpperCase();

/**
 * Finds a (non-pending) order for the public tracking page. `ref` is the order number (8+ hex characters of the id,
 * with or without "#" and dashes) and must belong to `email`: both are required so order numbers alone reveal nothing.
 */
export async function findOrderForTracking(ref: string, email: string): Promise<OrderRow | null> {
  const hex = ref.toLowerCase().replace(/[#\s-]/g, '');
  const mail = email.trim().toLowerCase();
  if (!/^[0-9a-f]{8,32}$/.test(hex) || !mail.includes('@')) return null;
  const match = (o: OrderRow) =>
    o.status !== 'pending' && o.id.replace(/-/g, '').toLowerCase().startsWith(hex) && (o.email ?? '').trim().toLowerCase() === mail;
  if (storeMode() === 'local') {
    const o = readLocal().find(match);
    return o ? normaliseOrder(o) : null;
  }
  const db = supabaseAdmin();
  if (!db) return null;
  // uuid columns cannot be prefix-matched with LIKE through the API, but they can be range-compared.
  const uuid = (h: string) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  const { data, error } = await db.from('orders').select(ORDER_COLUMNS)
    .gte('id', uuid(hex.padEnd(32, '0'))).lte('id', uuid(hex.padEnd(32, 'f'))).neq('status', 'pending').limit(50);
  if (error) throw dbError(error.message);
  const o = ((data ?? []) as unknown as OrderRow[]).find(match);
  return o ? normaliseOrder(o) : null;
}

export interface Stats {
  ordersTotal: number; ordersPaid: number; ordersPending: number; revenue: number; currency: string;
  byStatus: Record<string, number>; last7: { day: string; orders: number; revenue: number }[]; recent: OrderRow[];
}

export async function dashboardStats(): Promise<Stats> {
  const orders = await listOrders(1000);
  const byStatus: Record<string, number> = {};
  let revenue = 0;
  for (const o of orders) {
    byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
    if (REVENUE_STATUSES.includes(o.status)) revenue += o.total;
  }
  const days: Stats['last7'] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const day = orders.filter((o) => o.created_at.slice(0, 10) === d);
    days.push({ day: d, orders: day.length, revenue: day.filter((o) => REVENUE_STATUSES.includes(o.status)).reduce((s, o) => s + o.total, 0) });
  }
  return {
    ordersTotal: orders.length,
    ordersPaid: orders.filter((o) => REVENUE_STATUSES.includes(o.status)).length,
    ordersPending: orders.filter((o) => o.status === 'paid').length,
    revenue: Math.round(revenue * 100) / 100,
    currency: orders[0]?.currency ?? 'AED',
    byStatus, last7: days, recent: orders.slice(0, 6),
  };
}

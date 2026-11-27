import 'server-only';
import type { PricedLine } from './types';
import { supabaseAdmin } from './supabase/admin';

export const ORDER_STATUSES = ['pending', 'paid', 'in_production', 'shipped', 'delivered', 'cancelled', 'refunded'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Creates an order in status "pending" before the customer is sent to Stripe. Returns its id, or null if Supabase is not configured. */
export async function createPendingOrder(opts: { lines: PricedLine[]; subtotal: number; currency: string; userId?: string | null; email?: string | null; locale: string }) {
  const db = supabaseAdmin();
  if (!db) return null;
  const { data: order, error } = await db
    .from('orders')
    .insert({ user_id: opts.userId ?? null, email: opts.email ?? null, status: 'pending', subtotal: opts.subtotal, total: opts.subtotal, currency: opts.currency, locale: opts.locale })
    .select('id')
    .single();
  if (error || !order) throw new Error(`could not create order: ${error?.message}`);
  const items = opts.lines.map((l) => ({
    order_id: order.id, product_key: l.product.key, name: l.product.name, sku: l.product.sku || null,
    quantity: l.line.q, unit_price: l.unit, line_total: l.total, design_id: l.line.d ?? null,
  }));
  const { error: e2 } = await db.from('order_items').insert(items);
  if (e2) throw new Error(`could not create order items: ${e2.message}`);
  return order.id as string;
}

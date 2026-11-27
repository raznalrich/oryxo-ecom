import 'server-only';
import { cookies } from 'next/headers';
import type { CartLine, LineOptions, PricedLine } from './types';
import { getProductByKey } from './catalog';
import { printingFee } from './design-config';

const NAME = 'mlm_cart';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function readCart(): CartLine[] {
  const raw = cookies().get(NAME)?.value;
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const out: CartLine[] = [];
    for (const l of data.slice(0, 50)) {
      if (!l || typeof l.k !== 'string' || l.k.length > 300) continue;
      const q = Math.floor(Number(l.q));
      if (!Number.isFinite(q) || q < 1) continue;
      const line: CartLine = { k: l.k, q: Math.min(q, 100000) };
      if (typeof l.d === 'string' && UUID.test(l.d)) line.d = l.d;
      const o = cleanOptions(l.o);
      if (o) line.o = o;
      out.push(line);
    }
    return out;
  } catch {
    return [];
  }
}

export function cleanOptions(raw: unknown): LineOptions | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const o: LineOptions = {};
  if (r.s === 'printed' || r.s === 'embroidered') o.s = r.s;
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\x00-\x1f]/g, ' ').trim().slice(0, max) : '');
  if (str(r.c, 60)) o.c = str(r.c, 60);
  if (str(r.m, 60)) o.m = str(r.m, 60);
  if (str(r.n, 300)) o.n = str(r.n, 300);
  return Object.keys(o).length ? o : undefined;
}

export function writeCart(lines: CartLine[]) {
  cookies().set(NAME, JSON.stringify(lines), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export const isDesignId = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);

/** Re-prices every line from the catalogue (never trusts client-side prices). */
export async function priceCart(lines: CartLine[]) {
  const priced: PricedLine[] = [];
  let currency = 'AED';
  for (const line of lines) {
    const product = await getProductByKey(line.k);
    if (!product || product.price === null) continue; // unknown or "price on request": cannot be bought online
    currency = product.currency;
    // A line with a saved design carries the printing fee; plain lines are just the product price.
    const fee = line.d ? printingFee(line.o?.s) : 0;
    const unit = Math.round((product.price + fee) * 100) / 100;
    priced.push({ line, product, unit, fee, total: Math.round(unit * line.q * 100) / 100 });
  }
  const subtotal = Math.round(priced.reduce((s, l) => s + l.total, 0) * 100) / 100;
  return { lines: priced, subtotal, currency };
}

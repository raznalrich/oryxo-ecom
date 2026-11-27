import { NextResponse } from 'next/server';
import { readCart } from '@/lib/cart';

export const dynamic = 'force-dynamic';

export function GET() {
  const count = readCart().reduce((n, l) => n + l.q, 0);
  return NextResponse.json({ count }, { headers: { 'Cache-Control': 'no-store' } });
}

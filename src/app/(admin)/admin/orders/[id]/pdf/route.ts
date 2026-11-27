import { NextResponse } from 'next/server';
import { isAdminUser } from '@/lib/admin-auth';
import { getOrder } from '@/lib/orders';
import { buildOrderPdf } from '@/lib/order-pdf';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Admin-only download of an order's design PDF. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!(await isAdminUser())) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const order = await getOrder(params.id);
  if (!order) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const pdf = await buildOrderPdf(order);
  return new Response(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="order-${order.id.slice(0, 8)}-designs.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}

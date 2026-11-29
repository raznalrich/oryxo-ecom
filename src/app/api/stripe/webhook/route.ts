import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { markOrderPaid, type OrderRow } from '@/lib/orders';

export const dynamic = 'force-dynamic';

/** Stripe is the source of truth for payment: the order becomes "paid" only here, after signature verification. */
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ error: 'not configured' }, { status: 503 });

  const sig = req.headers.get('stripe-signature');
  if (!sig) return NextResponse.json({ error: 'missing signature' }, { status: 400 });
  const raw = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch {
    return NextResponse.json({ error: 'invalid signature' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const s = event.data.object as Stripe.Checkout.Session;
    const orderId = s.client_reference_id ?? s.metadata?.order_id;
    if (orderId && s.payment_status === 'paid') {
      try {
        await markOrderPaid(orderId, {
          email: s.customer_details?.email ?? null,
          phone: s.customer_details?.phone ?? null,
          // The event payload follows the webhook endpoint's API version: since 2025-03-31 Stripe moved the
          // address to collected_information.shipping_details, older versions have it at shipping_details.
          shipping: ((s as unknown as { collected_information?: { shipping_details?: unknown } }).collected_information?.shipping_details
            ?? s.shipping_details) as unknown as OrderRow['shipping'] ?? null,
          total: (s.amount_total ?? 0) / 100,
          stripeSessionId: s.id,
        });
      } catch {
        return NextResponse.json({ error: 'database failed' }, { status: 500 }); // Stripe will retry
      }
    }
  }
  return NextResponse.json({ received: true });
}

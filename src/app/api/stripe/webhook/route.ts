import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase/admin';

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
    const db = supabaseAdmin();
    if (db && orderId && s.payment_status === 'paid') {
      const { error } = await db
        .from('orders')
        .update({
          status: 'paid',
          email: s.customer_details?.email ?? null,
          phone: s.customer_details?.phone ?? null,
          shipping: s.shipping_details ?? null,
          total: (s.amount_total ?? 0) / 100,
          stripe_session_id: s.id,
          paid_at: new Date().toISOString(),
        })
        .eq('id', orderId)
        .eq('status', 'pending'); // idempotent: replays of the same event change nothing
      if (error) return NextResponse.json({ error: 'database failed' }, { status: 500 }); // Stripe will retry
    }
  }
  return NextResponse.json({ received: true });
}

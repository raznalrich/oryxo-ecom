import Link from 'next/link';
import { notFound } from 'next/navigation';
import ClearCart from '@/components/ClearCart';
import type { Metadata } from 'next';
import { href, isLocale, t } from '@/lib/i18n';
import { getStripe } from '@/lib/stripe';
import { TRACK_PATH } from '@/lib/site-copy';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Order received', robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The order id behind this checkout: from the Stripe session (live payments) or ?order= (development test orders). */
async function orderIdFor(sp: { session_id?: string; order?: string }): Promise<string | null> {
  if (sp.session_id && /^cs_[A-Za-z0-9_]+$/.test(sp.session_id)) {
    try {
      const s = await getStripe()?.checkout.sessions.retrieve(sp.session_id);
      const id = s?.client_reference_id ?? s?.metadata?.order_id;
      return id && UUID.test(id) ? id : null;
    } catch { return null; }
  }
  return process.env.NODE_ENV !== 'production' && sp.order && UUID.test(sp.order) ? sp.order : null;
}

/**
 * The order itself is marked paid by the Stripe webhook (the source of truth), not by this page.
 * This page only confirms to the customer, shows the order number for tracking and empties the cart.
 */
export default async function Success({ params, searchParams }: { params: { locale: string }; searchParams: { session_id?: string; order?: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const d = t(l);
  const id = await orderIdFor(searchParams);
  const no = id ? id.slice(0, 8).toUpperCase() : null;
  return (
    <div style={{ textAlign: 'center', padding: '60px 0' }}>
      <ClearCart />
      <h1>{d.orderThanks}</h1>
      <p>{d.orderThanksBody}</p>
      {no ? (
        <p style={{ fontSize: 18 }}>
          {l === 'ar' ? 'رقم طلبك: ' : 'Your order number: '}<strong dir="ltr">#{no}</strong><br />
          <span style={{ color: '#666', fontSize: 14 }}>{l === 'ar' ? 'احتفظ به لتتبع طلبك مع بريدك الإلكتروني.' : 'Keep it: you can track your order with it and your email address.'}</span>
        </p>
      ) : null}
      <p style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        {no ? <Link className="btn accent" href={`${href(l, TRACK_PATH)}?order=${no}`}>{l === 'ar' ? 'تتبع طلبك' : 'Track your order'}</Link> : null}
        <Link className="btn" href={href(l, '/')}>{d.continueShopping}</Link>
      </p>
    </div>
  );
}

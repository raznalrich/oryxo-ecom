import Link from 'next/link';
import { notFound } from 'next/navigation';
import ClearCart from '@/components/ClearCart';
import type { Metadata } from 'next';
import { href, isLocale, t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Order received', robots: { index: false } };

/**
 * The order itself is marked paid by the Stripe webhook (the source of truth), not by this page.
 * This page only confirms to the customer and empties the cart.
 */
export default function Success({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const d = t(l);
  return (
    <div style={{ textAlign: 'center', padding: '60px 0' }}>
      <ClearCart />
      <h1>{d.orderThanks}</h1>
      <p>{d.orderThanksBody}</p>
      <Link className="btn" href={href(l, '/')}>{d.continueShopping}</Link>
    </div>
  );
}

import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { href, isLocale, money, t } from '@/lib/i18n';
import { currentUser, supabaseServer } from '@/lib/supabase/server';
import LogoutButton from '@/components/LogoutButton';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Account', robots: { index: false } };

interface OrderRow { id: string; status: string; total: number; currency: string; created_at: string; order_items: { name: string; quantity: number }[] }

export default async function Account({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const d = t(l);
  const db = supabaseServer();
  if (!db) return <div className="notice">Accounts are not configured on this site yet.</div>;
  const user = await currentUser();
  if (!user) redirect(href(l, '/login'));

  // Row-level security restricts this query to the signed-in customer's own orders.
  const { data } = await db.from('orders').select('id,status,total,currency,created_at,order_items(name,quantity)').neq('status', 'pending').order('created_at', { ascending: false });
  const orders = (data ?? []) as unknown as OrderRow[];
  return (
    <>
      <h1 className="page-title">{d.account}</h1>
      <p className="meta">{user.email}</p>
      <h2>{d.orders}</h2>
      {orders.length === 0 ? (
        <p>{d.noOrders} <Link className="link-more" href={href(l, '/products')}>{d.continueShopping}</Link></p>
      ) : (
        <table className="cart-table">
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>#{o.id.slice(0, 8)}<div className="meta">{new Date(o.created_at).toLocaleDateString(l === 'ar' ? 'ar-AE' : 'en-GB')}</div></td>
                <td>{o.order_items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}</td>
                <td><span className="status">{o.status}</span></td>
                <td>{money(Number(o.total), o.currency, l)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p style={{ marginTop: 24 }}><LogoutButton label={d.logout} to={href(l, '/')} /></p>
    </>
  );
}

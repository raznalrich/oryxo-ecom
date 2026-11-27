import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { ORDER_STATUSES } from '@/lib/orders';

export const dynamic = 'force-dynamic';

async function setStatus(formData: FormData) {
  'use server';
  if (!(await isAdmin())) throw new Error('forbidden'); // re-checked: server actions are public endpoints
  const id = String(formData.get('id') ?? '');
  const status = String(formData.get('status') ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id) || !(ORDER_STATUSES as readonly string[]).includes(status)) return;
  await supabaseAdmin()?.from('orders').update({ status }).eq('id', id);
  revalidatePath('/admin');
}

interface Row {
  id: string; status: string; total: number; currency: string; email: string | null; phone: string | null; created_at: string;
  shipping: { name?: string; address?: { line1?: string; city?: string; country?: string } } | null;
  order_items: { name: string; sku: string | null; quantity: number; design_id: string | null }[];
}

export default async function Admin() {
  const db = supabaseAdmin();
  if (!db) return <div className="notice">Supabase is not configured (set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY).</div>;
  if (!(await isAdmin())) return <div className="notice error">Access denied. Sign in on the storefront with an account whose profile role is &quot;admin&quot;, then reload.</div>;

  const { data } = await db
    .from('orders')
    .select('id,status,total,currency,email,phone,shipping,created_at,order_items(name,sku,quantity,design_id)')
    .neq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(200);
  const orders = (data ?? []) as unknown as Row[];

  return (
    <>
      <h1>Orders</h1>
      <table className="admin-table">
        <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>#{o.id.slice(0, 8)}<br /><span className="meta">{new Date(o.created_at).toLocaleString('en-GB')}</span></td>
              <td>{o.email}<br />{o.phone}<br /><span className="meta">{o.shipping?.name} {o.shipping?.address?.line1} {o.shipping?.address?.city} {o.shipping?.address?.country}</span></td>
              <td>{o.order_items.map((i, k) => <div key={k}>{i.name} × {i.quantity}{i.sku ? ` (${i.sku})` : ''}{i.design_id ? ` - design ${i.design_id.slice(0, 8)}` : ''}</div>)}</td>
              <td>{o.currency} {Number(o.total).toFixed(2)}</td>
              <td>
                <form action={setStatus} className="inline-form">
                  <input type="hidden" name="id" value={o.id} />
                  <select name="status" defaultValue={o.status}>{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
                  <button className="btn" type="submit">Save</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {orders.length === 0 ? <p>No paid orders yet.</p> : null}
    </>
  );
}

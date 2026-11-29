import Link from 'next/link';
import { listOrders, ORDER_STATUSES } from '@/lib/orders';
import { STATUS_LABEL } from '@/lib/tracking-copy';
import { setStatusAction } from '../actions';

export const dynamic = 'force-dynamic';

const money = (n: number, cur: string) => `${cur} ${n.toFixed(2)}`;

export default async function Orders() {
  let error = '';
  let orders: Awaited<ReturnType<typeof listOrders>> = [];
  try {
    orders = await listOrders(200);
  } catch (e) {
    error = e instanceof Error ? e.message : 'Could not load orders';
  }
  return (
    <>
      <h1>Orders</h1>
      {error ? <div className="adm-alert">Orders are unavailable: {error}</div> : null}
      {orders.length === 0 && !error ? <p className="adm-muted">No paid orders yet.</p> : null}
      {orders.length > 0 && (
        <table className="adm-table">
          <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Design</th></tr></thead>
          <tbody>
            {orders.map((o) => {
              const a = o.shipping?.address;
              return (
                <tr key={o.id}>
                  <td><Link className="adm-link" href={`/admin/orders/${o.id}`}>#{o.id.slice(0, 8)}</Link><br /><span className="adm-muted">{new Date(o.created_at).toLocaleString('en-GB')}</span></td>
                  <td>{o.email ?? '–'}{o.phone ? <><br />{o.phone}</> : null}<br /><span className="adm-muted">{[o.shipping?.name, a?.line1, a?.city, a?.country].filter(Boolean).join(', ')}</span></td>
                  <td>
                    {o.order_items.map((i, k) => (
                      <div key={k} className="adm-item">
                        {i.name} × {i.quantity}{i.sku ? ` (${i.sku})` : ''}
                        {i.options ? <div className="adm-muted">{[i.options.s, i.options.c, i.options.m].filter(Boolean).join(' · ')}{i.options.n ? ` — “${i.options.n}”` : ''}</div> : null}
                        {i.design_id ? <div className="adm-muted">design {i.design_id.slice(0, 8)}</div> : null}
                      </div>
                    ))}
                  </td>
                  <td>{money(o.total, o.currency)}</td>
                  <td>
                    <form action={setStatusAction} className="adm-inline">
                      <input type="hidden" name="id" value={o.id} />
                      <select name="status" defaultValue={o.status}>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]?.en ?? s}</option>)}</select>
                      <button className="adm-btn sm" type="submit">Save</button>
                    </form>
                    <div style={{ marginTop: 6 }}>
                      <Link className="adm-btn sm ghost" href={`/admin/orders/${o.id}`}>Update tracking</Link>
                      {o.tracking?.location ? <div className="adm-muted">📍 {o.tracking.location}</div> : null}
                    </div>
                  </td>
                  <td>
                    {o.order_items.some((i) => i.design_id)
                      ? o.order_items.map((i, k) => (i.design_id ? (
                        <div key={k} className="adm-item">
                          <Link className="adm-btn sm dark" href={`/admin/orders/${o.id}/design/${k}`}>Download design</Link>
                          {o.order_items.filter((x) => x.design_id).length > 1 ? <div className="adm-muted">{i.name}</div> : null}
                        </div>
                      ) : null))
                      : <span className="adm-muted">no design</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}

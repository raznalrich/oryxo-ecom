import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isAdminUser } from '@/lib/admin-auth';
import { getOrder, orderNumber, ORDER_STATUSES } from '@/lib/orders';
import { STATUS_LABEL } from '@/lib/tracking-copy';
import { removeTrackingEventAction, updateTrackingAction } from '../../actions';

export const dynamic = 'force-dynamic';

const money = (n: number, cur: string) => `${cur} ${n.toFixed(2)}`;
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const label = (s: string) => STATUS_LABEL[s]?.en ?? s;

/** Admin: one order, with the delivery tracking form (status, current location, carrier details, history). */
export default async function OrderDetail({ params, searchParams }: { params: { id: string }; searchParams: { saved?: string; error?: string } }) {
  if (!(await isAdminUser())) notFound();
  let order: Awaited<ReturnType<typeof getOrder>> = null;
  let loadError = '';
  try { order = await getOrder(params.id); } catch (e) { loadError = e instanceof Error ? e.message : 'Could not load the order'; }
  if (loadError) return <><p><Link href="/admin/orders" className="adm-link">← Orders</Link></p><div className="adm-alert">{loadError}</div></>;
  if (!order) notFound();

  const t = order.tracking;
  const a = order.shipping?.address;
  const events = [...(t?.events ?? [])].map((e, i) => ({ ...e, i })).reverse();
  const no = orderNumber(order.id);

  return (
    <>
      <p><Link href="/admin/orders" className="adm-link">← Orders</Link></p>
      <h1>Order #{no} <span className={`adm-badge s-${order.status}`}>{label(order.status)}</span></h1>
      <p className="adm-muted">
        Placed {when(order.created_at)}{order.paid_at ? ` · paid ${when(order.paid_at)}` : ''} · {money(order.total, order.currency)} · full id {order.id}
      </p>
      {searchParams.saved ? <div className="adm-ok">Tracking updated. The customer sees it now on the tracking page.</div> : null}
      {searchParams.error ? <div className="adm-alert">{searchParams.error}</div> : null}

      <div className="trk-adm">
        <section className="trk-panel">
          <h2>Update delivery</h2>
          {/* Keyed by the saved state so the form starts fresh (empty message) after every save. */}
          <form key={`${order.status}|${t?.events.length ?? 0}|${t?.location ?? ''}|${t?.number ?? ''}|${t?.eta ?? ''}`} action={updateTrackingAction} className="trk-adm-form">
            <input type="hidden" name="id" value={order.id} />
            <label>Status
              <select name="status" defaultValue={order.status}>
                {ORDER_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
              </select>
            </label>
            <label>Current location
              <input name="location" defaultValue={t?.location ?? ''} maxLength={200} placeholder="e.g. Dubai sorting hub" />
            </label>
            <label className="wide">Message for the customer <small>(optional, added to the delivery history)</small>
              <textarea name="note" rows={2} maxLength={500} placeholder="e.g. Your order has left our factory." />
            </label>
            <label>Carrier
              <input name="carrier" defaultValue={t?.carrier ?? ''} maxLength={100} placeholder="e.g. Aramex" />
            </label>
            <label>Tracking number
              <input name="number" defaultValue={t?.number ?? ''} maxLength={100} />
            </label>
            <label>Carrier tracking link
              <input name="url" type="url" defaultValue={t?.url ?? ''} maxLength={500} placeholder="https://…" />
            </label>
            <label>Estimated delivery
              <input name="eta" type="date" defaultValue={t?.eta ?? ''} />
            </label>
            <div className="wide trk-adm-actions">
              <button className="adm-btn" type="submit">Save update</button>
              <span className="adm-muted">A new history entry is added when the status or location changes, or when you write a message.</span>
            </div>
          </form>
        </section>

        <section className="trk-panel">
          <h2>Customer</h2>
          <p>{order.email ?? '–'}{order.phone ? <><br />{order.phone}</> : null}</p>
          <p className="adm-muted">{[order.shipping?.name, a?.line1, a?.line2, a?.city, a?.state, a?.postal_code, a?.country].filter(Boolean).join(', ') || 'No shipping address'}</p>
          <p className="adm-muted">
            The customer tracks this order at <a href="/track-order" target="_blank" rel="noopener">/track-order</a> with order number <strong>{no}</strong> and their email address.
          </p>
          <h2>Items</h2>
          {order.order_items.map((i, k) => (
            <div key={k} className="adm-item">
              {i.name} × {i.quantity}{i.sku ? ` (${i.sku})` : ''} · {money(i.line_total, order.currency)}
              {i.options ? <div className="adm-muted">{[i.options.s, i.options.c, i.options.m].filter(Boolean).join(' · ')}{i.options.n ? ` — “${i.options.n}”` : ''}</div> : null}
              {i.design_id ? <div><Link className="adm-btn sm dark" href={`/admin/orders/${order.id}/design/${k}`}>Download design</Link></div> : null}
            </div>
          ))}
        </section>
      </div>

      <section className="trk-panel">
        <h2>Delivery history <span className="adm-muted">(newest first, as the customer sees it)</span></h2>
        {events.length === 0 ? <p className="adm-muted">No updates yet. The customer currently sees “{label(order.status)}”.</p> : (
          <table className="adm-table">
            <thead><tr><th>When</th><th>Status</th><th>Location</th><th>Message</th><th></th></tr></thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.i}>
                  <td>{when(e.at)}</td>
                  <td>{label(e.status)}</td>
                  <td>{e.location ?? '–'}</td>
                  <td>{e.note ?? ''}</td>
                  <td>
                    <form action={removeTrackingEventAction}>
                      <input type="hidden" name="id" value={order.id} />
                      <input type="hidden" name="index" value={e.i} />
                      <button className="adm-link" type="submit">Remove</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

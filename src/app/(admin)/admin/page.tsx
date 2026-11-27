import Link from 'next/link';
import { dashboardStats } from '@/lib/orders';
import { getProducts } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

const money = (n: number, cur: string) => `${cur} ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;

export default async function Dashboard() {
  let error = '';
  let stats: Awaited<ReturnType<typeof dashboardStats>> | null = null;
  try {
    stats = await dashboardStats();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Could not load orders';
  }
  const [en, ar] = await Promise.all([getProducts('en'), getProducts('ar')]);
  const custom = [...en, ...ar].filter((p) => /^(ar\/)?custom\//.test(p.key)).length;
  const max = Math.max(1, ...(stats?.last7.map((d) => d.revenue) ?? [1]));

  return (
    <>
      <h1>Dashboard</h1>
      {error ? <div className="adm-alert">Orders are unavailable: {error}</div> : null}

      <section className="adm-cards" aria-label="Summary">
        <div className="adm-card"><span>Orders</span><strong>{stats?.ordersTotal ?? '–'}</strong><small>{stats ? `${stats.ordersPaid} paid or fulfilled` : ''}</small></div>
        <div className="adm-card"><span>Revenue</span><strong>{stats ? money(stats.revenue, stats.currency) : '–'}</strong><small>paid, in production, shipped, delivered</small></div>
        <div className="adm-card"><span>To process</span><strong>{stats?.ordersPending ?? '–'}</strong><small>paid, not yet in production</small></div>
        <div className="adm-card"><span>Products</span><strong>{en.length}</strong><small>English site · {ar.length} Arabic · {custom} added here</small></div>
      </section>

      <div className="adm-grid2">
        <section className="adm-panel">
          <div className="adm-panel-h"><h2>Website</h2><div className="adm-actions"><a className="adm-btn ghost" href="/" target="_blank" rel="noopener">Open ↗</a><a className="adm-btn ghost" href="/ar" target="_blank" rel="noopener">Arabic ↗</a></div></div>
          <div className="adm-preview"><iframe src="/" title="Website preview" loading="lazy" /></div>
          <p className="adm-muted">Live preview of the storefront home page.</p>
        </section>

        <section className="adm-panel">
          <div className="adm-panel-h"><h2>Revenue – last 7 days</h2></div>
          <div className="adm-bars" role="img" aria-label="Revenue for the last 7 days">
            {(stats?.last7 ?? []).map((d) => (
              <div key={d.day} className="adm-bar" title={`${d.day}: ${d.orders} orders, ${d.revenue.toFixed(2)}`}>
                <i style={{ height: `${Math.max(3, (d.revenue / max) * 100)}%` }} />
                <span>{d.day.slice(5)}</span>
              </div>
            ))}
          </div>
          <div className="adm-panel-h" style={{ marginTop: 18 }}><h2>Recent orders</h2><Link className="adm-link" href="/admin/orders">All orders →</Link></div>
          {stats && stats.recent.length > 0 ? (
            <table className="adm-table">
              <tbody>
                {stats.recent.map((o) => (
                  <tr key={o.id}>
                    <td>#{o.id.slice(0, 8)}</td>
                    <td>{o.email ?? '–'}</td>
                    <td>{money(o.total, o.currency)}</td>
                    <td><span className={`adm-status s-${o.status}`}>{o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="adm-muted">No orders yet.</p>}
        </section>
      </div>
    </>
  );
}

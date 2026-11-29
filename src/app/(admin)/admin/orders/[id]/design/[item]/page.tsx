import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isAdminUser } from '@/lib/admin-auth';
import { getOrder } from '@/lib/orders';
import { getDesignData } from '@/lib/designs';
import { getProductByKey } from '@/lib/catalog';
import { mediaUrl } from '@/lib/media';
import { VIEW_LABELS } from '@/lib/design-config';
import DesignExporter, { type ExportView } from '@/components/admin/DesignExporter';

export const dynamic = 'force-dynamic';

/** Admin: the customer's design for one order line, on the product mockup, with print-ready downloads. */
export default async function OrderDesign({ params }: { params: { id: string; item: string } }) {
  if (!(await isAdminUser())) notFound();
  const order = await getOrder(params.id);
  const k = Number(params.item);
  const item = order && Number.isInteger(k) ? order.order_items[k] : undefined;
  if (!order || !item?.design_id) notFound();

  const [design, product] = await Promise.all([getDesignData(item.design_id), getProductByKey(item.product_key)]);
  // Same picture list (and order) the customer's editor used: customize/ views first, else the product photos.
  const mockups = (product?.customizeImages?.length ? product.customizeImages : product?.images ?? []).slice(0, 4).map(mediaUrl);
  const views: ExportView[] = design.map((v) => ({
    label: v.label || VIEW_LABELS.en[v.index] || `View ${v.index + 1}`,
    mockup: mockups[v.index] ?? null,
    json: v.json,
  }));
  const o = item.options;
  const details = [o?.s === 'embroidered' ? 'Embroidered' : o?.s === 'printed' ? 'Printed' : '', o?.c, o?.m].filter(Boolean).join(' · ');

  return (
    <>
      <p><Link href="/admin/orders" className="adm-link">← Orders</Link></p>
      <h1>Design · {item.name}</h1>
      <p className="adm-muted">
        Order #{order.id.slice(0, 8)} · {item.quantity} pcs{item.sku ? ` · SKU ${item.sku}` : ''}{details ? ` · ${details}` : ''} · design {item.design_id.slice(0, 8)}
        {o?.n ? <><br />Customer notes: “{o.n}”</> : null}
      </p>
      {views.length === 0 ? (
        <div className="adm-alert">The design data could not be found (it may have been deleted from storage).</div>
      ) : (
        <DesignExporter views={views} fileBase={`order-${order.id.slice(0, 8)}-${(product?.slug ?? 'design').slice(0, 40)}`} />
      )}
    </>
  );
}

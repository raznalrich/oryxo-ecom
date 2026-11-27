import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { readCart, priceCart } from '@/lib/cart';
import { href, isLocale, money, t } from '@/lib/i18n';
import { mediaUrl } from '@/lib/media';
import { removeFromCart, startCheckout, updateCart } from '@/app/actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Cart', robots: { index: false } };

export default async function Cart({ params, searchParams }: { params: { locale: string }; searchParams: { checkout?: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const d = t(l);
  const { lines, subtotal, currency } = await priceCart(readCart());
  return (
    <>
      <h1 className="page-title">{d.cart}</h1>
      {searchParams.checkout === 'off' ? <div className="notice">{d.checkoutOff}</div> : null}
      {lines.length === 0 ? (
        <p>{d.emptyCart} <Link className="link-more" href={href(l, '/products')}>{d.continueShopping}</Link></p>
      ) : (
        <>
          <table className="cart-table">
            <thead><tr><th></th><th>{d.details}</th><th>{d.price}</th><th>{d.quantity}</th><th></th></tr></thead>
            <tbody>
              {lines.map((p, i) => (
                <tr key={i}>
                  <td>{p.product.images[0] ? <img src={mediaUrl(p.product.images[0])} alt="" /> : null}</td>
                  <td>
                    <Link href={href(l, `/customize/${p.product.slug}`)}>{p.product.name}</Link>
                    {p.line.d ? <div className="meta">{d.design} #{p.line.d.slice(0, 8)}</div> : null}
                    {p.line.o ? (
                      <div className="meta">
                        {[p.line.o.s === 'embroidered' ? (l === 'ar' ? 'مطرّز' : 'Embroidered') : p.line.o.s === 'printed' ? (l === 'ar' ? 'مطبوع' : 'Printed') : '', p.line.o.c, p.line.o.m].filter(Boolean).join(' · ')}
                        {p.fee > 0 ? ` · ${l === 'ar' ? 'الطباعة' : 'Printing'} ${money(p.fee, currency, l)}` : ''}
                        {p.line.o.n ? <div>{p.line.o.n}</div> : null}
                      </div>
                    ) : null}
                  </td>
                  <td>{money(p.unit, currency, l)}</td>
                  <td>
                    <form className="inline-form" action={updateCart}>
                      <input type="hidden" name="locale" value={l} />
                      <input type="hidden" name="index" value={i} />
                      <input type="number" name="qty" min={1} defaultValue={p.line.q} style={{ width: 80 }} />
                      <button className="linkbtn" type="submit">{d.update}</button>
                    </form>
                  </td>
                  <td>
                    <form action={removeFromCart}>
                      <input type="hidden" name="locale" value={l} />
                      <input type="hidden" name="index" value={i} />
                      <button className="linkbtn" type="submit">{d.remove}</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="cart-total">{d.subtotal}: <strong>{money(subtotal, currency, l)}</strong></p>
          <form action={startCheckout} style={{ textAlign: 'end' }}>
            <input type="hidden" name="locale" value={l} />
            <button className="btn accent" type="submit">{d.checkout}</button>
          </form>
        </>
      )}
    </>
  );
}

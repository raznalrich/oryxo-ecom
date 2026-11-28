import { notFound } from 'next/navigation';
import { getProduct } from '@/lib/catalog';
import { href, isLocale } from '@/lib/i18n';
import { mediaUrl } from '@/lib/media';
import Designer from '@/components/designer/Designer';

export const dynamic = 'force-dynamic';

/** "Black, White، Red" -> ['Black','White','Red'] (English or Arabic separators). */
const list = (v?: string) => (v ?? '').split(/[,،|/]/).map((x) => x.trim()).filter(Boolean);
const pick = (attrs: Record<string, string>, names: string[]) => {
  const k = Object.keys(attrs).find((a) => names.includes(a.trim().toLowerCase()));
  return k ? attrs[k] : undefined;
};

export default async function DesignPage({ params, searchParams }: { params: { locale: string }; searchParams: { product?: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const p = searchParams.product ? await getProduct(l, searchParams.product.slice(0, 200)) : undefined;
  if (!p || p.price === null) notFound();

  return (
    <Designer
      locale={l}
      productKey={p.key}
      productName={p.name}
      sku={p.sku}
      basePrice={p.price}
      currency={p.currency}
      viewImages={(p.customizeImages?.length ? p.customizeImages : p.images).slice(0, 4).map(mediaUrl)}
      colours={list(pick(p.attributes, ['color', 'colour', 'لون']))}
      materials={list(pick(p.attributes, ['material', 'مادة']))}
      homeHref={href(l, '/')}
      productsHref={href(l, '/products')}
      cartHref={href(l, '/cart')}
    />
  );
}

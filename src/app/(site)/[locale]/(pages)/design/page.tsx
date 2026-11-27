import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProduct } from '@/lib/catalog';
import { isLocale, t } from '@/lib/i18n';
import { mediaUrl } from '@/lib/media';
import Designer from '@/components/Designer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Design', robots: { index: false } };

export default async function DesignPage({ params, searchParams }: { params: { locale: string }; searchParams: { product?: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const d = t(l);
  const p = searchParams.product ? await getProduct(l, searchParams.product.slice(0, 200)) : undefined;
  if (!p || p.price === null) notFound();
  const ar = l === 'ar';
  return (
    <>
      <h1 className="page-title">{d.designTitle}: {p.name}</h1>
      <Designer
        productKey={p.key}
        productName={p.name}
        mockup={mediaUrl(p.images[0])}
        locale={l}
        labels={{
          addText: d.addText, uploadImage: d.uploadImage, deleteSel: d.deleteSel, undo: d.undo, redo: d.redo, saveAndAdd: d.saveAndAdd, quantity: d.quantity,
          clear: ar ? 'مسح الكل' : 'Clear all', fontLabel: ar ? 'الخط' : 'Font', colourLabel: ar ? 'اللون' : 'Colour', sizeLabel: ar ? 'الحجم' : 'Size',
          textPlaceholder: ar ? 'نصك هنا' : 'Your text', emptyDesign: ar ? 'أضف نصاً أو صورة أولاً.' : 'Add some text or an image first.',
          saving: ar ? 'جارٍ الحفظ…' : 'Saving…', failed: ar ? 'تعذر حفظ التصميم. حاول مرة أخرى.' : 'Could not save the design. Please try again.',
          imageRules: ar ? 'PNG أو JPG أو WebP أو GIF، حتى 5 ميغابايت.' : 'PNG, JPG, WebP or GIF, up to 5 MB.',
        }}
      />
    </>
  );
}

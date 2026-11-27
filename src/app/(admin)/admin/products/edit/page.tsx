import { notFound } from 'next/navigation';
import ProductForm from '@/components/admin/ProductForm';
import { getProductByKey } from '@/lib/catalog';
import { isCustomKey } from '@/lib/product-store';
import { deleteProductAction, updateProductAction } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function EditProduct({ searchParams }: { searchParams: { key?: string; error?: string } }) {
  const key = searchParams.key ?? '';
  const product = isCustomKey(key) ? await getProductByKey(key) : undefined;
  if (!product) notFound();
  return (
    <>
      <h1>Edit product</h1>
      <ProductForm action={updateProductAction} product={product} error={searchParams.error} cancelHref="/admin/products" />
      <form action={deleteProductAction} className="adm-danger">
        <input type="hidden" name="key" value={product.key} />
        <p className="adm-muted">Deleting removes the product from the website. Orders that already contain it are not affected.</p>
        <button className="adm-btn danger" type="submit">Delete this product</button>
      </form>
    </>
  );
}

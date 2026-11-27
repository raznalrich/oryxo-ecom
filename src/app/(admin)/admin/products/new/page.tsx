import ProductForm from '@/components/admin/ProductForm';
import { createProductAction } from '../../actions';

export const dynamic = 'force-dynamic';

export default function NewProduct({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <>
      <h1>Add product</h1>
      <ProductForm action={createProductAction} error={searchParams.error} cancelHref="/admin/products" />
    </>
  );
}

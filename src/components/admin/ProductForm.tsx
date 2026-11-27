import { getCategories, termName } from '@/lib/catalog';
import { mediaUrl } from '@/lib/media';
import type { Product } from '@/lib/types';
import { VIEW_LABELS } from '@/lib/design-config';

const SLOTS = VIEW_LABELS.en; // Front Side, Back Side, Right, Left - the views of the customization editor

/** HTML produced by the admin form -> editable plain text again. */
export function htmlToText(h: string): string {
  return h
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .trim();
}

export default async function ProductForm({ action, product, error, cancelHref }: { action: (fd: FormData) => Promise<void>; product?: Product; error?: string; cancelHref: string }) {
  const cats = (await getCategories()).filter((c) => c.slug !== 'uncategorized');
  const edit = !!product;
  return (
    <form action={action} encType="multipart/form-data" className="adm-form">
      {error ? <div className="adm-alert">{error}</div> : null}
      {edit ? <input type="hidden" name="key" value={product.key} /> : null}

      <div className="adm-fields">
        {!edit && (
          <label>Website language
            <select name="lang" defaultValue="en"><option value="en">English site</option><option value="ar">Arabic site</option></select>
          </label>
        )}
        <label>Product name *<input name="name" required minLength={2} maxLength={200} defaultValue={product?.name} /></label>
        {!edit && <label>URL slug <small>(optional, generated from the name)</small><input name="slug" maxLength={80} pattern="[a-zA-Z0-9\-]*" /></label>}
        <label>SKU<input name="sku" maxLength={100} defaultValue={product?.sku} /></label>
        <label>Price (AED) *<input name="price" required inputMode="decimal" defaultValue={product?.price ?? ''} /></label>
        <label>Regular price (AED) <small>(optional: shown struck-through when higher)</small><input name="regularPrice" inputMode="decimal" defaultValue={product?.regularPrice ?? ''} /></label>
      </div>

      <fieldset>
        <legend>Categories</legend>
        <div className="adm-checks">
          {cats.map((c) => (
            <label key={c.slug}><input type="checkbox" name="categories" value={c.slug} defaultChecked={product?.categories.includes(c.slug)} /> {termName(c, 'en')}</label>
          ))}
        </div>
      </fieldset>

      <label>Short description<textarea name="shortDescription" rows={3} maxLength={1000} defaultValue={product ? htmlToText(product.shortDescription) : ''} /></label>
      <label>Description<textarea name="description" rows={7} maxLength={10000} defaultValue={product ? htmlToText(product.description) : ''} /></label>

      <fieldset>
        <legend>Product images for the customization editor</legend>
        <p className="adm-muted">These four images are the views the customer sees when they click Customize: front, back, right and left. PNG, JPG or WebP, up to 5&nbsp;MB each. {edit ? 'Leave a slot empty to keep its current image.' : 'The front image is required; add the others in order.'}</p>
        <div className="adm-slots">
          {SLOTS.map((label, i) => (
            <div className="adm-slot" key={i}>
              <strong>{label}{i === 0 && !edit ? ' *' : ''}</strong>
              {product?.images[i] ? <img src={mediaUrl(product.images[i])} alt={`Current ${label}`} /> : <span className="adm-slot-empty">No image</span>}
              <input type="file" name={`image${i}`} accept="image/png,image/jpeg,image/webp" required={!edit && i === 0} />
            </div>
          ))}
        </div>
      </fieldset>

      <div className="adm-actions">
        <button className="adm-btn" type="submit">{edit ? 'Save changes' : 'Add product'}</button>
        <a className="adm-btn ghost" href={cancelHref}>Cancel</a>
      </div>
    </form>
  );
}

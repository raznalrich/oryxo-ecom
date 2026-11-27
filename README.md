# Merchlist storefront (Next.js + Supabase)

A rebuild of themerchlist.com as a Next.js 14 (App Router, TypeScript) e-commerce site that keeps the original URL structure
(`/customize/<slug>`, `/product-category/<slug>`, `/blog/<slug>`, `/ar/...`) and adds a product designer, cart, Stripe checkout,
customer accounts, order management and an admin screen.

## Quick start (no database needed)

```bash
cd web
npm install
python -I ../tools/prepare_web_data.py      # builds ./data from the extracted dataset (already done once)
# images: public/media must point at the bundled images, e.g. (Windows) mklink /J public\media ..\build\merchlist-migration\bundle
npm run dev                                 # http://localhost:3000
```

`CATALOG_SOURCE=local` (default) reads `./data/*.json`. Cart, designer and checkout UI work; saving designs uses `./.data` in development.

## Production setup (Supabase + Stripe + Vercel)

1. **Supabase**: create a project, run `supabase/migrations/0001_init.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local`, fill in the Supabase URL, anon key and service-role key (server only).
3. `npm run data:import` loads products, categories, pages and posts into Supabase.
4. `npm run media:upload` uploads the images to the public `media` bucket; set `NEXT_PUBLIC_MEDIA_BASE` to its public URL.
5. Set `CATALOG_SOURCE=supabase`.
6. **Stripe**: set `STRIPE_SECRET_KEY`; create a webhook endpoint `https://<site>/api/stripe/webhook` for `checkout.session.completed` (and `checkout.session.async_payment_succeeded`) and set `STRIPE_WEBHOOK_SECRET`.
7. Sign up on the site, then promote yourself: `update public.profiles set role='admin' where id=(select id from auth.users where email='you@example.com');` – orders appear at `/admin`.
8. **Vercel**: import the repo with root directory `web`, add the same environment variables, deploy (Pro plan is required for commercial use).

## Structure

| Path | Purpose |
|---|---|
| `src/middleware.ts` | English at `/`, Arabic at `/ar` (internal rewrite to `/en`) |
| `src/lib/catalog.ts` | catalogue provider (local JSON or Supabase) |
| `src/lib/cart.ts`, `src/app/actions.ts` | cookie cart; every price is recomputed server-side; checkout |
| `src/components/Designer.tsx` | Fabric.js designer (text, images, undo/redo) -> `/api/designs` |
| `src/app/api/stripe/webhook` | verifies the signature and marks the order paid |
| `src/app/(admin)/admin` | order list and status updates (admin role only) |
| `supabase/migrations` | schema + row-level security |
| `scripts/` | data import and media upload |

## Status and known gaps

Verified here: type-check, production build, all routes respond, add-to-cart / cart repricing / cart badge, designer save + add to cart (development storage), English and Arabic rendering.

**Not verified** (needs your keys/accounts): Supabase queries and RLS, login/registration, order creation, Stripe checkout and webhook, Supabase Storage uploads, deployment on Vercel.

Not built yet: shipping rates, VAT/tax lines and invoices, order emails, per-product print areas and print-ready PDF export for the designer, inventory, admin editing of products/pages, rate limiting on `/api/designs`, minimum order quantities, coupon codes. Content pages are flattened copies of the original layouts (text, images, links) rather than pixel-exact copies. Gallery images are not bundled (only main images); upload them with `media:upload` from the mirror.

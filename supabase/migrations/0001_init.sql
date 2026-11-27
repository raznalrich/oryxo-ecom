-- Merchlist storefront schema. Run in the Supabase SQL editor (or `supabase db push`).
-- Writes happen only from the server using the service-role key; browsers get read-only access
-- to catalogue tables and to their OWN orders/designs through row-level security.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- catalogue
create table if not exists public.categories (
  slug text primary key,
  names jsonb not null default '{}'::jsonb,       -- {"en": "...", "ar": "..."}
  description text
);
create table if not exists public.tags (
  slug text primary key,
  names jsonb not null default '{}'::jsonb
);
create table if not exists public.post_categories (
  slug text primary key,
  names jsonb not null default '{}'::jsonb
);

create table if not exists public.products (
  key text primary key,                           -- source path, e.g. customize/6-panel-baseball-cap/ (ar/... for Arabic)
  lang text not null check (lang in ('en', 'ar')),
  slug text not null,
  sku text,
  name text not null,
  price numeric(10,2),                            -- live price; null = price on request
  regular_price numeric(10,2),                    -- list price when higher than price
  currency text not null default 'AED',
  description text,
  short_description text,
  categories text[] not null default '{}',
  tags text[] not null default '{}',
  attributes jsonb not null default '{}'::jsonb,
  images text[] not null default '{}',           -- /media/<path>
  seo_title text,
  seo_description text,
  active boolean not null default true,
  unique (lang, slug)
);
create index if not exists products_lang_idx on public.products (lang) where active;
create index if not exists products_categories_idx on public.products using gin (categories);

create table if not exists public.pages (
  key text primary key,
  lang text not null check (lang in ('en', 'ar')),
  slug text not null,
  title text not null,
  type text not null,
  description text,
  html text,
  image text,
  unique (lang, slug)
);

create table if not exists public.posts (
  key text primary key,
  lang text not null check (lang in ('en', 'ar')),
  slug text not null,
  title text not null,
  description text,
  html text,
  image text,
  date date,
  categories text[] not null default '{}',
  unique (lang, slug)
);

-- ---------------------------------------------------------------- customers
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  full_name text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- designs & orders
create table if not exists public.designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  product_key text not null,
  data jsonb not null,                            -- Fabric.js canvas JSON
  preview_path text,                              -- object in the private "designs" bucket
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email text,
  phone text,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'in_production', 'shipped', 'delivered', 'cancelled', 'refunded')),
  subtotal numeric(10,2) not null,
  total numeric(10,2) not null,
  currency text not null default 'AED',
  locale text not null default 'en',
  shipping jsonb,
  stripe_session_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_key text not null,
  name text not null,
  sku text,
  quantity int not null check (quantity > 0),
  unit_price numeric(10,2) not null,
  line_total numeric(10,2) not null,
  design_id uuid references public.designs (id) on delete set null,
  options jsonb                                   -- designer options: {s, c, m, n, printing_fee}
);
create index if not exists order_items_order_idx on public.order_items (order_id);

-- ---------------------------------------------------------------- row-level security
alter table public.categories      enable row level security;
alter table public.tags            enable row level security;
alter table public.post_categories enable row level security;
alter table public.products        enable row level security;
alter table public.pages           enable row level security;
alter table public.posts           enable row level security;
alter table public.profiles        enable row level security;
alter table public.designs         enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;

-- public read-only catalogue
create policy "catalogue read" on public.categories      for select using (true);
create policy "catalogue read" on public.tags            for select using (true);
create policy "catalogue read" on public.post_categories for select using (true);
create policy "catalogue read" on public.products        for select using (active);
create policy "catalogue read" on public.pages           for select using (true);
create policy "catalogue read" on public.posts           for select using (true);

-- customers see only their own data (the service role bypasses RLS for the admin screens)
create policy "own profile"  on public.profiles    for select using (id = auth.uid());
create policy "own designs"  on public.designs     for select using (user_id = auth.uid());
create policy "own orders"   on public.orders      for select using (user_id = auth.uid());
create policy "own items"    on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);
-- No insert/update/delete policies: all writes go through the server with the service-role key.

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public) values ('media', 'media', true)    on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('designs', 'designs', false) on conflict (id) do nothing;

-- Make yourself an admin after signing up on the storefront:
--   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');

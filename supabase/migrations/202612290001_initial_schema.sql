-- PULSE AI: per-user business data schema
-- Run this in Supabase SQL Editor. RLS ensures users only access their own rows.

create table if not exists public.sales_rows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sale_date date not null,
  product text not null check (char_length(product) <= 120),
  category text not null default 'Uncategorised',
  units numeric(14,2) not null check (units >= 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  revenue numeric(16,2) not null check (revenue >= 0),
  created_at timestamptz not null default now()
);

create index if not exists sales_rows_user_date_idx
  on public.sales_rows (user_id, sale_date desc);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product text not null check (char_length(product) <= 120),
  category text not null default 'Uncategorised',
  stock numeric(14,2) not null check (stock >= 0),
  reorder_level numeric(14,2) not null check (reorder_level >= 0),
  units_sold_30d numeric(14,2) check (units_sold_30d is null or units_sold_30d >= 0),
  lead_time_days integer not null default 7 check (lead_time_days between 1 and 180),
  created_at timestamptz not null default now(),
  unique (user_id, product)
);

create index if not exists inventory_items_user_product_idx
  on public.inventory_items (user_id, product);

alter table public.sales_rows enable row level security;
alter table public.inventory_items enable row level security;

drop policy if exists "Users manage own sales rows" on public.sales_rows;
create policy "Users manage own sales rows"
  on public.sales_rows for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own inventory items" on public.inventory_items;
create policy "Users manage own inventory items"
  on public.inventory_items for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.sales_rows to authenticated;
grant select, insert, update, delete on public.inventory_items to authenticated;

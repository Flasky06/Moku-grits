-- Adds product variations (Storage, Length…) with their own prices.
-- Run on the live database on 2026-12-23. Safe to run more than once: it keeps every product.
-- (schema.sql already includes this for fresh setups.)

begin;

-- Product variations: a product can come in choices with their own prices
--    variations:            the list of names (Storage, Length…), Admin → Variations
--    products.variation_id: which name a product uses
--    products.options:      its choices and prices, e.g. 128GB / 256GB
-- -----------------------------------------------------------------------------

create table if not exists public.variations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  slug        text not null unique,
  created_at  timestamptz not null default now()
);

create unique index if not exists variations_name_key on public.variations (lower(name));

-- A variation name still used by products can't be deleted.
alter table public.products
  add column if not exists variation_id uuid references public.variations (id) on delete restrict,
  add column if not exists options jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array');

create index if not exists products_variation_id_idx on public.products (variation_id);

-- Everyone reads; the team adds; only admins rename or delete (same as brands and colours).
alter table public.variations enable row level security;
grant select on public.variations to anon, authenticated;
grant insert, update, delete on public.variations to authenticated;

drop policy if exists "Variations are public" on public.variations;
create policy "Variations are public"
  on public.variations for select
  using (true);

drop policy if exists "Admins manage variations" on public.variations;
create policy "Admins manage variations"
  on public.variations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Team adds variations" on public.variations;
create policy "Team adds variations"
  on public.variations for insert
  to authenticated
  with check (public.is_team_member());

-- Starter names, added only while the list is empty, so running this again never
-- brings back a name you deleted.
insert into public.variations (name, slug)
select name, slug
from (values ('Storage', 'storage'), ('Capacity', 'capacity'), ('Size', 'size'), ('Length', 'length'), ('Power', 'power')) as starter (name, slug)
where not exists (select 1 from public.variations);

-- -----------------------------------------------------------------------------
-- Finish: save everything and let the website see it straight away
-- -----------------------------------------------------------------------------
notify pgrst, 'reload schema';

commit;

-- Check: every line should say "ok". This only reads.
select 'Variations table' as part, case when count(*) > 0 then 'ok' else 'MISSING' end as result
from public.variations
union all
select 'Product columns', case when count(*) = 2 then 'ok' else 'MISSING' end
from information_schema.columns
where table_schema = 'public' and table_name = 'products' and column_name in ('variation_id', 'options')
union all
select 'Permissions', case when count(*) = 3 then 'ok' else 'MISSING' end
from pg_policies
where schemaname = 'public' and tablename = 'variations';

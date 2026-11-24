-- Adds photo gallery, specifications and colour options to products.
-- For a project where schema.sql was run before these were added. Safe to run more than once.
-- Supabase dashboard → SQL Editor → New query → paste → Run.

alter table public.products
  add column if not exists gallery jsonb not null default '[]'::jsonb,
  add column if not exists specs   jsonb not null default '[]'::jsonb,
  add column if not exists colors  text[] not null default '{}';

-- Keep gallery and specs as lists (ignore the error if the checks already exist).
do $$
begin
  alter table public.products add constraint products_gallery_is_array check (jsonb_typeof(gallery) = 'array');
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products add constraint products_specs_is_array check (jsonb_typeof(specs) = 'array');
exception when duplicate_object then null;
end $$;

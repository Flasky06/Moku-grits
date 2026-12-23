-- =============================================================================
-- Moku Grits — Supabase database setup
--
-- How to use: Supabase dashboard → SQL Editor → New query → paste this whole
-- file → Run. Then do step 8 at the bottom.
--
-- ⚠ Step 0 DELETES the existing Moku Grits tables, their data (products,
-- categories, brands, colours) and all team logins, then everything is created fresh.
-- On a brand-new project step 0 simply does nothing.
--
-- It creates:
--   • categories (groups + subcategories), brands and colours, with starter lists
--   • products, linked to a category, a brand and any number of colours
--   • team accounts that sign in with a USERNAME and password. Two roles:
--       admin – everything, including categories, brands, colours and team accounts
--       staff – add and edit products; add (not rename or delete) categories, brands and colours
--   • Row Level Security enforcing those roles
--   • the public "product-images" storage bucket
--
-- How usernames work: Supabase logins are email-based, so each username is stored
-- as "<username>@users.mokugrits.local". This address is internal only — no email is
-- ever sent to it — and must match AUTH_EMAIL_DOMAIN in src/services/authService.js.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 0. Reset: remove the previous setup (safe on a new project)
-- Uploaded photos are kept in Storage → product-images; delete them there if wanted.
-- -----------------------------------------------------------------------------

drop table if exists public.product_colors cascade;
drop table if exists public.products cascade;
drop table if exists public.colors cascade;
drop table if exists public.variations cascade;
drop table if exists public.brands cascade;
drop table if exists public.categories cascade;
drop table if exists public.profiles cascade;

drop function if exists public.set_updated_at() cascade;
drop function if exists public.protect_own_profile() cascade;
drop function if exists public.create_first_admin(text, text, text) cascade;
drop function if exists public.delete_team_account(uuid) cascade;
drop function if exists public.set_team_password(uuid, text) cascade;
drop function if exists public.create_team_account(text, text, text, text) cascade;
drop function if exists public.insert_team_account(text, text, text, text) cascade;
drop function if exists public.username_to_email(text) cascade;
drop function if exists public.is_team_member() cascade;
drop function if exists public.is_admin() cascade;

-- Team logins (their usernames would otherwise be "already taken").
delete from auth.users where email like '%@users.mokugrits.local';

drop policy if exists "Product images are public" on storage.objects;
drop policy if exists "Team uploads product images" on storage.objects;
drop policy if exists "Team updates product images" on storage.objects;
drop policy if exists "Team deletes product images" on storage.objects;


-- -----------------------------------------------------------------------------
-- 1. Team accounts
-- -----------------------------------------------------------------------------

-- One row per team member, linked to their Supabase login.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null unique check (username ~ '^[a-z0-9._-]{3,32}$'),
  full_name   text,
  role        text not null check (role in ('admin', 'staff')),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Role checks used by the policies below. SECURITY DEFINER so they can read
-- profiles without being blocked by profiles' own RLS.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_active
  )
$$;

create function public.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active
  )
$$;

-- Internal login address for a username (see the note at the top).
create function public.username_to_email(p_username text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(trim(p_username)) || '@users.mokugrits.local'
$$;

-- Creates a login + profile. Writes to Supabase's auth tables directly so the admin can
-- set passwords without a secret service-role key in the website.
-- Not callable from the website: create_team_account and create_first_admin wrap it.
create function public.insert_team_account(p_username text, p_password text, p_role text, p_full_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
  v_username text := lower(trim(p_username));
  v_email text := public.username_to_email(p_username);
begin
  if v_username !~ '^[a-z0-9._-]{3,32}$' then
    raise exception 'Usernames are 3–32 characters: letters, numbers, dots, dashes or underscores.';
  end if;
  if length(coalesce(p_password, '')) < 8 then
    raise exception 'Passwords must be at least 8 characters.';
  end if;
  if exists (select 1 from public.profiles where username = v_username)
     or exists (select 1 from auth.users where email = v_email) then
    raise exception 'The username "%" is already taken.', v_username;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}',
    jsonb_build_object('username', v_username, 'full_name', p_full_name),
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now()
  );

  insert into public.profiles (id, username, full_name, role)
  values (v_id, v_username, nullif(trim(coalesce(p_full_name, '')), ''), p_role);

  return v_id;
end;
$$;

revoke execute on function public.insert_team_account(text, text, text, text) from public, anon, authenticated;

-- Admin: create an account with a username and password.
create function public.create_team_account(p_username text, p_password text, p_role text, p_full_name text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can create accounts.';
  end if;
  return public.insert_team_account(p_username, p_password, p_role, p_full_name);
end;
$$;

-- Admin: set a new password for any team account.
create function public.set_team_password(p_user_id uuid, p_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change passwords.';
  end if;
  if length(coalesce(p_password, '')) < 8 then
    raise exception 'Passwords must be at least 8 characters.';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'Account not found.';
  end if;
  update auth.users
  set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now()
  where id = p_user_id;
end;
$$;

-- Admin: permanently delete another team account (the login and its profile).
create function public.delete_team_account(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can delete accounts.';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'You can''t delete your own account.';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'Account not found.';
  end if;
  delete from auth.users where id = p_user_id;
end;
$$;

revoke execute on function public.create_team_account(text, text, text, text) from public, anon;
revoke execute on function public.set_team_password(uuid, text) from public, anon;
revoke execute on function public.delete_team_account(uuid) from public, anon;
grant execute on function public.create_team_account(text, text, text, text) to authenticated;
grant execute on function public.set_team_password(uuid, text) to authenticated;
grant execute on function public.delete_team_account(uuid) to authenticated;

-- First run only (step 8): create the first admin from the SQL Editor.
-- Refuses once any admin exists. Not callable from the website.
create function public.create_first_admin(p_username text, p_password text, p_full_name text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles where role = 'admin') then
    raise exception 'An admin already exists. Create other accounts from Admin → Team.';
  end if;
  return public.insert_team_account(p_username, p_password, 'admin', p_full_name);
end;
$$;

revoke execute on function public.create_first_admin(text, text, text) from public, anon, authenticated;

-- Stops anyone changing their own role or switching themselves off (so there is
-- always an admin), and keeps usernames fixed since they are the login.
create function public.protect_own_profile()
returns trigger
language plpgsql
as $$
begin
  if old.id = auth.uid() and (new.role <> old.role or new.is_active <> old.is_active) then
    raise exception 'You can''t change your own role or access.';
  end if;
  if new.username <> old.username then
    raise exception 'Usernames can''t be changed. Create a new account instead.';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_own
  before update on public.profiles
  for each row execute function public.protect_own_profile();


-- -----------------------------------------------------------------------------
-- 2. Catalogue: categories, brands, colours and products
-- -----------------------------------------------------------------------------

-- Two levels: a group has parent_id null; a subcategory points at its group.
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  slug        text not null unique,
  parent_id   uuid references public.categories (id) on delete restrict,
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

create index categories_parent_id_idx on public.categories (parent_id);

-- The brand list the product form picks from (Admin → Brands).
create table public.brands (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  slug        text not null unique,
  created_at  timestamptz not null default now()
);

-- One spelling per brand: "Oraimo" and "oraimo" count as the same.
create unique index brands_name_key on public.brands (lower(name));

-- The colour list the product form picks from (Admin → Colours).
create table public.colors (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  slug        text not null unique,
  created_at  timestamptz not null default now()
);

create unique index colors_name_key on public.colors (lower(name));

-- What a product's options are, e.g. Storage or Length (Admin → Variations). Names only:
-- the options and their prices are on each product.
create table public.variations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  slug        text not null unique,
  created_at  timestamptz not null default now()
);

create unique index variations_name_key on public.variations (lower(name));

create table public.products (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (length(trim(name)) > 0),
  slug              text not null unique,
  -- A brand still used by products can't be deleted.
  brand_id          uuid not null references public.brands (id) on delete restrict,
  description       text,
  price             numeric(12, 2) not null check (price >= 0),
  -- Optional "was" price for discounted items; leave null when not discounted.
  compare_at_price  numeric(12, 2) check (compare_at_price is null or compare_at_price > price),
  -- Optional choices with their own prices, e.g. variation 'Storage' and
  -- [{ "name": "128GB", "price": 18500, "compare_at_price": null, "is_available": true }, ...]
  -- price and compare_at_price above are then those of the cheapest option in stock.
  -- A variation name still used by products can't be deleted.
  variation_id      uuid references public.variations (id) on delete restrict,
  options           jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array'),
  category_id       uuid references public.categories (id) on delete set null,
  image_url         text,
  image_path        text,
  -- Optional colour shown in the main photo (one of the product's colours).
  image_color_id    uuid references public.colors (id) on delete set null,
  -- Extra photos after the main one: [{ "url": "...", "path": "...", "color_id": "..." }, ...]
  -- color_id is optional; a photo without one shows for every colour.
  gallery           jsonb not null default '[]'::jsonb check (jsonb_typeof(gallery) = 'array'),
  -- Specifications table: [{ "label": "Battery", "value": "50 hours" }, ...]
  specs             jsonb not null default '[]'::jsonb check (jsonb_typeof(specs) = 'array'),
  -- Short points shown beside the price, e.g. {"Battery: Up to 18 hours"}
  key_features      text[] not null default '{}',
  -- What comes in the package, e.g. {"Lamp","Remote control","USB cable"}
  in_the_box        text[] not null default '{}',
  -- Main material, e.g. 'Aluminium and ABS plastic'.
  material          text,
  -- e.g. 'Manufacturer warranty' / '12 months'. Leave both empty for no warranty info.
  warranty_type     text,
  warranty_period   text,
  -- Optional link to a TikTok / YouTube / Instagram / Facebook video of the item.
  video_url         text check (video_url is null or video_url ~* '^https?://'),
  -- In stock / out of stock only: most stock is sourced on demand, not counted.
  is_available      boolean not null default true,
  is_featured       boolean not null default false,
  -- Shop order set by the owner: 1 shows first. Kept as 1..N by keep_product_positions():
  -- new products go to the top, changing a number shifts the others, deletes close the gap.
  position          integer not null,
  status            text not null default 'draft' check (status in ('active', 'draft')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index products_category_id_idx on public.products (category_id);
create index products_brand_id_idx on public.products (brand_id);
create index products_variation_id_idx on public.products (variation_id);
create index products_status_idx on public.products (status);
create index products_position_idx on public.products (position);

-- A product can come in one or more colours; the customer picks one when ordering.
-- Deleting a product or a colour removes the link only.
create table public.product_colors (
  product_id  uuid not null references public.products (id) on delete cascade,
  color_id    uuid not null references public.colors (id) on delete cascade,
  position    integer not null default 0,
  primary key (product_id, color_id)
);

create index product_colors_color_id_idx on public.product_colors (color_id);

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- Keeps product positions numbered 1..N (see the position column).
create or replace function public.keep_product_positions()
returns trigger
language plpgsql
as $$
declare
  total integer;
begin
  -- The shifts below update other products, and reorder_products() sets every
  -- position itself; don't react to either.
  if pg_trigger_depth() > 1 or current_setting('moku.reordering', true) = 'on' then
    return coalesce(new, old);
  end if;

  if tg_op = 'INSERT' then
    select count(*) into total from public.products;
    new.position := least(greatest(coalesce(new.position, 1), 1), total + 1);
    update public.products set position = position + 1 where position >= new.position;
    return new;
  elsif tg_op = 'UPDATE' then
    if new.position is distinct from old.position then
      select count(*) into total from public.products;
      new.position := least(greatest(coalesce(new.position, old.position), 1), total);
      if new.position < old.position then
        update public.products set position = position + 1
        where id <> new.id and position >= new.position and position < old.position;
      elsif new.position > old.position then
        update public.products set position = position - 1
        where id <> new.id and position > old.position and position <= new.position;
      end if;
    end if;
    return new;
  else
    update public.products set position = position - 1 where position > old.position;
    return old;
  end if;
end;
$$;

create trigger products_keep_positions
  before insert or update of position on public.products
  for each row execute function public.keep_product_positions();

create trigger products_close_position_gap
  after delete on public.products
  for each row execute function public.keep_product_positions();

-- Saves the order from Admin → Products → Arrange: every product id, first to last.
-- Runs with the caller's rights, so only team members can change positions (RLS).
create or replace function public.reorder_products(ordered_ids uuid[])
returns void
language plpgsql
set search_path = public
as $$
begin
  if not public.is_team_member() then
    raise exception 'Only the team can arrange products.';
  end if;
  if cardinality(ordered_ids) <> (select count(*) from public.products)
     or cardinality(ordered_ids) <> (select count(distinct x) from unnest(ordered_ids) x) then
    raise exception 'The list changed while you were arranging. Reload and try again.';
  end if;

  perform set_config('moku.reordering', 'on', true);
  update public.products p
  set position = o.n
  from unnest(ordered_ids) with ordinality as o(id, n)
  where p.id = o.id and p.position is distinct from o.n;
  perform set_config('moku.reordering', 'off', true);
end;
$$;

revoke execute on function public.reorder_products(uuid[]) from public, anon;
grant execute on function public.reorder_products(uuid[]) to authenticated;


-- -----------------------------------------------------------------------------
-- 3. Table access + Row Level Security
-- Newer Supabase projects don't grant table access to the website's roles
-- automatically, so grant it here. RLS policies below then decide which rows
-- each role can actually read or change.
-- -----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.brands, public.colors, public.variations, public.products, public.product_colors to anon, authenticated;
grant insert, update, delete on public.categories, public.brands, public.colors, public.variations, public.products, public.product_colors to authenticated;
grant select, update on public.profiles to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_team_member() to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.colors enable row level security;
alter table public.variations enable row level security;
alter table public.products enable row level security;
alter table public.product_colors enable row level security;

-- profiles: members see their own row; admins see and edit everyone.
-- Accounts are created and deleted only through the functions above.
create policy "Members read own profile, admins read all"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "Admins update profiles"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- categories: everyone reads; the team adds; only admins rename or delete.
create policy "Categories are public"
  on public.categories for select
  using (true);

create policy "Admins manage categories"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Team adds categories"
  on public.categories for insert
  to authenticated
  with check (public.is_team_member());

-- brands: everyone reads; the team adds; only admins rename or delete.
create policy "Brands are public"
  on public.brands for select
  using (true);

create policy "Admins manage brands"
  on public.brands for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Team adds brands"
  on public.brands for insert
  to authenticated
  with check (public.is_team_member());

-- colors: everyone reads; the team adds; only admins rename or delete.
create policy "Colours are public"
  on public.colors for select
  using (true);

create policy "Admins manage colours"
  on public.colors for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Team adds colours"
  on public.colors for insert
  to authenticated
  with check (public.is_team_member());

-- variations: everyone reads; the team adds; only admins rename or delete.
create policy "Variations are public"
  on public.variations for select
  using (true);

create policy "Admins manage variations"
  on public.variations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Team adds variations"
  on public.variations for insert
  to authenticated
  with check (public.is_team_member());

-- products: everyone reads active products; the team also sees drafts.
-- Staff and admins add and edit; only admins delete.
create policy "Active products are public, team sees all"
  on public.products for select
  using (status = 'active' or public.is_team_member());

create policy "Team adds products"
  on public.products for insert
  to authenticated
  with check (public.is_team_member());

create policy "Team edits products"
  on public.products for update
  to authenticated
  using (public.is_team_member())
  with check (public.is_team_member());

create policy "Admins delete products"
  on public.products for delete
  to authenticated
  using (public.is_admin());

-- product colours: visible with their product; the team sets them when saving a product.
create policy "Product colours follow their product"
  on public.product_colors for select
  using (exists (
    select 1 from public.products p
    where p.id = product_id and (p.status = 'active' or public.is_team_member())
  ));

create policy "Team sets product colours"
  on public.product_colors for all
  to authenticated
  using (public.is_team_member())
  with check (public.is_team_member());


-- -----------------------------------------------------------------------------
-- 4. Storage: product images (public read, team upload)
-- Keep the bucket id in sync with VITE_SUPABASE_STORAGE_BUCKET.
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Product images are public"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Team uploads product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_team_member());

create policy "Team updates product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_team_member());

create policy "Team deletes product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_team_member());


-- -----------------------------------------------------------------------------
-- 5. The client's category structure (groups → subcategories), in their order.
-- Their list stopped after "Smart Devices & Wearables → Smartwatches";
-- add the rest in Admin → Categories.
-- -----------------------------------------------------------------------------

with groups (position, name, slug) as (
  values
    (1, 'Smartphones & Tablets',     'smartphones-and-tablets'),
    (2, 'Mobile Accessories',        'mobile-accessories'),
    (3, 'Audio & Entertainment',     'audio-and-entertainment'),
    (4, 'Computers & Accessories',   'computers-and-accessories'),
    (5, 'Smart Devices & Wearables', 'smart-devices-and-wearables')
)
insert into public.categories (name, slug, position)
select name, slug, position from groups;

with subcategories (group_slug, position, name, slug) as (
  values
    ('smartphones-and-tablets', 1, 'Smartphones',               'smartphones'),
    ('smartphones-and-tablets', 2, 'Android Tablets',           'android-tablets'),
    ('smartphones-and-tablets', 3, 'iPads',                     'ipads'),
    ('smartphones-and-tablets', 4, 'Smartphone Accessories',    'smartphone-accessories'),
    ('smartphones-and-tablets', 5, 'Tablet Accessories',        'tablet-accessories'),

    ('mobile-accessories', 1, 'Phone Chargers & Adapters',      'phone-chargers-and-adapters'),
    ('mobile-accessories', 2, 'Charging Cables',                'charging-cables'),
    ('mobile-accessories', 3, 'Power Banks',                    'power-banks'),
    ('mobile-accessories', 4, 'Phone Cases & Covers',           'phone-cases-and-covers'),
    ('mobile-accessories', 5, 'Screen Protectors',              'screen-protectors'),
    ('mobile-accessories', 6, 'Wireless Chargers',              'wireless-chargers'),
    ('mobile-accessories', 7, 'Car Phone Holders',              'car-phone-holders'),
    ('mobile-accessories', 8, 'Phone Cooling Fans',             'phone-cooling-fans'),
    ('mobile-accessories', 9, 'Universal Travel Adapters',      'universal-travel-adapters'),

    ('audio-and-entertainment', 1, 'Wireless Earbuds',          'wireless-earbuds'),
    ('audio-and-entertainment', 2, 'Bluetooth Headphones',      'bluetooth-headphones'),
    ('audio-and-entertainment', 3, 'Neckband Earphones',        'neckband-earphones'),
    ('audio-and-entertainment', 4, 'Bluetooth Speakers',        'bluetooth-speakers'),
    ('audio-and-entertainment', 5, 'Portable Speakers',         'portable-speakers'),
    ('audio-and-entertainment', 6, 'Home Audio Systems',        'home-audio-systems'),
    ('audio-and-entertainment', 7, 'Soundbars',                 'soundbars'),
    ('audio-and-entertainment', 8, 'Microphones',               'microphones'),

    ('computers-and-accessories', 1,  'Laptops & Computers',    'laptops-and-computers'),
    ('computers-and-accessories', 2,  'Keyboards',              'keyboards'),
    ('computers-and-accessories', 3,  'Computer Mice',          'computer-mice'),
    ('computers-and-accessories', 4,  'Keyboard & Mouse Combos','keyboard-and-mouse-combos'),
    ('computers-and-accessories', 5,  'Laptop Stands',          'laptop-stands'),
    ('computers-and-accessories', 6,  'Laptop Bags',            'laptop-bags'),
    ('computers-and-accessories', 7,  'USB Hubs & Adapters',    'usb-hubs-and-adapters'),
    ('computers-and-accessories', 8,  'Webcams',                'webcams'),
    ('computers-and-accessories', 9,  'Computer Cables',        'computer-cables'),
    ('computers-and-accessories', 10, 'Networking Devices',     'networking-devices'),
    ('computers-and-accessories', 11, 'Storage Devices',        'storage-devices'),

    ('smart-devices-and-wearables', 1, 'Smartwatches',          'smartwatches')
)
insert into public.categories (name, slug, parent_id, position)
select s.name, s.slug, g.id, s.position
from subcategories s
join public.categories g on g.slug = s.group_slug;


-- -----------------------------------------------------------------------------
-- 6. The client's brands. Add, rename or remove them later in Admin → Brands.
-- -----------------------------------------------------------------------------

insert into public.brands (name, slug)
values
  ('Aldeepo', 'aldeepo'),     ('Amaya', 'amaya'),         ('Anker', 'anker'),
  ('Apple', 'apple'),         ('BOYA', 'boya'),           ('Google', 'google'),
  ('Havit', 'havit'),         ('Infinix', 'infinix'),     ('JBL', 'jbl'),
  ('Logitech', 'logitech'),   ('Oppo', 'oppo'),           ('Oraimo', 'oraimo'),
  ('Redragon', 'redragon'),   ('Samsung', 'samsung'),     ('Sinny', 'sinny'),
  ('Sony', 'sony'),           ('Soundcore', 'soundcore'), ('Tecno', 'tecno'),
  ('Tenda', 'tenda'),         ('UGREEN', 'ugreen'),       ('Vivo', 'vivo'),
  ('Xiaomi', 'xiaomi');


-- -----------------------------------------------------------------------------
-- 7. Starter colours. Add, rename or remove them later in Admin → Colours.
-- -----------------------------------------------------------------------------

insert into public.colors (name, slug)
values
  ('Black', 'black'),   ('White', 'white'),         ('Silver', 'silver'),   ('Grey', 'grey'),
  ('Space Grey', 'space-grey'), ('Gold', 'gold'),   ('Rose Gold', 'rose-gold'), ('Blue', 'blue'),
  ('Navy', 'navy'),     ('Green', 'green'),         ('Red', 'red'),         ('Pink', 'pink'),
  ('Purple', 'purple'), ('Yellow', 'yellow'),       ('Orange', 'orange'),   ('Brown', 'brown'),
  ('Teal', 'teal'),     ('Midnight', 'midnight'),   ('Starlight', 'starlight'), ('Titanium', 'titanium');

-- Starter variation names. Add, rename or remove them later in Admin → Variations.
insert into public.variations (name, slug)
values ('Storage', 'storage'), ('Capacity', 'capacity'), ('Size', 'size'), ('Length', 'length'), ('Power', 'power');


-- -----------------------------------------------------------------------------
-- 8. First admin — EDIT, then run this once (after everything above)
-- -----------------------------------------------------------------------------
-- Replace the username and password with your own (password: 8+ characters), remove
-- the leading "-- ", and run just this line. Then sign in at /admin/login.
-- Every other account is created from Admin → Team.
--
-- select public.create_first_admin('mokugrits', 'choose-a-strong-password', 'Moku Grits');

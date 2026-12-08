-- Adds "What's in the box", main material and warranty to products.
-- Safe to run on the live database: it only adds columns and keeps every product.
-- (schema.sql already includes these columns for fresh setups.)

alter table public.products
  add column if not exists in_the_box      text[] not null default '{}',
  add column if not exists material        text,
  add column if not exists warranty_type   text,
  add column if not exists warranty_period text;

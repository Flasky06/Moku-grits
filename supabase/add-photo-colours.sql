-- Lets each product photo belong to one of the product's colours, so picking a colour
-- on the product page shows that colour's photos.
-- Safe to run on the live database: it only adds one empty column and keeps every product.
-- Extra photos store their colour inside `gallery` ({ url, path, color_id }), so they
-- need no change here. (schema.sql already includes this column for fresh setups.)

alter table public.products
  add column if not exists image_color_id uuid references public.colors (id) on delete set null;

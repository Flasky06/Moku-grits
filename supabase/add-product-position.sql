-- Lets the owner choose the order products appear in the shop.
-- Every product gets a position: 1 shows first, 2 second, and so on.
--   • A new product becomes number 1 (top) and the rest move down one.
--   • Changing a product's number moves it there; the products in between shift
--     to make room, so there are never gaps or two products with the same number.
--   • Deleting a product closes the gap.
--   • Admin → Products → Arrange saves a whole new order at once (reorder_products).
-- Safe to run on the live database and safe to run again: existing products are
-- numbered once in today's shop order (featured first, then A–Z) and nothing is lost.
-- (schema.sql already includes all of this for fresh setups.)

alter table public.products add column if not exists position integer;

update public.products p
set position = n.rn
from (select id, row_number() over (order by is_featured desc, name) as rn from public.products) n
where p.id = n.id and p.position is null;

alter table public.products alter column position set not null;
create index if not exists products_position_idx on public.products (position);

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

drop trigger if exists products_keep_positions on public.products;
create trigger products_keep_positions
  before insert or update of position on public.products
  for each row execute function public.keep_product_positions();

drop trigger if exists products_close_position_gap on public.products;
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

-- Lets staff ADD categories, brands and colours. Renaming and deleting stay admin only.
-- Safe to run on the live database, more than once: it only adds three permissions and
-- changes no products or lists. (schema.sql already includes this for fresh setups.)

drop policy if exists "Team adds categories" on public.categories;
create policy "Team adds categories"
  on public.categories for insert
  to authenticated
  with check (public.is_team_member());

drop policy if exists "Team adds brands" on public.brands;
create policy "Team adds brands"
  on public.brands for insert
  to authenticated
  with check (public.is_team_member());

drop policy if exists "Team adds colours" on public.colors;
create policy "Team adds colours"
  on public.colors for insert
  to authenticated
  with check (public.is_team_member());

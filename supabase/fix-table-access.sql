-- One-off fix for a project where schema.sql was already run before the
-- "Table access" grants were added. Safe to run more than once.
-- Supabase dashboard → SQL Editor → New query → paste ALL of this → Run.
-- The table at the end shows which website roles can use which tables.

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
grant select, update on public.profiles to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_team_member() to anon, authenticated;

-- Check: expect anon → SELECT on categories and products, and
-- authenticated → SELECT/INSERT/UPDATE/DELETE on categories and products, SELECT/UPDATE on profiles.
select current_database() as project_db,
       grantee as role,
       table_name,
       string_agg(privilege_type, ', ' order by privilege_type) as allowed
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('categories', 'products', 'profiles')
  and grantee in ('anon', 'authenticated')
group by grantee, table_name
order by grantee, table_name;

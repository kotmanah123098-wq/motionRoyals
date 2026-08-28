-- Royals Resto production Supabase RLS/grants/storage verification.
-- Run these read-only checks in the Supabase SQL Editor before production.
-- Do not paste service_role keys, passwords, or tokens into SQL logs.

-- 1. RLS must be enabled on every exposed public table with customer/admin data.
select
  schemaname,
  tablename,
  rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in (
    'users',
    'menu_items',
    'bookings',
    'app_settings',
    'password_reset_tokens',
    'reviews',
    'review_replies'
  )
order by tablename;

-- 2. Review policies for expected public/admin access.
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
    'users',
    'menu_items',
    'bookings',
    'app_settings',
    'password_reset_tokens',
    'reviews',
    'review_replies'
  )
order by tablename, policyname;

-- 3. anon/authenticated must not be able to read private tables directly.
select
  grantee,
  table_schema,
  table_name,
  privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon', 'authenticated')
  and table_name in ('users', 'bookings', 'app_settings', 'password_reset_tokens')
order by table_name, grantee, privilege_type;

-- Expected:
-- - users: no anon/authenticated grants unless a future RLS ownership model is added.
-- - bookings: anon/authenticated may insert only; no select/update/delete.
-- - app_settings: no anon/authenticated direct grants.
-- - password_reset_tokens: no anon/authenticated grants.

-- 4. Public tables should expose only intended operations.
select
  grantee,
  table_name,
  privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon', 'authenticated')
  and table_name in ('menu_items', 'reviews', 'review_replies', 'bookings')
order by table_name, grantee, privilege_type;

-- Expected:
-- - menu_items: select for public QR/menu reads.
-- - reviews/review_replies: select approved rows through RLS; inserts only if explicitly needed.
-- - bookings: insert only for public create.

-- 5. Service role grants should exist only for server-side API needs.
select
  grantee,
  table_name,
  privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee = 'service_role'
order by table_name, privilege_type;

-- 6. Storage bucket visibility for menu images.
select
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
from storage.buckets
where id = 'menu-images' or name = 'menu-images';

-- 7. Storage object policies. Public read is acceptable for menu images,
-- but anon/authenticated upload/update/delete should not be allowed.
select
  schemaname,
  tablename,
  policyname,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
order by policyname;

-- 8. Confirm no SECURITY DEFINER functions are exposed unexpectedly.
select
  n.nspname as schema,
  p.proname as function_name,
  p.prosecdef as security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public', 'storage')
  and p.prosecdef = true
order by n.nspname, p.proname;

-- Production is blocked if:
-- - rowsecurity is false on private/public exposed tables;
-- - anon/authenticated can select users/bookings/app_settings/password_reset_tokens;
-- - anon/authenticated can update/delete bookings, reviews, settings, or storage objects;
-- - service_role key is used anywhere outside server-side Vercel environment variables.

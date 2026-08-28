alter table public.menu_items add column if not exists ingredients text default '';
alter table public.menu_items add column if not exists rating numeric(2,1) default 4.7 check (rating between 4.5 and 4.9);
alter table public.menu_items add column if not exists is_hit boolean default false;
alter table public.menu_items add column if not exists is_new boolean default false;
alter table public.menu_items add column if not exists active boolean default true;

update public.menu_items
set active = true
where active is null;

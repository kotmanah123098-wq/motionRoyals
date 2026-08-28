alter table public.menu_items
add column if not exists active boolean not null default true;

alter table public.menu_items
add column if not exists ingredients text default '';

alter table public.menu_items
add column if not exists sort_order integer;

alter table public.menu_items
add column if not exists updated_at timestamp with time zone not null default now();

with numbered as (
  select
    id,
    row_number() over (
      partition by category
      order by created_at, id
    ) as rn
  from public.menu_items
  where sort_order is null
)
update public.menu_items as menu_item
set sort_order = numbered.rn
from numbered
where menu_item.id = numbered.id;

alter table public.menu_items
alter column sort_order set default 0;

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_menu_items_updated_at on public.menu_items;

create trigger trg_menu_items_updated_at
before update on public.menu_items
for each row
execute function public.set_updated_at();

create index if not exists idx_menu_items_active_category_sort
on public.menu_items (active, category, sort_order, created_at);

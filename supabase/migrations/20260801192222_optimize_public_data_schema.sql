create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamp default now()
);

alter table public.app_settings enable row level security;
grant select, insert, update on public.app_settings to service_role;

insert into public.app_settings (key, value, updated_at)
values (
  'restaurant',
  jsonb_build_object(
    'bookingRules',
    jsonb_build_object(
      'maxGuests', 1,
      'editLockHours', 2,
      'slotMinutes', 15,
      'changeRequestLimit', 1,
      'guestEditHint', 'Ви можете редагувати бронювання на сайті не пізніше ніж за 2 години до часу бронювання або зателефонувавши в ресторан.'
    )
  ),
  now()
)
on conflict (key) do nothing;

alter table public.reviews add column if not exists status text;
alter table public.reviews add column if not exists approved_at timestamp;

update public.reviews
set status = 'approved'
where status is null;

update public.reviews
set approved_at = coalesce(approved_at, created_at)
where status = 'approved';

alter table public.reviews alter column status set default 'pending';
alter table public.reviews alter column status set not null;

do $migration$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'reviews_status_check'
      and conrelid = 'public.reviews'::regclass
  ) then
    alter table public.reviews
      add constraint reviews_status_check
      check (status in ('pending', 'approved'));
  end if;
end
$migration$;

create table if not exists public.review_replies (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  parent_reply_id uuid references public.review_replies(id) on delete set null,
  author_type text not null check (author_type in ('admin', 'guest')),
  author_name text not null default 'Гість',
  text text not null,
  status text default 'pending' check (status in ('pending', 'approved')),
  approved_at timestamp,
  created_at timestamp default now()
);

create index if not exists review_replies_review_id_created_at_idx
on public.review_replies (review_id, created_at);

create index if not exists review_replies_status_created_at_idx
on public.review_replies (status, created_at);

alter table public.review_replies enable row level security;

drop policy if exists "Public can read approved review replies" on public.review_replies;
create policy "Public can read approved review replies"
on public.review_replies for select
to anon, authenticated
using (status = 'approved');

drop policy if exists "Authenticated can create review replies" on public.review_replies;
create policy "Authenticated can create review replies"
on public.review_replies for insert
to authenticated
with check (author_type = 'guest' and status = 'pending');

grant select on public.review_replies to anon, authenticated;
grant insert on public.review_replies to authenticated;
grant select, insert, update, delete on public.review_replies to service_role;

alter table public.menu_items
add column if not exists rating numeric not null default 4.7;

alter table public.menu_items
add column if not exists is_hit boolean not null default false;

alter table public.menu_items
add column if not exists is_new boolean not null default false;

create index if not exists idx_menu_items_active_category_created_at
on public.menu_items (active, category, created_at);

create index if not exists idx_menu_items_active_category_sort
on public.menu_items (active, category, sort_order, created_at);

create index if not exists idx_reviews_status_approved_at
on public.reviews (status, approved_at desc);

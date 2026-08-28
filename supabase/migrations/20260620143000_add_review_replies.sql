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

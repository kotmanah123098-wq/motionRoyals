alter table public.reviews
  add column if not exists status text default 'pending' check (status in ('pending', 'approved'));

alter table public.reviews
  add column if not exists approved_at timestamp;

update public.reviews
set status = 'approved',
    approved_at = coalesce(approved_at, created_at)
where approved_at is null and status = 'pending';

drop policy if exists "Public can read reviews" on public.reviews;
drop policy if exists "Public can read approved reviews" on public.reviews;

create policy "Public can read approved reviews"
on public.reviews for select
to anon, authenticated
using (status = 'approved');

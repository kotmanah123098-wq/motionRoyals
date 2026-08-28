alter table public.bookings add column if not exists confirmed_at timestamp;
alter table public.bookings add column if not exists booking_code text;
alter table public.bookings add column if not exists guest_token text;
alter table public.bookings add column if not exists occasion text default 'dinner';
alter table public.bookings add column if not exists pending_changes jsonb;
alter table public.bookings add column if not exists changes_requested_at timestamp;
alter table public.bookings add column if not exists updated_at timestamp default now();

create unique index if not exists bookings_booking_code_key
on public.bookings (booking_code)
where booking_code is not null;

create unique index if not exists bookings_guest_token_key
on public.bookings (guest_token)
where guest_token is not null;

update public.bookings
set status = 'pending'
where status is null or status not in ('pending', 'confirmed', 'changes_pending');

alter table public.bookings enable row level security;

grant usage on schema public to anon, authenticated, service_role;
grant insert on public.bookings to anon, authenticated;
grant select, insert, update, delete on public.bookings to service_role;

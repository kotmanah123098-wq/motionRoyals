alter table public.bookings
add column if not exists last_email_sent_at timestamp with time zone;

create index if not exists bookings_last_email_sent_at_idx
on public.bookings (last_email_sent_at);

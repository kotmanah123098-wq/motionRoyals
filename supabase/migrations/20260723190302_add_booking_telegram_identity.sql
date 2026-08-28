alter table public.bookings
  add column if not exists telegram_user_id bigint,
  add column if not exists telegram_username text;

create index if not exists bookings_telegram_user_id_idx
  on public.bookings (telegram_user_id)
  where telegram_user_id is not null;

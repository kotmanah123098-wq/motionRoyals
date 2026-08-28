create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamp default now()
);

alter table public.app_settings enable row level security;

grant select, insert, update on public.app_settings to service_role;

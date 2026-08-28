create table if not exists public.password_reset_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  token_hash text unique not null,
  expires_at timestamp with time zone not null,
  used_at timestamp with time zone,
  ip_address text default '',
  user_agent text default '',
  created_at timestamp with time zone default now()
);

alter table public.password_reset_tokens enable row level security;

revoke all on public.password_reset_tokens from anon, authenticated;
grant select, insert, update, delete on public.password_reset_tokens to service_role;

create index if not exists password_reset_tokens_user_id_idx
on public.password_reset_tokens (user_id);

create index if not exists password_reset_tokens_expires_at_idx
on public.password_reset_tokens (expires_at);

create index if not exists password_reset_tokens_unused_idx
on public.password_reset_tokens (token_hash, expires_at)
where used_at is null;

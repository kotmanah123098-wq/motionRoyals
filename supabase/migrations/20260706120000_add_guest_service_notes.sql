create table if not exists public.guest_service_notes (
  id uuid primary key default gen_random_uuid(),
  normalized_phone text not null,
  note text not null,
  created_by uuid references public.users(id) on delete set null,
  created_by_label text default '',
  created_at timestamp with time zone default now()
);

create index if not exists guest_service_notes_phone_created_at_idx
on public.guest_service_notes (normalized_phone, created_at desc);

alter table public.guest_service_notes enable row level security;

grant usage on schema public to service_role;
revoke all on public.guest_service_notes from anon, authenticated;
grant select, insert, update, delete on public.guest_service_notes to service_role;

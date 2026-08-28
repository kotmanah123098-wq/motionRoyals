const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');

test('.env.example documents Resend password reset variables', () => {
  const env = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
  assert.match(env, /^RESEND_API_KEY=/m);
  assert.match(env, /^EMAIL_FROM=/m);
  assert.match(env, /^APP_BASE_URL=/m);
});

test('Supabase schema includes private admin password reset tokens table', () => {
  const schema = fs.readFileSync(path.join(root, 'supabase-schema.sql'), 'utf8');
  assert.match(schema, /create table if not exists public\.password_reset_tokens/);
  assert.match(schema, /token_hash text unique not null/);
  assert.match(schema, /expires_at timestamp with time zone not null/);
  assert.match(schema, /used_at timestamp with time zone/);
  assert.match(schema, /alter table public\.password_reset_tokens enable row level security/);
  assert.match(schema, /grant select, insert, update, delete on public\.password_reset_tokens to service_role/);
  assert.match(schema, /revoke all on public\.password_reset_tokens from anon, authenticated/);
});

test('password reset migration is present for Supabase deployment', () => {
  const migration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20260620090000_add_password_reset_tokens.sql'), 'utf8');
  assert.match(migration, /create table if not exists public\.password_reset_tokens/);
  assert.match(migration, /token_hash text unique not null/);
  assert.match(migration, /enable row level security/);
});

test('booking email copy rate limit schema is present for Supabase deployment', () => {
  const schema = fs.readFileSync(path.join(root, 'supabase-schema.sql'), 'utf8');
  assert.match(schema, /alter table public\.bookings add column if not exists last_email_sent_at/);

  const migration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20260620110000_add_booking_email_copy_rate_limit.sql'), 'utf8');
  assert.match(migration, /alter table public\.bookings\s+add column if not exists last_email_sent_at/);
  assert.match(migration, /create index if not exists bookings_last_email_sent_at_idx/);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');

test('Supabase schema includes guest service notes storage', () => {
  const schema = fs.readFileSync(path.join(root, 'supabase-schema.sql'), 'utf8');
  assert.match(schema, /create table if not exists public\.guest_service_notes/i);
  assert.match(schema, /normalized_phone text not null/i);
  assert.match(schema, /note text not null/i);
  assert.match(schema, /created_by_label text default ''/i);
  assert.match(schema, /guest_service_notes_phone_created_at_idx/i);
});

test('guest service notes migration is present for Supabase deployment', () => {
  const migration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20260706120000_add_guest_service_notes.sql'), 'utf8');
  assert.match(migration, /create table if not exists public\.guest_service_notes/i);
  assert.match(migration, /normalized_phone text not null/i);
  assert.match(migration, /note text not null/i);
  assert.match(migration, /grant usage on schema public to service_role/i);
  assert.match(migration, /grant select, insert, update, delete on public\.guest_service_notes to service_role/i);
});

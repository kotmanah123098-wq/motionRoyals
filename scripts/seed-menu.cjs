const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const { defaultMenuItems } = require('../lib/server/default-menu.js');

loadEnvLocal();

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false }
});

function loadEnvLocal() {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#') || !line.includes('=')) continue;
    const [rawKey, ...rest] = line.split('=');
    if (!process.env[rawKey.trim()]) process.env[rawKey.trim()] = rest.join('=').trim();
  }
}

async function ensureColumns() {
  const statements = [
    "alter table public.menu_items add column if not exists ingredients text default ''",
    "alter table public.menu_items add column if not exists rating numeric(2,1) default 4.7 check (rating between 4.5 and 4.9)",
    "alter table public.menu_items add column if not exists is_hit boolean default false",
    "alter table public.menu_items add column if not exists is_new boolean default false",
    "alter table public.menu_items add column if not exists active boolean default true"
  ];

  for (const sql of statements) {
    const { error } = await supabase.rpc('exec_sql', { sql });
    if (error) {
      throw new Error(`Could not run schema SQL through exec_sql RPC. Apply supabase-schema.sql manually first. Original error: ${error.message}`);
    }
  }
}

async function seed() {
  try {
    await ensureColumns();
  } catch (error) {
    console.warn(error.message);
  }

  const { error: deleteError } = await supabase
    .from('menu_items')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');
  if (deleteError) throw deleteError;

  const items = defaultMenuItems();
  const { error: insertError } = await supabase.from('menu_items').insert(items);
  if (insertError) {
    if (insertError.code !== 'PGRST204') throw insertError;

    const legacyItems = items.map(({
      name,
      description,
      price,
      image_url,
      category,
      badge,
      weight,
      ingredients
    }) => ({
      name,
      description: ingredients ? `${description} Склад: ${ingredients}.` : description,
      price,
      image_url,
      category,
      badge,
      weight
    }));
    const { error: legacyError } = await supabase.from('menu_items').insert(legacyItems);
    if (legacyError) throw legacyError;
    console.warn('Seeded using legacy columns. Apply supabase-schema.sql to enable ingredients, rating, hit/new flags, and active state.');
  }

  console.log(`Seeded ${items.length} menu items across ${new Set(items.map(item => item.category)).size} categories.`);
}

seed().catch(error => {
  console.error(error);
  process.exit(1);
});

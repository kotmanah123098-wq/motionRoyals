const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

loadEnvLocal();

const root = path.join(__dirname, '..');
const menuDir = path.join(root, 'public', 'images', 'menu');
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
    const name = rawKey.trim();
    if (!process.env[name]) process.env[name] = rest.join('=').trim();
  }
}

function webpExists(imageUrl) {
  const fileName = path.basename(imageUrl).replace(/\.png$/i, '.webp');
  return fs.existsSync(path.join(menuDir, fileName));
}

async function main() {
  const { data, error } = await supabase
    .from('menu_items')
    .select('id,image_url')
    .like('image_url', '/images/menu/%.png');

  if (error) throw error;

  const candidates = (data || [])
    .filter(item => item.image_url && webpExists(item.image_url))
    .map(item => ({
      id: item.id,
      from: item.image_url,
      to: item.image_url.replace(/\.png$/i, '.webp')
    }));

  for (const item of candidates) {
    const { error: updateError } = await supabase
      .from('menu_items')
      .update({ image_url: item.to })
      .eq('id', item.id);

    if (updateError) throw updateError;
    console.log(`${item.from} -> ${item.to}`);
  }

  console.log(`Updated ${candidates.length} Supabase menu image URLs.`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});

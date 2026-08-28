const crypto = require('node:crypto');
const { CAT_LABELS } = require('./default-menu.js');

const MENU_IMAGE_FORMAT_ERROR = 'не правильний формат фото, тільки формат webp';
const MENU_STORAGE_BUCKET = process.env.MENU_STORAGE_BUCKET || 'menu-images';
const CATEGORY_LABELS_PATH = 'settings/category-labels.json';
const CATEGORY_VISUALS_PATH = 'settings/category-visuals.json';
const CATEGORY_MOTIONS = new Set(['float', 'flicker', 'bob', 'none']);
const DEFAULT_CATEGORY_VISUALS = {
  mangal: { icon: '🔥', motion: 'flicker' },
  vertel: { icon: '🐑', motion: 'bob' },
  ryba: { icon: '🐟', motion: 'float' },
  salaty: { icon: '🥗', motion: 'float' },
  zakusky: { icon: '🧀', motion: 'float' },
  garnyry: { icon: '🥔', motion: 'float' },
  napoi: { icon: '🍷', motion: 'float' }
};

function decodeMenuImageBase64(value) {
  const source = String(value || '').trim();
  const base64 = source.includes(',') ? source.split(',').pop() : source;
  return Buffer.from(base64, 'base64');
}

function validateMenuImageUpload({ fileName, contentType, buffer }) {
  const name = String(fileName || '').toLowerCase();
  const type = String(contentType || '').toLowerCase();
  const bytes = Buffer.isBuffer(buffer) ? buffer : Buffer.alloc(0);

  const hasWebpName = name.endsWith('.webp');
  const hasWebpType = type === 'image/webp';
  const hasWebpSignature = bytes.length >= 12
    && bytes.subarray(0, 4).toString('ascii') === 'RIFF'
    && bytes.subarray(8, 12).toString('ascii') === 'WEBP';

  return hasWebpName && hasWebpType && hasWebpSignature ? null : MENU_IMAGE_FORMAT_ERROR;
}

function buildMenuImagePath(itemId, fileName, options = {}) {
  const now = options.now || Date.now();
  const randomId = options.randomId ? options.randomId() : crypto.randomUUID().slice(0, 8);
  const itemSlug = slugify(itemId || 'menu-item');
  const fileSlug = slugify(String(fileName || 'photo').replace(/\.webp$/i, '')) || 'photo';
  return `menu/${itemSlug}/${now}-${randomId}-${fileSlug}.webp`;
}

function normalizeCategoryLabels(labels = {}) {
  return Object.keys(CAT_LABELS).reduce((acc, key) => {
    const label = String(labels[key] || '').trim();
    acc[key] = label || CAT_LABELS[key];
    return acc;
  }, {});
}

function normalizeCategoryVisuals(visuals = {}) {
  return Object.keys(CAT_LABELS).reduce((acc, key) => {
    const fallback = DEFAULT_CATEGORY_VISUALS[key];
    const source = visuals && typeof visuals[key] === 'object' ? visuals[key] : {};
    const icon = String(source.icon ?? fallback.icon).trim().replace(/[<>]/g, '').slice(0, 16);
    const motion = String(source.motion || fallback.motion).trim().toLowerCase();
    acc[key] = {
      icon: icon || fallback.icon,
      motion: CATEGORY_MOTIONS.has(motion) ? motion : fallback.motion
    };
    return acc;
  }, {});
}

async function ensureMenuStorageBucket(supabase) {
  const { error: getError } = await supabase.storage.getBucket(MENU_STORAGE_BUCKET);
  if (!getError) return;

  const { error: createError } = await supabase.storage.createBucket(MENU_STORAGE_BUCKET, {
    public: true,
    allowedMimeTypes: ['image/webp', 'application/json'],
    fileSizeLimit: 5 * 1024 * 1024
  });

  if (createError && !/already exists/i.test(String(createError.message || ''))) {
    throw createError;
  }
}

async function readCategoryLabels(supabase) {
  try {
    const { data, error } = await supabase.storage.from(MENU_STORAGE_BUCKET).download(CATEGORY_LABELS_PATH);
    if (error || !data) return normalizeCategoryLabels();
    const text = typeof data.text === 'function' ? await data.text() : Buffer.from(await data.arrayBuffer()).toString('utf8');
    return normalizeCategoryLabels(JSON.parse(text));
  } catch {
    return normalizeCategoryLabels();
  }
}

async function readCategoryVisuals(supabase) {
  try {
    const { data, error } = await supabase.storage.from(MENU_STORAGE_BUCKET).download(CATEGORY_VISUALS_PATH);
    if (error || !data) return normalizeCategoryVisuals();
    const text = typeof data.text === 'function' ? await data.text() : Buffer.from(await data.arrayBuffer()).toString('utf8');
    return normalizeCategoryVisuals(JSON.parse(text));
  } catch {
    return normalizeCategoryVisuals();
  }
}

async function writeCategoryLabels(supabase, labels) {
  await ensureMenuStorageBucket(supabase);
  const normalized = normalizeCategoryLabels(labels);
  const body = Buffer.from(JSON.stringify(normalized, null, 2), 'utf8');
  const { error } = await supabase.storage.from(MENU_STORAGE_BUCKET).upload(CATEGORY_LABELS_PATH, body, {
    cacheControl: '60',
    contentType: 'application/json',
    upsert: true
  });
  if (error) throw error;
  return normalized;
}

async function writeCategoryVisuals(supabase, visuals) {
  await ensureMenuStorageBucket(supabase);
  const normalized = normalizeCategoryVisuals(visuals);
  const body = Buffer.from(JSON.stringify(normalized, null, 2), 'utf8');
  const { error } = await supabase.storage.from(MENU_STORAGE_BUCKET).upload(CATEGORY_VISUALS_PATH, body, {
    cacheControl: '60',
    contentType: 'application/json',
    upsert: true
  });
  if (error) throw error;
  return normalized;
}

function slugify(value) {
  const transliterated = String(value || '')
    .toLowerCase()
    .replace(/[іїєґ]/g, char => ({ і: 'i', ї: 'i', є: 'ie', ґ: 'g' })[char] || char)
    .replace(/[а-яё]/g, char => ({
      а: 'a', б: 'b', в: 'v', г: 'h', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'y',
      й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
      у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia'
    })[char] || char);

  return transliterated
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

module.exports = {
  CATEGORY_LABELS_PATH,
  CATEGORY_VISUALS_PATH,
  DEFAULT_CATEGORY_VISUALS,
  MENU_IMAGE_FORMAT_ERROR,
  MENU_STORAGE_BUCKET,
  buildMenuImagePath,
  decodeMenuImageBase64,
  ensureMenuStorageBucket,
  normalizeCategoryLabels,
  normalizeCategoryVisuals,
  readCategoryLabels,
  readCategoryVisuals,
  validateMenuImageUpload,
  writeCategoryLabels,
  writeCategoryVisuals
};

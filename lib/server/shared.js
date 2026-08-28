const crypto = require('crypto');
const { defaultMenuImageForItem } = require('./default-menu.js');

const DEFAULT_SESSION_TTL_SECONDS = 60 * 60 * 24;

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function sendError(res, status, message, details) {
  sendJson(res, status, { error: message, details });
}

function setPublicCache(res, { browserMaxAge, edgeMaxAge, staleWhileRevalidate }) {
  res.setHeader('Cache-Control', `public, max-age=${browserMaxAge}`);
  res.setHeader(
    'CDN-Cache-Control',
    `public, s-maxage=${edgeMaxAge}, stale-while-revalidate=${staleWhileRevalidate}, stale-if-error=86400`
  );
  res.setHeader(
    'Vercel-CDN-Cache-Control',
    `public, max-age=${edgeMaxAge}, stale-while-revalidate=${staleWhileRevalidate}, stale-if-error=86400`
  );
}

function readBody(req, maxBytes = 1_000_000) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > maxBytes) {
        reject(new Error('Payload is too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Supabase server environment variables are missing');
  }
  const { createClient } = require('@supabase/supabase-js');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

function getSupabasePublicConfig() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  };
}

function getSessionSecret(secret = process.env.SESSION_SECRET || process.env.JWT_SECRET) {
  if (!secret || secret.length < 24) {
    throw new Error('SESSION_SECRET must be at least 24 characters');
  }
  return secret;
}

function sessionTtlSeconds() {
  const configured = Number(process.env.SESSION_TTL_SECONDS || '');
  if (Number.isFinite(configured) && configured >= 15 * 60 && configured <= 60 * 60 * 24 * 7) {
    return Math.floor(configured);
  }
  return DEFAULT_SESSION_TTL_SECONDS;
}

function base64url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function signPart(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function createSessionToken(user, secret = getSessionSecret()) {
  const payload = {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role || 'guest',
    exp: Math.floor(Date.now() / 1000) + sessionTtlSeconds()
  };
  const body = base64url(JSON.stringify(payload));
  return `${body}.${signPart(body, secret)}`;
}

function verifySessionToken(token, secret = getSessionSecret()) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, signature] = token.split('.');
  const expected = signPart(body, secret);
  const sig = Buffer.from(signature || '');
  const exp = Buffer.from(expected);
  if (sig.length !== exp.length || !crypto.timingSafeEqual(sig, exp)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function bearerToken(req) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : '';
}

function requireSession(req) {
  const user = verifySessionToken(bearerToken(req));
  if (!user) {
    const err = new Error('Потрібно увійти в акаунт');
    err.statusCode = 401;
    throw err;
  }
  return user;
}

function requireAdmin(req) {
  const user = requireSession(req);
  if (user.role !== 'admin') {
    const err = new Error('Доступ дозволено тільки адміністратору');
    err.statusCode = 403;
    throw err;
  }
  return user;
}

function publicUser(row) {
  if (!row) return null;
  const { password, ...safe } = row;
  return safe;
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(String(email || '').trim());
}

function normalizeMenuImagePath(value) {
  let image = String(value || '').trim();
  if (!image) return '';
  const lowerImage = image.toLowerCase();
  if (
    lowerImage.startsWith('http://')
    || lowerImage.startsWith('https://')
    || image.startsWith('//')
    || lowerImage.startsWith('data:')
    || lowerImage.startsWith('blob:')
  ) return image;

  image = image.split('\\').join('/');
  if (image.startsWith('./')) image = image.slice(2);
  const publicMarkerIndex = image.toLowerCase().lastIndexOf('/public/');
  if (publicMarkerIndex >= 0) {
    image = image.slice(publicMarkerIndex + '/public'.length);
  } else if (image.toLowerCase().startsWith('public/')) {
    image = image.slice('public'.length);
  }
  while (image.includes('//')) image = image.split('//').join('/');
  if (!image.startsWith('/')) image = `/${image}`;
  return image;
}

function normalizeMenuItem(item) {
  const rawImage = item.image_url || item.image || item.img || item.photo || item.imagePath || item.imageUrl || '';
  const image = normalizeMenuImagePath(rawImage) || normalizeMenuImagePath(defaultMenuImageForItem(item));
  const badge = item.badge || '';
  return {
    id: item.id,
    name: item.name || '',
    description: item.description || '',
    ingredients: item.ingredients || '',
    price: Number(item.price || 0),
    image,
    image_url: image,
    category: item.category || '',
    badge,
    weight: item.weight || '',
    rating: Number(item.rating || 4.7),
    isHit: Boolean(item.is_hit ?? item.isHit ?? /хіт/i.test(badge)),
    isNew: Boolean(item.is_new ?? item.isNew ?? /нов/i.test(badge)),
    active: item.active !== false,
    sort_order: Number.isFinite(Number(item.sort_order)) ? Number(item.sort_order) : 0,
    created_at: item.created_at,
    updated_at: item.updated_at || null
  };
}

function handleOptions(req, res) {
  if (req.method !== 'OPTIONS') return false;
  sendJson(res, 200, { ok: true });
  return true;
}

function handleApiError(res, error) {
  const status = error.statusCode || 500;
  sendError(res, status, error.message || 'Server error');
}

module.exports = {
  createSessionToken,
  getSupabaseAdmin,
  getSupabasePublicConfig,
  handleApiError,
  handleOptions,
  normalizeMenuItem,
  normalizeMenuImagePath,
  publicUser,
  readBody,
  requireAdmin,
  requireSession,
  sendError,
  sendJson,
  setPublicCache,
  validateEmail,
  verifySessionToken,
  sessionTtlSeconds
};

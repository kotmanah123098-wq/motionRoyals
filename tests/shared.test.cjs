const assert = require('node:assert/strict');
const test = require('node:test');
const {
  createSessionToken,
  normalizeMenuImagePath,
  normalizeMenuItem,
  sessionTtlSeconds,
  validateEmail,
  verifySessionToken
} = require('../lib/server/shared.js');
const { defaultMenuItems } = require('../lib/server/default-menu.js');

test('validateEmail accepts ordinary mailbox addresses', () => {
  assert.equal(validateEmail('guest@example.com'), true);
});

test('validateEmail rejects malformed email addresses', () => {
  assert.equal(validateEmail('guest-at-example'), false);
  assert.equal(validateEmail('guest@example'), false);
});

test('session token verifies signed payload', () => {
  const secret = 'a-long-enough-test-session-secret';
  const token = createSessionToken({
    id: 'user-1',
    email: 'guest@example.com',
    username: 'guest',
    role: 'guest'
  }, secret);
  const payload = verifySessionToken(token, secret);
  assert.equal(payload.id, 'user-1');
  assert.equal(payload.role, 'guest');
});

test('session token default TTL is 24 hours and can be safely configured', () => {
  const previous = process.env.SESSION_TTL_SECONDS;
  delete process.env.SESSION_TTL_SECONDS;
  assert.equal(sessionTtlSeconds(), 24 * 60 * 60);

  process.env.SESSION_TTL_SECONDS = String(60 * 60);
  assert.equal(sessionTtlSeconds(), 60 * 60);

  process.env.SESSION_TTL_SECONDS = String(60);
  assert.equal(sessionTtlSeconds(), 24 * 60 * 60);

  if (previous === undefined) delete process.env.SESSION_TTL_SECONDS;
  else process.env.SESSION_TTL_SECONDS = previous;
});

test('session token rejects tampered payload', () => {
  const secret = 'a-long-enough-test-session-secret';
  const token = createSessionToken({
    id: 'user-1',
    email: 'guest@example.com',
    username: 'guest',
    role: 'guest'
  }, secret);
  const [body, signature] = token.split('.');
  const tampered = `${Buffer.from(JSON.stringify({ id: 'user-1', role: 'admin', exp: 9999999999 })).toString('base64url')}.${signature}`;
  assert.equal(verifySessionToken(tampered, secret), null);
  assert.notEqual(body, tampered.split('.')[0]);
});

test('normalizeMenuItem preserves expanded menu fields', () => {
  const item = normalizeMenuItem({
    id: 'dish-1',
    name: 'Форель з лимоном',
    description: 'Ціла форель з травами.',
    ingredients: 'форель, лимон, чебрець',
    price: '390',
    image_url: '/images/menu/forel-z-lymonom.jpg',
    category: 'ryba',
    badge: 'Хіт',
    weight: '420г',
    rating: '4.8',
    is_hit: true,
    is_new: false,
    active: true,
    sort_order: '3',
    created_at: '2026-06-10T00:00:00.000Z',
    updated_at: '2026-06-11T00:00:00.000Z'
  });

  assert.equal(item.ingredients, 'форель, лимон, чебрець');
  assert.equal(item.rating, 4.8);
  assert.equal(item.isHit, true);
  assert.equal(item.isNew, false);
  assert.equal(item.active, true);
  assert.equal(item.sort_order, 3);
  assert.equal(item.updated_at, '2026-06-11T00:00:00.000Z');
});

test('normalizeMenuImagePath converts local public paths to browser URLs', () => {
  assert.equal(normalizeMenuImagePath('public/images/menu/test.webp'), '/images/menu/test.webp');
  assert.equal(normalizeMenuImagePath('.\\public\\images\\menu\\test.webp'), '/images/menu/test.webp');
  assert.equal(normalizeMenuImagePath('images/menu/test.webp'), '/images/menu/test.webp');
  assert.equal(normalizeMenuImagePath('https://example.supabase.co/storage/v1/object/public/menu/test.webp'), 'https://example.supabase.co/storage/v1/object/public/menu/test.webp');
});

test('normalizeMenuItem falls back to default menu image when Supabase image_url is empty', () => {
  const defaultItem = defaultMenuItems()[0];
  const item = normalizeMenuItem({
    id: 'dish-with-empty-image',
    name: defaultItem.name,
    description: defaultItem.description,
    ingredients: defaultItem.ingredients,
    price: defaultItem.price,
    image_url: '',
    category: defaultItem.category,
    badge: defaultItem.badge,
    weight: defaultItem.weight
  });

  assert.equal(item.image_url, defaultItem.image_url);
  assert.equal(item.image, defaultItem.image_url);
});

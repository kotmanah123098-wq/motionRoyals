const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');
const { defaultMenuItems } = require('../lib/server/default-menu.js');

process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'a-long-enough-test-session-secret';

const root = path.join(__dirname, '..');
const shared = require('../lib/server/shared.js');

function invoke(handler, { method = 'GET', body, headers = {}, query = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.headers = headers;
    req.query = query;

    const res = {
      statusCode: 200,
      headers: {},
      setHeader(key, value) {
        this.headers[key.toLowerCase()] = value;
      },
      end(payload = '') {
        const text = String(payload);
        resolve({
          statusCode: this.statusCode,
          headers: this.headers,
          body: text ? JSON.parse(text) : {}
        });
      }
    };

    Promise.resolve(handler(req, res)).catch(reject);
    process.nextTick(() => {
      if (body !== undefined) req.emit('data', Buffer.from(JSON.stringify(body)));
      req.emit('end');
    });
  });
}

function createAdminToken() {
  return shared.createSessionToken({
    id: 'admin-1',
    email: 'admin@example.com',
    username: 'admin',
    role: 'admin'
  });
}

function loadMenuHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/menu.js')];
  delete require.cache[require.resolve('../api/menu/index.js')];
  return require('../api/menu/index.js');
}

function loadSettingsHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/settings.js')];
  delete require.cache[require.resolve('../lib/server/settings-api.js')];
  delete require.cache[require.resolve('../api/config.js')];
  return require('../api/config.js');
}

function loadFavoritesHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/favorites.js')];
  delete require.cache[require.resolve('../api/users/favorites.js')];
  return require('../api/users/favorites.js');
}

function minimalStorage() {
  return {
    getBucket() {
      return Promise.resolve({ data: null, error: new Error('storage unavailable in test') });
    },
    createBucket() {
      return Promise.resolve({ data: null, error: new Error('storage unavailable in test') });
    },
    from() {
      return {
        download() {
          return Promise.resolve({ data: null, error: new Error('not found') });
        }
      };
    }
  };
}

test('public menu GET selects only the public fields and sends a moderate cache header', async () => {
  const calls = [];
  const handler = loadMenuHandler({
    storage: minimalStorage(),
    from(table) {
      assert.equal(table, 'menu_items');
      return {
        select(columns) {
          calls.push(['select', columns]);
          return this;
        },
        eq(column, value) {
          calls.push(['eq', column, value]);
          return this;
        },
        order(column, options) {
          calls.push(['order', column, options]);
          return this;
        },
        then(resolve) {
          return Promise.resolve({
            data: [{
              id: 'menu-1',
              name: 'Страва',
              description: 'Опис',
              ingredients: 'сіль',
              price: 120,
              image_url: '/images/menu/test.webp',
              category: 'salaty',
              badge: 'ХІТ',
              weight: '200 г',
              rating: 4.8,
              is_hit: true,
              is_new: false,
              active: true,
              sort_order: 7,
              created_at: '2026-06-01T00:00:00.000Z',
              updated_at: '2026-06-02T00:00:00.000Z',
              private_notes: 'не віддавати'
            }],
            error: null
          }).then(resolve);
        }
      };
    }
  });

  const result = await invoke(handler);

  assert.equal(result.statusCode, 200);
  assert.equal(result.headers['cache-control'], 'public, max-age=60');
  assert.equal(result.headers['vercel-cdn-cache-control'], 'public, max-age=60, stale-while-revalidate=600, stale-if-error=86400');
  assert.equal(calls[0][0], 'select');
  assert.notEqual(calls[0][1], '*');
  assert.match(calls[0][1], /id,name,description,ingredients,price,image_url,category,badge,weight,rating,is_hit,is_new,active,sort_order,created_at,updated_at/);
  assert.deepEqual(calls.slice(1, 5), [
    ['eq', 'active', true],
    ['order', 'category', { ascending: true }],
    ['order', 'sort_order', { ascending: true }],
    ['order', 'created_at', { ascending: true }]
  ]);
  assert.equal(Object.hasOwn(result.body.items[0], 'private_notes'), false);
  assert.equal(result.body.items[0].image_url, '/images/menu/test.webp');
  assert.equal(result.body.items[0].isHit, true);
  assert.equal(result.body.items[0].sort_order, 7);
  assert.equal(result.body.items[0].updated_at, '2026-06-02T00:00:00.000Z');
});

test('QR menu GET uses the same public fields but bypasses public caches', async () => {
  const calls = [];
  const handler = loadMenuHandler({
    storage: minimalStorage(),
    from(table) {
      assert.equal(table, 'menu_items');
      return {
        select(columns) {
          calls.push(['select', columns]);
          return this;
        },
        eq(column, value) {
          calls.push(['eq', column, value]);
          return this;
        },
        order(column, options) {
          calls.push(['order', column, options]);
          return this;
        },
        then(resolve) {
          return Promise.resolve({
            data: [{
              id: 'menu-qr-1',
              name: 'QR Страва',
              description: 'Опис',
              ingredients: '',
              price: 999,
              image_url: '/images/menu/test.webp',
              category: 'mangal',
              badge: 'ХІТ',
              weight: '200 г',
              rating: 4.8,
              is_hit: true,
              is_new: false,
              active: true,
              sort_order: 1,
              created_at: '2026-06-01T00:00:00.000Z',
              updated_at: '2026-06-02T00:00:00.000Z'
            }],
            error: null
          }).then(resolve);
        }
      };
    }
  });

  const result = await invoke(handler, { query: { qr: '1' } });

  assert.equal(result.statusCode, 200);
  assert.equal(result.headers['cache-control'], 'no-store');
  assert.equal(result.headers.pragma, 'no-cache');
  assert.match(calls[0][1], /id,name,description,ingredients,price,image_url,category,badge,weight,rating,is_hit,is_new,active,sort_order,created_at,updated_at/);
  assert.deepEqual(calls.slice(1, 5), [
    ['eq', 'active', true],
    ['order', 'category', { ascending: true }],
    ['order', 'sort_order', { ascending: true }],
    ['order', 'created_at', { ascending: true }]
  ]);
  assert.equal(result.body.items[0].price, 999);
});

test('QR menu GET fills missing image_url from default menu photos', async () => {
  const defaultItem = defaultMenuItems()[0];
  const handler = loadMenuHandler({
    storage: minimalStorage(),
    from(table) {
      assert.equal(table, 'menu_items');
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        order() {
          return this;
        },
        then(resolve) {
          return Promise.resolve({
            data: [{
              id: 'menu-with-empty-image',
              name: defaultItem.name,
              description: defaultItem.description,
              ingredients: defaultItem.ingredients,
              price: defaultItem.price,
              image_url: '',
              category: defaultItem.category,
              badge: defaultItem.badge,
              weight: defaultItem.weight,
              rating: defaultItem.rating,
              is_hit: defaultItem.is_hit,
              is_new: defaultItem.is_new,
              active: true,
              sort_order: 1,
              created_at: '2026-06-01T00:00:00.000Z',
              updated_at: '2026-06-02T00:00:00.000Z'
            }],
            error: null
          }).then(resolve);
        }
      };
    }
  });

  const result = await invoke(handler, { query: { qr: '1' } });

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.items[0].image_url, defaultItem.image_url);
  assert.equal(result.body.items[0].image, defaultItem.image_url);
});

test('public menu GET falls back when legacy Supabase schema has no active column', async () => {
  const calls = [];
  let selectCount = 0;
  const handler = loadMenuHandler({
    storage: minimalStorage(),
    from(table) {
      assert.equal(table, 'menu_items');
      return {
        select(columns) {
          selectCount += 1;
          calls.push(['select', columns]);
          return this;
        },
        eq(column, value) {
          calls.push(['eq', column, value]);
          return this;
        },
        order(column, options) {
          calls.push(['order', column, options]);
          return this;
        },
        then(resolve) {
          if (selectCount === 1) {
            return Promise.resolve({
              data: null,
              error: new Error('column menu_items.active does not exist')
            }).then(resolve);
          }
          return Promise.resolve({
            data: [{
              id: 'legacy-menu-1',
              name: 'Legacy страва',
              description: 'Опис',
              price: 120,
              image_url: '/images/menu/test.webp',
              category: 'salaty',
              badge: '',
              weight: '200 г',
              created_at: '2026-06-01T00:00:00.000Z'
            }],
            error: null
          }).then(resolve);
        }
      };
    }
  });

  const result = await invoke(handler);

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.items[0].id, 'legacy-menu-1');
  assert.equal(calls.filter(call => call[0] === 'select').length, 2);
  assert.deepEqual(calls.filter(call => call[0] === 'eq' && call[1] === 'active'), [
    ['eq', 'active', true]
  ]);
});

test('public menu GET retries legacy query without active when expanded columns and active are both missing', async () => {
  const calls = [];
  let selectCount = 0;
  const handler = loadMenuHandler({
    storage: minimalStorage(),
    from(table) {
      assert.equal(table, 'menu_items');
      return {
        select(columns) {
          selectCount += 1;
          calls.push(['select', columns]);
          return this;
        },
        eq(column, value) {
          calls.push(['eq', column, value]);
          return this;
        },
        order(column, options) {
          calls.push(['order', column, options]);
          return this;
        },
        then(resolve) {
          if (selectCount === 1) {
            return Promise.resolve({
              data: null,
              error: { code: '42703', message: 'column menu_items.ingredients does not exist' }
            }).then(resolve);
          }
          if (selectCount === 2) {
            return Promise.resolve({
              data: null,
              error: { code: '42703', message: 'column menu_items.active does not exist' }
            }).then(resolve);
          }
          return Promise.resolve({
            data: [{
              id: 'legacy-menu-2',
              name: 'Legacy страва',
              description: 'Опис',
              price: 120,
              image_url: '/images/menu/test.webp',
              category: 'salaty',
              badge: '',
              weight: '200 г',
              created_at: '2026-06-01T00:00:00.000Z'
            }],
            error: null
          }).then(resolve);
        }
      };
    }
  });

  const result = await invoke(handler);

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.items[0].id, 'legacy-menu-2');
  assert.equal(calls.filter(call => call[0] === 'select').length, 3);
  assert.deepEqual(calls.filter(call => call[0] === 'eq' && call[1] === 'active'), [
    ['eq', 'active', true],
    ['eq', 'active', true]
  ]);
});

test('admin menu GET remains uncached and can keep the full admin payload', async () => {
  const calls = [];
  const handler = loadMenuHandler({
    storage: minimalStorage(),
    from(table) {
      assert.equal(table, 'menu_items');
      return {
        select(columns) {
          calls.push(['select', columns]);
          return this;
        },
        eq(column, value) {
          calls.push(['eq', column, value]);
          return this;
        },
        order(column, options) {
          calls.push(['order', column, options]);
          return this;
        },
        then(resolve) {
          return Promise.resolve({ data: [], error: null }).then(resolve);
        }
      };
    }
  });

  const result = await invoke(handler, {
    query: { admin: '1' },
    headers: { authorization: `Bearer ${createAdminToken()}` }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(result.headers['cache-control'], 'no-store');
  assert.equal(calls[0][1], '*');
  assert.deepEqual(calls.filter(call => call[0] === 'order'), [
    ['order', 'created_at', { ascending: true }]
  ]);
  assert.deepEqual(calls.filter(call => call[0] === 'eq' && call[1] === 'active'), []);
});

test('public settings GET sends public cache headers without changing the payload contract', async () => {
  const handler = loadSettingsHandler({
    from(table) {
      assert.equal(table, 'app_settings');
      return {
        select(columns) {
          assert.equal(columns, 'value');
          return this;
        },
        eq() {
          return this;
        },
        maybeSingle() {
          return Promise.resolve({
            data: {
              value: {
                restaurant: { name: 'Royals Resto' },
                bookingRules: {
                  maxGuests: 30,
                  editLockHours: 2,
                  slotMinutes: 30,
                  changeRequestLimit: 5,
                  guestEditHint: 'Публічна підказка'
                },
                internalNotes: 'не віддавати'
              }
            },
            error: null
          });
        }
      };
    }
  });

  const result = await invoke(handler, { query: { settings: '1' } });

  assert.equal(result.statusCode, 200);
  assert.equal(result.headers['cache-control'], 'public, max-age=300');
  assert.equal(result.headers['vercel-cdn-cache-control'], 'public, max-age=300, stale-while-revalidate=3600, stale-if-error=86400');
  assert.equal(result.body.settings.restaurant.name, 'Royals Resto');
  assert.equal(result.body.settings.workingHours.monday.open, '12:00');
  assert.equal(result.body.settings.bookingRules.guestEditHint, 'Публічна підказка');
  assert.equal(Object.hasOwn(result.body.settings.bookingRules, 'changeRequestLimit'), false);
  assert.equal(Object.hasOwn(result.body.settings, 'internalNotes'), false);
});

test('admin settings GET remains uncached and keeps the full settings payload', async () => {
  const handler = loadSettingsHandler({
    from(table) {
      assert.equal(table, 'app_settings');
      return {
        select(columns) {
          assert.equal(columns, 'value');
          return this;
        },
        eq() {
          return this;
        },
        maybeSingle() {
          return Promise.resolve({
            data: {
              value: {
                bookingRules: {
                  maxGuests: 30,
                  editLockHours: 2,
                  slotMinutes: 30,
                  changeRequestLimit: 4,
                  guestEditHint: 'Admin-visible hint'
                }
              }
            },
            error: null
          });
        }
      };
    }
  });

  const result = await invoke(handler, {
    query: { settings: '1', admin: '1' },
    headers: { authorization: `Bearer ${createAdminToken()}` }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(result.headers['cache-control'], 'no-store');
  assert.equal(result.body.settings.bookingRules.changeRequestLimit, 4);
});

test('favorites menu lookup selects only fields needed for public menu items', async () => {
  const calls = [];
  const handler = loadFavoritesHandler({
    from(table) {
      if (table === 'users') {
        return {
          select(columns) {
            calls.push([table, 'select', columns]);
            return this;
          },
          eq() {
            return this;
          },
          single() {
            return Promise.resolve({
              data: {
                id: 'user-1',
                email: 'guest@example.com',
                username: 'guest',
                role: 'guest',
                phone: '',
                favorites: ['menu-1'],
                created_at: '2026-06-01T00:00:00.000Z'
              },
              error: null
            });
          }
        };
      }
      assert.equal(table, 'menu_items');
      return {
        select(columns) {
          calls.push([table, 'select', columns]);
          return this;
        },
        in() {
          return Promise.resolve({ data: [], error: null });
        }
      };
    }
  });

  const result = await invoke(handler, {
    headers: { authorization: `Bearer ${shared.createSessionToken({ id: 'user-1', role: 'guest' })}` }
  });

  assert.equal(result.statusCode, 200);
  const menuSelect = calls.find(call => call[0] === 'menu_items' && call[1] === 'select');
  assert.ok(menuSelect);
  assert.notEqual(menuSelect[2], '*');
  assert.match(menuSelect[2], /id,name,description,ingredients,price,image_url,category,badge,weight,rating,is_hit,is_new,active,sort_order,created_at,updated_at/);
});

test('phase A keeps public menu/settings from polling after first load', () => {
  const html = readHtmlWithScripts('index.html');

  assert.doesNotMatch(html, /setInterval\(rrLoadMenu,\s*10000\)/);
  assert.doesNotMatch(html, /setInterval\(rrLoadSettings,\s*30000\)/);
  assert.match(html, /scheduleMenuDataLoad\(\)/, 'public menu should still load on startup');
  assert.match(html, /rrLoadSettings\(\)/, 'public settings should still load on startup');
});

test('phase A keeps admin from starting public menu/settings polling before login', () => {
  const html = readHtmlWithScripts('admin.html');

  assert.doesNotMatch(html, /setInterval\(rrLoadMenu,\s*10000\)/);
  assert.doesNotMatch(html, /setInterval\(rrLoadSettings,\s*30000\)/);
  assert.doesNotMatch(html, /Promise\.all\(\[rrLoadMenu\(\),\s*rrLoadReviews\(\),\s*rrLoadSettings\(\)\]\)/);
});

test('phase A4 scopes admin polling to logged-in visible active sections', () => {
  const html = readHtmlWithScripts('admin.html');

  assert.match(html, /const ADMIN_POLL_INTERVAL_MS\s*=\s*60000/);
  assert.match(html, /let adminPollingTimer\s*=\s*null/);
  assert.match(html, /function activeAdminSectionName\(\)/);
  assert.match(html, /async function refreshActiveAdminSection\(\)/);
  assert.match(html, /function startAdminPolling\(\)/);
  assert.match(html, /function stopAdminPolling\(\)/);
  assert.match(html, /document\.addEventListener\('visibilitychange',\s*\(\)\s*=>/);
  assert.match(html, /if\s*\(\s*document\.hidden\s*\)\s*\{\s*stopAdminPolling\(\);/);
  assert.match(html, /setInterval\(refreshActiveAdminSection,\s*ADMIN_POLL_INTERVAL_MS\)/);
  assert.match(html, /startAdminPolling\(\)/);
  assert.match(html, /stopAdminPolling\(\)/);
  assert.doesNotMatch(html, /setInterval\(\s*\(\)\s*=>\s*Promise\.all\(\[rrLoadAdminBookings\(\),\s*rrLoadReviews\(\),\s*rrLoadMenu\(\),\s*rrLoadSettings\(\)\]\)/);
});

test('phase A5 disables legacy admin initializer from duplicating admin API startup', () => {
  const html = readHtmlWithScripts('admin.html');
  const legacyInit = html.match(/INIT — runs on page load[\s\S]*?document\.addEventListener\('DOMContentLoaded', \(\) => \{([\s\S]*?)\n\}\);\s*<\/script>\s*<script>\s*\/\* Supabase\/Vercel integration layer/);

  assert.ok(legacyInit, 'legacy initializer should be locatable before the production integration layer');
  assert.doesNotMatch(legacyInit[1], /switchToAdmin\(\)/);
  assert.match(html, /function enterAdminPage\(\)[\s\S]*?switchToAdmin\(\)/, 'production admin entry should remain responsible for admin startup');
});

test('phase A adds Supabase indexes matching the real public read patterns', () => {
  const schema = fs.readFileSync(path.join(root, 'supabase-schema.sql'), 'utf8');
  const migrations = fs.readdirSync(path.join(root, 'supabase', 'migrations'))
    .filter(file => file.endsWith('.sql'))
    .map(file => fs.readFileSync(path.join(root, 'supabase', 'migrations', file), 'utf8'))
    .join('\n');
  const sql = `${schema}\n${migrations}`;

  assert.match(sql, /create index if not exists idx_menu_items_active_category_created_at\s+on public\.menu_items \(active, category, created_at\);/i);
  assert.match(sql, /alter table public\.menu_items\s+add column if not exists sort_order integer;/i);
  assert.match(sql, /alter table public\.menu_items\s+add column if not exists updated_at timestamp with time zone not null default now\(\);/i);
  assert.match(sql, /create trigger trg_menu_items_updated_at/i);
  assert.match(sql, /create index if not exists idx_menu_items_active_category_sort\s+on public\.menu_items \(active, category, sort_order, created_at\);/i);
  assert.match(sql, /create index if not exists idx_reviews_status_approved_at\s+on public\.reviews \(status, approved_at desc\);/i);
  assert.match(sql, /alter table public\.menu_items\s+add column if not exists rating numeric not null default 4\.7;/i);
  assert.match(sql, /alter table public\.menu_items\s+add column if not exists is_hit boolean not null default false;/i);
  assert.match(sql, /alter table public\.menu_items\s+add column if not exists is_new boolean not null default false;/i);
  assert.match(sql, /create table if not exists public\.app_settings/i);
  assert.match(sql, /create table if not exists public\.review_replies/i);
  assert.match(sql, /'maxGuests', 1/i);
  assert.match(sql, /'slotMinutes', 15/i);
});

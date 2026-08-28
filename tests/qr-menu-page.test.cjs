const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const test = require('node:test');
const { readHtmlWithScripts, root } = require('./html-with-scripts.cjs');

process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'a-long-enough-test-session-secret';

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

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

function mutableMenuSupabase(items) {
  const store = items.map(item => ({ ...item }));
  return {
    storage: {
      getBucket() {
        return Promise.resolve({ data: {}, error: null });
      },
      createBucket() {
        return Promise.resolve({ data: {}, error: null });
      },
      from() {
        return {
          download() {
            return Promise.resolve({ data: null, error: new Error('not found') });
          }
        };
      }
    },
    from(table) {
      assert.equal(table, 'menu_items');
      const state = { updatePayload: null, id: '' };
      const builder = {
        select() {
          return builder;
        },
        eq(column, value) {
          if (column === 'id') state.id = value;
          return builder;
        },
        order() {
          return builder;
        },
        update(payload) {
          state.updatePayload = payload;
          return builder;
        },
        single() {
          const index = store.findIndex(item => item.id === state.id);
          if (index < 0) return Promise.resolve({ data: null, error: new Error('not found') });
          store[index] = { ...store[index], ...state.updatePayload };
          return Promise.resolve({ data: store[index], error: null });
        },
        then(resolve) {
          return Promise.resolve({
            data: store.filter(item => item.active !== false),
            error: null
          }).then(resolve);
        }
      };
      return builder;
    }
  };
}

function loadMenuHandlers(fakeSupabase) {
  const shared = require('../lib/server/shared.js');
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/menu.js')];
  delete require.cache[require.resolve('../api/menu/index.js')];
  delete require.cache[require.resolve('../api/menu/[id].js')];
  return {
    index: require('../api/menu/index.js'),
    item: require('../api/menu/[id].js'),
    adminToken: shared.createSessionToken({
      id: 'admin-1',
      email: 'admin@example.com',
      username: 'admin',
      role: 'admin'
    })
  };
}

test('QR menu page is generated from the shared public menu shell', () => {
  const html = read('public/menu/index.html');
  const build = read('scripts/build-static.cjs');

  assert.match(html, /<body class="menu-booting qr-menu-page" data-page="qr-menu">/);
  assert.match(html, /id="site-preloader"/);
  assert.match(html, /id="menu"/);
  assert.match(html, /id="mgrid"/);
  assert.match(html, /id="menu-details-modal"/);
  assert.match(html, /<script src="\/js\/public-legacy\.min\.js"><\/script>/);
  assert.match(html, /<script src="\/js\/public-app\.min\.js"><\/script>/);
  assert.match(html, /body\.qr-menu-page #nav,[\s\S]*body\.qr-menu-page #reviews,[\s\S]*body\.qr-menu-page #contact,[\s\S]*body\.qr-menu-page footer,[\s\S]*display:none!important/);
  assert.match(html, /body\.qr-menu-page #menu\{min-height:100vh/);
  assert.doesNotMatch(html, /id="qr-menu-top-nav"|id="qr-menu-bottom-nav"|qr-category-pill|class="qr-page"/);
  assert.doesNotMatch(html, /<link rel="preload" as="image" href="\/assets\/brand\/royals-crown-premium\.png"/);
  assert.doesNotMatch(html, /<link rel="preload" as="fetch" href="\/api\/menu"/);
  assert.match(build, /fs\.readFileSync\(source, 'utf8'\)/);
  assert.match(build, /fs\.writeFileSync\(qrMenuDestination, buildQrMenuHtml/);
  assert.match(build, /menu-booting qr-menu-page/);
});

test('QR menu mode reuses the full mobile menu render and one API request', () => {
  const app = read('public/js/public-app.js');
  const legacy = read('public/js/public-legacy.js');

  assert.match(app, /function rrMenuApiPath\(\)/);
  assert.match(app, /isQrMenuPage\(\) \? '\/api\/menu\?qr=1' : '\/api\/menu'/);
  assert.match(app, /cache: 'no-store'/);
  assert.match(app, /function preferredMenuCategory\(/);
  assert.match(app, /function ensureCurrentMenuCategory\(/);
  assert.match(app, /function prepareInitialMenuCategory\(/);
  assert.doesNotMatch(app, /return categories\[0\] \|\| 'mangal'|return 'mangal'/);
  assert.match(app, /const initialFullMenuBoot = initialMenuBoot;/);
  assert.match(app, /\(isQrMenuPage\(\) \|\| isMobileMenuFlow\(\)\) \? 'mobile' : 'desktop'/);
  assert.match(app, /if \(initialFullMenuBoot\) \{[\s\S]*renderPublicMenu\('all', \{[\s\S]*renderAllImmediately: true/);
  assert.match(app, /const mobileFlow = isMobileMenuFlow\(\) \|\| qrMode;/);
  assert.match(app, /mobileCategoryNav: mobileFlow/);
  assert.match(app, /if \(\(!isMobileMenuFlow\(\) && !isQrMenuPage\(\)\) \|\| !grid\) return;/);
  assert.doesNotMatch(app, /function initQrMenuPage\(|function renderQrMenuNav\(|qr-category-pill/);
  assert.match(app, /if \(isQrMenuPage\(\)\) \{\s*if \('scrollRestoration' in history\)[\s\S]*await scheduleMenuDataLoad\(\);[\s\S]*await waitForFullMenuReadyForReveal\(\);[\s\S]*revealMenuReadySite\(\);/);
  assert.match(app, /fallback = true;\s*nextItems = rrDefaultMenuItems\(\)/);
  assert.match(legacy, /document\.addEventListener\('DOMContentLoaded', \(\) => \{\s*if \(isQrMenuPage\(\)\) return;/);
});

test('admin menu update is immediately visible to QR menu read from the same API source', async () => {
  const { index, item, adminToken } = loadMenuHandlers(mutableMenuSupabase([{
    id: 'dish-1',
    name: 'Шашлик тестовий',
    description: 'Старий опис',
    ingredients: '',
    price: 410,
    image_url: '/images/menu/test.webp',
    category: 'mangal',
    badge: 'ХІТ',
    weight: '330г',
    rating: 4.9,
    is_hit: true,
    is_new: false,
    active: true,
    sort_order: 1,
    created_at: '2026-06-01T00:00:00.000Z',
    updated_at: '2026-06-02T00:00:00.000Z'
  }]));

  const update = await invoke(item, {
    method: 'PUT',
    query: { id: 'dish-1' },
    headers: { authorization: `Bearer ${adminToken}` },
    body: {
      id: 'dish-1',
      name: 'Шашлик тестовий оновлений',
      description: 'Новий опис з адмінки',
      ingredients: '',
      price: 999,
      image_url: '/images/menu/test.webp',
      category: 'mangal',
      badge: 'ПРЕМІУМ',
      weight: '330г',
      rating: 4.9,
      is_hit: true,
      is_new: false,
      active: true
    }
  });
  assert.equal(update.statusCode, 200);

  const qrRead = await invoke(index, { query: { qr: '1' } });

  assert.equal(qrRead.statusCode, 200);
  assert.equal(qrRead.headers['cache-control'], 'no-store');
  assert.equal(qrRead.body.items[0].price, 999);
  assert.equal(qrRead.body.items[0].name, 'Шашлик тестовий оновлений');
  assert.equal(qrRead.body.items[0].description, 'Новий опис з адмінки');
  assert.equal(qrRead.body.items[0].badge, 'ПРЕМІУМ');
});

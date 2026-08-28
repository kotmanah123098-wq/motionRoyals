const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const test = require('node:test');

process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'a-long-enough-test-session-secret';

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

function loadSettingsHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/settings.js')];
  delete require.cache[require.resolve('../lib/server/settings-api.js')];
  return require('../lib/server/settings-api.js');
}

test('public GET /api/settings returns default restaurant settings when table is missing', async () => {
  const handler = loadSettingsHandler({
    from(table) {
      assert.equal(table, 'app_settings');
      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle() {
                  return Promise.resolve({
                    data: null,
                    error: { code: '42P01', message: 'relation "public.app_settings" does not exist' }
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler);

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.settings.restaurant.name, 'Royals Resto');
  assert.equal(result.body.settings.about.images[0].src, 'images/about/royals-fire-chef-craft.webp');
  assert.equal(result.body.settings.about.images.length, 6);
  assert.equal(result.body.settings.about.images[2].src, 'images/about/royals-wine-meat-evening.webp');
  assert.equal(result.body.settings.about.images[5].src, 'images/about/royals-trout-fire-herbs.webp');
  assert.equal(result.body.settings.about.imageStories.length, 6);
  assert.equal(result.body.settings.bookingRules.maxGuests, 30);
  assert.equal(result.body.settings.workingHours.monday.open, '12:00');
  assert.equal(result.body.settings.workingHours.saturday.open, '11:00');
});

test('admin PATCH /api/settings saves normalized weekly hours and booking rules', async () => {
  let upsertPayload;
  const handler = loadSettingsHandler({
    from(table) {
      assert.equal(table, 'app_settings');
      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle() {
                  return Promise.resolve({ data: null, error: null });
                }
              };
            }
          };
        },
        upsert(payload) {
          upsertPayload = payload;
          return {
            select() {
              return {
                single() {
                  return Promise.resolve({ data: payload, error: null });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: {
      workingHours: {
        monday: { enabled: true, open: '10:00', close: '22:00' },
        tuesday: { enabled: false, open: '12:00', close: '23:00' }
      },
      bookingRules: {
        maxGuests: 18,
        editLockHours: 4,
        slotMinutes: 60,
        changeRequestLimit: 1,
        guestEditHint: 'Зміни можливі після дзвінка адміністратору.'
      },
      about: {
        title: 'Нова історія Royals',
        images: [
          {
            key: 'hero',
            src: 'images/about/custom-hero.webp',
            alt: 'Новий hero',
            caption: 'Новий підпис'
          }
        ],
        imageStories: [
          {
            key: 'hero',
            title: 'Оновлена історія',
            text: 'Текст про нове фото'
          }
        ]
      }
    }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(upsertPayload.key, 'restaurant');
  assert.equal(upsertPayload.value.workingHours.monday.open, '10:00');
  assert.equal(upsertPayload.value.workingHours.tuesday.enabled, false);
  assert.equal(upsertPayload.value.about.title, 'Нова історія Royals');
  assert.equal(upsertPayload.value.about.images[0].src, 'images/about/custom-hero.webp');
  assert.equal(upsertPayload.value.about.imageStories[0].title, 'Оновлена історія');
  assert.equal(upsertPayload.value.bookingRules.maxGuests, 18);
  assert.equal(upsertPayload.value.bookingRules.editLockHours, 4);
  assert.equal(result.body.settings.bookingRules.slotMinutes, 60);
});

test('admin PATCH /api/settings rejects invalid working hours', async () => {
  const handler = loadSettingsHandler({
    from() {
      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle() {
                  return Promise.resolve({ data: null, error: null });
                }
              };
            }
          };
        },
        upsert() {
          throw new Error('database should not save invalid settings');
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: {
      workingHours: {
        monday: { enabled: true, open: '25:00', close: '22:00' }
      }
    }
  });

  assert.equal(result.statusCode, 400);
  assert.match(result.body.error, /робочі години/i);
});

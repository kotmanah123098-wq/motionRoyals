const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const test = require('node:test');
const bcrypt = require('bcryptjs');

process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'a-long-enough-test-session-secret';

const shared = require('../lib/server/shared.js');
const {
  consumeRateLimit,
  resetRateLimitForTests
} = require('../lib/server/rate-limit.js');

function invoke(handler, { method = 'POST', body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.headers = headers;
    req.query = {};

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

function resetHandlerCaches() {
  delete require.cache[require.resolve('../lib/server/auth-login.js')];
  delete require.cache[require.resolve('../lib/server/auth-register.js')];
  delete require.cache[require.resolve('../lib/server/auth-me.js')];
  delete require.cache[require.resolve('../lib/server/bookings.js')];
  delete require.cache[require.resolve('../lib/server/reviews.js')];
}

function loadLoginHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  resetHandlerCaches();
  delete require.cache[require.resolve('../api/auth/login.js')];
  return require('../api/auth/login.js');
}

function loadRegisterHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  resetHandlerCaches();
  delete require.cache[require.resolve('../api/auth/register.js')];
  return require('../api/auth/register.js');
}

function loadMeHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  resetHandlerCaches();
  delete require.cache[require.resolve('../api/auth/me.js')];
  return require('../api/auth/me.js');
}

function loadBookingsHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  resetHandlerCaches();
  delete require.cache[require.resolve('../api/bookings/index.js')];
  return require('../api/bookings/index.js');
}

function loadReviewsHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  resetHandlerCaches();
  delete require.cache[require.resolve('../api/reviews/index.js')];
  return require('../api/reviews/index.js');
}

function prefill({ namespace, identifier, limit, windowMs, ip }) {
  for (let index = 0; index < limit; index += 1) {
    consumeRateLimit({ headers: { 'x-forwarded-for': ip } }, {
      namespace,
      identifier,
      limit,
      windowMs
    });
  }
}

function createRegisterSupabase(state) {
  return {
    from(table) {
      assert.equal(table, 'users');
      return {
        select() { return this; },
        eq() { return this; },
        maybeSingle() {
          return Promise.resolve({ data: null, error: null });
        },
        insert(payload) {
          state.insertPayload = payload;
          return {
            select() {
              return {
                single() {
                  return Promise.resolve({
                    data: {
                      id: 'guest-1',
                      email: payload.email,
                      username: payload.username,
                      role: payload.role,
                      phone: '',
                      favorites: [],
                      created_at: new Date().toISOString()
                    },
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  };
}

test('login endpoint returns 429 after repeated attempts for the same IP and username', async () => {
  resetRateLimitForTests();
  const ip = '203.0.113.10';
  prefill({
    namespace: 'auth-login',
    identifier: 'owner',
    limit: 5,
    windowMs: 15 * 60 * 1000,
    ip
  });
  const handler = loadLoginHandler({
    from() {
      throw new Error('database should not be reached after login rate limit');
    }
  });

  const result = await invoke(handler, {
    headers: { 'x-forwarded-for': ip },
    body: { username: 'owner', password: 'WrongPassword2026' }
  });

  assert.equal(result.statusCode, 429);
  assert.ok(result.headers['retry-after']);
});

test('password reset request returns neutral 429 after repeated requests', async () => {
  resetRateLimitForTests();
  const ip = '203.0.113.11';
  prefill({
    namespace: 'password-reset-request',
    identifier: 'admin@example.com',
    limit: 3,
    windowMs: 60 * 60 * 1000,
    ip
  });
  const handler = loadMeHandler({
    from() {
      throw new Error('database should not be reached after reset rate limit');
    }
  });

  const result = await invoke(handler, {
    headers: { 'x-forwarded-for': ip },
    body: { action: 'request-password-reset', identifier: 'admin@example.com' }
  });

  assert.equal(result.statusCode, 429);
  assert.match(result.body.error, /Якщо акаунт існує/);
});

test('public registration is disabled by default', async () => {
  resetRateLimitForTests();
  const previous = process.env.ENABLE_PUBLIC_REGISTRATION;
  delete process.env.ENABLE_PUBLIC_REGISTRATION;
  const handler = loadRegisterHandler({});

  try {
    const result = await invoke(handler, {
      body: {
        email: 'guest@example.com',
        username: 'guest',
        password: 'GuestPass2026',
        confirmPassword: 'GuestPass2026'
      }
    });

    assert.equal(result.statusCode, 403);
  } finally {
    if (previous === undefined) delete process.env.ENABLE_PUBLIC_REGISTRATION;
    else process.env.ENABLE_PUBLIC_REGISTRATION = previous;
  }
});

test('enabled public registration ignores role from body and creates only guest users', async () => {
  resetRateLimitForTests();
  const previous = process.env.ENABLE_PUBLIC_REGISTRATION;
  process.env.ENABLE_PUBLIC_REGISTRATION = 'true';
  const state = {};
  const handler = loadRegisterHandler(createRegisterSupabase(state));

  try {
    const result = await invoke(handler, {
      headers: { 'x-forwarded-for': '203.0.113.12' },
      body: {
        email: 'guest@example.com',
        username: 'guest',
        password: 'GuestPass2026',
        confirmPassword: 'GuestPass2026',
        role: 'admin'
      }
    });

    assert.equal(result.statusCode, 201);
    assert.equal(state.insertPayload.role, 'guest');
    assert.notEqual(state.insertPayload.password, 'GuestPass2026');
    assert.equal(await bcrypt.compare('GuestPass2026', state.insertPayload.password), true);
    assert.equal(result.body.user.role, 'guest');
    assert.equal(result.body.user.password, undefined);
  } finally {
    if (previous === undefined) delete process.env.ENABLE_PUBLIC_REGISTRATION;
    else process.env.ENABLE_PUBLIC_REGISTRATION = previous;
  }
});

test('booking create endpoint returns 429 after repeated creates', async () => {
  resetRateLimitForTests();
  const ip = '203.0.113.13';
  const body = { guest_phone: '+380501234567', email: 'guest@example.com' };
  prefill({
    namespace: 'booking-create',
    identifier: `${body.guest_phone}:${body.email}`,
    limit: 5,
    windowMs: 10 * 60 * 1000,
    ip
  });
  const handler = loadBookingsHandler({
    from() {
      throw new Error('database should not be reached after booking rate limit');
    }
  });

  const result = await invoke(handler, {
    headers: { 'x-forwarded-for': ip },
    body
  });

  assert.equal(result.statusCode, 429);
});

test('review create endpoint returns 429 after repeated creates', async () => {
  resetRateLimitForTests();
  const ip = '203.0.113.14';
  const body = { author_name: 'Guest Name', rating: 5, text: 'Nice', email: 'guest@example.com' };
  prefill({
    namespace: 'review-create',
    identifier: `${body.author_name}:${body.email}`,
    limit: 3,
    windowMs: 10 * 60 * 1000,
    ip
  });
  const handler = loadReviewsHandler({
    from() {
      throw new Error('database should not be reached after review rate limit');
    }
  });

  const result = await invoke(handler, {
    headers: { 'x-forwarded-for': ip },
    body
  });

  assert.equal(result.statusCode, 429);
});

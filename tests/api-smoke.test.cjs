const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

loadEnvLocal();

const LIVE_SMOKE_ENABLED = process.env.RUN_LIVE_SMOKE_TESTS === 'true';
const LIVE_SMOKE_SKIP_REASON = 'Set RUN_LIVE_SMOKE_TESTS=true to run live Supabase smoke tests';

function loadEnvLocal() {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#') || !line.includes('=')) continue;
    const [key, ...rest] = line.split('=');
    process.env[key.trim()] = rest.join('=').trim();
  }
}

function invoke(handler, { method = 'GET', body, headers = {}, query = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.headers = headers;
    req.query = query;

    const chunks = [];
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

function requireLiveSupabaseEnv() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  assert.ok(url && key, 'Live Supabase smoke tests require SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
}

test('menu endpoint can read Supabase menu items', { skip: LIVE_SMOKE_ENABLED ? false : LIVE_SMOKE_SKIP_REASON }, async () => {
  requireLiveSupabaseEnv();
  const handler = require('../api/menu/index.js');
  const result = await invoke(handler);
  assert.equal(result.statusCode, 200);
  assert.ok(Array.isArray(result.body.items));
});

test('reviews endpoint can read Supabase reviews', { skip: LIVE_SMOKE_ENABLED ? false : LIVE_SMOKE_SKIP_REASON }, async () => {
  requireLiveSupabaseEnv();
  const handler = require('../api/reviews/index.js');
  const result = await invoke(handler);
  assert.equal(result.statusCode, 200);
  assert.ok(Array.isArray(result.body.reviews));
});

test('admin can log in and fetch current user session', async () => {
  const username = process.env.SMOKE_ADMIN_USERNAME;
  const password = process.env.SMOKE_ADMIN_PASSWORD;
  if (!username || !password) {
    assert.ok(true, 'Set SMOKE_ADMIN_USERNAME and SMOKE_ADMIN_PASSWORD to run admin smoke login');
    return;
  }
  const login = require('../api/auth/login.js');
  const me = require('../api/auth/me.js');
  const loginResult = await invoke(login, {
    method: 'POST',
    body: { username, password }
  });
  assert.equal(loginResult.statusCode, 200);
  assert.equal(loginResult.body.user.role, 'admin');
  assert.ok(loginResult.body.token);

  const meResult = await invoke(me, {
    headers: { authorization: `Bearer ${loginResult.body.token}` }
  });
  assert.equal(meResult.statusCode, 200);
  assert.equal(meResult.body.user.role, 'admin');
});

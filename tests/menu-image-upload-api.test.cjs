const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const test = require('node:test');

const { createSessionToken } = require('../lib/server/shared.js');

process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'test-session-secret-for-menu-upload';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://example.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'test-service-role-key';

function invoke(handler, { body, headers = {}, query = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = 'POST';
    req.headers = headers;
    req.query = query;
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(key, value) {
        this.headers[key.toLowerCase()] = value;
      },
      end(payload = '') {
        resolve({
          statusCode: this.statusCode,
          body: payload ? JSON.parse(String(payload)) : {}
        });
      }
    };
    Promise.resolve(handler(req, res)).catch(reject);
    process.nextTick(() => {
      req.emit('data', Buffer.from(JSON.stringify(body || {})));
      req.emit('end');
    });
  });
}

function adminHeaders() {
  const token = createSessionToken({ id: 'admin-1', email: 'a@example.com', username: 'admin', role: 'admin' });
  return { authorization: `Bearer ${token}` };
}

test('menu image upload rejects non-webp images before touching storage', async () => {
  const handler = require('../api/menu/index.js');
  const result = await invoke(handler, {
    headers: adminHeaders(),
    query: { action: 'image-upload' },
    body: {
      itemId: 'dish-1',
      fileName: 'dish.jpg',
      contentType: 'image/jpeg',
      data: Buffer.from('not-webp').toString('base64')
    }
  });

  assert.equal(result.statusCode, 400);
  assert.equal(result.body.error, 'не правильний формат фото, тільки формат webp');
});

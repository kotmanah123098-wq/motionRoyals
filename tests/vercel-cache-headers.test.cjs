const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');

function readVercelConfig() {
  return JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
}

function headerRoutes(config) {
  return config.headers || [];
}

function headerValue(route, key) {
  return (route.headers || []).find(header => header.key.toLowerCase() === key.toLowerCase())?.value;
}

test('vercel does not override query-aware API cache headers from handlers', () => {
  const config = readVercelConfig();
  const routes = headerRoutes(config);

  assert.equal(routes.some(route => /^\/api\//.test(route.source)), false);
  assert.equal(routes.some(route => route.source === '/api/(.*)'), false);

  const imageRoute = routes.find(route => route.source === '/images/(.*)');
  assert.ok(imageRoute, 'static images should have an explicit Vercel header route');
  assert.equal(
    headerValue(imageRoute, 'Cache-Control'),
    'public, max-age=31536000, immutable'
  );
});

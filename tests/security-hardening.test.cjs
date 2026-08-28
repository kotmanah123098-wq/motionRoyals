const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('production-facing files do not contain ready-to-use default admin credentials', () => {
  const files = [
    'admin.html',
    'public/admin/index.html',
    'public/js/admin-app.js',
    'public/js/admin-legacy.js',
    'DEPLOYMENT.md',
    'supabase-schema.sql',
  ];

  const forbidden = [
    /admin123/i,
    /admin@restaurant\.com/i,
    /admin\s*\/\s*admin/i,
    /default admin user/i,
  ];

  for (const file of files) {
    const source = read(file);
    for (const pattern of forbidden) {
      assert.doesNotMatch(source, pattern, `${file} must not expose default admin credentials`);
    }
  }
});

test('vercel config includes baseline production security headers', () => {
  const config = JSON.parse(read('vercel.json'));
  const globalHeaders = (config.headers || []).find(entry => entry.source === '/(.*)');
  assert.ok(globalHeaders, 'vercel.json must define global headers');

  const headerMap = new Map(globalHeaders.headers.map(header => [header.key.toLowerCase(), header.value]));
  assert.equal(headerMap.get('x-content-type-options'), 'nosniff');
  assert.equal(headerMap.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(headerMap.get('permissions-policy'), 'camera=(), microphone=(), geolocation=()');
  assert.equal(headerMap.get('x-frame-options'), 'DENY');
  assert.match(headerMap.get('strict-transport-security') || '', /max-age=31536000/);

  const csp = headerMap.get('content-security-policy-report-only') || '';
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /connect-src 'self' https:\/\/\*\.supabase\.co https:\/\/\*\.vercel\.app/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
});

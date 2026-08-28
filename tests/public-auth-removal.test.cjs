const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

const root = path.join(__dirname, '..');
const publicFiles = ['index.html', 'public/index.html'];

test('public site has no guest or admin login surface', () => {
  for (const file of publicFiles) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    const nav = html.match(/<!-- NAVBAR -->[\s\S]*?<\/nav>/)?.[0] ?? '';

    assert.ok(nav, `${file} should contain the public navbar`);
    assert.doesNotMatch(nav, /nav-login-btn|mob-auth-btn|nav-user|nav-admin-btn|mob-admin-btn/);
    assert.doesNotMatch(html, /tab-register-btn|auth-register-tab|doRegister\(/);
    assert.doesNotMatch(html, /\/api\/auth\//);
    assert.doesNotMatch(html, /id="auth-m"|id="admin-view"|function doAdminLogin\(/);
    assert.doesNotMatch(html, /admin\.html|\/admin\/|#admin|rr_session|rr_admin_session/);
  }
});

test('admin page owns the admin login and management panel', () => {
  const html = readHtmlWithScripts('admin.html');
  const deployedHtml = fs.readFileSync(path.join(root, 'public', 'admin', 'index.html'), 'utf8');

  assert.match(html, /id="auth-m"/);
  assert.match(html, /id="admin-view"/);
  assert.match(html, /function doAdminLogin\(\)/);
  assert.match(html, /function switchToAdmin\(\)/);
  assert.match(html, /\/api\/auth\/login/);
  assert.match(html, /\/api\/menu/);
  assert.match(html, /\/api\/bookings/);
  assert.match(html, /\/api\/reviews/);
  assert.match(html, /rr_admin_session/);
  assert.doesNotMatch(html, /id="nav-admin-btn"|id="mob-admin-btn"/);
  assert.equal(deployedHtml, fs.readFileSync(path.join(root, 'admin.html'), 'utf8'));
});

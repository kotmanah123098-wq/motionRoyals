const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts, root } = require('./html-with-scripts.cjs');

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

test('phase C serves minified public scripts without the redundant auth stub', () => {
  const html = read('index.html');
  const scriptSrcs = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(match => match[1]);

  assert.deepEqual(scriptSrcs, [
    '/js/public-legacy.min.js',
    '/js/public-app.min.js'
  ]);
  assert.doesNotMatch(html, /<script>\s*\/\* Supabase\/Vercel integration layer/);
  assert.match(read('public/js/public-legacy.js'), /Default menu \(restored on reset\)/);
  assert.match(read('public/js/public-app.js'), /const rrState = \{/);
  assert.match(read('public/js/public-app.js'), /function renderPublicMenu\(/);
  assert.match(read('public/js/public-app.js'), /function openMenuDetails\(/);
  assert.match(read('public/js/public-app.js'), /function openReviewDetails\(/);
  assert.ok(read('public/js/public-legacy.min.js').length < read('public/js/public-legacy.js').length);
  assert.ok(read('public/js/public-app.min.js').length < read('public/js/public-app.js').length);
  assert.doesNotMatch(html, /public-auth-stub/);
});

test('phase C separates admin legacy, app, and login boot scripts', () => {
  const html = read('admin.html');
  const scriptSrcs = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(match => match[1]);

  assert.deepEqual(scriptSrcs, [
    '/js/admin-legacy.js',
    '/js/admin-app.js',
    '/js/admin-login.js'
  ]);
  assert.doesNotMatch(html, /<script>\s*\/\* Supabase\/Vercel integration layer/);
  assert.match(read('public/js/admin-app.js'), /const RR_ADMIN_SESSION_KEY = 'rr_admin_session'/);
  assert.match(read('public/js/admin-app.js'), /async function rrLoadSession\(/);
  assert.match(read('public/js/admin-app.js'), /function rrTransformAuthModal\(/);
  assert.match(read('public/js/admin-login.js'), /function enterAdminPage\(/);
  assert.match(read('public/js/admin-login.js'), /openAuth\(\)/);
});

test('phase C preserves public and admin regression contracts after script expansion', () => {
  const publicHtml = readHtmlWithScripts('index.html');
  const adminHtml = readHtmlWithScripts('admin.html');

  assert.match(publicHtml, /scheduleMenuDataLoad\(\)/);
  assert.match(publicHtml, /await scheduleMenuDataLoad\(\);[\s\S]*revealMenuReadySite\(\);/);
  assert.match(publicHtml, /Promise\.all\(\[rrLoadReviews\(\), rrLoadSettings\(\)\]\)\.catch\(\(\) => \{\}\)/);
  assert.doesNotMatch(publicHtml, /setInterval\(rrLoadMenu/);
  assert.doesNotMatch(publicHtml, /setInterval\(rrLoadReviews/);
  assert.doesNotMatch(publicHtml, /\/api\/menu\?admin=1/);
  assert.doesNotMatch(publicHtml, /esm\.sh|rrInitRealtime/);

  assert.match(adminHtml, /await rrLoadSession\(\)/);
  assert.match(adminHtml, /if \(document\.body\.dataset\.page === 'admin'\) return;/);
  assert.match(adminHtml, /if \(rrRealtimeStarted \|\| !isAdminLoggedIn\(\)\) return;/);
  assert.doesNotMatch(adminHtml, /Promise\.all\(\[rrLoadMenu\(\),\s*rrLoadReviews\(\),\s*rrLoadSettings\(\)\]\)/);
});

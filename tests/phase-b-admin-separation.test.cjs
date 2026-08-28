const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

const root = path.join(__dirname, '..');

function readAdmin() {
  return readHtmlWithScripts('admin.html');
}

function functionBody(html, name) {
  const start = html.lastIndexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} should exist`);
  const brace = html.indexOf('{', start);
  let depth = 0;
  for (let index = brace; index < html.length; index += 1) {
    if (html[index] === '{') depth += 1;
    if (html[index] === '}') depth -= 1;
    if (depth === 0) return html.slice(brace + 1, index);
  }
  throw new Error(`Could not parse ${name}`);
}

test('admin keeps public site DOM inert before login', () => {
  const html = readAdmin();
  const templateStart = html.indexOf('<template id="admin-public-template">');
  const templateEnd = html.indexOf('</template>', templateStart);
  const authStart = html.indexOf('<div id="auth-m"');

  assert.ok(templateStart > -1, 'admin public markup should be inside an inert template');
  assert.ok(templateEnd > templateStart, 'admin public template should close');
  assert.ok(templateEnd < authStart, 'login shell should be outside the public template');
  assert.match(html.slice(templateStart, templateEnd), /id="public-view"/);
  assert.doesNotMatch(html.slice(templateEnd), /id="public-view"|id="mgrid"|id="pg-gallery"|id="bk-guest"/);
});

test('admin pre-login init does not start public or realtime work', () => {
  const html = readAdmin();
  const productionReady = html.match(/document\.addEventListener\('DOMContentLoaded', async \(\) => \{([\s\S]*?)\n\}\);/);
  assert.ok(productionReady, 'production DOMContentLoaded block should be present');

  assert.doesNotMatch(productionReady[1], /setupBookingForm\(\)/);
  assert.doesNotMatch(productionReady[1], /rrInitRealtime\(\)/);
  assert.doesNotMatch(productionReady[1], /rrLoadMenu\(\)|rrLoadReviews\(\)|rrLoadSettings\(\)/);
  assert.match(productionReady[1], /await rrLoadSession\(\)/);

  const legacyReady = html.match(/INIT — runs on page load[\s\S]*?document\.addEventListener\('DOMContentLoaded', \(\) => \{([\s\S]*?)\n\}\);/);
  assert.ok(legacyReady, 'legacy DOMContentLoaded block should remain locatable');
  assert.match(legacyReady[1], /if \(document\.body\.dataset\.page === 'admin'\) return;/);
});

test('admin realtime starts after auth and is cleaned up on logout', () => {
  const html = readAdmin();
  const switchToAdmin = functionBody(html, 'switchToAdmin');
  const signOut = functionBody(html, 'signOut');
  const rrInitRealtime = functionBody(html, 'rrInitRealtime');

  assert.match(switchToAdmin, /rrInitRealtime\(\)/);
  assert.match(signOut, /rrStopRealtime\(\)/);
  assert.match(rrInitRealtime, /if \(rrRealtimeStarted \|\| !isAdminLoggedIn\(\)\) return;/);
  assert.match(html, /function rrStopRealtime\(\)/);
});

test('admin session is scoped to the current tab and does not remove guest booking token', () => {
  const html = readAdmin();
  const rrReadAdminSession = functionBody(html, 'rrReadAdminSession');
  const rrSaveSession = functionBody(html, 'rrSaveSession');
  const rrClearSession = functionBody(html, 'rrClearSession');

  assert.match(rrReadAdminSession, /sessionStorage\.getItem\(RR_ADMIN_SESSION_KEY\)/);
  assert.doesNotMatch(rrReadAdminSession, /localStorage\.getItem\(RR_ADMIN_SESSION_KEY\)/);
  assert.match(rrSaveSession, /sessionStorage\.setItem\(RR_ADMIN_SESSION_KEY/);
  assert.doesNotMatch(rrSaveSession, /localStorage\.setItem\(RR_ADMIN_SESSION_KEY/);
  assert.match(rrClearSession, /sessionStorage\.removeItem\(RR_ADMIN_SESSION_KEY\)/);
  assert.match(rrClearSession, /localStorage\.removeItem\(RR_ADMIN_SESSION_KEY\)/);
  assert.doesNotMatch(rrClearSession, /rr_guest_booking_token/);
});

test('admin auth helper sends bearer token on bookings API requests', () => {
  const html = readAdmin();
  const rrStateBlock = html.match(/const rrState = \{([\s\S]*?)\n\};/);
  const rrAuthHeaders = functionBody(html, 'rrAuthHeaders');
  const rrApi = functionBody(html, 'rrApi');
  const rrSaveSession = functionBody(html, 'rrSaveSession');

  assert.ok(rrStateBlock, 'rrState should be defined');
  assert.match(rrStateBlock[1], /token: rrSession && rrSession\.token \? rrSession\.token : ''/);
  assert.match(rrAuthHeaders, /Authorization: `Bearer \$\{rrState\.token\}`/);
  assert.match(rrApi, /Object\.assign\(\{ 'Content-Type': 'application\/json' \}, authHeaders, init\.headers \|\| \{\}\)/);
  assert.match(html, /rrApi\('\/api\/bookings'\)/);
  assert.match(rrSaveSession, /sessionStorage\.setItem\(RR_ADMIN_SESSION_KEY, JSON\.stringify\(\{ userId: user\.id, role: user\.role, user, token: nextToken \}\)\)/);
  assert.match(rrApi, /res\.status === 401 && authHeaders\.Authorization/);
  assert.match(rrApi, /rrClearSession\(\)/);
});

test('deployed admin html stays in sync with root admin html', () => {
  const rootAdmin = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const deployedAdmin = fs.readFileSync(path.join(root, 'public', 'admin', 'index.html'), 'utf8');
  assert.equal(deployedAdmin, rootAdmin);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('public boot still waits for the complete menu before revealing the site', () => {
  const html = read('index.html');
  const app = read('public/js/public-app.js');
  assert.match(html, /<body class="menu-booting">/);
  assert.match(html, /body\.menu-booting #public-view\{display:none\}/);
  assert.match(app, /await scheduleMenuDataLoad\(\);[\s\S]*await waitForFullMenuReadyForReveal\(\);[\s\S]*revealMenuReadySite\(\);/);
});

test('booking controls and map have programmatic accessible names', () => {
  for (const file of ['index.html', 'admin.html']) {
    const html = read(file);
    for (const id of ['b-n', 'b-p', 'b-d', 'b-t', 'b-g', 'b-o', 'b-c']) {
      assert.match(html, new RegExp(`<label class="fl" for="${id}">`), `${file} should label ${id}`);
    }
    assert.match(html, /<iframe title="Мапа розташування Royals Resto"/);
  }
});

test('public fonts are non-blocking and ordinary browsers skip Telegram assets', () => {
  const html = read('index.html');
  assert.match(html, /rel="preload" as="style" href="https:\/\/fonts\.googleapis\.com/);
  assert.match(html, /rel="stylesheet" media="print" onload="this\.media='all'"/);
  assert.match(html, /loadTelegramMiniAppOnlyInsideTelegram/);
  assert.doesNotMatch(html, /<script src="https:\/\/telegram\.org/);
  assert.doesNotMatch(html, /<link rel="stylesheet" href="\/css\/telegram-mini-app\.css"/);
});

test('public production avoids Realtime dependency chains and minifies its scripts', () => {
  const html = read('index.html');
  const app = read('public/js/public-app.js');
  assert.doesNotMatch(app, /esm\.sh|rrInitRealtime|supabaseClient/);
  assert.match(html, /<script src="\/js\/public-legacy\.min\.js"><\/script>/);
  assert.match(html, /<script src="\/js\/public-app\.min\.js"><\/script>/);
  assert.doesNotMatch(html, /public-auth-stub/);
  assert.ok(read('public/js/public-legacy.min.js').length < read('public/js/public-legacy.js').length);
  assert.ok(read('public/js/public-app.min.js').length < read('public/js/public-app.js').length);
});

test('mobile LCP assets and menu data start with explicit high priority', () => {
  const html = read('index.html');
  assert.match(html, /<link rel="preload" as="image" href="\/assets\/brand\/royals-crown-premium\.png" media="\(max-width: 767px\)" fetchpriority="high">/);
  assert.match(html, /<link rel="preload" as="fetch" href="\/api\/menu" crossorigin="anonymous" fetchpriority="high">/);
  assert.match(html, /<link rel="preload" as="script" href="\/js\/public-legacy\.min\.js">/);
  assert.match(html, /<link rel="preload" as="script" href="\/js\/public-app\.min\.js">/);
  assert.match(html, /<img class="hero-crown"[^>]*loading="eager" fetchpriority="high"/);
});

test('secondary public API requests wait until the page load becomes idle', () => {
  const app = read('public/js/public-app.js');
  assert.match(app, /function scheduleSecondaryPublicDataLoad\(\)/);
  assert.match(app, /window\.addEventListener\('load', scheduleWhenIdle, \{ once: true \}\)/);
  assert.match(app, /scheduleIdleTask\(loadSecondaryData, \{ timeout: 2000 \}\)/);
  assert.match(app, /scheduleSecondaryPublicDataLoad\(\);/);
  assert.doesNotMatch(app, /revealMenuReadySite\(\);\s*Promise\.all\(\[rrLoadReviews\(\), rrLoadSettings\(\)\]\)/);
});

test('review details use valid button semantics without forced layout reads', () => {
  const app = read('public/js/public-app.js');
  assert.match(app, /<article[^>]*data-review-index="\$\{index\}"/);
  assert.match(app, /<button type="button" class="review-more" aria-haspopup="dialog" aria-controls="menu-details-modal"/);
  assert.doesNotMatch(app, /updateReviewOverflow|scrollHeight|clientHeight|role', 'button'/);
});

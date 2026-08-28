const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

test('home hero uses the new local webp background slider without the old remote hero', () => {
  const html = read('index.html');
  const appJs = read('public/js/public-app.js');
  const expected = ['meat', 'snacks', 'fish'];

  assert.match(html, /<link rel="preload" as="image" href="\/images\/backgrounds\/home-snacks-mobile\.webp" media="\(max-width: 767px\)" fetchpriority="high">/);
  assert.match(html, /<link rel="preload" as="image" href="\/images\/backgrounds\/home-meat\.webp" media="\(min-width: 768px\)" fetchpriority="high">/);
  assert.doesNotMatch(html, /home-hero\.webp|home-hero-mobile-|zpmozyuuqjyewgtszwyv\.supabase\.co\/storage\/v1\/object\/public\/menu-images\/backgrounds\/home-hero/);
  assert.doesNotMatch(html, /images\.unsplash\.com/);

  for (const key of expected) {
    assert.match(html, new RegExp(`data-hero-bg="${key}"[\\s\\S]*data-desktop-src="/images/backgrounds/home-${key}\\.webp"[\\s\\S]*data-mobile-src="/images/backgrounds/home-${key}-mobile\\.webp"`));
  }

  assert.match(html, /<button type="button" class="hero-bg-switch" aria-label="Change hero background" data-hero-bg-next>‹<\/button>/);
  assert.match(html, /\.hero-bg-slide\{[^}]*transition:opacity 1200ms ease/);
  assert.match(html, /\.hero-bg-slide\.is-active\{opacity:1\}/);
  assert.match(html, /\.hero-bg-switch\{[^}]*opacity:\.32/);
  assert.match(html, /\.hero-bg-switch:hover,\.hero-bg-switch:focus-visible\{[^}]*opacity:\.74/);
  assert.match(html, /\.hero-bg-slide\[data-hero-bg="meat"\],\.hero-bg-slide\[data-hero-bg="fish"\]\{display:none!important\}/);
  assert.match(html, /\.hero-bg-slide\[data-hero-bg="snacks"\]\{display:block!important;opacity:1!important\}/);
  assert.match(html, /\.hero-bg::after\{background:linear-gradient\(180deg,rgba\(8,2,2,\.72\) 0%,rgba\(8,2,2,\.5\) 130px,rgba\(8,2,2,\.32\) 48%,rgba\(8,2,2,\.54\) 100%\)\}/);
  assert.match(html, /\.hero-logo-focus-overlay\{background:radial-gradient\(ellipse at 50% 38%,rgba\(0,0,0,\.5\) 0%,rgba\(0,0,0,\.32\) 28%,rgba\(0,0,0,\.1\) 54%,rgba\(0,0,0,0\) 76%\)\}/);
  assert.match(html, /\.hero-bg-switch\{display:none\}/);
  assert.match(appJs, /const HERO_BACKGROUND_INTERVAL_MS = 300000;/);
  assert.match(appJs, /function initHeroBackgroundSlider\(\)/);
  assert.match(appJs, /const mobileQuery = window\.matchMedia\('\(max-width: 767px\)'\);/);
  assert.match(appJs, /const lockMobileHeroBackground = \(\) => \{/);
  assert.match(appJs, /resetHeroBackgroundTimer\(\);/);
  assert.match(appJs, /slides\.slice\(1\)\.forEach/);
});

test('home background slider assets are optimized webp files', () => {
  const names = ['home-meat', 'home-snacks', 'home-fish'];

  for (const name of names) {
    const desktop = path.join(root, 'public', 'images', 'backgrounds', `${name}.webp`);
    const mobile = path.join(root, 'public', 'images', 'backgrounds', `${name}-mobile.webp`);

    assert.ok(fs.existsSync(desktop), `${name}.webp should exist`);
    assert.ok(fs.existsSync(mobile), `${name}-mobile.webp should exist`);
    assert.ok(fs.statSync(desktop).size < 220_000, `${name}.webp should stay lightweight`);
    assert.ok(fs.statSync(mobile).size < 130_000, `${name}-mobile.webp should stay lightweight`);
  }
});

test('desktop backgrounds use light overlays while mobile menu stays gradient-only', () => {
  const html = read('index.html');

  assert.doesNotMatch(html, /\.hero-bg\{[^}]*filter:blur/);
  assert.doesNotMatch(html, /\.hero-bg\{[^}]*transform:scale/);
  assert.match(html, /\.hero-bg::after\{[^}]*linear-gradient\(90deg,rgba\(8,2,2,\.095\)[^}]*rgba\(8,2,2,\.67\)/);
  assert.match(html, /\.menu-table-bg::before\{[\s\S]*rgba\(8,2,2,\.2\) 0%[\s\S]*rgba\(18,7,2,\.08\) 42%[\s\S]*rgba\(8,2,2,\.28\) 100%/);
  assert.match(html, /\.menu-table-bg::after\{[^}]*background:rgba\(8,2,2,\.03\)/);
  assert.doesNotMatch(html, /\.menu-table-bg::after\{[^}]*backdrop-filter|\.menu-table-bg::after\{[^}]*filter:blur/);
  assert.match(html, /@media\(max-width:767px\)\{[\s\S]*\.menu-table-bg\{background-image:none!important;background:linear-gradient\(180deg,#120706 0%,#160907 52%,#110605 100%\)!important/);
  assert.match(html, /@media\(min-width:1200px\)\{[\s\S]*\.menu-table-bg\{background-size:1536px auto/);
});

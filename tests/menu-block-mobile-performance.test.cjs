const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

const root = path.join(__dirname, '..');

function readIndex() {
  return fs.readFileSync(path.join(root, 'index.html'), 'utf8');
}

function cssBlock(source, marker) {
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, `${marker} should exist`);
  const brace = source.indexOf('{', start);
  let depth = 0;
  for (let index = brace; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}') depth -= 1;
    if (depth === 0) return source.slice(brace + 1, index);
  }
  throw new Error(`Could not parse ${marker}`);
}

test('mobile menu block uses paint-safe CSS without changing desktop sticky rules', () => {
  const html = readIndex();
  const mobileCss = cssBlock(html, '@media(max-width:767px)');

  assert.match(html, /\.menu-tabs\{position:sticky;top:74px/);
  assert.match(mobileCss, /\.menu-tabs\{[^}]*backdrop-filter:none!important/);
  assert.match(mobileCss, /\.menu-tabs\{[^}]*-webkit-backdrop-filter:none!important/);
  assert.match(mobileCss, /\.menu-table-bg\{background-image:none!important;background:linear-gradient\([^}]+\)!important/);
  assert.match(mobileCss, /\.menu-table-bg::before,\.menu-table-bg::after\{display:none!important\}/);
  assert.doesNotMatch(mobileCss, /\.menu-table-bg\{[^}]*home-snacks-mobile\.webp/);
});

test('mobile menu disables menu-local reveal and animated title icons only inside menu', () => {
  const html = readIndex();
  const mobileCss = cssBlock(html, '@media(max-width:767px)');

  assert.match(mobileCss, /#menu \.rv,#menu \.rl,#menu \.rr,#menu \.menu-card-reveal\{[^}]*opacity:1!important/);
  assert.match(mobileCss, /#menu \.rv,#menu \.rl,#menu \.rr,#menu \.menu-card-reveal\{[^}]*will-change:auto!important/);
  assert.match(mobileCss, /#menu \.menu-title-icon\{[^}]*animation:none!important/);
  assert.match(mobileCss, /#menu \.menu-title-icon\{[^}]*filter:none!important/);
  assert.doesNotMatch(mobileCss, /\.rv,\s*\.rl,\s*\.rr\{[^}]*transition:none/);
});

test('mobile category and menu cards keep content but drop heavy paint effects', () => {
  const html = readHtmlWithScripts('index.html');
  const mobileCss = cssBlock(html, '@media(max-width:767px)');

  assert.match(mobileCss, /\.mobile-category-card\{[^}]*box-shadow:none/);
  assert.match(mobileCss, /\.mc\{[^}]*box-shadow:none/);
  assert.match(mobileCss, /\.mc::after\{display:none\}/);
  assert.match(mobileCss, /\.mc-iw\[data-menu-img\]::before,\.mc-iw::after\{display:none\}/);
  assert.match(mobileCss, /\.mc-dc,\.mc-ing\{display:none\}/);
  assert.match(html, /function openMenuDetails\(/);
  assert.match(html, /function openMobileMenuCategory\(/);
  assert.doesNotMatch(html, /setInterval\(rrLoadMenu|setInterval\(rrLoadSettings/);
  assert.doesNotMatch(html, /\/api\/menu\?admin=1/);
});

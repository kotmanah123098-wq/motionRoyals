const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('desktop layout uses compact section spacing without changing the mobile breakpoint', () => {
  assert.match(html, /\/\* Compact desktop rhythm:/);
  assert.match(html, /@media\(min-width:1024px\)\{[\s\S]*#menu\{padding:42px 0 38px!important\}/);
  assert.match(html, /#reviews\{padding:46px 0 40px!important\}/);
  assert.match(html, /#contact\{padding:44px 0 40px!important\}/);
  assert.match(html, /footer\{padding:32px 0 18px!important\}/);
  assert.match(html, /@media\(max-width:767px\)\{[\s\S]*\.mc-iw\{height:auto;aspect-ratio:3\/2\}/);
});

test('wide menu cards wrap into centered dense rows', () => {
  assert.match(html, /\.menu-category\{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:16px\}/);
  assert.match(html, /\.menu-category>\.mc\{flex:0 0 calc\(\(100% - 32px\)\/3\)\}/);
  assert.match(html, /@media\(min-width:1280px\)\{[\s\S]*flex-basis:calc\(\(100% - 48px\)\/4\)/);
  assert.match(html, /@media\(min-width:1600px\)\{[\s\S]*flex-basis:calc\(\(100% - 64px\)\/5\)/);
  assert.match(html, /@media\(min-width:1840px\)\{[\s\S]*flex-basis:calc\(\(100% - 60px\)\/6\)/);
});

test('review, contact, and footer headings expose stable compact-layout hooks', () => {
  assert.match(html, /class="section-heading reviews-heading"/);
  assert.match(html, /class="section-heading contact-heading"/);
  assert.match(html, /class="footer-grid"/);
  assert.match(html, /#rev-grid\{display:flex;flex-wrap:wrap;align-items:stretch;justify-content:center;gap:16px;margin-bottom:24px\}/);
  assert.match(html, /#rev-grid \.rc\{flex:1 1 calc\(\(100% - 48px\)\/4\);min-width:280px\}/);
});

test('desktop menu category tabs keep a clear resting and active contrast', () => {
  assert.match(html, /\.menu-tabs\{[\s\S]*background:rgba\(12,3,3,\.88\)[\s\S]*border:1px solid rgba\(212,175,55,\.2\)/);
  assert.match(html, /\.mt\{[\s\S]*border:1px solid rgba\(212,175,55,\.34\)[\s\S]*color:rgba\(245,225,190,\.76\)/);
  assert.match(html, /\.mt\.on\{background:linear-gradient\(180deg,rgba\(212,175,55,\.22\),rgba\(111,59,12,\.2\)\);border-color:rgba\(240,208,112,\.9\);color:#ffe7a0/);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const files = ['index.html', 'public/index.html'];
const emberAsset = path.join(root, 'public/images/backgrounds/glowing-embers-bg.webp');
const mobileEmberAsset = path.join(root, 'public/images/backgrounds/glowing-embers-bg-mobile.avif');

test('quote parallax uses optimized ember webp scene instead of photo background', () => {
  assert.ok(fs.existsSync(emberAsset), 'expected optimized ember background asset');
  assert.ok(fs.statSync(emberAsset).size < 250_000, 'ember webp should stay lightweight');
  assert.ok(fs.existsSync(mobileEmberAsset), 'expected mobile AVIF ember background asset');
  assert.ok(fs.statSync(mobileEmberAsset).size < 40_000, 'mobile ember AVIF should stay very lightweight');
  for (const file of files) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    const quoteSection = html.match(/<!-- PARALLAX QUOTE -->[\s\S]*?<!-- REVIEWS -->/)?.[0] ?? '';
    assert.match(quoteSection, /<div class="par ember-parallax">/);
    assert.match(quoteSection, /class="ember-bed"/);
    assert.match(quoteSection, /class="spark-field"/);
    assert.match(quoteSection, /class="quote-copy rv"/);
    assert.doesNotMatch(quoteSection, /photo-1529193591184-b1d58069ecdd/);
    assert.match(html, /\.ember-parallax/);
    assert.match(html, /glowing-embers-bg\.webp/);
    assert.match(html, /glowing-embers-bg-mobile\.avif/);
    assert.match(html, /home-snacks-mobile\.webp/);
  }
});

test('mobile hero uses local webp slider derivatives instead of the old desktop source', () => {
  for (const name of ['home-meat', 'home-snacks', 'home-fish']) {
    const asset = path.join(root, `public/images/backgrounds/${name}-mobile.webp`);
    assert.ok(fs.existsSync(asset), `expected mobile hero ${name} asset`);
  }

  for (const file of files) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(html, /home-meat-mobile\.webp/);
    assert.match(html, /home-snacks-mobile\.webp/);
    assert.match(html, /home-fish-mobile\.webp/);
    assert.doesNotMatch(html, /home-hero-mobile-/);
    assert.match(html, /media="\(max-width: 767px\)"/);
  }
});

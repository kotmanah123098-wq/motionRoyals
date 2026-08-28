const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

const root = path.join(__dirname, '..');
const typographyFiles = ['index.html', 'admin.html', 'public/index.html', 'public/admin/index.html'];

test('menu photos are passive card images without zoom or lightbox behavior', () => {
  const html = readHtmlWithScripts('index.html');

  assert.match(html, /\.mc-img\{[^}]*object-fit:cover/);
  assert.match(html, /\.mc-img\{[^}]*opacity:1/, 'menu photos should be visible without relying on an onload-added class');
  assert.match(html, /\.mc-img\{[^}]*scale\(1\.02\)/);
  assert.match(html, /\.mc-iw\{[^}]*background:transparent/);
  assert.match(html, /\.mc-iw\[data-menu-img\]::before,\.mc-iw::after\{display:none\}/);
  assert.match(html, /\.mc-img\{[^}]*cursor:default/);
  assert.doesNotMatch(html, /\.menu-photo-zoom/);
  assert.doesNotMatch(html, /\.mc\.img-zoomed/);
  assert.doesNotMatch(html, /\.mc-img\.zoomed/);
  assert.doesNotMatch(html, /handleMenuPhotoInteraction/);
  assert.doesNotMatch(html, /toggleMenuImageZoom/);
  assert.doesNotMatch(html, /openMenuPhotoZoom/);
  assert.doesNotMatch(html, /closeMenuPhotoZoom/);
  assert.doesNotMatch(html, /addEventListener\('click',\s*handleMenuPhotoInteraction\)/);
  assert.doesNotMatch(html, /addEventListener\('contextmenu',\s*handleMenuPhotoInteraction\)/);
  assert.doesNotMatch(html, /currentSrc\s*\|\|\s*sourceImg\.src/);
  assert.doesNotMatch(html, /data-large|data-full|data-original|data-zoom/i);
});

test('menu photos fill the image area without interactive zoom cursors or hover zoom', () => {
  const html = readHtmlWithScripts('index.html');

  assert.doesNotMatch(html, /\.mc:hover[^{}]*\.mc-img\{[^}]*scale/);
  assert.doesNotMatch(html, /\.mc:hover>\.mc-iw>\.mc-img\{[^}]*scale/);
  assert.doesNotMatch(html, /cursor:zoom-in/);
  assert.doesNotMatch(html, /cursor:zoom-out/);
});

test('menu image srcset keeps card candidates capped below full-size originals', () => {
  const html = readHtmlWithScripts('index.html');

  assert.match(html, /MENU_IMAGE_SIZES = '[^']*600px'/);
  assert.match(html, /menuResponsiveSrcset\(src\)[\s\S]*-360\.webp\$\{suffix\} 360w, \$\{base\}-640\.webp\$\{suffix\} 640w/);
  assert.doesNotMatch(html, /menuResponsiveSrcset\(src\)[\s\S]*\.webp 1200w/);
  assert.match(html, /menuPreferredImageSrc\(src\)[\s\S]*\$\{base\}-640\.webp/);
});

test('menu cards keep hover motion without a yellow hover frame and readable footer values', () => {
  const html = readHtmlWithScripts('index.html');

  assert.match(html, /\.mc:hover\{[^}]*transform:translate3d\(0,-6px,0\)/);
  assert.match(html, /\.mc\{[^}]*border:0/);
  assert.doesNotMatch(html, /\.mc::before\{/);
  assert.doesNotMatch(html, /\.mc:hover\{[^}]*border-color/);
  assert.doesNotMatch(html, /\.mc:hover::before\{[^}]*opacity:1/);
  assert.match(html, /\.mc-wt\{[^}]*color:rgba\(212,175,55,\.(?:[6-9]|\d{2})\)/);
  assert.match(html, /\.mc-pr\{[^}]*text-shadow:/);
});

test('menu subtitle is more prominent on the wood background', () => {
  const html = readHtmlWithScripts('index.html');

  assert.match(html, /#menu\s+\.menu-head\s+\.ss\{[^}]*font-size:clamp\(1\.18rem,2vw,1\.28rem\)/);
  assert.match(html, /#menu\s+\.menu-head\s+\.ss\{[^}]*color:#f3dfbf/);
  assert.match(html, /#menu\s+\.menu-head\s+\.ss\{[^}]*text-shadow:/);
});

test('hero and menu descriptive copy use the primary readable site font', () => {
  for (const file of typographyFiles) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');

    assert.match(html, /\.hero-tagline\{[^}]*font-family:var\(--guest-font\)!important[^}]*font-style:normal!important/);
    assert.match(html, /<p class="rv d3 hero-tagline">Королівство смаку — вогонь, м'ясо, традиції<\/p>/);
    assert.match(html, /#menu\s+\.menu-head\s+\.ss\{[^}]*font-family:var\(--guest-font\)!important[^}]*font-style:normal!important/);
    assert.match(html, /\.mc-dc\{[^}]*font-family:var\(--guest-font\)[^}]*font-style:normal/);
    assert.match(html, /\.mc-ing\{[^}]*font-family:var\(--guest-font\)[^}]*font-style:normal/);
    assert.doesNotMatch(html, /hero-tagline" style="font-family:'Cormorant Garamond'[^"]*font-style:italic/);
  }
});

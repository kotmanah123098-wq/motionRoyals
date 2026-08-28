const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { DEFAULT_MENU } = require('../lib/server/default-menu.js');
const { readHtmlWithScripts, root } = require('./html-with-scripts.cjs');

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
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

function cssBlock(html, selector) {
  const start = html.indexOf(selector);
  assert.notEqual(start, -1, `${selector} should exist`);
  const brace = html.indexOf('{', start);
  let depth = 0;
  for (let index = brace; index < html.length; index += 1) {
    if (html[index] === '{') depth += 1;
    if (html[index] === '}') depth -= 1;
    if (depth === 0) return html.slice(start, index + 1);
  }
  throw new Error(`Could not parse ${selector}`);
}

function readWebpSize(file) {
  const data = fs.readFileSync(file);
  assert.equal(data.toString('ascii', 0, 4), 'RIFF', `${file} should be a RIFF file`);
  assert.equal(data.toString('ascii', 8, 12), 'WEBP', `${file} should be a WebP file`);

  const chunkType = data.toString('ascii', 12, 16);
  if (chunkType === 'VP8 ') {
    assert.deepEqual([...data.subarray(23, 26)], [0x9d, 0x01, 0x2a], `${file} has an invalid VP8 header`);
    return {
      width: data.readUInt16LE(26) & 0x3fff,
      height: data.readUInt16LE(28) & 0x3fff
    };
  }

  if (chunkType === 'VP8X') {
    return {
      width: data.readUIntLE(24, 3) + 1,
      height: data.readUIntLE(27, 3) + 1
    };
  }

  if (chunkType === 'VP8L') {
    const dimensions = data.readUInt32LE(21);
    return {
      width: (dimensions & 0x3fff) + 1,
      height: ((dimensions >>> 14) & 0x3fff) + 1
    };
  }

  throw new Error(`${file} uses unsupported WebP chunk ${chunkType}`);
}

test('menu renderer marks drinks cards without changing other categories', () => {
  const html = readHtmlWithScripts('index.html');
  const renderPublicMenuCard = functionBody(html, 'renderPublicMenuCard');
  const getMenuItemImageUrl = functionBody(html, 'getMenuItemImageUrl');
  const menuPreferredImageSrc = functionBody(html, 'menuPreferredImageSrc');
  const menuResponsiveSrcset = functionBody(html, 'menuResponsiveSrcset');

  assert.match(renderPublicMenuCard, /const isDrinksCategory = it\.category === 'napoi'/);
  assert.match(renderPublicMenuCard, /isDrinksCategory \? ' menu-card--drinks' : ''/);
  assert.match(renderPublicMenuCard, /isDrinksCategory \? ' mc-iw--drinks' : ''/);
  assert.match(renderPublicMenuCard, /data-menu-category="\$\{esc\(it\.category \|\| ''\)\}"/);
  assert.match(getMenuItemImageUrl, /item\?\.category === 'napoi'/);
  assert.match(getMenuItemImageUrl, /\?v=royals-outpaint-20260717/);
  assert.match(menuPreferredImageSrc, /menuImageUrlSuffix\(src\)/);
  assert.match(menuResponsiveSrcset, /menuImageUrlSuffix\(src\)/);
});

test('QR menu uses the prepared landscape drink images in the standard card frame', () => {
  const html = read('public/menu/index.html');

  assert.match(html, /\.mc-img\{[^}]*object-fit:cover/);
  assert.doesNotMatch(html, /\.menu-card--drinks \.mc-img\{[^}]*object-fit:contain/);
  assert.doesNotMatch(html, /\.menu-card--drinks \.mc-iw\{height:214px/);
  assert.match(html, /<body class="menu-booting qr-menu-page" data-page="qr-menu">/);
  assert.match(html, /@media\(max-width:767px\)\{[\s\S]*\.mc-iw,\.mc-img\{height:clamp\(142px,36vw,154px\)\}/);
});

test('main menu no longer compensates for portrait drink assets in CSS', () => {
  const html = readHtmlWithScripts('index.html');

  assert.match(html, /\.mc-iw\{overflow:hidden;height:185px/);
  assert.match(html, /\.mc-iw,\.mc-img\{height:clamp\(142px,36vw,154px\)\}/);
  assert.doesNotMatch(html, /\.menu-card--drinks \.mc-iw\{height:/);
  assert.doesNotMatch(html, /\.menu-card--drinks \.mc-img\{[^}]*object-fit:contain/);
  assert.match(html, /\.menu-card--drinks \.mc-pr\{line-height:1\.15\}/);
});

test('drink images are prepared as landscape 3:2 WebP assets', () => {
  const menuDir = path.join(root, 'public', 'images', 'menu');

  for (const item of DEFAULT_MENU.napoi) {
    const slug = path.basename(item.img, '.webp');
    for (const suffix of ['', '-640', '-360']) {
      const file = path.join(menuDir, `${slug}${suffix}.webp`);
      const { width, height } = readWebpSize(file);
      const ratio = width / height;

      assert.ok(width > height, `${path.basename(file)} should be landscape, got ${width}x${height}`);
      assert.ok(Math.abs(ratio - 1.5) < 0.02, `${path.basename(file)} should be 3:2, got ${width}x${height}`);
    }
  }
});

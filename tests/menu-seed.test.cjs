const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { CAT_LABELS, DEFAULT_MENU, defaultMenuItems, sortMenuItems } = require('../lib/server/default-menu.js');

test('default menu keeps current categories with 10 to 12 active dishes each', () => {
  assert.deepEqual(Object.keys(CAT_LABELS), ['mangal', 'vertel', 'ryba', 'salaty', 'zakusky', 'garnyry', 'napoi']);

  for (const [category, items] of Object.entries(DEFAULT_MENU)) {
    assert.ok(items.length >= 10, `${category} should have at least 10 dishes`);
    assert.ok(items.length <= 12, `${category} should have at most 12 dishes`);
    assert.ok(items.every(item => item.active === true), `${category} should only contain active dishes`);
  }
});

test('default menu items have the expanded public contract', () => {
  const items = defaultMenuItems();
  assert.equal(items.length, 77);

  const names = new Set();
  for (const item of items) {
    assert.ok(item.name, 'name is required');
    assert.ok(!names.has(item.name), `duplicate dish name: ${item.name}`);
    names.add(item.name);
    assert.ok(item.description.length > 30, `${item.name} needs an appetizing description`);
    assert.ok(item.ingredients.length > 10, `${item.name} needs ingredients`);
    assert.match(item.weight, /\d/, `${item.name} needs weight`);
    assert.ok(item.price >= 60 && item.price <= 6500, `${item.name} price should be realistic for this menu`);
    assert.match(item.image_url, /^\/images\/menu\/[a-z0-9-]+\.(jpg|webp)$/, `${item.name} image should be local kebab-case image`);
    assert.ok(item.rating >= 4.5 && item.rating <= 4.9, `${item.name} rating should be 4.5-4.9`);
    assert.equal(typeof item.is_hit, 'boolean');
    assert.equal(typeof item.is_new, 'boolean');
    assert.equal(item.active, true);
  }
});

test('sortMenuItems follows the guide order inside categories', () => {
  const shuffled = [
    { category: 'zakusky', name: 'Пампушки з часником' },
    { category: 'zakusky', name: 'Карпатська бринза з медом' },
    { category: 'zakusky', name: 'Овочеве плато з димним хумусом' }
  ];

  assert.deepEqual(sortMenuItems(shuffled).map(item => item.name), [
    'Карпатська бринза з медом',
    'Овочеве плато з димним хумусом',
    'Пампушки з часником'
  ]);
});

test('salad menu uses optimized local webp photos', () => {
  for (const item of DEFAULT_MENU.salaty) {
    assert.match(item.img, /^\/images\/menu\/[a-z0-9-]+\.webp$/, `${item.n} should use an optimized salad WebP`);
  }
});

test('mangal menu uses optimized local webp photos', () => {
  for (const item of DEFAULT_MENU.mangal) {
    assert.match(item.img, /^\/images\/menu\/[a-z0-9-]+\.webp$/, `${item.n} should use an optimized mangal WebP`);
  }
});

test('vertel menu uses optimized local webp photos', () => {
  const menuDir = path.join(__dirname, '..', 'public', 'images', 'menu');

  for (const item of DEFAULT_MENU.vertel) {
    assert.match(item.img, /^\/images\/menu\/[a-z0-9-]+\.webp$/, `${item.n} should use an optimized vertel WebP`);
    assert.ok(fs.existsSync(path.join(menuDir, path.basename(item.img))), `${item.n} should have a local WebP file`);
  }
});

test('fish menu uses optimized local webp photos', () => {
  const menuDir = path.join(__dirname, '..', 'public', 'images', 'menu');

  for (const item of DEFAULT_MENU.ryba) {
    assert.match(item.img, /^\/images\/menu\/[a-z0-9-]+\.webp$/, `${item.n} should use an optimized fish WebP`);
    assert.ok(fs.existsSync(path.join(menuDir, path.basename(item.img))), `${item.n} should have a local WebP file`);
  }
});

test('garnish menu uses optimized local webp photos', () => {
  const menuDir = path.join(__dirname, '..', 'public', 'images', 'menu');

  for (const item of DEFAULT_MENU.garnyry) {
    assert.match(item.img, /^\/images\/menu\/[a-z0-9-]+\.webp$/, `${item.n} should use an optimized garnish WebP`);
    assert.ok(fs.existsSync(path.join(menuDir, path.basename(item.img))), `${item.n} should have a local WebP file`);
  }
});

test('drinks menu uses optimized local webp photos', () => {
  const menuDir = path.join(__dirname, '..', 'public', 'images', 'menu');

  for (const item of DEFAULT_MENU.napoi) {
    assert.match(item.img, /^\/images\/menu\/[a-z0-9-]+\.webp$/, `${item.n} should use an optimized drink WebP`);
    assert.ok(fs.existsSync(path.join(menuDir, path.basename(item.img))), `${item.n} should have a local WebP file`);
  }
});

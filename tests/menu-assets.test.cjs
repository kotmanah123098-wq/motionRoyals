const assert = require('node:assert/strict');
const test = require('node:test');

const {
  MENU_IMAGE_FORMAT_ERROR,
  buildMenuImagePath,
  decodeMenuImageBase64,
  normalizeCategoryLabels,
  normalizeCategoryVisuals,
  validateMenuImageUpload
} = require('../lib/server/menu-assets.js');

function webpBuffer() {
  return Buffer.from('524946460c0000005745425056503820', 'hex');
}

test('validateMenuImageUpload accepts only real webp files', () => {
  assert.equal(validateMenuImageUpload({
    fileName: 'dish.webp',
    contentType: 'image/webp',
    buffer: webpBuffer()
  }), null);

  assert.equal(validateMenuImageUpload({
    fileName: 'dish.jpg',
    contentType: 'image/jpeg',
    buffer: webpBuffer()
  }), MENU_IMAGE_FORMAT_ERROR);

  assert.equal(validateMenuImageUpload({
    fileName: 'dish.webp',
    contentType: 'image/webp',
    buffer: Buffer.from('not-webp')
  }), MENU_IMAGE_FORMAT_ERROR);
});

test('decodeMenuImageBase64 accepts plain base64 and data URLs', () => {
  const raw = webpBuffer();
  assert.deepEqual(decodeMenuImageBase64(raw.toString('base64')), raw);
  assert.deepEqual(decodeMenuImageBase64(`data:image/webp;base64,${raw.toString('base64')}`), raw);
});

test('buildMenuImagePath creates a unique webp path scoped to the menu item', () => {
  assert.equal(
    buildMenuImagePath('Item 42/Тест', 'Фото Страви.webp', {
      now: 1710000000000,
      randomId: () => 'abc123'
    }),
    'menu/item-42-test/1710000000000-abc123-foto-stravy.webp'
  );
});

test('normalizeCategoryLabels preserves menu order and falls back for empty labels', () => {
  assert.deepEqual(normalizeCategoryLabels({
    salaty: '  Нові салати  ',
    mangal: '',
    unknown: 'ignored'
  }), {
    salaty: 'Нові салати',
    mangal: '🔥 Мангал',
    vertel: '🐑 Вертел',
    ryba: 'Риба',
    zakusky: 'Закуски',
    garnyry: 'Гарніри',
    napoi: 'Напої'
  });
});

test('normalizeCategoryVisuals keeps editable icons and allows only supported motions', () => {
  const visuals = normalizeCategoryVisuals({
    salaty: { icon: '🌿', motion: 'bob' },
    mangal: { icon: '<🔥>', motion: 'unknown' },
    unknown: { icon: '❌', motion: 'none' }
  });

  assert.deepEqual(visuals.salaty, { icon: '🌿', motion: 'bob' });
  assert.deepEqual(visuals.mangal, { icon: '🔥', motion: 'flicker' });
  assert.deepEqual(visuals.vertel, { icon: '🐑', motion: 'bob' });
  assert.equal(Object.hasOwn(visuals, 'unknown'), false);
});

const assert = require('node:assert/strict');
const test = require('node:test');

const { normalizeFavorites } = require('../lib/server/favorites.js');

test('favorites validation deduplicates normal string item ids', () => {
  const result = normalizeFavorites(['menu-1', 'menu-1', '550e8400-e29b-41d4-a716-446655440000']);

  assert.deepEqual(result.favorites, ['menu-1', '550e8400-e29b-41d4-a716-446655440000']);
  assert.equal(result.error, undefined);
});

test('favorites validation rejects non-string values', () => {
  const result = normalizeFavorites(['menu-1', 123]);

  assert.match(result.error, /Некоректний/);
});

test('favorites validation rejects oversized arrays', () => {
  const result = normalizeFavorites(Array.from({ length: 101 }, (_, index) => `menu-${index}`));

  assert.match(result.error, /Забагато/);
});


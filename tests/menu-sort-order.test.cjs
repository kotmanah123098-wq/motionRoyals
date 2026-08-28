const assert = require('node:assert/strict');
const test = require('node:test');

const { sortMenuItems } = require('../lib/server/default-menu.js');

test('sortMenuItems prefers explicit positive sort_order within a category', () => {
  const sorted = sortMenuItems([
    { id: 'ribai', category: 'mangal', name: 'Рібай на вугіллі', sort_order: 3 },
    { id: 'shashlyk', category: 'mangal', name: 'Шашлик «Королівський»', sort_order: 1 },
    { id: 'antrekot', category: 'mangal', name: 'Антрекот на кістці', sort_order: 2 }
  ]);

  assert.deepEqual(sorted.map(item => item.name), ['Шашлик «Королівський»', 'Антрекот на кістці', 'Рібай на вугіллі']);
});

test('sortMenuItems keeps legacy fallback order when sort_order is missing or zero', () => {
  const sorted = sortMenuItems([
    { id: 'ribai', category: 'mangal', name: 'Рібай на вугіллі', sort_order: 0 },
    { id: 'shashlyk', category: 'mangal', name: 'Шашлик «Королівський»', sort_order: null },
    { id: 'antrekot', category: 'mangal', name: 'Антрекот на кістці' }
  ]);

  assert.deepEqual(sorted.map(item => item.name), ['Шашлик «Королівський»', 'Антрекот на кістці', 'Рібай на вугіллі']);
});

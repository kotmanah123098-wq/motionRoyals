const assert = require('node:assert/strict');
const test = require('node:test');

const { pickMenuPayload, writeMenuPayloadWithSchemaFallback } = require('../lib/server/menu-write.js');

test('menu writes retry without expanded columns when Supabase schema is still legacy', async () => {
  const missingColumns = ['ingredients', 'rating', 'is_hit', 'is_new', 'active'];
  const attempts = [];

  const result = await writeMenuPayloadWithSchemaFallback({
    name: 'Тестова страва',
    description: 'Опис',
    ingredients: 'сіль',
    rating: 4.7,
    is_hit: false,
    is_new: false,
    active: true
  }, async payload => {
    attempts.push(Object.keys(payload));
    const missing = missingColumns.find(column => column in payload);
    if (missing) {
      return {
        data: null,
        error: {
          code: 'PGRST204',
          message: `Could not find the '${missing}' column of 'menu_items' in the schema cache`
        }
      };
    }
    return { data: { id: 'item-1', ...payload }, error: null };
  });

  assert.equal(result.error, null);
  assert.equal(result.data.id, 'item-1');
  assert.deepEqual(result.omittedColumns, ['ingredients', 'rating', 'is_hit', 'is_new', 'active']);
  assert.equal(attempts.length, 6);
  assert.deepEqual(attempts.at(-1), ['name', 'description']);
});

test('menu update payload preserves existing image_url when image fields are omitted', () => {
  const payload = pickMenuPayload({
    name: 'Страва без зміни фото',
    description: 'Опис',
    price: 250,
    category: 'mangal'
  }, { preserveMissingImageUrl: true });

  assert.equal(Object.prototype.hasOwnProperty.call(payload, 'image_url'), false);

  const explicitClear = pickMenuPayload({
    name: 'Страва з очищеним фото',
    image_url: ''
  }, { preserveMissingImageUrl: true });

  assert.equal(explicitClear.image_url, '');
});

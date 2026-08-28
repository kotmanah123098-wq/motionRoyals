function hasOwn(body, field) {
  return Object.prototype.hasOwnProperty.call(body || {}, field);
}

function pickMenuPayload(body, options = {}) {
  const payload = {
    name: String(body.name || 'Нова страва').trim(),
    description: String(body.description || '').trim(),
    ingredients: String(body.ingredients || '').trim(),
    price: Number(body.price || 0),
    category: String(body.category || '').trim(),
    badge: String(body.badge || '').trim(),
    weight: String(body.weight || '').trim(),
    rating: Number(body.rating || 4.7),
    is_hit: Boolean(body.is_hit ?? body.isHit ?? false),
    is_new: Boolean(body.is_new ?? body.isNew ?? false),
    active: body.active !== false,
    sort_order: Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0
  };
  if (!options.preserveMissingImageUrl || hasOwn(body, 'image_url') || hasOwn(body, 'image')) {
    payload.image_url = String(body.image_url || body.image || '').trim();
  }
  return payload;
}

async function writeMenuPayloadWithSchemaFallback(payload, write) {
  let nextPayload = payload;
  const omittedColumns = [];

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const result = await write(nextPayload);
    if (!result.error) return { ...result, omittedColumns };

    const missingColumn = missingSchemaColumn(result.error);
    if (!missingColumn || !payloadHasColumn(nextPayload, missingColumn)) return { ...result, omittedColumns };

    omittedColumns.push(missingColumn);
    nextPayload = omitColumn(nextPayload, missingColumn);
  }

  return {
    data: null,
    error: new Error(`Could not write menu payload after omitting columns: ${omittedColumns.join(', ')}`),
    omittedColumns
  };
}

function missingSchemaColumn(error) {
  if (!error || error.code !== 'PGRST204') return '';
  const match = String(error.message || '').match(/'([^']+)'\s+column/i);
  return match ? match[1] : '';
}

function payloadHasColumn(payload, column) {
  if (Array.isArray(payload)) return payload.some(item => item && Object.prototype.hasOwnProperty.call(item, column));
  return payload && Object.prototype.hasOwnProperty.call(payload, column);
}

function omitColumn(payload, column) {
  if (Array.isArray(payload)) return payload.map(item => omitColumn(item, column));
  const { [column]: _omitted, ...rest } = payload;
  return rest;
}

module.exports = {
  hasOwn,
  pickMenuPayload,
  writeMenuPayloadWithSchemaFallback
};

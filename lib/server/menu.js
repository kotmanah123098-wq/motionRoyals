const {
  getSupabaseAdmin,
  handleApiError,
  handleOptions,
  normalizeMenuItem,
  readBody,
  requireAdmin,
  sendError,
  sendJson,
  setPublicCache
} = require('./shared.js');
const { sortMenuItems } = require('./default-menu.js');
const {
  MENU_STORAGE_BUCKET,
  buildMenuImagePath,
  decodeMenuImageBase64,
  ensureMenuStorageBucket,
  readCategoryLabels,
  readCategoryVisuals,
  validateMenuImageUpload,
  writeCategoryLabels,
  writeCategoryVisuals
} = require('./menu-assets.js');
const { pickMenuPayload, writeMenuPayloadWithSchemaFallback } = require('./menu-write.js');

const PUBLIC_MENU_COLUMNS = 'id,name,description,ingredients,price,image_url,category,badge,weight,rating,is_hit,is_new,active,sort_order,created_at,updated_at';
const LEGACY_PUBLIC_MENU_COLUMNS = 'id,name,description,price,image_url,category,badge,weight,created_at';
const PUBLIC_MENU_CACHE = { browserMaxAge: 60, edgeMaxAge: 60, staleWhileRevalidate: 600 };

function isMissingPublicMenuColumn(error) {
  const code = String(error && error.code || '');
  const message = String(error && error.message || '');
  return code === '42703'
    || /column menu_items\.(ingredients|rating|is_hit|is_new|active|sort_order|updated_at) does not exist/i.test(message)
    || /Could not find the '(ingredients|rating|is_hit|is_new|active|sort_order|updated_at)' column of 'menu_items'/i.test(message);
}

function isMissingActiveMenuColumn(error) {
  const code = String(error && error.code || '');
  const message = String(error && error.message || '');
  return (code === '42703' && /active/i.test(message))
    || /column menu_items\.active does not exist/i.test(message)
    || /Could not find the 'active' column of 'menu_items'/i.test(message);
}

function publicLegacyMenuQuery(supabase) {
  return supabase
    .from('menu_items')
    .select(LEGACY_PUBLIC_MENU_COLUMNS)
    .order('category', { ascending: true })
    .order('created_at', { ascending: true });
}

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;

  try {
    const supabase = getSupabaseAdmin();
    const action = String((req.query && req.query.action) || '').trim();

    if (action === 'categories') {
      if (req.method === 'GET') {
        const [categoryLabels, categoryVisuals] = await Promise.all([
          readCategoryLabels(supabase),
          readCategoryVisuals(supabase)
        ]);
        return sendJson(res, 200, { categoryLabels, categoryVisuals });
      }

      requireAdmin(req);
      if (req.method === 'PUT' || req.method === 'PATCH' || req.method === 'POST') {
        const body = await readBody(req);
        const categoryLabels = body.categoryLabels || body.labels
          ? await writeCategoryLabels(supabase, body.categoryLabels || body.labels)
          : await readCategoryLabels(supabase);
        const categoryVisuals = body.categoryVisuals || body.visuals
          ? await writeCategoryVisuals(supabase, body.categoryVisuals || body.visuals)
          : await readCategoryVisuals(supabase);
        return sendJson(res, 200, { categoryLabels, categoryVisuals });
      }

      return sendError(res, 405, 'Method not allowed');
    }

    if (action === 'image-upload') {
      requireAdmin(req);
      if (req.method !== 'POST') return sendError(res, 405, 'Method not allowed');

      const body = await readBody(req, 8_000_000);
      const itemId = String(body.itemId || body.id || '').trim();
      if (!itemId) return sendError(res, 400, 'ID страви обовʼязковий');

      const buffer = decodeMenuImageBase64(body.data || body.base64 || '');
      const formatError = validateMenuImageUpload({
        fileName: body.fileName || body.name || '',
        contentType: body.contentType || body.type || '',
        buffer
      });
      if (formatError) return sendError(res, 400, formatError);

      await ensureMenuStorageBucket(supabase);

      const storagePath = buildMenuImagePath(itemId, body.fileName || 'photo.webp');
      const { error: uploadError } = await supabase.storage.from(MENU_STORAGE_BUCKET).upload(storagePath, buffer, {
        cacheControl: '31536000',
        contentType: 'image/webp',
        upsert: false
      });
      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage.from(MENU_STORAGE_BUCKET).getPublicUrl(storagePath);
      const imageUrl = publicData && publicData.publicUrl ? publicData.publicUrl : '';
      if (!imageUrl) throw new Error('Не вдалося отримати URL фото');

      const { data, error } = await supabase
        .from('menu_items')
        .update({ image_url: imageUrl })
        .eq('id', itemId)
        .select()
        .single();
      if (error) throw error;

      return sendJson(res, 200, { item: normalizeMenuItem(data), image_url: imageUrl });
    }

    if (req.method === 'GET') {
      const isAdminRead = String((req.query && req.query.admin) || '') === '1';
      const isFreshPublicRead = !isAdminRead && String((req.query && (req.query.qr || req.query.fresh || req.query.noCache)) || '') === '1';
      if (isAdminRead) requireAdmin(req);
      if (isAdminRead || isFreshPublicRead) res.setHeader('Cache-Control', 'no-store');
      else setPublicCache(res, PUBLIC_MENU_CACHE);
      if (isFreshPublicRead) res.setHeader('Pragma', 'no-cache');

      let menuQuery = supabase
        .from('menu_items')
        .select(isAdminRead ? '*' : PUBLIC_MENU_COLUMNS);
      menuQuery = isAdminRead
        ? menuQuery.order('created_at', { ascending: true })
        : menuQuery.eq('active', true).order('category', { ascending: true }).order('sort_order', { ascending: true }).order('created_at', { ascending: true });
      let [listed, categoryLabels, categoryVisuals] = await Promise.all([
        menuQuery,
        readCategoryLabels(supabase),
        readCategoryVisuals(supabase)
      ]);

      if (!isAdminRead && listed.error && isMissingPublicMenuColumn(listed.error)) {
        let legacyQuery = publicLegacyMenuQuery(supabase);
        if (!isMissingActiveMenuColumn(listed.error)) legacyQuery = legacyQuery.eq('active', true);
        listed = await legacyQuery;
        if (listed.error && isMissingActiveMenuColumn(listed.error)) {
          listed = await publicLegacyMenuQuery(supabase);
        }
      }

      const { data, error } = listed;
      if (error) throw error;
      return sendJson(res, 200, { items: sortMenuItems(data || []).map(normalizeMenuItem), categoryLabels, categoryVisuals });
    }

    requireAdmin(req);
    res.setHeader('Cache-Control', 'no-store');
    const body = await readBody(req);

    if (req.method === 'POST') {
      const payload = pickMenuPayload(body);
      const { data, error } = await writeMenuPayloadWithSchemaFallback(payload, item =>
        supabase.from('menu_items').insert(item).select().single()
      );
      if (error) throw error;
      return sendJson(res, 201, { item: normalizeMenuItem(data) });
    }

    if (req.method === 'PATCH') {
      const id = body.id;
      if (!id) return sendError(res, 400, 'ID страви обовʼязковий');
      const payload = pickMenuPayload(body, { preserveMissingImageUrl: true });
      const { data, error } = await writeMenuPayloadWithSchemaFallback(payload, item =>
        supabase
          .from('menu_items')
          .update(item)
          .eq('id', id)
          .select()
          .single()
      );
      if (error) throw error;
      return sendJson(res, 200, { item: normalizeMenuItem(data) });
    }

    if (req.method === 'DELETE') {
      const id = body.id;
      if (!id) return sendError(res, 400, 'ID страви обовʼязковий');
      const { error } = await supabase.from('menu_items').delete().eq('id', id);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    return sendError(res, 405, 'Method not allowed');
  } catch (error) {
    handleApiError(res, error);
  }
};

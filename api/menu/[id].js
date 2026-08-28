const {
  getSupabaseAdmin,
  handleApiError,
  handleOptions,
  normalizeMenuItem,
  readBody,
  requireAdmin,
  sendError,
  sendJson
} = require('../../lib/server/shared.js');
const { pickMenuPayload, writeMenuPayloadWithSchemaFallback } = require('../../lib/server/menu-write.js');

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;

  try {
    requireAdmin(req);
    const id = req.query && req.query.id;
    if (!id) return sendError(res, 400, 'ID страви обовʼязковий');
    const supabase = getSupabaseAdmin();

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const body = await readBody(req);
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
      const { error } = await supabase.from('menu_items').delete().eq('id', id);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    return sendError(res, 405, 'Method not allowed');
  } catch (error) {
    handleApiError(res, error);
  }
};

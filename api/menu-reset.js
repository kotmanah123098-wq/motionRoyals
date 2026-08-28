const {
  getSupabaseAdmin,
  handleApiError,
  handleOptions,
  readBody,
  requireAdmin,
  sendError,
  sendJson
} = require('../lib/server/shared.js');
const { writeMenuPayloadWithSchemaFallback } = require('../lib/server/menu-write.js');

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;
  if (req.method !== 'POST') return sendError(res, 405, 'Method not allowed');

  try {
    requireAdmin(req);
    const body = await readBody(req);
    const items = Array.isArray(body.items) ? body.items : [];
    const supabase = getSupabaseAdmin();
    const { error: deleteError } = await supabase
      .from('menu_items')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (deleteError) throw deleteError;
    if (items.length) {
      const { error: insertError } = await writeMenuPayloadWithSchemaFallback(items, payload =>
        supabase.from('menu_items').insert(payload)
      );
      if (insertError) throw insertError;
    }
    sendJson(res, 200, { ok: true });
  } catch (error) {
    handleApiError(res, error);
  }
};

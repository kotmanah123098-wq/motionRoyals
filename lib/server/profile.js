const {
  getSupabaseAdmin,
  handleApiError,
  handleOptions,
  publicUser,
  readBody,
  requireSession,
  sendError,
  sendJson
} = require('./shared.js');

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;
  if (req.method !== 'PATCH' && req.method !== 'PUT') return sendError(res, 405, 'Method not allowed');

  try {
    const session = requireSession(req);
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const phone = String(body.phone || '').trim();
    if (!username) return sendError(res, 400, 'Логін не може бути порожнім');

    const supabase = getSupabaseAdmin();
    const { data: duplicate, error: dupError } = await supabase
      .from('users')
      .select('id')
      .eq('username', username)
      .neq('id', session.id)
      .maybeSingle();
    if (dupError) throw dupError;
    if (duplicate) return sendError(res, 409, 'Цей логін вже зайнятий');

    const { data, error } = await supabase
      .from('users')
      .update({ username, phone })
      .eq('id', session.id)
      .select('id,email,username,role,phone,favorites,created_at')
      .single();
    if (error) throw error;
    sendJson(res, 200, { user: publicUser(data) });
  } catch (error) {
    handleApiError(res, error);
  }
};

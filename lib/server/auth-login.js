const bcrypt = require('bcryptjs');
const {
  consumeRateLimit,
  sendRateLimitError
} = require('./rate-limit.js');
const {
  createSessionToken,
  getSupabaseAdmin,
  handleApiError,
  handleOptions,
  publicUser,
  readBody,
  sendError,
  sendJson
} = require('./shared.js');

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;
  if (req.method !== 'POST') return sendError(res, 405, 'Method not allowed');

  try {
    const { username = '', password = '' } = await readBody(req);
    const rateLimit = consumeRateLimit(req, {
      namespace: 'auth-login',
      identifier: username,
      limit: 5,
      windowMs: 15 * 60 * 1000
    });
    if (rateLimit.limited) return sendRateLimitError(res, sendError, rateLimit);

    const supabase = getSupabaseAdmin();
    const { data: user, error } = await supabase
      .from('users')
      .select('id,email,username,password,role,phone,favorites,created_at')
      .eq('username', String(username).trim())
      .maybeSingle();

    if (error) throw error;
    if (!user || !(await bcrypt.compare(String(password), user.password))) {
      return sendError(res, 401, 'Невірний логін або пароль');
    }

    sendJson(res, 200, { user: publicUser(user), token: createSessionToken(user) });
  } catch (error) {
    handleApiError(res, error);
  }
};

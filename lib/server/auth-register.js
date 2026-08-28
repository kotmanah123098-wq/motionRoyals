const crypto = require('node:crypto');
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
  sendJson,
  validateEmail
} = require('./shared.js');

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;
  if (req.method !== 'POST') return sendError(res, 405, 'Method not allowed');
  if (process.env.ENABLE_PUBLIC_REGISTRATION !== 'true') {
    return sendError(res, 403, 'Реєстрація тимчасово недоступна');
  }

  try {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const confirmPassword = String(body.confirmPassword || '');
    const rateLimit = consumeRateLimit(req, {
      namespace: 'auth-register',
      identifier: email || username,
      limit: 3,
      windowMs: 60 * 60 * 1000
    });
    if (rateLimit.limited) return sendRateLimitError(res, sendError, rateLimit);

    if (!validateEmail(email)) return sendError(res, 400, 'Введіть коректну електронну пошту');
    if (email.length > 254 || username.length > 64 || password.length > 128) {
      return sendError(res, 400, 'Перевірте довжину полів реєстрації');
    }
    if (!username || !password) return sendError(res, 400, 'Заповніть всі поля');
    if (password.length < 8 || !/\p{L}/u.test(password) || !/\d/.test(password)) {
      return sendError(res, 400, 'Пароль має містити мінімум 8 символів, літери та цифри');
    }
    if (!timingSafeStringEqual(password, confirmPassword)) return sendError(res, 400, 'Паролі не співпадають');

    const supabase = getSupabaseAdmin();
    const [{ data: emailUser }, { data: usernameUser }] = await Promise.all([
      supabase.from('users').select('id,email,username').eq('email', email).maybeSingle(),
      supabase.from('users').select('id,email,username').eq('username', username).maybeSingle()
    ]);

    if (emailUser) return sendError(res, 409, 'Ця електронна пошта вже використовується');
    if (usernameUser) return sendError(res, 409, 'Цей логін вже зайнятий');

    const hash = await bcrypt.hash(password, 12);
    const { data, error } = await supabase
      .from('users')
      .insert({ email, username, password: hash, role: 'guest' })
      .select('id,email,username,role,phone,favorites,created_at')
      .single();

    if (error) throw error;
    sendJson(res, 201, { user: publicUser(data), token: createSessionToken(data) });
  } catch (error) {
    handleApiError(res, error);
  }
};

function timingSafeStringEqual(left, right) {
  const leftBuffer = Buffer.from(String(left || ''), 'utf8');
  const rightBuffer = Buffer.from(String(right || ''), 'utf8');
  const length = Math.max(leftBuffer.length, rightBuffer.length, 1);
  const paddedLeft = Buffer.alloc(length);
  const paddedRight = Buffer.alloc(length);
  leftBuffer.copy(paddedLeft);
  rightBuffer.copy(paddedRight);
  return crypto.timingSafeEqual(paddedLeft, paddedRight) && leftBuffer.length === rightBuffer.length;
}

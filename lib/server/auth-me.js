const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { sendPasswordResetEmail } = require('./email.js');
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
  requireAdmin,
  requireSession,
  sendError,
  sendJson
} = require('./shared.js');

const RESET_TOKEN_TTL_MINUTES = 15;
const RESET_REQUEST_MESSAGE = 'Якщо акаунт існує, ми надішлемо інструкцію на email';

function normalizeUsername(value) {
  return String(value || '').trim();
}

function validateNewPassword(password) {
  if (password.length < 8) return 'Новий пароль має містити мінімум 8 символів';
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
    return 'Новий пароль має містити літери та цифри';
  }
  return '';
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

function createResetToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function baseUrlFromRequest(req) {
  const configured = String(process.env.APP_BASE_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers.host || 'localhost:3000';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

function requestIp(req) {
  return String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || '')
    .split(',')[0]
    .trim();
}

function isMissingPasswordResetTable(error) {
  const message = error && (error.message || error.details || '');
  return error && (error.code === '42P01' || /password_reset_tokens/i.test(message));
}

async function findAdminByIdentifier(supabase, identifier) {
  const value = String(identifier || '').trim();
  if (!value) return null;
  const email = value.toLowerCase();
  const [{ data: byEmail, error: emailError }, { data: byUsername, error: usernameError }] = await Promise.all([
    supabase.from('users').select('id,email,username,role').eq('email', email).maybeSingle(),
    supabase.from('users').select('id,email,username,role').eq('username', value).maybeSingle()
  ]);
  if (emailError) throw emailError;
  if (usernameError) throw usernameError;
  return [byEmail, byUsername].find(user => user && user.role === 'admin') || null;
}

async function handlePasswordResetRequest(req, res, body) {
  const identifier = String(body.identifier || '').trim();
  if (!identifier) return sendError(res, 400, 'Вкажіть email або логін адміністратора');
  const rateLimit = consumeRateLimit(req, {
    namespace: 'password-reset-request',
    identifier,
    limit: 3,
    windowMs: 60 * 60 * 1000
  });
  if (rateLimit.limited) return sendRateLimitError(res, sendError, rateLimit, RESET_REQUEST_MESSAGE);

  const supabase = getSupabaseAdmin();
  const admin = await findAdminByIdentifier(supabase, identifier);
  if (!admin) {
    return sendJson(res, 200, { message: RESET_REQUEST_MESSAGE });
  }

  const resetToken = createResetToken();
  const tokenHash = hashResetToken(resetToken);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000).toISOString();
  const resetUrl = `${baseUrlFromRequest(req)}/admin/?reset=${encodeURIComponent(resetToken)}`;
  const now = new Date().toISOString();

  const { error: insertError } = await supabase
    .from('password_reset_tokens')
    .insert({
      user_id: admin.id,
      token_hash: tokenHash,
      expires_at: expiresAt,
      ip_address: requestIp(req),
      user_agent: String(req.headers['user-agent'] || ''),
      created_at: now
    })
    .select('id')
    .single();

  if (isMissingPasswordResetTable(insertError)) {
    return sendJson(res, 200, {
      message: RESET_REQUEST_MESSAGE,
      emailConfigured: false,
      setupRequired: 'password_reset_tokens'
    });
  }
  if (insertError) throw insertError;

  const emailResult = await sendPasswordResetEmail({
    to: admin.email,
    username: admin.username,
    resetUrl
  });

  return sendJson(res, 200, {
    message: RESET_REQUEST_MESSAGE,
    emailConfigured: emailResult.configured !== false
  });
}

async function handlePasswordResetConfirm(res, body) {
  const token = String(body.token || '');
  const newPassword = String(body.newPassword || '');
  const confirmPassword = String(body.confirmPassword || '');

  if (!token || !newPassword || !confirmPassword) {
    return sendError(res, 400, 'Заповніть новий пароль і підтвердження');
  }
  if (newPassword !== confirmPassword) return sendError(res, 400, 'Паролі не співпадають');
  const passwordError = validateNewPassword(newPassword);
  if (passwordError) return sendError(res, 400, passwordError);

  const supabase = getSupabaseAdmin();
  const tokenHash = hashResetToken(token);
  const { data: resetRow, error: resetError } = await supabase
    .from('password_reset_tokens')
    .select('id,user_id,token_hash,expires_at,used_at,users(id,email,username,role,phone,favorites,created_at)')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (isMissingPasswordResetTable(resetError)) {
    return sendError(res, 503, 'Схема відновлення пароля ще не активована');
  }
  if (resetError) throw resetError;

  const admin = resetRow && resetRow.users;
  const expired = resetRow && new Date(resetRow.expires_at).getTime() <= Date.now();
  if (!resetRow || resetRow.used_at || expired || !admin || admin.role !== 'admin') {
    return sendError(res, 400, 'Посилання недійсне або прострочене');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const { data: updated, error: updateError } = await supabase
    .from('users')
    .update({ password: passwordHash })
    .eq('id', admin.id)
    .select('id,email,username,role,phone,favorites,created_at')
    .single();
  if (updateError) throw updateError;

  const { error: tokenUpdateError } = await supabase
    .from('password_reset_tokens')
    .update({ used_at: new Date().toISOString() })
    .eq('id', resetRow.id)
    .select('id')
    .single();
  if (tokenUpdateError) throw tokenUpdateError;

  return sendJson(res, 200, {
    user: publicUser(updated),
    token: createSessionToken(updated)
  });
}

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;

  try {
    if (req.method === 'GET') {
      const session = requireSession(req);
      const { data, error } = await getSupabaseAdmin()
        .from('users')
        .select('id,email,username,role,phone,favorites,created_at')
        .eq('id', session.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return sendError(res, 401, 'Сесію не знайдено');
      return sendJson(res, 200, { user: publicUser(data) });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      if (body.action === 'request-password-reset') {
        return handlePasswordResetRequest(req, res, body);
      }
      if (body.action === 'reset-password') {
        return handlePasswordResetConfirm(res, body);
      }
      return sendError(res, 400, 'Невідома дія авторизації');
    }

    if (req.method !== 'PATCH' && req.method !== 'PUT') {
      return sendError(res, 405, 'Method not allowed');
    }

    const session = requireAdmin(req);
    const body = await readBody(req);
    const username = normalizeUsername(body.username);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    const confirmPassword = String(body.confirmPassword || '');

    if (!username) return sendError(res, 400, 'Вкажіть логін адміністратора');
    if (username.length < 3) return sendError(res, 400, 'Логін має містити мінімум 3 символи');
    if (!currentPassword || !newPassword || !confirmPassword) {
      return sendError(res, 400, 'Заповніть поточний пароль, новий пароль і підтвердження');
    }
    if (newPassword !== confirmPassword) return sendError(res, 400, 'Паролі не співпадають');
    const passwordError = validateNewPassword(newPassword);
    if (passwordError) return sendError(res, 400, passwordError);

    const supabase = getSupabaseAdmin();
    const { data: admin, error: adminError } = await supabase
      .from('users')
      .select('id,email,username,password,role,phone,favorites,created_at')
      .eq('id', session.id)
      .maybeSingle();
    if (adminError) throw adminError;
    if (!admin || admin.role !== 'admin') return sendError(res, 401, 'Сесію адміністратора не знайдено');

    const currentPasswordMatches = await bcrypt.compare(currentPassword, admin.password || '');
    if (!currentPasswordMatches) return sendError(res, 401, 'Поточний пароль введено невірно');

    if (username !== admin.username) {
      const { data: existingUser, error: existingError } = await supabase
        .from('users')
        .select('id')
        .eq('username', username)
        .neq('id', admin.id)
        .maybeSingle();
      if (existingError) throw existingError;
      if (existingUser) return sendError(res, 409, 'Цей логін вже зайнятий');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const { data: updated, error: updateError } = await supabase
      .from('users')
      .update({ username, password: passwordHash })
      .eq('id', admin.id)
      .select('id,email,username,role,phone,favorites,created_at')
      .single();
    if (updateError) throw updateError;

    return sendJson(res, 200, {
      user: publicUser(updated),
      token: createSessionToken(updated)
    });
  } catch (error) {
    handleApiError(res, error);
  }
};

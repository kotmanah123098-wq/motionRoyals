const crypto = require('crypto');

const TELEGRAM_INIT_DATA_MAX_AGE_SECONDS = 60 * 60;
const TELEGRAM_INIT_DATA_FUTURE_SKEW_SECONDS = 60;
const TELEGRAM_INIT_DATA_MAX_BYTES = 8192;
const TELEGRAM_MESSAGE_TIMEOUT_MS = 5000;

function validateTelegramInitData(rawInitData, options = {}) {
  const botToken = options.botToken === undefined
    ? process.env.TELEGRAM_BOT_TOKEN
    : options.botToken;
  const raw = typeof rawInitData === 'string' ? rawInitData : '';
  if (!botToken || !raw || Buffer.byteLength(raw, 'utf8') > TELEGRAM_INIT_DATA_MAX_BYTES) {
    return null;
  }

  let params;
  try {
    params = new URLSearchParams(raw);
  } catch {
    return null;
  }

  const entries = [...params.entries()];
  if (!entries.length || params.getAll('hash').length !== 1) return null;

  const keys = entries.map(([key]) => key);
  if (new Set(keys).size !== keys.length) return null;

  const receivedHash = params.get('hash');
  if (!/^[a-f0-9]{64}$/i.test(receivedHash || '')) return null;

  const dataCheckString = entries
    .filter(([key]) => key !== 'hash')
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join('\n');

  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(String(botToken))
    .digest();
  const expectedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest();
  const receivedHashBuffer = Buffer.from(receivedHash, 'hex');

  if (
    receivedHashBuffer.length !== expectedHash.length
    || !crypto.timingSafeEqual(receivedHashBuffer, expectedHash)
  ) {
    return null;
  }

  const authDateText = params.get('auth_date');
  if (!/^\d{1,12}$/.test(authDateText || '')) return null;

  const authDate = Number(authDateText);
  const nowSeconds = options.nowSeconds === undefined
    ? Math.floor(Date.now() / 1000)
    : Number(options.nowSeconds);
  const maxAgeSeconds = options.maxAgeSeconds === undefined
    ? TELEGRAM_INIT_DATA_MAX_AGE_SECONDS
    : Number(options.maxAgeSeconds);
  if (
    !Number.isSafeInteger(authDate)
    || !Number.isFinite(nowSeconds)
    || !Number.isFinite(maxAgeSeconds)
    || authDate > nowSeconds + TELEGRAM_INIT_DATA_FUTURE_SKEW_SECONDS
    || nowSeconds - authDate > maxAgeSeconds
  ) {
    return null;
  }

  let user;
  try {
    user = JSON.parse(params.get('user') || '');
  } catch {
    return null;
  }

  if (!user || !Number.isSafeInteger(user.id) || user.id <= 0) return null;

  const username = typeof user.username === 'string'
    && /^[A-Za-z0-9_]{1,32}$/.test(user.username)
    ? user.username
    : null;

  return {
    userId: user.id,
    username
  };
}

function singleLine(value, maxLength = 160) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function buildTelegramBookingMessage(booking) {
  return [
    'Royals Resto',
    'Ваше бронювання прийнято.',
    '',
    `Номер заявки: ${singleLine(booking.booking_code, 64)}`,
    `Ім’я: ${singleLine(booking.guest_name)}`,
    `Телефон: ${singleLine(booking.guest_phone, 32)}`,
    `Дата: ${singleLine(booking.date, 32)}`,
    `Час: ${singleLine(booking.time, 16)}`,
    `Кількість гостей: ${singleLine(booking.guests_count, 8)}`,
    '',
    'Статус: очікує підтвердження рестораном.'
  ].join('\n');
}

async function sendTelegramBookingConfirmation({
  telegramUserId,
  booking,
  botToken = process.env.TELEGRAM_BOT_TOKEN,
  fetchImpl = globalThis.fetch
}) {
  if (
    !botToken
    || !Number.isSafeInteger(telegramUserId)
    || telegramUserId <= 0
    || !booking
    || typeof fetchImpl !== 'function'
  ) {
    return false;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TELEGRAM_MESSAGE_TIMEOUT_MS);

  try {
    const response = await fetchImpl(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: telegramUserId,
          text: buildTelegramBookingMessage(booking)
        }),
        signal: controller.signal
      }
    );
    return Boolean(response && response.ok);
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  TELEGRAM_INIT_DATA_MAX_AGE_SECONDS,
  buildTelegramBookingMessage,
  sendTelegramBookingConfirmation,
  validateTelegramInitData
};

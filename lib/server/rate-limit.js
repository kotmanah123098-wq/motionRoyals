const DEFAULT_MESSAGE = 'Забагато спроб. Спробуйте пізніше.';

const buckets = new Map();

function clientIp(req) {
  const headers = req && req.headers ? req.headers : {};
  const forwarded = String(headers['x-forwarded-for'] || '').split(',')[0].trim();
  return String(headers['cf-connecting-ip'] || headers['x-real-ip'] || forwarded || 'unknown')
    .trim()
    .toLowerCase() || 'unknown';
}

function normalizeRateLimitIdentifier(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .slice(0, 160) || 'anonymous';
}

function consumeRateLimit(req, options) {
  const namespace = normalizeRateLimitIdentifier(options.namespace);
  const identifier = normalizeRateLimitIdentifier(options.identifier);
  const limit = Math.max(1, Number(options.limit || 1));
  const windowMs = Math.max(1000, Number(options.windowMs || 60_000));
  const now = Date.now();
  const key = `${namespace}:${clientIp(req)}:${identifier}`;
  const current = buckets.get(key);

  if (!current || current.expiresAt <= now) {
    buckets.set(key, { count: 1, expiresAt: now + windowMs });
    return { limited: false, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (current.count >= limit) {
    return {
      limited: true,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((current.expiresAt - now) / 1000))
    };
  }

  current.count += 1;
  return {
    limited: false,
    remaining: Math.max(0, limit - current.count),
    retryAfterSeconds: 0
  };
}

function sendRateLimitError(res, sendError, result, message = DEFAULT_MESSAGE) {
  if (res && typeof res.setHeader === 'function') {
    res.setHeader('Retry-After', String(result && result.retryAfterSeconds ? result.retryAfterSeconds : 60));
  }
  return sendError(res, 429, message);
}

function resetRateLimitForTests() {
  buckets.clear();
}

module.exports = {
  consumeRateLimit,
  normalizeRateLimitIdentifier,
  resetRateLimitForTests,
  sendRateLimitError
};

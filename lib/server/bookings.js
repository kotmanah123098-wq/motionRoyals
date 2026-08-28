const {
  getSupabaseAdmin,
  handleApiError,
  handleOptions,
  readBody,
  requireAdmin,
  requireSession,
  sendError,
  sendJson,
  validateEmail
} = require('./shared.js');
const { sendBookingCopyEmail } = require('./email.js');
const {
  consumeRateLimit,
  sendRateLimitError
} = require('./rate-limit.js');
const {
  defaultSettings,
  isWithinWorkingHours,
  readRestaurantSettings
} = require('./settings.js');
const {
  sendTelegramBookingConfirmation,
  validateTelegramInitData
} = require('./telegram-bookings.js');
const crypto = require('crypto');

const LEGACY_BOOKING_PREFIX = '__RR_BOOKING__';
const CONFIRMED_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const GUEST_PANEL_RETENTION_MS = 12 * 60 * 60 * 1000;
const BOOKING_CREATE_COOLDOWN_MS = 2 * 60 * 1000;
const BOOKING_DUPLICATE_WINDOW_MINUTES = 15;
const MAX_ACTIVE_FUTURE_BOOKINGS_PER_PHONE = 2;
const MAX_ACTIVE_FUTURE_BOOKINGS_PER_SIMILAR_PHONE_NAME = 2;
const OCCASIONS = new Set(['dinner', 'romantic', 'birthday', 'corporate', 'banquet', 'family', 'other']);
const FAKE_BOOKING_NAMES = new Set(['TEST', 'QWERTY', 'ADMIN', 'USER', 'GUEST', 'NAME', 'UNKNOWN']);
const BOOKING_IP_ATTEMPT_LIMIT = 4;
const BOOKING_IP_ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const BOOKING_IP_BLOCK_MS = 30 * 60 * 1000;
const MAX_GUEST_SERVICE_NOTE_LENGTH = 2000;

const bookingCreateIpBlocks = new Map();
const bookingCreateIpCooldowns = new Map();

function isMissingConfirmedAtColumn(error) {
  const message = String((error && error.message) || '');
  return /column bookings\.confirmed_at does not exist/i.test(message)
    || /Could not find the 'confirmed_at' column of 'bookings'/i.test(message);
}

function isMissingGuestBookingColumn(error) {
  const message = String((error && error.message) || '');
  return /column bookings\.(booking_code|guest_token|occasion|admin_notes|pending_changes|changes_requested_at|updated_at|last_email_sent_at|telegram_user_id|telegram_username) does not exist/i.test(message)
    || /Could not find the '(booking_code|guest_token|occasion|admin_notes|pending_changes|changes_requested_at|updated_at|last_email_sent_at|telegram_user_id|telegram_username)' column of 'bookings'/i.test(message);
}

function isMissingGuestServiceNotesTable(error) {
  const message = String((error && error.message) || '');
  const details = String((error && error.details) || '');
  const assertionActual = String((error && error.actual) || '');
  return error && (
    error.code === '42P01'
    || /relation ["']?(public\.)?guest_service_notes["']? does not exist/i.test(message)
    || /relation ["']?(public\.)?guest_service_notes["']? does not exist/i.test(details)
    || /Could not find the table ['"]guest_service_notes['"] in the schema cache/i.test(message)
    || /Could not find the table ['"]guest_service_notes['"] in the schema cache/i.test(details)
    || /unexpected table guest_service_notes/i.test(message)
    || (error.name === 'AssertionError' && assertionActual === 'guest_service_notes')
  );
}

function encodeLegacyBookingComment({ comment, confirmed_at, occasion, admin_notes }) {
  const payload = {
    comment: comment || '',
    confirmed_at: confirmed_at || null
  };
  if (occasion) payload.occasion = normalizeOccasion(occasion);
  if (admin_notes) payload.admin_notes = String(admin_notes);
  return LEGACY_BOOKING_PREFIX + JSON.stringify(payload);
}

function normalizeBooking(row) {
  if (!row) return row;
  const normalized = Object.assign({}, row, {
    booking_code: row.booking_code || null,
    guest_token: row.guest_token || null,
    occasion: normalizeOccasion(row.occasion),
    admin_notes: row.admin_notes || '',
    pending_changes: normalizePendingChanges(row.pending_changes),
    changes_requested_at: row.changes_requested_at || null,
    last_email_sent_at: row.last_email_sent_at || null,
    updated_at: row.updated_at || null
  });
  if (typeof row.comment === 'string' && row.comment.startsWith(LEGACY_BOOKING_PREFIX)) {
    try {
      const parsed = JSON.parse(row.comment.slice(LEGACY_BOOKING_PREFIX.length));
      return Object.assign({}, normalized, {
        comment: String(parsed.comment || ''),
        confirmed_at: parsed.confirmed_at || row.confirmed_at || null,
        occasion: normalizeOccasion(parsed.occasion || normalized.occasion),
        admin_notes: String(parsed.admin_notes || normalized.admin_notes || '')
      });
    } catch {
      return Object.assign({ confirmed_at: null }, normalized);
    }
  }
  return Object.assign({ confirmed_at: row.confirmed_at || null }, normalized);
}

function normalizeBookings(rows) {
  return (rows || []).map(normalizeBooking);
}

function normalizeGuestServiceNote(row) {
  if (!row) return row;
  return {
    id: row.id,
    normalized_phone: String(row.normalized_phone || ''),
    note: String(row.note || ''),
    created_at: row.created_at || null,
    created_by: row.created_by || null,
    created_by_label: String(row.created_by_label || '')
  };
}

function normalizeGuestServiceNotes(rows) {
  return (rows || []).map(normalizeGuestServiceNote);
}

function normalizeGuestBooking(row) {
  const booking = normalizeBooking(row);
  if (!booking) return booking;
  const guestBooking = Object.assign({}, booking);
  delete guestBooking.admin_notes;
  delete guestBooking.telegram_user_id;
  delete guestBooking.telegram_username;
  return guestBooking;
}

function guestBookingAccess(booking, settings = defaultSettings(), now = Date.now()) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const serverNowMs = Number.isFinite(nowMs) ? nowMs : Date.now();
  const bookingMs = booking && booking.date && booking.time
    ? bookingDateTime(booking.date, booking.time).getTime()
    : NaN;
  const hasBookingTime = Number.isFinite(bookingMs);
  const lockHours = Number(settings.bookingRules && settings.bookingRules.editLockHours);
  const editLockMs = (Number.isFinite(lockHours) ? lockHours : 2) * 60 * 60 * 1000;
  const guestPanelVisible = !hasBookingTime || serverNowMs < bookingMs + GUEST_PANEL_RETENTION_MS;
  const beforeEditLock = hasBookingTime && serverNowMs < bookingMs - editLockMs;
  const canRequestChanges = Number(settings.bookingRules && settings.bookingRules.changeRequestLimit) > 0;
  const hasPendingChanges = Boolean(booking && (booking.changes_requested_at || booking.pending_changes || booking.status === 'changes_pending'));
  const activeBooking = guestPanelVisible && (!booking || booking.status !== 'deleted');

  return {
    serverNow: new Date(serverNowMs).toISOString(),
    bookingTime: hasBookingTime ? new Date(bookingMs).toISOString() : null,
    guestPanelVisible,
    canEditReservation: activeBooking && beforeEditLock && canRequestChanges && !hasPendingChanges,
    canSendEmailCopy: activeBooking && beforeEditLock,
    canLeaveReview: activeBooking,
    canCopyRequestNumber: activeBooking
  };
}

function guestBookingResponse(booking, settings = defaultSettings(), now = Date.now()) {
  const access = guestBookingAccess(booking, settings, now);
  return Object.assign({}, access, {
    booking: access.guestPanelVisible
      ? Object.assign(normalizeGuestBooking(booking), access)
      : null
  });
}

function isBeforeGuestEditLock(booking, settings = defaultSettings(), now = Date.now()) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const serverNowMs = Number.isFinite(nowMs) ? nowMs : Date.now();
  const bookingMs = booking && booking.date && booking.time
    ? bookingDateTime(booking.date, booking.time).getTime()
    : NaN;
  if (!Number.isFinite(bookingMs)) return false;
  const lockHours = Number(settings.bookingRules && settings.bookingRules.editLockHours);
  const editLockMs = (Number.isFinite(lockHours) ? lockHours : 2) * 60 * 60 * 1000;
  return serverNowMs < bookingMs - editLockMs;
}

function isExpiredConfirmed(booking, now = Date.now()) {
  if ((booking.status || 'pending') !== 'confirmed') return false;
  if (!booking.confirmed_at) return false;
  const confirmedAt = new Date(booking.confirmed_at).getTime();
  return Number.isFinite(confirmedAt) && now - confirmedAt >= CONFIRMED_RETENTION_MS;
}

async function deleteBookingById(supabase, id) {
  return supabase.from('bookings').delete().eq('id', id);
}

async function cleanupExpiredConfirmedBookings(supabase) {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;

  const bookings = normalizeBookings(data);
  const expired = bookings.filter(booking => isExpiredConfirmed(booking));
  for (const booking of expired) {
    const deleted = await deleteBookingById(supabase, booking.id);
    if (deleted.error) throw deleted.error;
  }
  return bookings.filter(booking => !expired.some(item => item.id === booking.id));
}

async function fetchBookingById(supabase, id) {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return normalizeBooking(data);
}

async function fetchBookingByGuestToken(supabase, token) {
  if (!token) {
    const err = new Error('Гостьовий доступ не знайдено');
    err.statusCode = 401;
    throw err;
  }
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('guest_token', token)
    .single();
  if (error) throw error;
  return normalizeBooking(data);
}

async function fetchBookingsByPhone(supabase, phone) {
  if (!phone) return [];
  return fetchBookingsByField(supabase, 'guest_phone', phone);
}

async function fetchBookingsByName(supabase, name) {
  if (!name) return [];
  return fetchBookingsByField(supabase, 'guest_name', name);
}

async function fetchBookingsByField(supabase, field, value) {
  const bookingsTable = supabase.from('bookings');
  if (!bookingsTable || typeof bookingsTable.select !== 'function') return [];

  let query = bookingsTable.select('*');
  if (query && typeof query.eq === 'function') query = query.eq(field, value);
  if (query && typeof query.order === 'function') query = query.order('created_at', { ascending: false });
  const result = await Promise.resolve(query);
  if (result && result.error) throw result.error;
  return normalizeBookings(result && result.data ? result.data : []);
}

async function fetchGuestServiceNotesByPhone(supabase, phone) {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    return {
      normalized_phone: '',
      notes: []
    };
  }

  let notesTable;
  try {
    notesTable = supabase.from('guest_service_notes');
  } catch (error) {
    if (isMissingGuestServiceNotesTable(error)) {
      return {
        normalized_phone: normalizedPhone,
        notes: []
      };
    }
    throw error;
  }
  if (!notesTable || typeof notesTable.select !== 'function') {
    return {
      normalized_phone: normalizedPhone,
      notes: []
    };
  }

  let query = notesTable.select('*');
  if (query && typeof query.eq === 'function') query = query.eq('normalized_phone', normalizedPhone);
  if (query && typeof query.order === 'function') query = query.order('created_at', { ascending: false });
  const result = await Promise.resolve(query);
  if (result && result.error) {
    if (isMissingGuestServiceNotesTable(result.error)) {
      return {
        normalized_phone: normalizedPhone,
        notes: []
      };
    }
    throw result.error;
  }

  return {
    normalized_phone: normalizedPhone,
    notes: normalizeGuestServiceNotes(result && result.data ? result.data : [])
  };
}

async function createGuestServiceNote(supabase, phone, note, adminSession) {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    const err = new Error('Невірно вказаний номер телефону');
    err.statusCode = 400;
    throw err;
  }

  const text = String(note || '').trim();
  if (!text) {
    const err = new Error('Введіть текст службової нотатки');
    err.statusCode = 400;
    throw err;
  }
  if (text.length > MAX_GUEST_SERVICE_NOTE_LENGTH) {
    const err = new Error(`Службова нотатка має містити не більше ${MAX_GUEST_SERVICE_NOTE_LENGTH} символів`);
    err.statusCode = 400;
    throw err;
  }

  const createdByLabel = String(adminSession.username || adminSession.email || 'admin').trim() || 'admin';
  const inserted = await supabase
    .from('guest_service_notes')
    .insert({
      normalized_phone: normalizedPhone,
      note: text,
      created_by: adminSession.id || null,
      created_by_label: createdByLabel
    })
    .select('*')
    .single();

  if (inserted.error) {
    if (isMissingGuestServiceNotesTable(inserted.error)) {
      const err = new Error('Схема службових нотаток гостей ще не активована');
      err.statusCode = 503;
      throw err;
    }
    throw inserted.error;
  }

  return fetchGuestServiceNotesByPhone(supabase, normalizedPhone);
}

async function attachGuestServiceNoteSummary(supabase, bookings) {
  const normalizedBookings = normalizeBookings(bookings);
  const cache = new Map();

  return Promise.all(normalizedBookings.map(async booking => {
    const normalizedPhone = normalizePhone(booking.guest_phone);
    if (!normalizedPhone) {
      return Object.assign({}, booking, {
        normalized_phone: null,
        guest_service_notes_count: 0,
        has_guest_service_notes: false
      });
    }

    if (!cache.has(normalizedPhone)) {
      cache.set(normalizedPhone, fetchGuestServiceNotesByPhone(supabase, normalizedPhone));
    }
    const notesPayload = await cache.get(normalizedPhone);
    const count = Array.isArray(notesPayload.notes) ? notesPayload.notes.length : 0;

    return Object.assign({}, booking, {
      normalized_phone: normalizedPhone,
      guest_service_notes_count: count,
      has_guest_service_notes: count > 0
    });
  }));
}

async function attachGuestServiceNoteSummaryToBooking(supabase, booking) {
  const [hydrated] = await attachGuestServiceNoteSummary(supabase, [booking]);
  return hydrated || normalizeBooking(booking);
}

async function confirmBooking(supabase, id, confirmedAt) {
  const payload = {
    status: 'confirmed',
    confirmed_at: confirmedAt
  };
  const updated = await supabase
    .from('bookings')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (!updated.error || !isMissingConfirmedAtColumn(updated.error)) {
    return updated;
  }

  const current = await fetchBookingById(supabase, id);
  const legacy = await supabase
    .from('bookings')
    .update({
      status: 'confirmed',
      comment: encodeLegacyBookingComment({
        comment: current.comment || '',
        confirmed_at: confirmedAt,
        occasion: current.occasion,
        admin_notes: current.admin_notes
      })
    })
    .eq('id', id)
    .select()
    .single();
  return {
    data: normalizeBooking(legacy.data),
    error: legacy.error
  };
}

async function approvePendingChanges(supabase, id) {
  const booking = await fetchBookingById(supabase, id);
  const changes = normalizePendingChanges(booking.pending_changes);
  if (!changes) {
    const err = new Error('У заявки немає змін для підтвердження');
    err.statusCode = 400;
    throw err;
  }
  const payload = Object.assign({}, changes, {
    status: 'confirmed',
    pending_changes: null,
    changes_requested_at: booking.changes_requested_at || new Date().toISOString(),
    updated_at: new Date().toISOString()
  });
  return updateBookingById(supabase, id, payload);
}

function isRecentlyEmailed(booking, now = Date.now()) {
  if (!booking || !booking.last_email_sent_at) return false;
  const sentAt = new Date(booking.last_email_sent_at).getTime();
  return Number.isFinite(sentAt) && now - sentAt < 60 * 1000;
}

async function sendGuestBookingEmailCopy(supabase, req, body) {
  const email = String(body.email || '').trim().toLowerCase();
  if (!validateEmail(email)) {
    return { status: 400, payload: { error: 'Введіть коректний email' } };
  }

  const booking = await fetchBookingByGuestToken(supabase, guestToken(req));
  const settings = await readRestaurantSettings(supabase);
  const access = guestBookingAccess(booking, settings);
  if (!access.canSendEmailCopy) {
    return { status: 409, payload: { error: `Надсилання копії закрито менш ніж за ${settings.bookingRules.editLockHours} години до бронювання` } };
  }

  if (!Object.hasOwn(booking, 'last_email_sent_at')) {
    return {
      status: 200,
      payload: {
        ok: true,
        emailConfigured: false,
        setupRequired: 'last_email_sent_at',
        message: 'Email-відправку буде активовано після оновлення схеми бронювань'
      }
    };
  }

  if (isRecentlyEmailed(booking)) {
    return { status: 429, payload: { error: 'Надіслати копію можна не частіше одного разу на хвилину' } };
  }

  const emailResult = await sendBookingCopyEmail({
    to: email,
    booking,
    restaurant: defaultSettings().restaurant
  });

  if (emailResult.configured === false) {
    return {
      status: 200,
      payload: {
        ok: true,
        emailConfigured: false,
        message: 'Email-відправку буде активовано після підключення поштового сервісу'
      }
    };
  }

  const updated = await updateBookingById(supabase, booking.id, { last_email_sent_at: new Date().toISOString() });
  if (updated.error && !isMissingGuestBookingColumn(updated.error)) throw updated.error;

  return {
    status: 200,
    payload: {
      ok: true,
      emailConfigured: true,
      message: 'Копію бронювання надіслано на email'
    }
  };
}

async function updateBookingById(supabase, id, payload) {
  const updated = await supabase
    .from('bookings')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (!updated.error || !isMissingGuestBookingColumn(updated.error)) return updated;

  const missing = missingGuestBookingColumns(updated.error);
  if (!missing.size || missing.has('booking_code') || missing.has('guest_token')) return updated;

  const retryPayload = await bookingPayloadWithoutMissingColumns(supabase, id, payload, missing);
  return supabase
    .from('bookings')
    .update(retryPayload)
    .eq('id', id)
    .select()
    .single();
}

async function insertBooking(supabase, payload) {
  const inserted = await supabase.from('bookings').insert(payload).select().single();
  if (!inserted.error || !isMissingGuestBookingColumn(inserted.error)) return inserted;

  const missing = missingGuestBookingColumns(inserted.error);
  if (missing.size && !missing.has('booking_code') && !missing.has('guest_token')) {
    const retryPayload = await bookingPayloadWithoutMissingColumns(null, null, payload, missing);
    const retry = await supabase.from('bookings').insert(retryPayload).select().single();
    return {
      data: normalizeBooking(retry.data),
      error: retry.error,
      legacySchema: false
    };
  }

  const legacyPayload = Object.assign({}, payload);
  legacyPayload.comment = encodeLegacyBookingComment({
    comment: payload.comment || '',
    confirmed_at: payload.confirmed_at,
    occasion: payload.occasion,
    admin_notes: payload.admin_notes
  });
  delete legacyPayload.booking_code;
  delete legacyPayload.guest_token;
  delete legacyPayload.occasion;
  delete legacyPayload.admin_notes;
  delete legacyPayload.pending_changes;
  delete legacyPayload.changes_requested_at;
  delete legacyPayload.updated_at;
  delete legacyPayload.telegram_user_id;
  delete legacyPayload.telegram_username;
  const legacy = await supabase.from('bookings').insert(legacyPayload).select().single();
  return {
    data: normalizeBooking(legacy.data),
    error: legacy.error,
    legacySchema: true
  };
}

function normalizeGuestName(value) {
  const normalized = String(value || '')
    .replace(/[’`]/g, '\'')
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return '';
  return normalized
    .split(' ')
    .map(part => part
      .split('-')
      .map(chunk => chunk
        .split('\'')
        .map(fragment => titleCaseNameFragment(fragment))
        .join('\''))
      .join('-'))
    .join(' ');
}

function titleCaseNameFragment(value) {
  const fragment = String(value || '').trim();
  if (!fragment) return '';
  const lower = fragment.toLocaleLowerCase('uk-UA');
  return lower.charAt(0).toLocaleUpperCase('uk-UA') + lower.slice(1);
}

function isFakeGuestName(value) {
  const normalized = normalizeGuestName(value);
  const stripped = normalized.replace(/[\s'-]/g, '');
  const upper = stripped.toLocaleUpperCase('uk-UA');
  if (stripped.length < 2) return true;
  if (/[0-9]/.test(normalized)) return true;
  if (/[^\p{L}\s'-]/u.test(normalized)) return true;
  if (FAKE_BOOKING_NAMES.has(upper)) return true;
  if (/^(\p{L})\1{2,}$/u.test(stripped)) return true;
  if (upper.length >= 5 && uniqueCharacterCount(upper) <= 2) return true;
  if (isRepeatedChunkValue(upper, 2, 3)) return true;
  return false;
}

function uniqueCharacterCount(value) {
  return new Set(String(value || '').split('')).size;
}

function isRepeatedChunkValue(value, minChunk, maxChunk) {
  const source = String(value || '');
  for (let size = minChunk; size <= maxChunk; size += 1) {
    if (source.length < size * 2 || source.length % size !== 0) continue;
    const chunk = source.slice(0, size);
    if (chunk.repeat(source.length / size) === source) return true;
  }
  return false;
}

function isFutureActiveBooking(booking, now = Date.now()) {
  const reservationMs = bookingDateTime(booking && booking.date, booking && booking.time).getTime();
  return Number.isFinite(reservationMs)
    && reservationMs > now
    && String(booking && booking.status || 'pending').toLowerCase() !== 'cancelled';
}

function isBookingDuplicate(existing, payload) {
  if (!existing || existing.date !== payload.date) return false;
  const existingMinutes = timeToMinutes(existing.time);
  const nextMinutes = timeToMinutes(payload.time);
  if (existingMinutes < 0 || nextMinutes < 0) return false;
  return Math.abs(existingMinutes - nextMinutes) <= BOOKING_DUPLICATE_WINDOW_MINUTES;
}

function isWithinBookingCooldown(booking, now = Date.now()) {
  const createdAt = new Date(booking && booking.created_at || '').getTime();
  return Number.isFinite(createdAt) && now - createdAt < BOOKING_CREATE_COOLDOWN_MS;
}

function normalizedNameKey(value) {
  return normalizeGuestName(value)
    .toLocaleLowerCase('uk-UA')
    .replace(/[\s'-]/g, '');
}

function digitsOnlyPhone(value) {
  return String(value || '').replace(/\D/g, '');
}

function phoneDigitDistance(left, right) {
  const leftDigits = digitsOnlyPhone(left);
  const rightDigits = digitsOnlyPhone(right);
  if (!leftDigits || leftDigits.length !== rightDigits.length) return Infinity;
  let distance = 0;
  for (let index = 0; index < leftDigits.length; index += 1) {
    if (leftDigits[index] !== rightDigits[index]) distance += 1;
  }
  return distance;
}

function isSimilarPhone(left, right) {
  return phoneDigitDistance(left, right) <= 2;
}

function bookingMatchesSimilarPhoneName(booking, payload) {
  return normalizedNameKey(booking && booking.guest_name) === normalizedNameKey(payload.guest_name)
    && isSimilarPhone(booking && booking.guest_phone, payload.guest_phone);
}

function bookingMatchesDuplicate(booking, payload) {
  return booking && booking.date === payload.date
    && (normalizedNameKey(booking.guest_name) === normalizedNameKey(payload.guest_name)
      || isSimilarPhone(booking.guest_phone, payload.guest_phone))
    && isBookingDuplicate(booking, payload);
}

function uniqueBookings(rows) {
  const seen = new Set();
  return (rows || []).filter(booking => {
    const key = String(booking && booking.id || `${booking && booking.guest_phone || ''}:${booking && booking.date || ''}:${booking && booking.time || ''}`);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function bookingAttemptIp(req) {
  const headers = req && req.headers ? req.headers : {};
  const forwarded = String(headers['x-forwarded-for'] || '').split(',')[0].trim();
  return String(headers['x-real-ip'] || forwarded || 'unknown').trim().toLowerCase() || 'unknown';
}

function cleanupExpiredBookingIpBlocks(now = Date.now()) {
  for (const [ip, blockedUntil] of bookingCreateIpBlocks.entries()) {
    if (blockedUntil <= now) bookingCreateIpBlocks.delete(ip);
  }
}

function cleanupExpiredBookingIpCooldowns(now = Date.now()) {
  for (const [ip, cooldownUntil] of bookingCreateIpCooldowns.entries()) {
    if (cooldownUntil <= now) bookingCreateIpCooldowns.delete(ip);
  }
}

function validateBookingIpThrottle(req, now = Date.now()) {
  cleanupExpiredBookingIpBlocks(now);
  const ip = bookingAttemptIp(req);
  const blockedUntil = bookingCreateIpBlocks.get(ip);
  if (blockedUntil && blockedUntil > now) {
    return {
      status: 429,
      retryAfterSeconds: Math.max(1, Math.ceil((blockedUntil - now) / 1000)),
      message: 'Забагато спроб бронювання. Спробуйте пізніше або звʼяжіться з рестораном.'
    };
  }

  const attempts = consumeRateLimit(req, {
    namespace: 'booking-create-ip-attempt',
    identifier: 'create',
    limit: BOOKING_IP_ATTEMPT_LIMIT,
    windowMs: BOOKING_IP_ATTEMPT_WINDOW_MS
  });
  if (attempts.limited) {
    bookingCreateIpBlocks.set(ip, now + BOOKING_IP_BLOCK_MS);
    return {
      status: 429,
      retryAfterSeconds: Math.ceil(BOOKING_IP_BLOCK_MS / 1000),
      message: 'Забагато спроб бронювання. Спробуйте пізніше або звʼяжіться з рестораном.'
    };
  }
  return null;
}

function validateBookingIpCooldown(req, now = Date.now()) {
  cleanupExpiredBookingIpCooldowns(now);
  const ip = bookingAttemptIp(req);
  const cooldownUntil = bookingCreateIpCooldowns.get(ip);
  if (!cooldownUntil || cooldownUntil <= now) return null;
  return {
    status: 429,
    retryAfterSeconds: Math.max(1, Math.ceil((cooldownUntil - now) / 1000)),
    message: 'Зачекайте трохи перед створенням нового бронювання.'
  };
}

function markBookingIpCooldown(req, now = Date.now()) {
  bookingCreateIpCooldowns.set(bookingAttemptIp(req), now + BOOKING_CREATE_COOLDOWN_MS);
}

async function validateBookingAntiSpam(supabase, payload, now = Date.now()) {
  const [phoneBookings, nameBookings] = await Promise.all([
    fetchBookingsByPhone(supabase, payload.guest_phone),
    fetchBookingsByName(supabase, payload.guest_name)
  ]);
  const relatedBookings = uniqueBookings([...phoneBookings, ...nameBookings]);
  const activeFutureBookings = relatedBookings.filter(booking => isFutureActiveBooking(booking, now));
  const activePhoneBookings = activeFutureBookings.filter(booking => booking.guest_phone === payload.guest_phone);
  const activeSimilarPhoneNameBookings = activeFutureBookings.filter(booking => bookingMatchesSimilarPhoneName(booking, payload));

  if (activePhoneBookings.length >= MAX_ACTIVE_FUTURE_BOOKINGS_PER_PHONE) {
    return { status: 409, message: 'З цього номера вже створено максимальну кількість активних бронювань.' };
  }
  if (activeSimilarPhoneNameBookings.length >= MAX_ACTIVE_FUTURE_BOOKINGS_PER_SIMILAR_PHONE_NAME) {
    return { status: 409, message: 'З цього номера вже створено максимальну кількість активних бронювань.' };
  }
  if (activeFutureBookings.some(booking => bookingMatchesDuplicate(booking, payload))) {
    return { status: 409, message: 'Схоже бронювання вже існує.' };
  }
  if (relatedBookings.some(booking => booking.guest_phone === payload.guest_phone && isWithinBookingCooldown(booking, now))) {
    return { status: 429, message: 'Зачекайте трохи перед створенням нового бронювання.' };
  }
  return null;
}

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;

  try {
    const supabase = getSupabaseAdmin();
    const action = String((req.query && req.query.action) || '').trim();

    if (req.method === 'GET') {
      if (action === 'service-notes') {
        requireAdmin(req);
        const phone = String((req.query && (req.query.phone || req.query.normalized_phone)) || '').trim();
        return sendJson(res, 200, await fetchGuestServiceNotesByPhone(supabase, phone));
      }
      if (isCronCleanupRequest(req)) {
        const bookings = await cleanupExpiredConfirmedBookings(supabase);
        return sendJson(res, 200, { ok: true, activeBookings: bookings.length });
      }
      if (isGuestRequest(req)) {
        const booking = await fetchBookingByGuestToken(supabase, guestToken(req));
        const settings = await readRestaurantSettings(supabase);
        return sendJson(res, 200, guestBookingResponse(booking, settings));
      }
      requireAdmin(req);
      const bookings = await cleanupExpiredConfirmedBookings(supabase);
      return sendJson(res, 200, { bookings: await attachGuestServiceNoteSummary(supabase, bookings) });
    }

    const body = await readBody(req);

    if (req.method === 'POST') {
      if (action === 'service-notes') {
        const session = requireAdmin(req);
        return sendJson(res, 201, await createGuestServiceNote(
          supabase,
          body.normalized_phone || body.phone || body.guest_phone || '',
          body.note || '',
          session
        ));
      }
      if (isGuestRequest(req) && body.action === 'email-copy') {
        const result = await sendGuestBookingEmailCopy(supabase, req, body);
        return sendJson(res, result.status, result.payload);
      }

      const bookingIpValidation = validateBookingIpThrottle(req);
      if (bookingIpValidation) {
        res.setHeader('Retry-After', String(bookingIpValidation.retryAfterSeconds));
        return sendError(res, bookingIpValidation.status, bookingIpValidation.message);
      }
      const bookingLimit = consumeRateLimit(req, {
        namespace: 'booking-create',
        identifier: `${body.guest_phone || body.phone || ''}:${body.email || ''}`,
        limit: 5,
        windowMs: 10 * 60 * 1000
      });
      if (bookingLimit.limited) {
        return sendRateLimitError(res, sendError, bookingLimit, 'Зачекайте трохи перед створенням нового бронювання.');
      }

      const settings = await readRestaurantSettings(supabase);
      const session = optionalSession(req);
      const telegramIdentity = validateTelegramInitData(body.telegram_init_data);
      const payload = buildBookingPayload(body, {
        user_id: session ? session.id : null,
        status: 'pending',
        booking_code: createBookingCode(body.date),
        guest_token: crypto.randomBytes(24).toString('hex'),
        pending_changes: null,
        changes_requested_at: null,
        ...(telegramIdentity ? {
          telegram_user_id: telegramIdentity.userId,
          telegram_username: telegramIdentity.username
        } : {})
      });
      const validation = validateBookingPayload(payload, { settings });
      if (validation) return sendError(res, validation.status, validation.message);
      const antiSpamValidation = await validateBookingAntiSpam(supabase, payload);
      if (antiSpamValidation) return sendError(res, antiSpamValidation.status, antiSpamValidation.message);
      const bookingIpCooldown = validateBookingIpCooldown(req);
      if (bookingIpCooldown) {
        res.setHeader('Retry-After', String(bookingIpCooldown.retryAfterSeconds));
        return sendError(res, bookingIpCooldown.status, bookingIpCooldown.message);
      }
      if (!payload.guest_name || !payload.guest_phone || !payload.date || !payload.time) {
        return sendError(res, 400, 'Заповніть обовʼязкові поля бронювання');
      }
      const { data, error, legacySchema } = await insertBooking(supabase, payload);
      if (error) throw error;
      markBookingIpCooldown(req);
      if (telegramIdentity) {
        await sendTelegramBookingConfirmation({
          telegramUserId: telegramIdentity.userId,
          booking: Object.assign({}, payload, data)
        });
      }
      const guestPayload = guestBookingResponse(data, settings);
      return sendJson(res, 201, {
        serverNow: guestPayload.serverNow,
        bookingTime: guestPayload.bookingTime,
        guestPanelVisible: guestPayload.guestPanelVisible,
        canEditReservation: guestPayload.canEditReservation,
        canSendEmailCopy: guestPayload.canSendEmailCopy,
        canLeaveReview: guestPayload.canLeaveReview,
        canCopyRequestNumber: guestPayload.canCopyRequestNumber,
        booking: guestPayload.booking,
        guest_token: legacySchema ? null : payload.guest_token,
        guest_features_available: !legacySchema
      });
    }

    if (req.method === 'PATCH' && isGuestRequest(req)) {
      const settings = await readRestaurantSettings(supabase);
      if (settings.bookingRules.changeRequestLimit <= 0) {
        return sendError(res, 409, 'Онлайн-зміни бронювання вимкнені. Будь ласка, зателефонуйте в ресторан');
      }
      const booking = await fetchBookingByGuestToken(supabase, guestToken(req));
      const access = guestBookingAccess(booking, settings);
      if (!access.guestPanelVisible || !isBeforeGuestEditLock(booking, settings)) {
        return sendError(res, 409, `Редагування закрито менш ніж за ${settings.bookingRules.editLockHours} години до бронювання`);
      }
      if (booking.changes_requested_at || booking.pending_changes || booking.status === 'changes_pending') {
        return sendError(res, 409, 'Змінити бронювання можна лише один раз');
      }
      const next = buildBookingPayload(body);
      const validation = validateBookingPayload(next, { allowPastToday: true, settings });
      if (validation) return sendError(res, validation.status, validation.message);

      const payload = {
        status: 'changes_pending',
        pending_changes: next,
        changes_requested_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const { data, error } = await updateBookingById(supabase, booking.id, payload);
      if (error) throw error;
      return sendJson(res, 200, guestBookingResponse(data, settings));
    }

    requireAdmin(req);

    if (req.method === 'PATCH') {
      const { id, status, action } = body;
      if (!id) return sendError(res, 400, 'ID обовʼязковий');
      if (action === 'approve_changes') {
        const { data, error } = await approvePendingChanges(supabase, id);
        if (error) throw error;
        return sendJson(res, 200, { booking: await attachGuestServiceNoteSummaryToBooking(supabase, data) });
      }
      if (action) return sendError(res, 400, 'Невідома дія для бронювання');
      const settings = await readRestaurantSettings(supabase);
      const adminUpdate = buildAdminBookingUpdate(body, settings);
      if (adminUpdate.validation) return sendError(res, adminUpdate.validation.status, adminUpdate.validation.message);
      if (adminUpdate.payload) {
        const { data, error } = await updateBookingById(supabase, id, adminUpdate.payload);
        if (error) throw error;
        return sendJson(res, 200, { booking: await attachGuestServiceNoteSummaryToBooking(supabase, data) });
      }
      if (!status) return sendError(res, 400, 'Статус обовʼязковий');
      if (status !== 'confirmed') return sendError(res, 400, 'Бронювання можна тільки схвалити');
      const { data, error } = await confirmBooking(supabase, id, new Date().toISOString());
      if (error) throw error;
      return sendJson(res, 200, { booking: await attachGuestServiceNoteSummaryToBooking(supabase, data) });
    }

    if (req.method === 'DELETE') {
      if (body.id) {
        const booking = await fetchBookingById(supabase, body.id);
        if ((booking.status || 'pending') === 'confirmed' && !isExpiredConfirmed(booking)) {
          return sendError(res, 409, 'Схвалене бронювання зберігається 7 днів і не видаляється вручну');
        }
        const { error } = await deleteBookingById(supabase, body.id);
        if (error) throw error;
      } else {
        const bookings = await cleanupExpiredConfirmedBookings(supabase);
        const deletable = bookings.filter(booking => (booking.status || 'pending') !== 'confirmed');
        for (const booking of deletable) {
          const { error } = await deleteBookingById(supabase, booking.id);
          if (error) throw error;
        }
      }
      return sendJson(res, 200, { ok: true });
    }

    return sendError(res, 405, 'Method not allowed');
  } catch (error) {
    handleApiError(res, error);
  }
};

function optionalSession(req) {
  try {
    return requireSession(req);
  } catch {
    return null;
  }
}

function isGuestRequest(req) {
  return String((req.query && req.query.guest) || '') === '1';
}

function guestToken(req) {
  return String(req.headers['x-guest-token'] || '').trim();
}

function isCronCleanupRequest(req) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) return req.headers.authorization === `Bearer ${cronSecret}`;
  return /vercel-cron\/1\.0/i.test(String(req.headers['user-agent'] || ''));
}

function normalizePendingChanges(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (typeof value === 'object') return value;
  return null;
}

function missingGuestBookingColumns(error) {
  const message = String((error && error.message) || '');
  const columns = new Set();
  const quoted = message.matchAll(/Could not find the '([^']+)' column of 'bookings'/gi);
  for (const match of quoted) columns.add(match[1]);
  const dotted = message.matchAll(/column bookings\.([a-z_]+) does not exist/gi);
  for (const match of dotted) columns.add(match[1]);
  return new Set([...columns].filter(column => [
    'booking_code',
    'guest_token',
    'occasion',
    'admin_notes',
    'pending_changes',
    'changes_requested_at',
    'updated_at',
    'last_email_sent_at',
    'telegram_user_id',
    'telegram_username'
  ].includes(column)));
}

async function bookingPayloadWithoutMissingColumns(supabase, id, payload, missing) {
  const next = Object.assign({}, payload);
  if ((missing.has('occasion') && Object.hasOwn(payload, 'occasion')) || (missing.has('admin_notes') && Object.hasOwn(payload, 'admin_notes'))) {
    const current = supabase && id ? await fetchBookingById(supabase, id) : {};
    next.comment = encodeLegacyBookingComment({
      comment: Object.hasOwn(payload, 'comment') ? payload.comment : current.comment,
      confirmed_at: payload.confirmed_at || current.confirmed_at,
      occasion: Object.hasOwn(payload, 'occasion') ? payload.occasion : current.occasion,
      admin_notes: Object.hasOwn(payload, 'admin_notes') ? payload.admin_notes : current.admin_notes
    });
  }
  for (const column of missing) {
    switch (column) {
      case 'booking_code':
        delete next.booking_code;
        break;
      case 'guest_token':
        delete next.guest_token;
        break;
      case 'occasion':
        delete next.occasion;
        break;
      case 'admin_notes':
        delete next.admin_notes;
        break;
      case 'pending_changes':
        delete next.pending_changes;
        break;
      case 'changes_requested_at':
        delete next.changes_requested_at;
        break;
      case 'updated_at':
        delete next.updated_at;
        break;
      case 'last_email_sent_at':
        delete next.last_email_sent_at;
        break;
      case 'telegram_user_id':
      case 'telegram_username':
        delete next.telegram_user_id;
        delete next.telegram_username;
        break;
    }
  }
  return next;
}

function buildAdminBookingUpdate(body, settings = defaultSettings()) {
  const payload = {};
  const updatesSchedule = Object.hasOwn(body, 'date') || Object.hasOwn(body, 'time');
  if (updatesSchedule) {
    const date = String(body.date || '').trim();
    const time = normalizeTime(body.time);
    if (!date || !time) {
      return { validation: { status: 400, message: 'Вкажіть дату і час перенесення' } };
    }
    if (!isWithinRestaurantHours(date, time, settings)) {
      return { validation: { status: 400, message: 'Оберіть час у робочі години ресторану' } };
    }
    if (bookingDateTime(date, time).getTime() <= Date.now()) {
      return { validation: { status: 400, message: 'Оберіть майбутній час бронювання' } };
    }
    payload.date = date;
    payload.time = time;
  }
  if (Object.hasOwn(body, 'admin_notes')) {
    payload.admin_notes = String(body.admin_notes || '').trim();
  }
  if (!Object.keys(payload).length) return { payload: null };
  payload.updated_at = new Date().toISOString();
  return { payload };
}

function buildBookingPayload(body, extra = {}) {
  const rawGuestName = String(body.guest_name || body.name || '').trim();
  const phone = normalizePhone(body.guest_phone || body.phone || '');
  return Object.assign({
    guest_name: normalizeGuestName(rawGuestName) || rawGuestName,
    guest_phone: phone || String(body.guest_phone || body.phone || '').trim(),
    date: body.date,
    time: normalizeTime(body.time),
    guests_count: Number.parseInt(body.guests_count || body.guests || 1, 10),
    occasion: normalizeOccasion(body.occasion),
    comment: String(body.comment || '').trim()
  }, extra);
}

function normalizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  const local = /^380\d{9}$/.test(digits) ? digits.slice(2) : /^0\d{9}$/.test(digits) ? digits : '';
  if (!local || hasPatternedSubscriberDigits(local.slice(3))) return null;
  if (/^380\d{9}$/.test(digits)) return `+${digits}`;
  if (/^0\d{9}$/.test(digits)) return `+38${digits}`;
  return null;
}

function hasPatternedSubscriberDigits(subscriber) {
  if (!/^\d{7}$/.test(subscriber)) return true;
  if (/^(\d)\1{6}$/.test(subscriber)) return true;
  if ('01234567890123456789'.includes(subscriber)) return true;
  if ('98765432109876543210'.includes(subscriber)) return true;
  for (let size = 1; size <= 3; size += 1) {
    const chunk = subscriber.slice(0, size);
    if (chunk.repeat(Math.ceil(subscriber.length / size)).slice(0, subscriber.length) === subscriber) {
      return true;
    }
  }
  return false;
}

function normalizeOccasion(value) {
  const occasion = String(value || 'dinner').trim();
  return OCCASIONS.has(occasion) ? occasion : 'other';
}

function normalizeTime(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})/);
  if (!match) return value;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

function validateBookingPayload(payload, options = {}) {
  const settings = options.settings || defaultSettings();
  if (!payload.guest_name || !payload.guest_phone || !payload.date || !payload.time) {
    return { status: 400, message: 'Заповніть обовʼязкові поля бронювання' };
  }
  if (isFakeGuestName(payload.guest_name)) {
    return { status: 400, message: 'Вкажіть справжнє імʼя для бронювання.' };
  }
  if (!normalizePhone(payload.guest_phone)) {
    return { status: 400, message: 'Невірно вказаний номер телефону' };
  }
  if (!Number.isFinite(payload.guests_count) || payload.guests_count < 1 || payload.guests_count > settings.bookingRules.maxGuests) {
    return { status: 400, message: `Вкажіть кількість гостей від 1 до ${settings.bookingRules.maxGuests}` };
  }
  if (!isWithinRestaurantHours(payload.date, payload.time, settings)) {
    return { status: 400, message: 'Оберіть час у робочі години ресторану' };
  }
  if (!options.allowPastToday && bookingDateTime(payload.date, payload.time).getTime() <= Date.now()) {
    return { status: 400, message: 'Оберіть майбутній час бронювання' };
  }
  return null;
}

function isWithinRestaurantHours(date, time, settings = defaultSettings()) {
  const parsed = bookingDateTime(date, time);
  if (Number.isNaN(parsed.getTime())) return false;
  return isWithinWorkingHours(date, time, settings);
}

function timeToMinutes(time) {
  const [hours, minutes] = String(time || '').split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return -1;
  return hours * 60 + minutes;
}

function bookingDateTime(date, time) {
  return new Date(`${date}T${normalizeTime(time)}:00`);
}

function canEditBooking(booking, settings = defaultSettings()) {
  return guestBookingAccess(booking, settings).canEditReservation;
}

function createBookingCode(date = new Date().toISOString().slice(0, 10)) {
  const year = String(date || '').slice(0, 4) || String(new Date().getFullYear());
  return `RR-${year}-${String(crypto.randomInt(0, 10000)).padStart(4, '0')}`;
}

module.exports.cleanupExpiredConfirmedBookings = cleanupExpiredConfirmedBookings;
module.exports.normalizeBooking = normalizeBooking;
module.exports.normalizeGuestBooking = normalizeGuestBooking;
module.exports.normalizePhone = normalizePhone;
module.exports.isWithinRestaurantHours = isWithinRestaurantHours;
module.exports.guestBookingAccess = guestBookingAccess;

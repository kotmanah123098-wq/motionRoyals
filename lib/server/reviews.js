const {
  getSupabaseAdmin,
  handleApiError,
  handleOptions,
  readBody,
  requireAdmin,
  sendError,
  sendJson,
  setPublicCache
} = require('./shared.js');
const {
  consumeRateLimit,
  sendRateLimitError
} = require('./rate-limit.js');
const crypto = require('node:crypto');

const LEGACY_REVIEW_PREFIX = '__RR_REVIEW__';
const PUBLIC_REVIEWS_COLUMNS = 'id,author_name,rating,text,status,approved_at,created_at';
const PUBLIC_REVIEW_REPLIES_COLUMNS = 'id,review_id,parent_reply_id,author_type,author_name,text,status,approved_at,created_at';
const PUBLIC_REVIEWS_WITH_REPLIES = `${PUBLIC_REVIEWS_COLUMNS},review_replies(${PUBLIC_REVIEW_REPLIES_COLUMNS})`;
const PUBLIC_REVIEWS_CACHE = { browserMaxAge: 60, edgeMaxAge: 60, staleWhileRevalidate: 300 };

function isAdminListRequest(req) {
  return String((req.query && req.query.admin) || '') === '1';
}

function normalizeRating(value) {
  const rating = Number.parseInt(value || 5, 10);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) return null;
  return rating;
}

function isMissingReviewStatusColumn(error) {
  const message = String(error && error.message || '');
  return /column reviews\.(status|approved_at) does not exist/i.test(message)
    || /Could not find the '(status|approved_at)' column of 'reviews'/i.test(message);
}

function isMissingReviewRepliesTable(error) {
  const message = String(error && error.message || '');
  const code = String(error && error.code || '');
  return code === 'PGRST205'
    || /relation .*review_replies.* does not exist/i.test(message)
    || /Could not find the table '.*review_replies'/i.test(message)
    || /Could not find the '.*' column of 'review_replies'/i.test(message)
    || /Could not find a relationship between 'reviews' and 'review_replies'/i.test(message);
}

function createReplyId() {
  return crypto.randomUUID ? crypto.randomUUID() : `reply-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function encodeLegacyReview({ status, text, approved_at, replies = [] }) {
  return LEGACY_REVIEW_PREFIX + JSON.stringify({
    status,
    text,
    approved_at: approved_at || null,
    replies
  });
}

function normalizeReview(row) {
  if (!row) return row;
  if (typeof row.text === 'string' && row.text.startsWith(LEGACY_REVIEW_PREFIX)) {
    try {
      const parsed = JSON.parse(row.text.slice(LEGACY_REVIEW_PREFIX.length));
      return Object.assign({}, row, {
        text: String(parsed.text || ''),
        status: parsed.status === 'pending' ? 'pending' : 'approved',
        approved_at: parsed.approved_at || null,
        replies: normalizeReplies((parsed.replies || []).map(reply => Object.assign({ review_id: row.id }, reply)))
      });
    } catch {
      return Object.assign({}, row, {
        status: 'approved',
        approved_at: row.created_at || null
      });
    }
  }
  return Object.assign({
    status: 'approved',
    approved_at: row.created_at || null
  }, row);
}

function normalizeReviews(rows) {
  return (rows || []).map(normalizeReview);
}

function normalizeReply(row) {
  if (!row) return row;
  return Object.assign({
    author_type: 'guest',
    author_name: 'Гість',
    status: 'approved',
    approved_at: row.created_at || null,
    parent_reply_id: null
  }, row);
}

function normalizeReplies(rows) {
  return (rows || []).map(normalizeReply);
}

function isPublicRestaurantReply(reply) {
  return reply && reply.author_type === 'admin' && (reply.status || 'approved') === 'approved';
}

function attachReplies(reviews, replies) {
  const grouped = new Map();
  for (const reply of replies || []) {
    if (!reply || !reply.review_id) continue;
    if (!grouped.has(reply.review_id)) grouped.set(reply.review_id, []);
    grouped.get(reply.review_id).push(reply);
  }
  return (reviews || []).map(review => {
    const reviewReplies = [...(review.replies || []), ...(grouped.get(review.id) || [])];
    return reviewReplies.length ? Object.assign({}, review, { replies: reviewReplies }) : review;
  });
}

function normalizeReviewsWithEmbeddedReplies(rows) {
  return (rows || []).map(row => {
    const embeddedReplies = normalizeReplies(row && row.review_replies || []).filter(isPublicRestaurantReply);
    const review = normalizeReview(row);
    delete review.review_replies;
    return attachReplies([review], embeddedReplies)[0];
  });
}

async function fetchReviewReplies(supabase, reviews, { admin = false } = {}) {
  const ids = (reviews || []).map(review => review && review.id).filter(Boolean);
  if (!ids.length) return [];
  try {
    let query = supabase
      .from('review_replies')
      .select(admin ? '*' : PUBLIC_REVIEW_REPLIES_COLUMNS)
      .in('review_id', ids);

    if (!admin) {
      query = query
        .eq('status', 'approved')
        .eq('author_type', 'admin');
    }

    const { data, error } = await query.order('created_at', { ascending: true });
    if (error && isMissingReviewRepliesTable(error)) return [];
    if (error) throw error;
    const replies = normalizeReplies(data);
    return admin ? replies : replies.filter(isPublicRestaurantReply);
  } catch (error) {
    if (isMissingReviewRepliesTable(error)) return [];
    throw error;
  }
}

async function reviewsWithReplies(supabase, reviews, options) {
  const admin = !!(options && options.admin);
  const normalized = normalizeReviews(reviews).map(review => {
    if (admin || !review || !Array.isArray(review.replies)) return review;
    return Object.assign({}, review, { replies: review.replies.filter(isPublicRestaurantReply) });
  });
  const replies = await fetchReviewReplies(supabase, normalized, { admin });
  return attachReplies(normalized, replies);
}

function legacyReviewPayload(review, overrides = {}) {
  const merged = Object.assign({}, review, overrides);
  return {
    text: encodeLegacyReview({
      status: merged.status || 'approved',
      text: merged.text || '',
      approved_at: merged.approved_at || null,
      replies: merged.replies || []
    })
  };
}

async function updateLegacyReview(supabase, review, overrides = {}) {
  const legacy = await supabase
    .from('reviews')
    .update(legacyReviewPayload(review, overrides))
    .eq('id', review.id)
    .select()
    .single();
  return {
    data: normalizeReview(legacy.data),
    error: legacy.error
  };
}

async function appendLegacyReplyToReview(supabase, reviewId, reply, reviewOverrides = {}) {
  const current = await supabase
    .from('reviews')
    .select('*')
    .eq('id', reviewId)
    .single();
  if (current.error) return { data: null, error: current.error, reply: null };

  const existing = normalizeReview(current.data);
  const replies = existing.replies || [];
  const normalizedReply = normalizeReply(Object.assign({
    id: createReplyId(),
    review_id: reviewId,
    parent_reply_id: null,
    created_at: new Date().toISOString()
  }, reply));
  const updated = await updateLegacyReview(supabase, existing, Object.assign({}, reviewOverrides, {
    replies: [...replies, normalizedReply]
  }));
  return {
    data: updated.data,
    error: updated.error,
    reply: normalizedReply
  };
}

async function insertReview(supabase, payload) {
  const inserted = await supabase.from('reviews').insert(payload).select().single();
  if (!inserted.error || !isMissingReviewStatusColumn(inserted.error)) return inserted;

  const legacyPayload = Object.assign({}, payload, {
    text: encodeLegacyReview({
      status: 'pending',
      text: payload.text,
      approved_at: null
    })
  });
  delete legacyPayload.status;
  delete legacyPayload.approved_at;
  const legacy = await supabase.from('reviews').insert(legacyPayload).select().single();
  return {
    data: normalizeReview(legacy.data),
    error: legacy.error
  };
}

async function approveReview(supabase, id, payload) {
  const updated = await supabase
    .from('reviews')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (!updated.error || !isMissingReviewStatusColumn(updated.error)) return updated;

  const current = await supabase
    .from('reviews')
    .select('*')
    .eq('id', id)
    .single();
  if (current.error) return current;

  const existing = normalizeReview(current.data);
  return updateLegacyReview(supabase, existing, {
    status: 'approved',
    approved_at: payload.approved_at,
    replies: existing.replies || []
  });
}

async function insertAdminReply(supabase, { review_id, parent_reply_id = null, text, approved_at }) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { data: null, error: null };
  return supabase
    .from('review_replies')
    .insert({
      review_id,
      parent_reply_id: parent_reply_id || null,
      author_type: 'admin',
      author_name: 'Ресторан',
      text: cleanText,
      status: 'approved',
      approved_at
    })
    .select()
    .single();
}

async function findLegacyReviewByReplyId(supabase, replyId) {
  const listed = await supabase
    .from('reviews')
    .select('*')
    .order('created_at', { ascending: false });
  if (listed.error) return { data: null, error: listed.error, reply: null };

  for (const row of listed.data || []) {
    const review = normalizeReview(row);
    const reply = (review.replies || []).find(item => item.id === replyId);
    if (reply) return { data: review, error: null, reply };
  }
  return { data: null, error: new Error('Відповідь не знайдено'), reply: null };
}

async function approveLegacyGuestReply(supabase, id, payload, { adminReplyText = '' } = {}) {
  const found = await findLegacyReviewByReplyId(supabase, id);
  if (found.error) return { data: null, error: found.error, adminReply: null };

  const approvedAt = payload.approved_at || new Date().toISOString();
  const cleanAdminText = String(adminReplyText || '').trim();
  let approvedReply = null;
  let adminReply = null;
  const replies = (found.data.replies || []).map(reply => {
    if (reply.id !== id) return reply;
    approvedReply = normalizeReply(Object.assign({}, reply, {
      status: 'approved',
      approved_at: approvedAt
    }));
    return approvedReply;
  });

  if (cleanAdminText) {
    adminReply = normalizeReply({
      id: createReplyId(),
      review_id: found.data.id,
      parent_reply_id: id,
      author_type: 'admin',
      author_name: 'Ресторан',
      text: cleanAdminText,
      status: 'approved',
      approved_at: approvedAt,
      created_at: approvedAt
    });
    replies.push(adminReply);
  }

  const updated = await updateLegacyReview(supabase, found.data, { replies });
  return {
    data: approvedReply,
    error: updated.error,
    adminReply
  };
}

async function approveGuestReply(supabase, id, payload, options = {}) {
  const updated = await supabase
    .from('review_replies')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (updated.error && isMissingReviewRepliesTable(updated.error)) {
    return approveLegacyGuestReply(supabase, id, payload, options);
  }
  return Object.assign({}, updated, { data: normalizeReply(updated.data) });
}

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;

  try {
    const supabase = getSupabaseAdmin();

    if (req.method === 'GET') {
      const adminList = isAdminListRequest(req);
      if (adminList) requireAdmin(req);
      if (adminList) res.setHeader('Cache-Control', 'no-store');
      else setPublicCache(res, PUBLIC_REVIEWS_CACHE);

      if (adminList) {
        const listed = await supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false });
        if (listed.error) throw listed.error;
        return sendJson(res, 200, { reviews: await reviewsWithReplies(supabase, listed.data, { admin: true }) });
      }

      const listed = await supabase
        .from('reviews')
        .select(PUBLIC_REVIEWS_WITH_REPLIES)
        .eq('status', 'approved')
        .eq('review_replies.status', 'approved')
        .eq('review_replies.author_type', 'admin')
        .order('approved_at', { ascending: false });

      if (listed.error && isMissingReviewStatusColumn(listed.error)) {
        const fallback = await supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false });
        if (fallback.error) throw fallback.error;
        const reviews = normalizeReviews(fallback.data).filter(review => review.status === 'approved');
        return sendJson(res, 200, { reviews: await reviewsWithReplies(supabase, reviews, { admin: false }) });
      }
      if (listed.error && isMissingReviewRepliesTable(listed.error)) {
        const withoutReplies = await supabase
          .from('reviews')
          .select(PUBLIC_REVIEWS_COLUMNS)
          .eq('status', 'approved')
          .order('approved_at', { ascending: false });
        if (withoutReplies.error && isMissingReviewStatusColumn(withoutReplies.error)) {
          const legacy = await supabase
            .from('reviews')
            .select('*')
            .order('created_at', { ascending: false });
          if (legacy.error) throw legacy.error;
          return sendJson(res, 200, {
            reviews: normalizeReviews(legacy.data).filter(review => review.status === 'approved')
          });
        }
        if (withoutReplies.error) throw withoutReplies.error;
        return sendJson(res, 200, { reviews: normalizeReviews(withoutReplies.data) });
      }
      if (listed.error) throw listed.error;
      return sendJson(res, 200, { reviews: normalizeReviewsWithEmbeddedReplies(listed.data) });
    }

    if (req.method === 'POST') {
      res.setHeader('Cache-Control', 'no-store');
      const body = await readBody(req);
      if (body.review_id) {
        return sendError(res, 403, 'Гостьові відповіді на відгуки вимкнено');
      }

      const authorName = String(body.author_name || body.name || '').trim();
      const text = String(body.text || '').trim();
      const rating = normalizeRating(body.rating);
      const reviewLimit = consumeRateLimit(req, {
        namespace: 'review-create',
        identifier: `${authorName}:${String(body.email || body.phone || '').trim()}`,
        limit: 3,
        windowMs: 10 * 60 * 1000
      });
      if (reviewLimit.limited) return sendRateLimitError(res, sendError, reviewLimit);

      if (!authorName) return sendError(res, 400, 'Вкажіть імʼя та по батькові');
      if (!text) return sendError(res, 400, 'Напишіть текст відгуку');
      if (!rating) return sendError(res, 400, 'Оцінка має бути від 1 до 5');
      const payload = {
        user_id: null,
        author_name: authorName,
        rating,
        text,
        status: 'pending',
        approved_at: null
      };
      const { data, error } = await insertReview(supabase, payload);
      if (error) throw error;
      return sendJson(res, 201, { review: data });
    }

    if (req.method === 'PATCH') {
      requireAdmin(req);
      res.setHeader('Cache-Control', 'no-store');
      const body = await readBody(req);
      if (!body.id && !body.reply_id) return sendError(res, 400, 'Не вказано ID відгуку');
      if (body.status !== 'approved') return sendError(res, 400, 'Адмін може тільки схвалити відгук');

      const approvedAt = new Date().toISOString();
      if (body.reply_id) {
        const { data, error, adminReply: legacyAdminReply } = await approveGuestReply(supabase, body.reply_id, {
          status: 'approved',
          approved_at: approvedAt
        }, {
          adminReplyText: body.admin_reply_text
        });
        if (error) throw error;
        let adminReply = legacyAdminReply || null;
        if (String(body.admin_reply_text || '').trim() && !adminReply) {
          const inserted = await insertAdminReply(supabase, {
            review_id: data.review_id,
            parent_reply_id: body.reply_id,
            text: body.admin_reply_text,
            approved_at: approvedAt
          });
          if (inserted.error) throw inserted.error;
          adminReply = normalizeReply(inserted.data);
        }
        return sendJson(res, 200, { reply: data, admin_reply: adminReply });
      }

      const payload = {
        status: 'approved',
        approved_at: approvedAt
      };
      let { data, error } = await approveReview(supabase, body.id, payload);
      if (error) throw error;
      let adminReply = null;
      if (String(body.admin_reply_text || '').trim()) {
        const inserted = await insertAdminReply(supabase, {
          review_id: body.id,
          text: body.admin_reply_text,
          approved_at: approvedAt
        });
        if (inserted.error && isMissingReviewRepliesTable(inserted.error)) {
          const legacy = await appendLegacyReplyToReview(supabase, body.id, {
            author_type: 'admin',
            author_name: 'Ресторан',
            text: body.admin_reply_text,
            status: 'approved',
            approved_at: approvedAt,
            created_at: approvedAt
          }, {
            status: 'approved',
            approved_at: approvedAt
          });
          if (legacy.error) throw legacy.error;
          data = legacy.data;
          adminReply = legacy.reply;
        } else {
          if (inserted.error) throw inserted.error;
          adminReply = normalizeReply(inserted.data);
        }
      }
      return sendJson(res, 200, { review: data, reply: adminReply });
    }

    if (req.method === 'DELETE') {
      requireAdmin(req);
      res.setHeader('Cache-Control', 'no-store');
      const body = await readBody(req);
      if (body.reply_id) {
        const { error } = await supabase.from('review_replies').delete().eq('id', body.reply_id);
        if (error) throw error;
      } else if (body.id) {
        const { error } = await supabase.from('reviews').delete().eq('id', body.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('reviews').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        if (error) throw error;
      }
      return sendJson(res, 200, { ok: true });
    }

    return sendError(res, 405, 'Method not allowed');
  } catch (error) {
    handleApiError(res, error);
  }
};

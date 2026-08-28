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

const FAVORITE_MENU_COLUMNS = 'id,name,description,ingredients,price,image_url,category,badge,weight,rating,is_hit,is_new,active,sort_order,created_at,updated_at';
const LEGACY_FAVORITE_MENU_COLUMNS = 'id,name,description,price,image_url,category,badge,weight,created_at';
const MAX_FAVORITES = 100;
const FAVORITE_ID_PATTERN = /^[a-z0-9_-]{1,80}$/i;

function isMissingFavoriteMenuColumn(error) {
  const message = String(error && error.message || '');
  return /column menu_items\.(ingredients|rating|is_hit|is_new|active) does not exist/i.test(message)
    || /Could not find the '(ingredients|rating|is_hit|is_new|active)' column of 'menu_items'/i.test(message);
}

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;

  try {
    const session = requireSession(req);
    const supabase = getSupabaseAdmin();

    if (req.method === 'GET') {
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('id,email,username,role,phone,favorites,created_at')
        .eq('id', session.id)
        .single();
      if (userError) throw userError;
      const ids = Array.isArray(user.favorites) ? user.favorites : [];
      let favoriteItems = ids.length
        ? await supabase.from('menu_items').select(FAVORITE_MENU_COLUMNS).in('id', ids)
        : { data: [], error: null };
      if (ids.length && favoriteItems.error && isMissingFavoriteMenuColumn(favoriteItems.error)) {
        favoriteItems = await supabase.from('menu_items').select(LEGACY_FAVORITE_MENU_COLUMNS).in('id', ids);
      }
      const { data: items, error: itemsError } = favoriteItems;
      if (itemsError) throw itemsError;
      return sendJson(res, 200, { user: publicUser(user), items: items || [] });
    }

    if (req.method === 'PUT') {
      const body = await readBody(req);
      const normalized = normalizeFavorites(body.favorites);
      if (normalized.error) return sendError(res, 400, normalized.error);
      const { data, error } = await supabase
        .from('users')
        .update({ favorites: normalized.favorites })
        .eq('id', session.id)
        .select('id,email,username,role,phone,favorites,created_at')
        .single();
      if (error) throw error;
      return sendJson(res, 200, { user: publicUser(data) });
    }

    return sendError(res, 405, 'Method not allowed');
  } catch (error) {
    handleApiError(res, error);
  }
};

function normalizeFavorites(input) {
  if (!Array.isArray(input)) return { favorites: [] };
  if (input.length > MAX_FAVORITES) return { error: 'Забагато обраних позицій' };

  const seen = new Set();
  const favorites = [];
  for (const value of input) {
    if (typeof value !== 'string') return { error: 'Некоректний список обраних позицій' };
    const id = value.trim();
    if (!FAVORITE_ID_PATTERN.test(id)) return { error: 'Некоректний список обраних позицій' };
    if (!seen.has(id)) {
      seen.add(id);
      favorites.push(id);
    }
  }
  return { favorites };
}

module.exports.normalizeFavorites = normalizeFavorites;

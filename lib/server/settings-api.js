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
  readRestaurantSettings,
  writeRestaurantSettings
} = require('./settings.js');

const PUBLIC_SETTINGS_CACHE = { browserMaxAge: 300, edgeMaxAge: 300, staleWhileRevalidate: 3600 };

function publicSettingsPayload(settings) {
  return {
    restaurant: settings.restaurant,
    about: settings.about,
    bookingRules: {
      maxGuests: settings.bookingRules.maxGuests,
      editLockHours: settings.bookingRules.editLockHours,
      slotMinutes: settings.bookingRules.slotMinutes,
      guestEditHint: settings.bookingRules.guestEditHint
    },
    workingHours: settings.workingHours
  };
}

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;

  try {
    const supabase = getSupabaseAdmin();

    if (req.method === 'GET') {
      const isAdminRead = String((req.query && req.query.admin) || '') === '1';
      if (isAdminRead) requireAdmin(req);
      if (isAdminRead) res.setHeader('Cache-Control', 'no-store');
      else setPublicCache(res, PUBLIC_SETTINGS_CACHE);
      const settings = await readRestaurantSettings(supabase);
      return sendJson(res, 200, { settings: isAdminRead ? settings : publicSettingsPayload(settings) });
    }

    requireAdmin(req);
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'PATCH' || req.method === 'PUT' || req.method === 'POST') {
      const body = await readBody(req);
      const settings = await writeRestaurantSettings(supabase, body.settings || body);
      return sendJson(res, 200, { settings });
    }

    return sendError(res, 405, 'Method not allowed');
  } catch (error) {
    handleApiError(res, error);
  }
};

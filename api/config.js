const settingsHandler = require('../lib/server/settings-api.js');
const { getSupabasePublicConfig, sendJson } = require('../lib/server/shared.js');

module.exports = async function handler(req, res) {
  if (req.query && req.query.settings === '1') {
    return settingsHandler(req, res);
  }
  sendJson(res, 200, getSupabasePublicConfig());
};

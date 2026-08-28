const { handleOptions, sendError, sendJson } = require('../../lib/server/shared.js');

module.exports = async function handler(req, res) {
  if (handleOptions(req, res)) return;
  if (req.method !== 'POST') return sendError(res, 405, 'Method not allowed');
  sendJson(res, 200, { ok: true });
};

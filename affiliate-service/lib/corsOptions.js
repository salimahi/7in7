const { SITE_URL } = require('../config');

// Origins allowed to call the browser-facing endpoints. The site is served over https,
// but some browsers open it over http or on the www host, so accept those variants too.
// ALLOWED_ORIGIN may still hold one or more comma-separated extra origins.
const host = new URL(SITE_URL).hostname.replace(/^www\./, '');
const allowed = new Set([
  `https://${host}`, `http://${host}`, `https://www.${host}`, `http://www.${host}`,
  ...(process.env.ALLOWED_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean),
]);

module.exports = {
  origin(origin, cb) {
    // No Origin header means a non-browser caller (curl, server-to-server).
    cb(null, !origin || allowed.has(origin));
  },
};

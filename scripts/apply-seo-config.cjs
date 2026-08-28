const fs = require('fs');
const path = require('path');
const { siteConfig, withSiteUrl } = require('../lib/site-config.js');

const SEO_START = '<!-- SEO_CONFIG_START -->';
const SEO_END = '<!-- SEO_CONFIG_END -->';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildRestaurantSchema(config = siteConfig) {
  const socialLinks = Object.values(config.socialLinks || {}).filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: config.restaurantName,
    description: config.description,
    servesCuisine: config.servesCuisine,
    url: config.siteUrl,
    image: withSiteUrl(config.ogImage, config.siteUrl),
    telephone: config.phone.e164,
    address: {
      '@type': 'PostalAddress',
      ...config.address
    },
    openingHours: config.openingHours,
    priceRange: config.priceRange,
    acceptsReservations: true,
    potentialAction: {
      '@type': 'ReserveAction',
      target: config.reservationUrl
    },
    ...(socialLinks.length ? { sameAs: socialLinks } : {})
  };
}

function renderSeoHead(config = siteConfig) {
  const ogImage = withSiteUrl(config.ogImage, config.siteUrl);
  const schemaJson = JSON.stringify(buildRestaurantSchema(config), null, 2);

  return [
    SEO_START,
    `<title>${escapeHtml(config.title)}</title>`,
    `<meta name="description" content="${escapeHtml(config.description)}"/>`,
    `<link rel="canonical" href="${escapeHtml(config.siteUrl)}">`,
    '<meta property="og:type" content="website"/>',
    `<meta property="og:title" content="${escapeHtml(config.title)}"/>`,
    `<meta property="og:description" content="${escapeHtml(config.socialDescription)}"/>`,
    `<meta property="og:url" content="${escapeHtml(config.siteUrl)}"/>`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}"/>`,
    `<meta property="og:image:type" content="${escapeHtml(config.ogImageType)}"/>`,
    `<meta property="og:image:width" content="${escapeHtml(config.ogImageWidth)}"/>`,
    `<meta property="og:image:height" content="${escapeHtml(config.ogImageHeight)}"/>`,
    `<meta property="og:image:alt" content="${escapeHtml(config.socialImageAlt)}"/>`,
    '<meta name="twitter:card" content="summary_large_image"/>',
    `<meta name="twitter:url" content="${escapeHtml(config.siteUrl)}"/>`,
    `<meta name="twitter:title" content="${escapeHtml(config.title)}"/>`,
    `<meta name="twitter:description" content="${escapeHtml(config.socialDescription)}"/>`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}"/>`,
    `<meta name="twitter:image:alt" content="${escapeHtml(config.socialImageAlt)}"/>`,
    `<link rel="icon" href="${escapeHtml(config.favicon)}">`,
    `<link rel="apple-touch-icon" href="${escapeHtml(config.appleTouchIcon)}">`,
    `<link rel="manifest" href="${escapeHtml(config.manifest)}">`,
    '<script type="application/ld+json">',
    schemaJson,
    '</script>',
    SEO_END
  ].join('\n');
}

function replaceSeoHead(html, config = siteConfig) {
  const nextBlock = renderSeoHead(config);
  const markedBlock = new RegExp(`${SEO_START}[\\s\\S]*?${SEO_END}`);
  if (markedBlock.test(html)) return html.replace(markedBlock, () => nextBlock);

  const legacyBlock = /<title>[\s\S]*?<\/script>\s*/i;
  if (!legacyBlock.test(html)) {
    throw new Error('Could not find existing SEO block in index.html');
  }
  return html.replace(legacyBlock, () => `${nextBlock}\n`);
}

function applySeoConfig(filePath = path.join(__dirname, '..', 'index.html')) {
  const html = fs.readFileSync(filePath, 'utf8');
  const nextHtml = replaceSeoHead(html);
  if (nextHtml !== html) fs.writeFileSync(filePath, nextHtml);
}

if (require.main === module) {
  applySeoConfig();
  console.log('Applied SEO config to index.html');
}

module.exports = {
  SEO_START,
  SEO_END,
  buildRestaurantSchema,
  renderSeoHead,
  replaceSeoHead,
  applySeoConfig
};

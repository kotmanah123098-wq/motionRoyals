const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { siteConfig, withSiteUrl } = require('../lib/site-config.js');
const { SEO_START, SEO_END, buildRestaurantSchema, renderSeoHead } = require('../scripts/apply-seo-config.cjs');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const head = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] || '';

function countMatches(pattern) {
  return (head.match(pattern) || []).length;
}

function metaContent(name) {
  const match = head.match(new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]*)"\\s*/?>`, 'i'));
  return match?.[1] || '';
}

function propertyContent(property) {
  const match = head.match(new RegExp(`<meta\\s+property="${property}"\\s+content="([^"]*)"\\s*/?>`, 'i'));
  return match?.[1] || '';
}

function linkHref(rel) {
  const match = head.match(new RegExp(`<link\\s+rel="${rel}"\\s+href="([^"]*)"[^>]*>`, 'i'));
  return match?.[1] || '';
}

test('public page has one complete SEO metadata package', () => {
  const expectedSeoBlock = renderSeoHead(siteConfig);
  assert.ok(head.includes(SEO_START), 'SEO block should be marked as generated from siteConfig');
  assert.ok(head.includes(SEO_END), 'SEO block should close its generated marker');
  assert.ok(head.includes(expectedSeoBlock), 'SEO head markup should match the centralized siteConfig renderer');

  assert.equal(countMatches(/<title>/gi), 1);
  assert.match(head, new RegExp(`<title>${siteConfig.title}</title>`));
  assert.equal(countMatches(/<meta\s+name="description"/gi), 1);
  assert.equal(metaContent('description'), siteConfig.description);
  assert.equal(linkHref('canonical'), siteConfig.siteUrl);

  assert.equal(propertyContent('og:type'), 'website');
  assert.equal(propertyContent('og:title'), siteConfig.title);
  assert.equal(propertyContent('og:description'), siteConfig.socialDescription);
  assert.equal(propertyContent('og:url'), siteConfig.siteUrl);
  assert.equal(propertyContent('og:image'), withSiteUrl(siteConfig.ogImage));
  assert.equal(propertyContent('og:image:type'), siteConfig.ogImageType);
  assert.equal(propertyContent('og:image:width'), String(siteConfig.ogImageWidth));
  assert.equal(propertyContent('og:image:height'), String(siteConfig.ogImageHeight));
  assert.equal(propertyContent('og:image:alt'), siteConfig.socialImageAlt);

  assert.equal(metaContent('twitter:card'), 'summary_large_image');
  assert.equal(metaContent('twitter:url'), siteConfig.siteUrl);
  assert.equal(metaContent('twitter:title'), propertyContent('og:title'));
  assert.equal(metaContent('twitter:description'), propertyContent('og:description'));
  assert.equal(metaContent('twitter:image'), propertyContent('og:image'));
  assert.equal(metaContent('twitter:image:alt'), siteConfig.socialImageAlt);
});

test('public page links favicon assets and valid Restaurant JSON-LD', () => {
  assert.equal(linkHref('icon'), siteConfig.favicon);
  assert.equal(linkHref('apple-touch-icon'), siteConfig.appleTouchIcon);
  assert.equal(linkHref('manifest'), siteConfig.manifest);

  for (const file of [
    path.join('public', siteConfig.favicon),
    path.join('public', siteConfig.appleTouchIcon),
    path.join('public', siteConfig.manifest),
    path.join('public', siteConfig.ogImage)
  ]) {
    assert.ok(fs.existsSync(path.join(root, file)), `${file} should exist`);
  }

  const schemaMatch = head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  assert.ok(schemaMatch, 'Restaurant JSON-LD should be present');
  const schema = JSON.parse(schemaMatch[1]);
  assert.deepEqual(schema, buildRestaurantSchema(siteConfig));
  assert.equal(schema['@context'], 'https://schema.org');
  assert.equal(schema['@type'], 'Restaurant');
  assert.equal(schema.name, siteConfig.restaurantName);
  assert.deepEqual(schema.servesCuisine, siteConfig.servesCuisine);
  assert.equal(schema.url, siteConfig.siteUrl);
  assert.equal(schema.image, withSiteUrl(siteConfig.ogImage));
  assert.equal(schema.telephone, siteConfig.phone.e164);
  assert.equal(schema.address.streetAddress, siteConfig.address.streetAddress);
  assert.deepEqual(schema.openingHours, siteConfig.openingHours);
  assert.equal(schema.priceRange, siteConfig.priceRange);
  assert.equal(schema.acceptsReservations, true);
});

test('production exposes crawl instructions and a canonical sitemap', () => {
  const robots = fs.readFileSync(path.join(root, 'public', 'robots.txt'), 'utf8');
  const sitemap = fs.readFileSync(path.join(root, 'public', 'sitemap.xml'), 'utf8');

  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^Disallow: \/admin\/$/m);
  assert.match(robots, /^Disallow: \/api\/$/m);
  assert.match(robots, /^Sitemap: https:\/\/royals-resto\.com\/sitemap\.xml$/m);
  assert.match(sitemap, /<loc>https:\/\/royals-resto\.com\/<\/loc>/);
});

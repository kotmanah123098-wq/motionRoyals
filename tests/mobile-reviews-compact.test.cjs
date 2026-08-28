const assert = require('node:assert/strict');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

function read(file) {
  return readHtmlWithScripts(file);
}

function functionBody(html, name) {
  const start = html.lastIndexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} should exist`);
  const brace = html.indexOf('{', start);
  let depth = 0;
  for (let index = brace; index < html.length; index += 1) {
    if (html[index] === '{') depth += 1;
    if (html[index] === '}') depth -= 1;
    if (depth === 0) return html.slice(brace + 1, index);
  }
  throw new Error(`Could not parse ${name}`);
}

test('mobile reviews use equal near-full-width cards with clamped content', () => {
  const html = read('index.html');

  assert.ok(html.includes('#reviews .reviews-shell{max-width:100%;padding-left:10px;padding-right:10px}'));
  assert.ok(html.includes('#rev-grid{grid-template-columns:minmax(0,1fr);gap:14px'));
  assert.ok(html.includes('.rc{width:100%;height:255px;padding:22px 19px'));
  assert.match(html, /\.review-text\{font-size:1rem;[^}]*-webkit-line-clamp:4/);
  assert.match(html, /\.review-author\{[^}]*margin-top:auto/);
  assert.ok(html.includes('.menu-details-sheet.review-details-mode{padding:12px;align-items:flex-end}'));
});

test('mobile reviews initially show three cards and expose an accessible expansion control', () => {
  const html = read('index.html');
  const renderPublicReviews = functionBody(html, 'renderPublicReviews');
  const updateReviewsDisclosure = functionBody(html, 'updateReviewsDisclosure');
  const toggleMobileReviews = functionBody(html, 'toggleMobileReviews');

  assert.match(html, /id="reviews-toggle"[^>]*aria-controls="rev-grid"[^>]*aria-expanded="false"[^>]*onclick="toggleMobileReviews\(\)"/);
  assert.match(html, /#reviews:not\(\.reviews-expanded\) #rev-grid \.rc:nth-child\(n\+4\)\{display:none\}/);
  assert.match(renderPublicReviews, /updateReviewsDisclosure\(all\.length\)/);
  assert.match(updateReviewsDisclosure, /reviewCount <= 3/);
  assert.match(updateReviewsDisclosure, /Згорнути відгуки/);
  assert.match(toggleMobileReviews, /rrMobileReviewsExpanded/);
});

test('wide reviews keep four equal-height cards and fluid intermediate grids', () => {
  const html = read('index.html');

  assert.ok(html.includes('.reviews-shell{max-width:1580px'));
  assert.ok(html.includes('grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:1fr;align-items:stretch'));
  assert.match(html, /\.rc\{[^}]*height:310px;[^}]*display:flex;flex-direction:column/);
  assert.match(html, /@media\(min-width:768px\) and \(max-width:959px\)[\s\S]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(html, /@media\(min-width:960px\) and \(max-width:1199px\)[\s\S]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
});

test('each review exposes the existing details modal through a semantic button', () => {
  const html = read('index.html');
  const renderPublicReviews = functionBody(html, 'renderPublicReviews');
  const openReviewDetails = functionBody(html, 'openReviewDetails');
  const renderReviewThread = functionBody(html, 'renderReviewThread');

  assert.match(renderPublicReviews, /class="review-more" aria-haspopup="dialog" aria-controls="menu-details-modal"/);
  assert.match(renderPublicReviews, /hasRestaurantReply \? 'читати відгук і відповідь' : 'читати повністю'/);
  assert.doesNotMatch(renderPublicReviews, /renderReviewThread\(r/);
  assert.doesNotMatch(renderPublicReviews, /<article[^>]*(?:role="button"|onclick=|onkeydown=)/);
  assert.doesNotMatch(html, /updateReviewOverflow|scheduleReviewOverflowCheck|review-interactive/);
  assert.match(openReviewDetails, /menu-details-modal/);
  assert.match(openReviewDetails, /review-details-mode/);
  assert.match(openReviewDetails, /renderReviewThread\(review\)/);
  assert.match(renderReviewThread, /review-details-replies/);
});

test('reviews changes do not alter admin moderation or menu rating behavior', () => {
  const publicHtml = read('index.html');
  const adminHtml = read('admin.html');
  const renderPublicMenuCard = functionBody(publicHtml, 'renderPublicMenuCard');

  assert.doesNotMatch(renderPublicMenuCard, /mc-rating|★★★★★|★★★★☆|toFixed\(1\)/);
  assert.match(publicHtml, /id="review-modal"/);
  assert.match(publicHtml, /id="menu-details-modal"/);
  assert.match(adminHtml, /function approveReview\(id\)/);
  assert.match(adminHtml, /Відповісти та схвалити/);
});

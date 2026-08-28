const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

const root = path.join(__dirname, '..');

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

for (const file of ['index.html', 'admin.html']) {
  test(`${file} exposes moderated guest review form without manual age`, () => {
    const html = read(file);
    assert.match(html, /Написати відгук/);
    assert.match(html, /id="review-modal"/);
    assert.match(html, /id="rv-name"/);
    assert.match(html, /id="rv-txt"/);
    assert.match(html, /Дякуємо, ваш відгук дуже важливий для нас\./);
    assert.doesNotMatch(html, /скільки днів/i);
  });

  test(`${file} does not render review cities`, () => {
    const html = read(file);
    assert.doesNotMatch(html, /c:"(?:Київ|Ужгород|Львів|Харків|Мукачево|Івано-Франківськ)"/);
    assert.doesNotMatch(html, /\$\{esc\(r\.c/);
  });
}

test('admin review moderation supports approve-only and reply-and-approve flows', () => {
  const html = read('admin.html');
  assert.match(html, /function approveReview\(id\)/);
  assert.match(html, /status: 'approved'/);
  assert.match(html, /Відповісти та схвалити/);
  assert.match(html, /Опублікувати відповідь/);
  assert.match(html, /Відповідь на вашу відповідь/);
  assert.match(html, /function approveReviewReply\(id\)/);
  assert.match(html, /function delReview\(id\)/);
  assert.doesNotMatch(html, /updReview|editReview|saveReview/);
});

test('admin review list expands full moderation details inline without a modal', () => {
  const html = read('admin.html');
  const renderAdmReviews = functionBody(html, 'renderAdmReviews');
  const renderAdmReviewExpanded = functionBody(html, 'renderAdmReviewExpanded');
  const renderAdmReviewActions = functionBody(html, 'renderAdmReviewActions');

  assert.doesNotMatch(html, /id="adm-review-modal"/);
  assert.doesNotMatch(html, /id="adm-review-detail"/);
  assert.match(html, /let activeAdmReviewId = null;/);
  assert.match(html, /function reviewHasRestaurantReply\(review\)/);
  assert.match(html, /function toggleAdmReviewDetail\(id\)/);
  assert.match(html, /function renderAdmReviewExpanded\(review\)/);
  assert.match(renderAdmReviews, /class="adm-review-card\$\{expanded \? ' adm-review-card-expanded' : ''\}"/);
  assert.match(renderAdmReviews, /onclick="toggleAdmReviewDetail\('\$\{r\.id\}'\)"/);
  assert.match(renderAdmReviews, /aria-expanded="\$\{expanded \? 'true' : 'false'\}"/);
  assert.match(renderAdmReviews, /Є відповідь ресторану/);
  assert.match(renderAdmReviews, /renderAdmReviewExpanded\(r\)/);
  assert.match(renderAdmReviewExpanded, /renderAdmReplyThread\(review\)/);
  assert.match(renderAdmReviewExpanded, /renderAdmReviewActions\(review\)/);
  assert.match(renderAdmReviewExpanded, /onclick="event\.stopPropagation\(\)"/);
  assert.match(renderAdmReviewActions, /event\.stopPropagation\(\);approveReview/);
  assert.match(renderAdmReviewActions, /event\.stopPropagation\(\);toggleAdminReplyBox/);
  assert.match(renderAdmReviewActions, /event\.stopPropagation\(\);delReview/);
  assert.match(html, /function refreshOpenAdmReviewDetail/);
});

test('public reviews use semantic buttons with the existing details modal', () => {
  const html = read('index.html');
  const renderPublicReviews = functionBody(html, 'renderPublicReviews');
  const openReviewDetails = functionBody(html, 'openReviewDetails');
  const renderReviewThread = functionBody(html, 'renderReviewThread');
  const reviewRestaurantReplies = functionBody(html, 'reviewRestaurantReplies');

  assert.match(renderPublicReviews, /<article[^>]*data-review-index="\$\{index\}"/);
  assert.match(renderPublicReviews, /<button type="button" class="review-more" aria-haspopup="dialog" aria-controls="menu-details-modal" onclick="openReviewDetails\(event, \$\{index\}\)"/);
  assert.doesNotMatch(renderPublicReviews, /<article[^>]*(?:role="button"|onclick=|onkeydown=)/);
  assert.doesNotMatch(html, /function updateReviewOverflow|function handleReviewCardKey|scrollHeight > text\.clientHeight/);
  assert.match(openReviewDetails, /menu-details-modal/);
  assert.match(openReviewDetails, /review-details-mode/);
  assert.match(openReviewDetails, /renderReviewThread\(review\)/);
  assert.match(renderReviewThread, /review-restaurant-reply/);
  assert.match(renderReviewThread, /Відповідь ресторану/);
  assert.match(reviewRestaurantReplies, /reply\.author_type === 'admin'/);
  assert.doesNotMatch(html, /id="review-details-modal"/);
  assert.match(html, /function openReviewDetails\(event, reviewIndex\)/);
  assert.doesNotMatch(html, /function submitReviewReply/);
  assert.doesNotMatch(html, /function openReviewReplyForm/);
  assert.doesNotMatch(html, /Ваша відповідь/);
  assert.doesNotMatch(html, /Напишіть повідомлення ресторану/);
  assert.doesNotMatch(html, /Надіслано на модерацію/);
  assert.doesNotMatch(html, /parent_reply_id: parentReplyId/);
});

test('review typography stays readable while card text remains clamped', () => {
  const html = read('index.html');
  assert.match(html, /\.review-text\{font-family:var\(--guest-font\);font-size:1\.13rem;[^}]*font-style:normal[^}]*-webkit-line-clamp:4/);
  assert.match(html, /\.review-more\{[^}]*font-size:\.64rem/);
  assert.match(html, /\.review-author-name\{font-family:var\(--guest-font\);font-size:1\.02rem;font-weight:600/);
  assert.match(html, /\.review-author-age\{[^}]*font-size:\.86rem/);
  assert.match(html, /\.review-details-text\{font-size:1\.18rem/);
});

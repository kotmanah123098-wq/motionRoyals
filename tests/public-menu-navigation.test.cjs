const assert = require('node:assert/strict');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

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

test('main public menu boots fully and category controls can still switch views', () => {
  const html = readHtmlWithScripts('index.html');
  const rrLoadMenu = functionBody(html, 'rrLoadMenu');
  const preferredMenuCategory = functionBody(html, 'preferredMenuCategory');
  const prepareInitialMenuCategory = functionBody(html, 'prepareInitialMenuCategory');
  const renderPublicMenu = functionBody(html, 'renderPublicMenu');
  const updatePublicMenuTabsActive = functionBody(html, 'updatePublicMenuTabsActive');

  assert.match(html, /let menuViewMode = 'all'/);
  assert.match(html, /currentMenuCat: null/);
  assert.match(html, /function showFullMenu\(\)/);
  assert.match(html, /renderPublicMenu\('all'\)/);
  assert.match(rrLoadMenu, /const renderCategory = prepareInitialMenuCategory\(\);/);
  assert.match(rrLoadMenu, /initialFullMenuBoot = initialMenuBoot/);
  assert.match(rrLoadMenu, /renderPublicMenu\('all', \{[\s\S]*renderAllImmediately: true/);
  assert.match(rrLoadMenu, /renderPublicMenu\(renderCategory\)/);
  assert.doesNotMatch(preferredMenuCategory, /menuByCategory\.mangal|return 'mangal'|return categories\[0\] \|\| 'mangal'/);
  assert.match(preferredMenuCategory, /return categories\[0\] \|\| ''/);
  assert.match(prepareInitialMenuCategory, /menuViewMode = 'category'/);
  assert.match(prepareInitialMenuCategory, /return category/);
  assert.match(updatePublicMenuTabsActive, /button\.classList\.toggle\('on', isActive\)/);
  assert.match(renderPublicMenu, /if \(!qrMode\) updatePublicMenuTabsActive\(rrState\.currentMenuCat\)/);
  assert.doesNotMatch(renderPublicMenu, /mobileFlow && cat === 'all'|qrMode && cat === 'all'|categoryOnlyFlow/);
  assert.match(renderPublicMenu, /if \(!cat\) cat = 'all'/);
  assert.match(renderPublicMenu, /menuViewMode = cat && cat !== 'all' \? 'category' : 'all'/);
  assert.match(html, /function renderPublicMenuSection\(/);
  assert.doesNotMatch(html, /id="full-menu-btn"|>Повне меню<\/button>/);
  assert.match(html, /function buildMenuRenderQueue\(/);
  assert.match(html, /if \(cat && cat !== 'all'\)/);
  assert.match(html, /return availableMenuCategories\(\)\.flatMap\(category =>/);
  assert.match(html, /buildMenuRenderQueue\(menuViewMode === 'category' \? rrState\.currentMenuCat : 'all'/);
});

test('menu item image helper accepts image_url and normalizes menu image paths', () => {
  const html = readHtmlWithScripts('index.html');
  const getMenuItemImageUrl = functionBody(html, 'getMenuItemImageUrl');
  const normalizeMenuImagePath = functionBody(html, 'normalizeMenuImagePath');
  const renderPublicMenuCard = functionBody(html, 'renderPublicMenuCard');

  assert.match(getMenuItemImageUrl, /item\?\.image_url \|\| item\?\.imageUrl \|\| item\?\.image \|\| item\?\.photo \|\| item\?\.imagePath/);
  assert.ok(normalizeMenuImagePath.includes("raw.replace(/\\\\/g, '/')"));
  assert.ok(normalizeMenuImagePath.includes("replace(/^\\/public\\/images\\/menu\\//i, '/images/menu/')"));
  assert.ok(normalizeMenuImagePath.includes("replace(/^\\/+images\\/menu\\//i, '/images/menu/')"));
  assert.match(renderPublicMenuCard, /const imageUrl = getMenuItemImageUrl\(it\)/);
  assert.doesNotMatch(renderPublicMenuCard, /preloadCategory|preloadImage|eagerCategory/);
  assert.match(renderPublicMenuCard, /const imageMarkup = imageUrl \? `<img \$\{menuImageAttrs\(imageUrl, it\.name \|\| ''\)\}\/>` : ''/);
  assert.match(renderPublicMenuCard, /<div class="mc-iw\$\{isDrinksCategory \? ' mc-iw--drinks' : ''\}">\$\{imageMarkup\}<\/div>/);
  assert.match(html, /<img \$\{attrs\}\/>/);
});

test('public menu navigation follows the requested category order', () => {
  const html = readHtmlWithScripts('index.html');
  const menuNav = html.match(/<div class="menu-tabs"[\s\S]*?<\/div>/);

  assert.ok(menuNav, 'menu navigation should be present');
  assert.doesNotMatch(menuNav[0], /Повне меню|full-menu-btn/, 'category navigation should not expose a full-menu button');
  assert.doesNotMatch(menuNav[0], /\brv\b/, 'sticky menu navigation should not depend on reveal timing');
  assert.ok(
    menuNav[0].indexOf("swTab('mangal'") <
      menuNav[0].indexOf("swTab('vertel'") &&
      menuNav[0].indexOf("swTab('vertel'") <
      menuNav[0].indexOf("swTab('ryba'") &&
      menuNav[0].indexOf("swTab('ryba'") <
      menuNav[0].indexOf("swTab('salaty'") &&
      menuNav[0].indexOf("swTab('salaty'") <
      menuNav[0].indexOf("swTab('zakusky'"),
    'navigation should be mangal, vertel, ryba, salaty, zakusky'
  );
});

test('menu tabs background hugs the controls and animated icons stay out of navigation', () => {
  const html = readHtmlWithScripts('index.html');
  const menuNav = html.match(/<div class="menu-tabs"[\s\S]*?<\/div>/);

  assert.match(html, /\.menu-tabs\{[^}]*width:fit-content/);
  assert.match(html, /@keyframes menuFireFlicker/);
  assert.match(html, /@keyframes menuLambBob/);
  assert.match(html, /function renderMenuCategoryTitle\(/);
  assert.match(html, /const DEFAULT_CATEGORY_VISUALS = \{/);
  assert.match(html, /salaty:\s*\{\s*icon:\s*'🥗',\s*motion:\s*'float'\s*\}/);
  assert.match(html, /mangal:\s*\{\s*icon:\s*'🔥',\s*motion:\s*'flicker'\s*\}/);
  assert.match(html, /vertel:\s*\{\s*icon:\s*'🐑',\s*motion:\s*'bob'\s*\}/);
  assert.match(html, /rrApplyPublicCategoryVisuals\(data\.categoryVisuals\)/);
  assert.match(html, /motion-\$\{esc\(visual\.motion\)\}/);
  assert.match(html, /\.menu-title-icon\.motion-float/);
  assert.match(html, /\.menu-title-icon\.motion-flicker/);
  assert.match(html, /\.menu-title-icon\.motion-bob/);
  assert.match(html, /\.menu-title-icon\.motion-none/);
  assert.match(html, /\.menu-title-icon\.salad/);
  assert.match(html, /\.menu-title-icon\.fish/);
  assert.match(html, /@keyframes menuIconFloat/);
  assert.ok(menuNav, 'menu navigation should be present');
  assert.doesNotMatch(menuNav[0], /\brv\b/, 'sticky menu navigation should stay visible during fast scroll');
  assert.doesNotMatch(menuNav[0], /menu-title-icon/);
});

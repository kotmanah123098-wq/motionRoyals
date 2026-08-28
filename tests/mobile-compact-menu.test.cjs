const assert = require('node:assert/strict');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

function readIndex() {
  return readHtmlWithScripts('index.html');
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

test('mobile menu uses compact two-column cards without inline rating text', () => {
  const html = readIndex();
  const renderPublicMenuCard = functionBody(html, 'renderPublicMenuCard');

  assert.match(html, /#mgrid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important;gap:5px!important\}/);
  assert.match(html, /@media\(max-width:340px\)[\s\S]*#mgrid\{grid-template-columns:minmax\(0,1fr\)!important\}/);
  assert.match(html, /\.mc-dc,\.mc-ing\{display:none\}/);
  assert.match(html, /\.mc-nm\{[^}]*-webkit-line-clamp:2/);
  assert.match(html, /#menu>div\{[^}]*padding-left:4px!important[^}]*padding-right:4px!important/);
  assert.match(html, /#mgrid\{[^}]*gap:5px!important/);
  assert.match(html, /\.mc-iw,\.mc-img\{height:clamp\(142px,36vw,154px\)\}/);
  assert.match(html, /\.mc\{max-width:100%;[^}]*contain:layout paint/);
  assert.match(html, /\.mc-bd\{height:70px;padding:7px 9px 8px;display:grid;grid-template-rows:minmax\(0,1fr\) auto\}/);
  assert.match(html, /\.mc-nm\{font-size:\.84rem;line-height:1\.15[^}]*-webkit-line-clamp:2[^}]*min-height:0/);
  assert.match(html, /\.mc-bd>div:last-child\{align-self:end/);
  assert.match(html, /\.mc-pr\{[^}]*white-space:nowrap/);
  assert.match(renderPublicMenuCard, /role="button"/);
  assert.match(renderPublicMenuCard, /tabindex="0"/);
  assert.match(renderPublicMenuCard, /onclick="openMenuDetails/);
  assert.match(renderPublicMenuCard, /onkeydown="handleMenuCardKey/);
  assert.doesNotMatch(renderPublicMenuCard, /mc-rating|★★★★★|★★★★☆|toFixed\(1\)/);
});

test('menu details sheet reuses loaded menu data and does not add per-click API calls', () => {
  const html = readIndex();
  const openMenuDetails = functionBody(html, 'openMenuDetails');
  const findMenuItemByKey = functionBody(html, 'findMenuItemByKey');

  assert.match(html, /id="menu-details-modal"/);
  assert.match(html, /class="mb menu-details-sheet"/);
  assert.match(html, /function menuDetailsImage\(/);
  assert.match(findMenuItemByKey, /publicMenuCache \|\| rrState\.menuItems/);
  assert.doesNotMatch(openMenuDetails, /rrApi|fetch\(/);
  assert.match(openMenuDetails, /menu-details-price/);
  assert.match(openMenuDetails, /menu-details-weight/);
  assert.match(openMenuDetails, /item\.description/);
  assert.match(openMenuDetails, /item\.ingredients/);
  assert.match(html, /function closeMenuDetails\(/);
  assert.match(html, /Escape'\) closeMenuDetails\(\)/);
});

test('mobile menu prepares the complete menu and keeps bottom category navigation', () => {
  const html = readIndex();
  const rrLoadMenu = functionBody(html, 'rrLoadMenu');
  const renderPublicMenu = functionBody(html, 'renderPublicMenu');
  const renderMobileCategoryOverview = functionBody(html, 'renderMobileCategoryOverview');
  const renderMobileCategoryNavigation = functionBody(html, 'renderMobileCategoryNavigation');
  const openMobileMenuCategory = functionBody(html, 'openMobileMenuCategory');
  const scrollMobileMenuToCategory = functionBody(html, 'scrollMobileMenuToCategory');
  const showFullMenu = functionBody(html, 'showFullMenu');
  const appendMenuBatch = functionBody(html, 'appendMenuBatch');

  assert.match(html, /function isMobileMenuFlow\(\)/);
  assert.match(html, /currentMenuCat: null/);
  assert.match(html, /function preferredMenuCategory\(/);
  assert.match(html, /function ensureCurrentMenuCategory\(/);
  assert.match(rrLoadMenu, /const renderCategory = prepareInitialMenuCategory\(\);/);
  assert.match(rrLoadMenu, /if \(initialFullMenuBoot\)[\s\S]*renderPublicMenu\('all', \{[\s\S]*renderAllImmediately: true/, 'mobile boot should build the complete menu before reveal');
  assert.doesNotMatch(renderPublicMenu, /mobileFlow && cat === 'all'|categoryOnlyFlow/);
  assert.match(renderMobileCategoryOverview, /renderPublicMenu\('all'\)/);
  assert.match(renderMobileCategoryNavigation, /className = 'mobile-category-nav'/);
  assert.doesNotMatch(renderMobileCategoryNavigation, /dataset\.menuCategory = 'all'|Повне меню|openMobileFullMenu/);
  assert.match(renderMobileCategoryNavigation, /aria-pressed/);
  assert.match(renderMobileCategoryNavigation, /is-active/);
  assert.match(renderMobileCategoryNavigation, /menuCategoryLabel\(category\)\.toUpperCase\(\)/);
  assert.doesNotMatch(renderMobileCategoryNavigation, /renderMenuCategoryTitle|mobile-category-count|items\.length|позицій/);
  assert.match(appendMenuBatch, /appendMobileCategoryNavigation\(state\.grid\)/);
  assert.match(html, /function updateMobileCategoryNavigationActive\(/);
  assert.match(scrollMobileMenuToCategory, /menu-category\[data-menu-category\]/);
  assert.match(scrollMobileMenuToCategory, /scrollIntoView\(\{ block: 'start'/);
  assert.match(html, /\.mobile-category-nav\{[^}]*grid-column:1\/-1/);
  assert.match(html, /\.mobile-category-nav\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
  assert.match(html, /\.mobile-category-nav\{[^}]*max-height:min\(408px,54svh\)/);
  assert.match(html, /\.mobile-category-nav\{[^}]*overflow-y:auto/);
  assert.match(html, /\.mobile-category-nav\{[^}]*overscroll-behavior-y:auto/);
  assert.match(html, /\.mobile-category-card\{[^}]*min-height:96px/);
  assert.match(html, /\.mobile-category-card\{[^}]*border:0/);
  assert.match(html, /@media\(max-width:767px\)\{[\s\S]*#menu\{padding-bottom:20px!important\}/);
  assert.match(html, /\.mobile-category-card\[data-menu-category="mangal"\]\{--category-image:url/);
  assert.match(html, /\.mobile-category-card\[data-menu-category="napoi"\]\{--category-image:url/);
  assert.match(html, /\.mobile-category-card::before\{[^}]*linear-gradient/);
  assert.match(html, /\.mobile-category-card\.is-active/);
  assert.match(openMobileMenuCategory, /if \(menuViewMode === 'all'\)/);
  assert.match(openMobileMenuCategory, /updateMobileCategoryNavigationActive\(category\)/);
  assert.match(openMobileMenuCategory, /scrollMobileMenuToCategory\(category\)/);
  assert.match(openMobileMenuCategory, /renderPublicMenu\(category\)/);
  assert.match(openMobileMenuCategory, /scrollMobileMenuToActiveCategory\(\)/);
  assert.doesNotMatch(openMobileMenuCategory, /rrApi|fetch\(/);
  assert.match(showFullMenu, /renderPublicMenu\('all'\)/);
  assert.doesNotMatch(showFullMenu, /openMobileMenuCategory/);
  assert.doesNotMatch(renderPublicMenu, /mobile-menu-back/);
  assert.match(renderPublicMenu, /mobile-category-heading/);
  assert.match(renderPublicMenu, /buildMenuRenderQueue\(menuViewMode === 'category' \? rrState\.currentMenuCat : 'all'/);
});

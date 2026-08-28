const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts, root } = require('./html-with-scripts.cjs');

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

test('public menu uses a hybrid idle card render with ahead-of-viewport image activation', () => {
  const html = readHtmlWithScripts('index.html');
  const scheduleMenuDataLoad = functionBody(html, 'scheduleMenuDataLoad');
  const renderPublicMenu = functionBody(html, 'renderPublicMenu');
  const rrLoadMenu = functionBody(html, 'rrLoadMenu');
  const waitForFullMenuReadyForReveal = functionBody(html, 'waitForFullMenuReadyForReveal');
  const fullMenuDomIsReady = functionBody(html, 'fullMenuDomIsReady');
  const menuImageAttrs = functionBody(html, 'menuImageAttrs');
  const renderPublicMenuCard = functionBody(html, 'renderPublicMenuCard');
  const preloaderMarkup = html.match(/<div id="site-preloader"[\s\S]*?<\/div>\s*<\/div>/)?.[0] || '';

  assert.match(html, /function scheduleMenuDataLoad\(/, 'menu API load should be owned by one startup scheduler');
  assert.match(html, /class="menu-booting"/, 'the public shell should stay hidden behind the menu preloader');
  assert.match(html, /id="site-preloader"/, 'the public shell should show a branded preloader while menu data is prepared');
  assert.match(html, /class="site-preloader-crown"/, 'preloader should use a lightweight custom crown animation');
  assert.match(preloaderMarkup, /<svg viewBox="0 0 96 60"/, 'preloader crown should use a compact branded SVG silhouette');
  assert.match(preloaderMarkup, /site-preloader-crown-(shell|base|facet|rim|shine)/, 'preloader crown should retain its restrained metal detailing');
  assert.match(html, /class="site-preloader-embers"/, 'preloader should use small ember dots instead of text');
  assert.doesNotMatch(preloaderMarkup, /site-preloader-mark|site-preloader-title|site-preloader-text|Готуємо меню|Завантаження/, 'preloader should not use text or the old spinner mark');
  assert.match(html, /function revealMenuReadySite\(/, 'the site should reveal only after menu rendering is ready');
  assert.match(html, /let publicMenuCache = null;/, 'menu data should be cached for the current page session');
  assert.match(html, /let publicMenuLoadPromise = null;/, 'parallel menu loads should share one in-flight promise');
  assert.match(rrLoadMenu, /if \(publicMenuLoadPromise\) return publicMenuLoadPromise;/, 'duplicate menu API calls should reuse the in-flight request');
  assert.match(rrLoadMenu, /let nextItems = publicMenuCache;/, 'menu loader should use session cache after the first successful load');
  assert.match(rrLoadMenu, /publicMenuCache = nextItems;/, 'menu loader should store fetched or fallback data in session cache');
  assert.match(rrLoadMenu, /const initialMenuBoot = !publicMenuRenderedSignature;/, 'initial menu boot mode should be captured once');
  assert.match(rrLoadMenu, /initialFullMenuBoot = initialMenuBoot/, 'main and QR pages should share the complete-menu boot path');
  assert.match(rrLoadMenu, /\(isQrMenuPage\(\) \|\| isMobileMenuFlow\(\)\) \? 'mobile' : 'desktop'/, 'viewport mode should be captured for readiness without changing card layout');
  assert.match(rrLoadMenu, /renderPublicMenu\('all', \{ renderAllImmediately: true \}\)/, 'main-page boot should render every category immediately without promoting below-the-fold photos');
  assert.match(scheduleMenuDataLoad, /const loadMenu = \(\) => rrLoadMenu\(\);/, 'menu API should start as part of the first boot path');
  assert.doesNotMatch(scheduleMenuDataLoad, /window\.addEventListener\('load'/, 'menu API should not wait for window load');
  assert.doesNotMatch(scheduleMenuDataLoad, /scheduleIdleTask\(loadMenu/, 'menu API startup should not rely on idle time');
  assert.match(scheduleMenuDataLoad, /if \(publicMenuDataLoadScheduled\) return publicMenuLoadPromise \|\| Promise\.resolve\(\);/, 'menu API startup should be guarded against duplicates');
  assert.match(html, /const PUBLIC_MENU_RENDER_BATCH_SIZE = 10;/, 'menu cards should render in 8-12 item chunks');
  assert.match(html, /function scheduleIdleTask\(/, 'idle scheduling should have a setTimeout fallback');
  assert.match(html, /function buildMenuBatchFragment\(/, 'first menu batch should be prepared before replacing the grid');
  assert.match(html, /function appendMenuBatch\(/, 'menu cards should be appended in batches');
  assert.match(html, /const batchSize = state\.batchSize \|\| PUBLIC_MENU_RENDER_BATCH_SIZE;/, 'render batches should allow a full-category startup batch');
  assert.match(html, /let publicMenuRenderedViewKey = '';/, 'rendered menu view should be tracked for keep-alive behavior');
  assert.match(html, /let publicMenuRenderedSignature = '';/, 'rendered menu signature should be tracked for keep-alive behavior');
  assert.match(renderPublicMenu, /g\.querySelector\('\.mc'\)[\s\S]*return;/, 'same menu view should not be torn down and re-rendered while DOM is alive');
  assert.match(renderPublicMenu, /const firstFragment = buildMenuBatchFragment\(renderState\);[\s\S]*g\.replaceChildren\(firstFragment\);/, 'first menu batch should render immediately without an empty-grid gap');
  assert.match(renderPublicMenu, /batchSize: options\.renderAllImmediately \|\| menuViewMode === 'category'[\s\S]*\? Number\.POSITIVE_INFINITY[\s\S]*: PUBLIC_MENU_RENDER_BATCH_SIZE/, 'desktop boot and category views should render fully before the grid is revealed');
  assert.doesNotMatch(renderPublicMenu, /g\.textContent = '';/, 'menu grid should not be cleared before the first fragment is ready');
  assert.match(renderPublicMenu, /scheduleIdleTask\(\(\) => appendMenuBatch\(renderState\), \{ timeout: 80 \}\)/, 'remaining menu batches should stay idle-chunked');
  assert.match(renderPublicMenuCard, /const imageUrl = getMenuItemImageUrl\(it\);/, 'menu cards should read image_url through the shared helper');
  assert.doesNotMatch(renderPublicMenuCard, /preloadCategory|preloadImage|eagerCategory/, 'below-the-fold menu photos should never be promoted during boot');
  assert.match(renderPublicMenuCard, /const imageMarkup = imageUrl \? `<img \$\{menuImageAttrs\(imageUrl, it\.name \|\| ''\)\}\/>` : ''/, 'menu cards should use native lazy loading without preload intent');
  assert.match(renderPublicMenuCard, /<div class="mc-iw\$\{isDrinksCategory \? ' mc-iw--drinks' : ''\}">\$\{imageMarkup\}<\/div>/, 'menu card DOM should contain img src immediately');
  assert.match(menuImageAttrs, /this\.dataset\.loaded='true'/, 'loaded images should be marked so they stay loaded');
  assert.doesNotMatch(html, /removeAttribute\('src'\)|removeAttribute\('srcset'\)/, 'loaded images should not be unloaded on scroll');
  assert.match(html, /function menuImageAttrs\(/, 'menu images should use a shared loading helper');
  assert.match(html, /loading="lazy"/, 'menu photos should stay native-lazy even after activation');
  assert.match(menuImageAttrs, /const loading = preload \? 'eager' : 'lazy';/, 'shared helper retains explicit preload support outside ordinary menu cards');
  assert.match(menuImageAttrs, /const priority = preload \? 'high' : 'low';/, 'ordinary menu cards should resolve to low fetch priority');
  assert.match(html, /fetchpriority="low"/, 'menu photos should not compete with above-the-fold assets');
  assert.match(html, /width="600" height="400"/, 'menu photos should reserve a stable 3:2 slot');
  assert.match(html, /srcset="\$\{esc\(srcset\)\}"/, 'local menu photos should expose responsive srcset candidates');
  assert.match(html, /sizes="\$\{esc\(PUBLIC_MENU_IMAGE_SIZES\)\}"/, 'menu photos should advertise responsive sizes');
  assert.match(html, /const PUBLIC_MENU_IMAGE_ROOT_MARGIN = '1000px 0px';/, 'menu photos should start loading well before they enter the viewport');
  assert.match(html, /rootMargin: PUBLIC_MENU_IMAGE_ROOT_MARGIN/, 'the observer should use the configured ahead-of-viewport margin');
  assert.match(html, /function getMenuItemImageUrl\(item\)/, 'menu cards should use one helper for API and legacy image field names');
  assert.doesNotMatch(renderPublicMenuCard, /data-menu-img=/, 'public app cards should not depend on lazy data-menu-img placeholders');
  assert.match(fullMenuDomIsReady, /querySelectorAll\('\.mc'\)\.length === expectedItemCount/, 'full-menu readiness should compare rendered cards with the API item count');
  assert.match(fullMenuDomIsReady, /categories\.every\(category => renderedCategories\.has\(category\)\)/, 'full-menu readiness should require every API category section');
  assert.match(fullMenuDomIsReady, /mobile-category-nav \.mobile-category-card/, 'mobile readiness should include the bottom category navigation');
  assert.match(waitForFullMenuReadyForReveal, /publicInitialMenuBootMode !== 'desktop' && publicInitialMenuBootMode !== 'mobile'/, 'only main-page full menu modes should wait for the complete DOM');
  assert.match(waitForFullMenuReadyForReveal, /while \(!fullMenuDomIsReady\(expectedItemCount\)\)/, 'preloader should remain until all API menu cards exist');
  assert.match(waitForFullMenuReadyForReveal, /requestAnimationFrame\(\(\) => window\.requestAnimationFrame\(resolve\)\)/, 'main-page reveal should wait for the browser to paint the complete menu DOM');
  assert.match(html, /await scheduleMenuDataLoad\(\);[\s\S]*await waitForFullMenuReadyForReveal\(\);[\s\S]*revealMenuReadySite\(\);/, 'DOMContentLoaded should wait for menu data, complete full-menu DOM, and paint before revealing the public site');
  assert.match(html, /function scheduleSecondaryPublicDataLoad\(\)/, 'secondary public blocks should have a dedicated post-load scheduler');
  assert.match(html, /scheduleSecondaryPublicDataLoad\(\);/, 'secondary public blocks should be scheduled after menu startup');
  assert.match(html, /window\.addEventListener\('load', scheduleWhenIdle, \{ once: true \}\)/, 'reviews and settings should not compete with menu rendering or LCP');
  assert.doesNotMatch(html, /class="rv menu-tabs"/, 'sticky menu tabs should not start hidden behind reveal timing');
  assert.match(html, /class="menu-tabs"/, 'sticky menu tabs should remain visible during fast scroll');
});

test('public app owns menu image helpers without relying on legacy globals', () => {
  const app = fs.readFileSync(path.join(root, 'public/js/public-app.js'), 'utf8');
  const renderPublicMenuCard = functionBody(app, 'renderPublicMenuCard');
  const menuDetailsImage = functionBody(app, 'menuDetailsImage');

  assert.match(app, /function initMenuImages\(/);
  assert.match(app, /function menuImageAttrs\(/);
  assert.match(app, /function getMenuItemImageUrl\(item\)/);
  assert.match(renderPublicMenuCard, /const imageUrl = getMenuItemImageUrl\(it\);/);
  assert.match(renderPublicMenuCard, /<img \$\{menuImageAttrs\(imageUrl, it\.name \|\| ''\)\}\/>/);
  assert.match(menuDetailsImage, /menuPreferredImageSrc\(getMenuItemImageUrl\(item\)\)/);
});

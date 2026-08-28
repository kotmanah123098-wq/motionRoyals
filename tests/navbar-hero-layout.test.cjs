const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

const root = path.resolve(__dirname, '..');
const files = ['index.html', 'public/index.html'];
const heroFiles = ['index.html', 'public/index.html'];

test('public navbar stays transparent and removes the small brand block', () => {
  for (const file of files) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    const nav = html.match(/<!-- NAVBAR -->[\s\S]*?<\/nav>/)?.[0] ?? '';

    assert.ok(nav, `${file} should contain the public navbar`);
    assert.doesNotMatch(nav, /<span class="fi-ico"[\s\S]*?Royals[\s\S]*?Resto[\s\S]*?<\/a>/);
    assert.match(html, /#nav\.scrolled\{background:transparent;backdrop-filter:none;border-bottom:0;box-shadow:none\}/);
    assert.doesNotMatch(html, /classList\.toggle\('scrolled', scrollY > 60\)/);
  }
});

test('desktop nav links fill the bar organically after brand removal', () => {
  for (const file of files) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');

    assert.match(html, /#nav::before\{[^}]*linear-gradient/);
    assert.match(html, /\.nl\{[^}]*rgba\(245,234,216,\.9\)[^}]*text-shadow/);
    assert.match(html, /#nav-shell\{[^}]*justify-content:center/);
    assert.match(html, /#desk-links\{[^}]*flex:1[^}]*justify-content:space-evenly/);
  }
});

test('mobile nav uses compact horizontal links without burger drawer or booking CTA', () => {
  for (const file of files) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    const nav = html.match(/<!-- NAVBAR -->[\s\S]*?<\/nav>/)?.[0] ?? '';
    const mobileNav = nav.match(/<div id="mobile-top-links"[\s\S]*?<\/div>/)?.[0] ?? '';

    assert.ok(mobileNav, `${file} should contain the compact mobile nav`);
    assert.match(html, /#mobile-top-links\{[^}]*display:none[^}]*max-width:430px/);
    assert.match(html, /#desk-links,#nav-actions,#brg,#mob-nav\{display:none!important\}/);
    assert.match(html, /#mobile-top-links\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\);width:min\(100%,390px\);max-width:100%\}/);
    assert.match(html, /#mobile-top-links \.nl\{[^}]*min-width:0[^}]*white-space:nowrap/);
    assert.match(mobileNav, />Галерея</);
    assert.match(mobileNav, />Про нас</);
    assert.match(mobileNav, />Відгуки</);
    assert.match(mobileNav, />Контакти</);
    assert.doesNotMatch(mobileNav, />Home</);
    assert.doesNotMatch(mobileNav, />Меню</);
    assert.doesNotMatch(mobileNav, /Забронювати/);
    assert.doesNotMatch(nav, /id="brg"/);
    assert.doesNotMatch(nav, /id="mob-nav"/);
  }
});

test('hero logo group is centered independently from reveal animation offsets', () => {
  for (const file of heroFiles) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');

    assert.match(html, /\.hero-stage\{[^}]*align-items:center/);
    assert.match(html, /\.hero-content\{[^}]*transform:translateY\(18px\)/);
    assert.match(html, /<div class="hero-logo-focus-overlay" aria-hidden="true"><\/div>/);
    assert.match(html, /<div class="hero-logo-layer">/);
    assert.match(html, /<h1 class="sr-only">Royals Resto<\/h1>/);
    assert.match(html, /<div class="hero-logo-heading" aria-hidden="true">/);
  }
});

test('hero uses a static premium Royals Resto logo layer without animated video layers', () => {
  for (const file of heroFiles) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');

    assert.match(html, /<img class="hero-crown" src="\/assets\/brand\/royals-crown-premium\.png" alt="Золота корона Royals Resto" width="501" height="340" decoding="async" loading="eager" fetchpriority="high"\/>/);
    assert.match(html, /<h1 class="sr-only">Royals Resto<\/h1>/);
    assert.match(html, /<span class="ht hero-logo-royals">ROYALS<\/span>/);
    assert.match(html, /<span class="hero-logo-resto" aria-label="RESTO"><span>R<\/span><span>E<\/span><span>S<\/span><span>T<\/span><span>O<\/span><\/span>/);
    assert.match(html, /\.hero-logo-focus-overlay\{[^}]*radial-gradient/);
    assert.match(html, /\.hero-logo-resto-row::before,\.hero-logo-resto-row::after\{[^}]*linear-gradient/);
    assert.match(html, /\.hero-logo-layer\{[^}]*display:flex[^}]*flex-direction:column[^}]*align-items:center[^}]*text-align:center/);
    assert.match(html, /\.hero-logo-heading\{[^}]*display:flex[^}]*flex-direction:column[^}]*align-items:center[^}]*text-align:center/);
    assert.match(html, /\.hero-logo-resto-row\{[^}]*display:grid[^}]*grid-template-columns:minmax\(72px,1fr\) auto minmax\(72px,1fr\)/);
    assert.match(html, /\.hero-logo-resto\{[^}]*display:inline-grid[^}]*grid-auto-flow:column/);
    assert.doesNotMatch(html, /\.hero-logo-resto\{[^}]*text-indent/);
    assert.doesNotMatch(html, /\.hero-logo-resto\{[^}]*margin-left/);
    assert.doesNotMatch(html, /\.hero-logo-resto\{[^}]*padding-left/);
    assert.match(html, /\.hero-crown\{[^}]*animation:crownFloat 4\.8s ease-in-out infinite,crownGlow 3\.6s ease-in-out infinite/);
    assert.match(html, /\.hero-crown-spark\{[^}]*animation:crownSpark 6\.8s ease-in-out infinite/);
    assert.match(html, /@keyframes crownFloat\{/);
    assert.match(html, /@keyframes crownGlow\{/);
    assert.match(html, /@keyframes crownSpark\{/);
    assert.match(html, /@media\(prefers-reduced-motion:reduce\)\{[^}]*\.hero-crown,\s*\.hero-crown-spark\{animation:none!important/);
    assert.doesNotMatch(html, /font-size:clamp\(2\.2rem,5\.5vw,3\.8rem\);color:var\(--gold\);filter:drop-shadow\(0 0 18px rgba\(212,175,55,\.6\)\);display:block;margin-bottom:10px/);
    assert.doesNotMatch(html, /<span class="hero-crown">♛<\/span>/);
    assert.doesNotMatch(html, /<svg class="hero-crown"/);
    assert.doesNotMatch(html, /\.hero-crown \.crown-fill/);
    assert.doesNotMatch(html, /crownShimmer/);
    assert.doesNotMatch(html, /animated-logo/);
    assert.doesNotMatch(html, /logo-wrapper/);
    assert.doesNotMatch(html, /royals-resto-logo\.webm/);
    assert.doesNotMatch(html, /<video/);
    assert.doesNotMatch(html, /<div class="forge-logo/);
    assert.doesNotMatch(html, /forge-logo__/);
    assert.doesNotMatch(html, /forge-logo__backdrop/);
    assert.doesNotMatch(html, /forge-logo__smoke/);
    assert.doesNotMatch(html, /forge-logo__haze/);
    assert.doesNotMatch(html, /inset:-96px -50vw -62px/);
    assert.match(html, /@media\(prefers-reduced-motion:reduce\)\{/);
  }
});

test('old GSAP logo orchestration is removed from the public page', () => {
  for (const file of files) {
    const html = readHtmlWithScripts(file);

    assert.doesNotMatch(html, /ScrollTrigger\.min\.js/);
    assert.doesNotMatch(html, /gsap@3\/dist\/gsap\.min\.js/);
    assert.doesNotMatch(html, /initForgeLogoAnimation/);
    assert.doesNotMatch(html, /function buildAshParticles\(container, count\)/);
    assert.doesNotMatch(html, /logo\.dataset\.animationEngine = 'gsap'/);
    assert.doesNotMatch(html, /gsap\.ticker\.lagSmoothing/);
    assert.doesNotMatch(html, /tl\.add\('phase-crown-forge'/);
    assert.doesNotMatch(html, /tl\.add\('phase-impact-ash'/);
    assert.doesNotMatch(html, /promptPhase\('phase-crown-impact'\)/);
    assert.doesNotMatch(html, /gsap\.set\(crown,/);
    assert.doesNotMatch(html, /\.to\(crown,/);
    assert.doesNotMatch(html, /tl\.add\('phase3-final'/);
    assert.doesNotMatch(html, /\.to\(flames/);
    assert.doesNotMatch(html, /filter: 'blur\(5px\)'/);
    assert.doesNotMatch(html, /x: isMobile \? 110 : 172/);
    assert.doesNotMatch(html, /gsap\.set\(text,/);
    assert.doesNotMatch(html, /\.to\(text,/);
    assert.doesNotMatch(html, /\.to\(word, \{ x:/);
    assert.doesNotMatch(html, /function startIdleLoop\(\)/);
    assert.match(html, /if \('scrollRestoration' in history\) history\.scrollRestoration = 'manual'/);
  }
});

test('animated logo asset is not used by the static logo rollback', () => {
  const assetPath = path.join(root, 'public', 'assets', 'logo', 'royals-resto-logo.webm');

  assert.equal(fs.existsSync(assetPath), false, 'rolled back static logo should not keep the WebM asset');
});

test('hero stats sit lower without moving the title group', () => {
  for (const file of files) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');

    assert.match(html, /\.hero-stats\{[^}]*margin:66px auto 0/);
    assert.match(html, /<div class="rv d5 hero-stats">/);
  }
});

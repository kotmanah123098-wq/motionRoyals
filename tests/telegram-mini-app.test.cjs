const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const adapter = fs.readFileSync(path.join(root, 'public', 'js', 'telegram-mini-app.js'), 'utf8');
const styles = fs.readFileSync(path.join(root, 'public', 'css', 'telegram-mini-app.css'), 'utf8');
const publicHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const loader = publicHtml.match(/<script>\s*(\(function loadTelegramMiniAppOnlyInsideTelegram\(\)\{[\s\S]*?\}\(\)\);)\s*<\/script>/)?.[1] || '';

function runAdapter(webApp) {
  const bodyClasses = new Set();
  const properties = new Map();

  const context = {
    document: {
      body: {
        classList: {
          add(value) {
            bodyClasses.add(value);
          }
        }
      },
      documentElement: {
        style: {
          setProperty(name, value) {
            properties.set(name, value);
          }
        }
      }
    },
    window: {}
  };

  if (webApp) context.window.Telegram = { WebApp: webApp };
  vm.runInNewContext(adapter, context);

  return { bodyClasses, properties };
}

function runLoader({ search = '', hash = '', bridge = false } = {}) {
  const appended = [];
  const context = {
    location: { search, hash },
    window: {},
    document: {
      createElement(tagName) {
        return { tagName };
      },
      head: {
        appendChild(node) {
          appended.push(node);
        }
      }
    }
  };
  if (bridge) context.window.TelegramWebviewProxy = {};
  vm.runInNewContext(loader, context);
  return appended;
}

test('Telegram assets load only inside a detected Mini App context', () => {
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  assert.ok(loader, 'public page should include the conditional Telegram loader');
  assert.doesNotMatch(publicHtml, /<script src="https:\/\/telegram\.org/);
  assert.doesNotMatch(publicHtml, /<link rel="stylesheet" href="\/css\/telegram-mini-app\.css"/);
  assert.doesNotMatch(adminHtml, /telegram-web-app|telegram-mini-app/);
  assert.deepEqual(runLoader(), []);

  const appended = runLoader({ hash: '#tgWebAppData=signed-data&tgWebAppPlatform=tdesktop' });
  assert.equal(appended.length, 2);
  assert.equal(appended[0].href, '/css/telegram-mini-app.css');
  assert.equal(appended[1].src, 'https://telegram.org/js/telegram-web-app.js?63');
  appended[1].onload();
  assert.equal(appended.length, 3);
  assert.equal(appended[2].src, '/js/telegram-mini-app.js');

  assert.equal(runLoader({ bridge: true }).length, 2);
});

test('adapter is a no-op outside Telegram', () => {
  for (const webApp of [undefined, { platform: 'unknown' }]) {
    const result = runAdapter(webApp);
    assert.equal(result.bodyClasses.has('telegram-mini-app'), false);
    assert.equal(result.properties.size, 0);
  }
});

test('adapter initializes supported Telegram Mini App APIs without fullscreen', () => {
  const calls = [];
  let viewportHandler;
  const webApp = {
    platform: 'tdesktop',
    viewportHeight: 640,
    viewportStableHeight: 620,
    ready() {
      calls.push('ready');
    },
    expand() {
      calls.push('expand');
    },
    disableVerticalSwipes() {
      calls.push('disableVerticalSwipes');
    },
    onEvent(event, handler) {
      calls.push(`onEvent:${event}`);
      if (event === 'viewportChanged') viewportHandler = handler;
    }
  };

  const result = runAdapter(webApp);
  assert.equal(result.bodyClasses.has('telegram-mini-app'), true);
  assert.equal(result.properties.get('--royals-tg-viewport-height'), '620px');
  assert.deepEqual(calls, [
    'onEvent:viewportChanged',
    'ready',
    'expand',
    'disableVerticalSwipes'
  ]);

  webApp.viewportStableHeight = 700;
  viewportHandler();
  assert.equal(result.properties.get('--royals-tg-viewport-height'), '700px');
  assert.doesNotMatch(adapter, /requestFullscreen|fullscreenChanged|fullscreenFailed/);
});

test('Telegram CSS is strictly scoped and has no fullscreen diagnostic styles', () => {
  const scopedRules = styles.match(/body\.telegram-mini-app[^{}]*\{[^{}]*\}/g) || [];
  const unscopedContent = styles
    .replace(/body\.telegram-mini-app[^{}]*\{[^{}]*\}/g, '')
    .replace(/@media[^{]+\{/g, '')
    .replace(/[}\s]/g, '');

  assert.ok(scopedRules.length > 0);
  assert.equal(unscopedContent, '');
  assert.doesNotMatch(styles, /telegram-fullscreen|requestFullscreen/);

  for (const side of ['top', 'right', 'bottom', 'left']) {
    assert.match(styles, new RegExp(`--tg-safe-area-inset-${side}`));
    assert.match(styles, new RegExp(`--tg-content-safe-area-inset-${side}`));
  }
  assert.match(styles, /--tg-viewport-stable-height/);
});

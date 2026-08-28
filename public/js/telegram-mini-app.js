(function initializeTelegramMiniApp() {
  'use strict';

  const webApp = window.Telegram?.WebApp;
  const isTelegramContext = Boolean(
    webApp
    && typeof webApp.platform === 'string'
    && webApp.platform !== 'unknown'
  );
  if (!isTelegramContext || !document.body) return;

  const root = document.documentElement;
  const syncViewportHeight = () => {
    const stableHeight = Number(webApp.viewportStableHeight);
    const currentHeight = Number(webApp.viewportHeight);
    const availableHeight = stableHeight > 0 ? stableHeight : currentHeight;

    if (Number.isFinite(availableHeight) && availableHeight > 0) {
      root.style.setProperty('--royals-tg-viewport-height', `${availableHeight}px`);
    }
  };

  const callIfSupported = (method) => {
    if (typeof webApp[method] !== 'function') return;

    try {
      webApp[method]();
    } catch {
      // Older Telegram clients may expose only part of the current WebApp API.
    }
  };

  document.body.classList.add('telegram-mini-app');
  syncViewportHeight();

  if (typeof webApp.onEvent === 'function') {
    webApp.onEvent('viewportChanged', syncViewportHeight);
  }

  callIfSupported('ready');
  callIfSupported('expand');
  callIfSupported('disableVerticalSwipes');
}());

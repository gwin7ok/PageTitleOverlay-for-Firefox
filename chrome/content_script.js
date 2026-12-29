(() => {
  'use strict';

  const HOST_ID = 'page-title-overlay-host';
  if (document.getElementById(HOST_ID)) {
    return;
  }
  if (!document.documentElement) {
    return;
  }
  if (
    document.documentElement.namespaceURI &&
    document.documentElement.namespaceURI !== 'http://www.w3.org/1999/xhtml'
  ) {
    return;
  }

  const host = document.createElement('div');
  host.id = HOST_ID;
  let shadow;
  try {
    shadow = host.attachShadow({ mode: 'open' });
  } catch (_err) {
    return;
  }
  document.documentElement.appendChild(host);

  const style = document.createElement('style');
  style.textContent = [
    ':host {',
    '  all: initial !important;',
    '  position: fixed !important;',
    '  z-index: 2147483647 !important;',
    '  pointer-events: none !important;',
    '  display: block !important;',
    '}',
    '#panel {',
    '  position: fixed;',
    '  padding: 2px 4px;',
    '  border-radius: 4px;',
    '  line-height: 1;',
    "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;",
    '  z-index: 2147483647;',
    '  pointer-events: none;',
    '  display: inline-block;',
    '  box-sizing: border-box;',
    '  overflow: hidden;',
    '  white-space: nowrap;',
    '  text-overflow: ellipsis;',
    '  transition: opacity 50ms linear, visibility 0ms linear 50ms;',
    '  opacity: 1;',
    '}',
    '#label {',
    '  pointer-events: none;',
    '  display: inline-block;',
    '  vertical-align: top;',
    '  line-height: 1;',
    '  white-space: nowrap;',
    '  overflow: hidden;',
    '  text-overflow: ellipsis;',
    '}'
  ].join('\n');

  const panel = document.createElement('div');
  panel.id = 'panel';
  panel.setAttribute('role', 'status');

  const label = document.createElement('span');
  label.id = 'label';
  panel.appendChild(label);

  shadow.appendChild(style);
  shadow.appendChild(panel);

  const SETTINGS_KEYS = [
    'position',
    'enabled',
    'fontSize',
    'bgColor',
    'textColor',
    'bgAlpha',
    'textAlpha'
  ];

  let currentSettings = pageTitleOverlayNormalizeSettings(PAGE_TITLE_OVERLAY_DEFAULTS);
  let overlayRect = null;
  let hiddenByMouse = false;
  let renderScheduled = false;
  let lastTitle = document.title || '';

  function updateOverlayRect() {
    try {
      overlayRect = panel.getBoundingClientRect();
    } catch (_err) {
      overlayRect = null;
    }
  }

  function applyRightMaxWidth(position) {
    if (position === 'right-top' || position === 'right-bottom') {
      const cw = (document.documentElement && document.documentElement.clientWidth) || window.innerWidth;
      panel.style.maxWidth = cw > 0 ? `${cw}px` : '';
    } else {
      panel.style.maxWidth = '';
    }
  }

  function applyRender() {
    const title = document.title || '';
    lastTitle = title;
    label.textContent = title;

    panel.style.top = 'auto';
    panel.style.bottom = 'auto';
    panel.style.left = 'auto';
    panel.style.right = 'auto';

    const pos = currentSettings.position;
    if (pos === 'left-top') {
      panel.style.top = '0px';
      panel.style.left = '0px';
    } else if (pos === 'right-top') {
      panel.style.top = '0px';
      panel.style.right = '0px';
    } else if (pos === 'right-bottom') {
      panel.style.bottom = '0px';
      panel.style.right = '0px';
    } else {
      panel.style.bottom = '0px';
      panel.style.left = '0px';
    }
    applyRightMaxWidth(pos);

    const bgRgba = pageTitleOverlayHexToRgba(currentSettings.bgColor, currentSettings.bgAlpha);
    if (bgRgba) {
      panel.style.backgroundColor = bgRgba;
    }
    const textRgba = pageTitleOverlayHexToRgba(currentSettings.textColor, currentSettings.textAlpha);
    if (textRgba) {
      panel.style.color = textRgba;
    }
    panel.style.fontSize = `${currentSettings.fontSize}px`;

    const isFullscreen = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    const shouldShow = Boolean(currentSettings.enabled) && !isFullscreen && Boolean(title);

    if (shouldShow) {
      panel.style.display = 'inline-block';
      if (!hiddenByMouse) {
        panel.style.visibility = 'visible';
      }
      updateOverlayRect();
    } else {
      panel.style.display = 'none';
      hiddenByMouse = false;
      panel.style.visibility = 'visible';
      overlayRect = null;
    }
  }

  function flushRender() {
    renderScheduled = false;
    applyRender();
  }

  function scheduleRender() {
    if (renderScheduled) {
      return;
    }
    renderScheduled = true;
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(flushRender);
    } else {
      flushRender();
    }
  }

  async function initSettings() {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        const stored = await chrome.storage.local.get(PAGE_TITLE_OVERLAY_DEFAULTS);
        currentSettings = pageTitleOverlayNormalizeSettings(stored);
      }
    } catch (_err) {
      currentSettings = pageTitleOverlayNormalizeSettings(PAGE_TITLE_OVERLAY_DEFAULTS);
    }
    scheduleRender();
  }

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') {
        return;
      }
      let hasRelevantChange = false;
      const merged = Object.assign({}, currentSettings);
      for (const key of SETTINGS_KEYS) {
        if (Object.prototype.hasOwnProperty.call(changes, key)) {
          merged[key] = changes[key].newValue;
          hasRelevantChange = true;
        }
      }
      if (!hasRelevantChange) {
        return;
      }
      currentSettings = pageTitleOverlayNormalizeSettings(merged);
      scheduleRender();
    });
  }

  function restoreVisibility() {
    if (hiddenByMouse) {
      panel.style.visibility = 'visible';
      hiddenByMouse = false;
      updateOverlayRect();
    }
  }

  window.addEventListener('mousemove', (ev) => {
    if (panel.style.display === 'none') {
      return;
    }
    if (!overlayRect) {
      updateOverlayRect();
    }
    if (!overlayRect) {
      return;
    }
    const x = ev.clientX;
    const y = ev.clientY;
    const inside =
      x >= overlayRect.left &&
      x <= overlayRect.right &&
      y >= overlayRect.top &&
      y <= overlayRect.bottom;

    if (inside) {
      if (!hiddenByMouse) {
        panel.style.visibility = 'hidden';
        hiddenByMouse = true;
      }
    } else if (hiddenByMouse) {
      panel.style.visibility = 'visible';
      hiddenByMouse = false;
      updateOverlayRect();
    }
  });

  document.addEventListener('mouseleave', restoreVisibility);
  window.addEventListener('blur', restoreVisibility);

  window.addEventListener('resize', () => {
    if (currentSettings.position === 'right-top' || currentSettings.position === 'right-bottom') {
      scheduleRender();
    }
  });

  document.addEventListener('fullscreenchange', () => {
    scheduleRender();
  });

  document.addEventListener('webkitfullscreenchange', () => {
    scheduleRender();
  });

  function checkTitleChange() {
    const nextTitle = document.title || '';
    if (nextTitle !== lastTitle) {
      lastTitle = nextTitle;
      scheduleRender();
    }
  }

  let observedTitleEl = null;
  let titleObserver = null;

  function attachTitleObserver() {
    if (typeof MutationObserver !== 'function') {
      return;
    }
    const titleEl = document.querySelector('title');
    if (titleEl === observedTitleEl) {
      return;
    }
    if (titleObserver) {
      titleObserver.disconnect();
      titleObserver = null;
    }
    observedTitleEl = titleEl;
    if (titleEl) {
      titleObserver = new MutationObserver(() => {
        checkTitleChange();
      });
      titleObserver.observe(titleEl, {
        childList: true,
        characterData: true,
        subtree: true
      });
    }
  }

  attachTitleObserver();

  if (typeof MutationObserver === 'function' && document.head) {
    const headObserver = new MutationObserver(() => {
      attachTitleObserver();
      checkTitleChange();
    });
    headObserver.observe(document.head, { childList: true });
  }

  setInterval(checkTitleChange, 1000);

  void initSettings();
})();

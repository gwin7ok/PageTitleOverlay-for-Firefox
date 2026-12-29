importScripts('defaults.js');

const ICON_PATHS_ENABLED = Object.freeze({
  16: 'icons/icon-16.png',
  32: 'icons/icon-32.png',
  48: 'icons/icon-48.png',
  128: 'icons/icon-128.png'
});

const ICON_PATHS_DISABLED = Object.freeze({
  16: 'icons/icon-disabled-16.png',
  32: 'icons/icon-disabled-32.png',
  48: 'icons/icon-disabled-48.png',
  128: 'icons/icon-disabled-128.png'
});

const TITLE_ENABLED = 'PageTitleOverlay for Chrome（有効・クリックで無効化）';
const TITLE_DISABLED = 'PageTitleOverlay for Chrome（無効・クリックで有効化）';

async function syncToolbarAction(enabled) {
  const isEnabled = Boolean(enabled);
  const path = isEnabled ? ICON_PATHS_ENABLED : ICON_PATHS_DISABLED;
  const title = isEnabled ? TITLE_ENABLED : TITLE_DISABLED;

  try {
    await chrome.action.setIcon({ path });
  } catch (_err) {
    // Ignore icon update errors (e.g. if icon files are not yet present).
  }

  try {
    await chrome.action.setTitle({ title });
  } catch (_err) {
    // Ignore title update errors.
  }
}

async function syncFromStorage() {
  try {
    const res = await chrome.storage.local.get({
      enabled: PAGE_TITLE_OVERLAY_DEFAULTS.enabled
    });
    await syncToolbarAction(Boolean(res.enabled));
  } catch (_err) {
    // Ignore storage read errors.
  }
}

async function toggleEnabled() {
  try {
    const res = await chrome.storage.local.get({
      enabled: PAGE_TITLE_OVERLAY_DEFAULTS.enabled
    });
    const next = !Boolean(res.enabled);
    await chrome.storage.local.set({ enabled: next });
  } catch (_err) {
    // Ignore storage toggle errors.
  }
}

chrome.runtime.onInstalled.addListener(() => {
  void syncFromStorage();
});

chrome.runtime.onStartup.addListener(() => {
  void syncFromStorage();
});

chrome.action.onClicked.addListener(() => {
  void toggleEnabled();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes.enabled) {
    return;
  }
  void syncToolbarAction(Boolean(changes.enabled.newValue));
});

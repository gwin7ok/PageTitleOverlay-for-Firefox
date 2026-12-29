(() => {
  'use strict';

  const posForm = document.getElementById('posForm');
  const enabledOn = document.getElementById('enabled_on');
  const enabledOff = document.getElementById('enabled_off');
  const fontInput = document.getElementById('fontSize');
  const bgInput = document.getElementById('bgColor');
  const textInput = document.getElementById('textColor');
  const bgAlphaInput = document.getElementById('bgAlpha');
  const bgAlphaVal = document.getElementById('bgAlphaVal');
  const textAlphaInput = document.getElementById('textAlpha');
  const textAlphaVal = document.getElementById('textAlphaVal');
  const applyThemePresetBtn = document.getElementById('applyThemePreset');
  const statusTheme = document.getElementById('statusTheme');
  const previewOverlay = document.getElementById('previewOverlay');
  const previewDisabledNote = document.getElementById('previewDisabledNote');
  const saveAllBtn = document.getElementById('saveAll');
  const statusAll = document.getElementById('statusAll');

  const darkModeQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  let statusAllTimer = null;
  let statusThemeTimer = null;

  function showStatus(el, message, durationMs, isTheme) {
    if (!el) {
      return;
    }
    el.textContent = message;
    if (isTheme) {
      if (statusThemeTimer) {
        clearTimeout(statusThemeTimer);
      }
      statusThemeTimer = setTimeout(() => {
        el.textContent = '';
        statusThemeTimer = null;
      }, durationMs);
    } else {
      if (statusAllTimer) {
        clearTimeout(statusAllTimer);
      }
      statusAllTimer = setTimeout(() => {
        el.textContent = '';
        statusAllTimer = null;
      }, durationMs);
    }
  }

  function setPositionChecked(pos) {
    if (!posForm || !posForm.elements || !posForm.elements.position) {
      return;
    }
    const radios = posForm.elements.position;
    for (let i = 0; i < radios.length; i += 1) {
      radios[i].checked = radios[i].value === pos;
    }
  }

  function getSelectedPosition() {
    if (!posForm || !posForm.elements || !posForm.elements.position) {
      return PAGE_TITLE_OVERLAY_DEFAULTS.position;
    }
    const radios = posForm.elements.position;
    for (let i = 0; i < radios.length; i += 1) {
      if (radios[i].checked) {
        return radios[i].value;
      }
    }
    return PAGE_TITLE_OVERLAY_DEFAULTS.position;
  }

  function readFormSettings() {
    return pageTitleOverlayNormalizeSettings({
      position: getSelectedPosition(),
      bgColor: bgInput ? bgInput.value : PAGE_TITLE_OVERLAY_DEFAULTS.bgColor,
      textColor: textInput ? textInput.value : PAGE_TITLE_OVERLAY_DEFAULTS.textColor,
      bgAlpha: bgAlphaInput ? bgAlphaInput.value : PAGE_TITLE_OVERLAY_DEFAULTS.bgAlpha,
      textAlpha: textAlphaInput ? textAlphaInput.value : PAGE_TITLE_OVERLAY_DEFAULTS.textAlpha,
      fontSize: fontInput ? fontInput.value : PAGE_TITLE_OVERLAY_DEFAULTS.fontSize,
      enabled: enabledOn ? Boolean(enabledOn.checked) : PAGE_TITLE_OVERLAY_DEFAULTS.enabled
    });
  }

  function updateAlphaLabels() {
    if (bgAlphaInput && bgAlphaVal) {
      bgAlphaVal.textContent = String(bgAlphaInput.value);
    }
    if (textAlphaInput && textAlphaVal) {
      textAlphaVal.textContent = String(textAlphaInput.value);
    }
  }

  function updatePreview(settings) {
    const normalized = pageTitleOverlayNormalizeSettings(settings || readFormSettings());
    if (previewOverlay) {
      const bgRgba = pageTitleOverlayHexToRgba(normalized.bgColor, normalized.bgAlpha);
      const textRgba = pageTitleOverlayHexToRgba(normalized.textColor, normalized.textAlpha);
      if (bgRgba) {
        previewOverlay.style.backgroundColor = bgRgba;
      }
      if (textRgba) {
        previewOverlay.style.color = textRgba;
      }
      previewOverlay.style.fontSize = `${normalized.fontSize}px`;
      previewOverlay.classList.toggle('is-disabled', !normalized.enabled);
    }
    if (previewDisabledNote) {
      previewDisabledNote.hidden = Boolean(normalized.enabled);
    }
  }

  function applySettingsToForm(settings) {
    const normalized = pageTitleOverlayNormalizeSettings(settings);
    setPositionChecked(normalized.position);
    if (bgInput) {
      bgInput.value = normalized.bgColor;
    }
    if (textInput) {
      textInput.value = normalized.textColor;
    }
    if (bgAlphaInput) {
      bgAlphaInput.value = String(normalized.bgAlpha);
    }
    if (textAlphaInput) {
      textAlphaInput.value = String(normalized.textAlpha);
    }
    if (fontInput) {
      fontInput.value = String(normalized.fontSize);
    }
    if (enabledOn) {
      enabledOn.checked = Boolean(normalized.enabled);
    }
    if (enabledOff) {
      enabledOff.checked = !normalized.enabled;
    }
    updateAlphaLabels();
    updatePreview(normalized);
  }

  function updateThemePresetButtonLabel() {
    if (!applyThemePresetBtn) {
      return;
    }
    const isDark = Boolean(darkModeQuery && darkModeQuery.matches);
    const modeLabel = isDark ? 'ダーク' : 'ライト';
    applyThemePresetBtn.textContent = `ライト／ダーク自動配色（現在: ${modeLabel}）`;
  }

  async function loadSettings() {
    try {
      const stored = await chrome.storage.local.get(PAGE_TITLE_OVERLAY_DEFAULTS);
      applySettingsToForm(stored);
    } catch (_err) {
      applySettingsToForm(PAGE_TITLE_OVERLAY_DEFAULTS);
    }
  }

  async function saveEnabledOnly(enabledValue) {
    try {
      await chrome.storage.local.set({ enabled: Boolean(enabledValue) });
      showStatus(statusAll, '保存しました', 1500, false);
    } catch (_err) {
      showStatus(statusAll, '保存に失敗しました', 1500, false);
    }
  }

  async function saveAllSettings() {
    try {
      const normalized = readFormSettings();
      await chrome.storage.local.set(normalized);
      applySettingsToForm(normalized);
      showStatus(statusAll, '保存しました', 1500, false);
    } catch (_err) {
      showStatus(statusAll, '保存に失敗しました', 1500, false);
    }
  }

  function handleLiveInput() {
    updateAlphaLabels();
    updatePreview();
  }

  if (bgInput) {
    bgInput.addEventListener('input', handleLiveInput);
    bgInput.addEventListener('change', handleLiveInput);
  }
  if (textInput) {
    textInput.addEventListener('input', handleLiveInput);
    textInput.addEventListener('change', handleLiveInput);
  }
  if (bgAlphaInput) {
    bgAlphaInput.addEventListener('input', handleLiveInput);
    bgAlphaInput.addEventListener('change', handleLiveInput);
  }
  if (textAlphaInput) {
    textAlphaInput.addEventListener('input', handleLiveInput);
    textAlphaInput.addEventListener('change', handleLiveInput);
  }
  if (fontInput) {
    fontInput.addEventListener('input', handleLiveInput);
    fontInput.addEventListener('change', handleLiveInput);
  }

  if (enabledOn) {
    enabledOn.addEventListener('change', () => {
      if (enabledOn.checked) {
        updatePreview();
        void saveEnabledOnly(true);
      }
    });
  }
  if (enabledOff) {
    enabledOff.addEventListener('change', () => {
      if (enabledOff.checked) {
        updatePreview();
        void saveEnabledOnly(false);
      }
    });
  }

  if (applyThemePresetBtn) {
    applyThemePresetBtn.addEventListener('click', () => {
      const isDark = Boolean(darkModeQuery && darkModeQuery.matches);
      const preset = isDark
        ? PAGE_TITLE_OVERLAY_COLOR_PRESETS.dark
        : PAGE_TITLE_OVERLAY_COLOR_PRESETS.light;
      if (bgInput) {
        bgInput.value = preset.bgColor;
      }
      if (textInput) {
        textInput.value = preset.textColor;
      }
      updatePreview();
      showStatus(statusTheme, '適用しました（未保存）', 1800, true);
    });
  }

  if (darkModeQuery) {
    if (typeof darkModeQuery.addEventListener === 'function') {
      darkModeQuery.addEventListener('change', updateThemePresetButtonLabel);
    } else if (typeof darkModeQuery.addListener === 'function') {
      darkModeQuery.addListener(updateThemePresetButtonLabel);
    }
  }

  if (saveAllBtn) {
    saveAllBtn.addEventListener('click', () => {
      void saveAllSettings();
    });
  }

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') {
        return;
      }
      const merged = Object.assign({}, readFormSettings());
      const keys = ['position', 'bgColor', 'textColor', 'bgAlpha', 'textAlpha', 'fontSize', 'enabled'];
      let hasChange = false;
      for (const key of keys) {
        if (Object.prototype.hasOwnProperty.call(changes, key)) {
          merged[key] = changes[key].newValue;
          hasChange = true;
        }
      }
      if (hasChange) {
        applySettingsToForm(merged);
      }
    });
  }

  updateThemePresetButtonLabel();
  void loadSettings();
})();

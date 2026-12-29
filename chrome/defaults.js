(() => {
  'use strict';

  const PAGE_TITLE_OVERLAY_POSITIONS = Object.freeze([
    'left-top',
    'right-top',
    'left-bottom',
    'right-bottom'
  ]);

  const PAGE_TITLE_OVERLAY_DEFAULTS = Object.freeze({
    position: 'left-bottom',
    bgColor: '#c0d7e5',
    textColor: '#000000',
    bgAlpha: 0,
    textAlpha: 0,
    enabled: true,
    fontSize: 20
  });

  const PAGE_TITLE_OVERLAY_COLOR_PRESETS = Object.freeze({
    light: Object.freeze({ bgColor: '#c0d7e5', textColor: '#000000' }),
    dark: Object.freeze({ bgColor: '#202124', textColor: '#e8eaed' })
  });

  function pageTitleOverlayNormalizeHex(value, fallback) {
    if (typeof value !== 'string') {
      return fallback;
    }
    const trimmed = value.trim();
    const raw = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
    if (/^[0-9a-fA-F]{3}$/.test(raw)) {
      const expanded = raw[0] + raw[0] + raw[1] + raw[1] + raw[2] + raw[2];
      return '#' + expanded.toLowerCase();
    }
    if (/^[0-9a-fA-F]{6}$/.test(raw)) {
      return '#' + raw.toLowerCase();
    }
    return fallback;
  }

  function pageTitleOverlayClampNumber(value, min, max, fallback) {
    if (value === null || value === undefined || typeof value === 'boolean') {
      return fallback;
    }
    if (typeof value === 'string' && value.trim() === '') {
      return fallback;
    }
    const num = Number(value);
    if (!Number.isFinite(num)) {
      return fallback;
    }
    const rounded = Math.round(num);
    if (rounded < min) {
      return min;
    }
    if (rounded > max) {
      return max;
    }
    return rounded;
  }

  function pageTitleOverlayNormalizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const position = PAGE_TITLE_OVERLAY_POSITIONS.includes(src.position)
      ? src.position
      : PAGE_TITLE_OVERLAY_DEFAULTS.position;

    return {
      position,
      bgColor: pageTitleOverlayNormalizeHex(src.bgColor, PAGE_TITLE_OVERLAY_DEFAULTS.bgColor),
      textColor: pageTitleOverlayNormalizeHex(src.textColor, PAGE_TITLE_OVERLAY_DEFAULTS.textColor),
      bgAlpha: pageTitleOverlayClampNumber(src.bgAlpha, 0, 100, PAGE_TITLE_OVERLAY_DEFAULTS.bgAlpha),
      textAlpha: pageTitleOverlayClampNumber(src.textAlpha, 0, 100, PAGE_TITLE_OVERLAY_DEFAULTS.textAlpha),
      fontSize: pageTitleOverlayClampNumber(src.fontSize, 8, 72, PAGE_TITLE_OVERLAY_DEFAULTS.fontSize),
      enabled: typeof src.enabled === 'undefined' ? PAGE_TITLE_OVERLAY_DEFAULTS.enabled : Boolean(src.enabled)
    };
  }

  function pageTitleOverlayHexToRgba(hex, alphaPercent) {
    const normalized = pageTitleOverlayNormalizeHex(hex, null);
    if (!normalized) {
      return null;
    }
    const r = parseInt(normalized.slice(1, 3), 16);
    const g = parseInt(normalized.slice(3, 5), 16);
    const b = parseInt(normalized.slice(5, 7), 16);

    let clamped = 0;
    if (
      alphaPercent !== null &&
      alphaPercent !== undefined &&
      typeof alphaPercent !== 'boolean' &&
      !(typeof alphaPercent === 'string' && alphaPercent.trim() === '')
    ) {
      const parsed = Number(alphaPercent);
      if (Number.isFinite(parsed)) {
        clamped = Math.min(100, Math.max(0, parsed));
      }
    }

    const a = Math.round((1 - clamped / 100) * 1000) / 1000;
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  globalThis.PAGE_TITLE_OVERLAY_POSITIONS = PAGE_TITLE_OVERLAY_POSITIONS;
  globalThis.PAGE_TITLE_OVERLAY_DEFAULTS = PAGE_TITLE_OVERLAY_DEFAULTS;
  globalThis.PAGE_TITLE_OVERLAY_COLOR_PRESETS = PAGE_TITLE_OVERLAY_COLOR_PRESETS;
  globalThis.pageTitleOverlayNormalizeHex = pageTitleOverlayNormalizeHex;
  globalThis.pageTitleOverlayClampNumber = pageTitleOverlayClampNumber;
  globalThis.pageTitleOverlayNormalizeSettings = pageTitleOverlayNormalizeSettings;
  globalThis.pageTitleOverlayHexToRgba = pageTitleOverlayHexToRgba;
})();

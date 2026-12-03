/**
 * 内容脚本共享内核。
 * 负责状态、设置读写与跨模块契约；具体业务由四个 content_* 模块实现。
 */
(function initSplitViewCore(global) {
  'use strict';

  const runtimeVersion = chrome.runtime.getManifest().version;
  const existing = global.SplitViewReader;
  if (existing && existing.runtimeVersion === runtimeVersion) {
    return;
  }

  const settingsApi = global.SplitViewSettings;
  const protocol = global.SplitViewProtocol;
  if (!settingsApi || !protocol) {
    throw new Error('SplitView core dependencies are missing.');
  }

  const {
    STORAGE_KEY_SPLIT_SETTINGS,
    DEFAULT_SPLIT_SETTINGS,
    deepClone,
    clampWidth,
    normalizeDomain,
    getDomainKey,
    matchDomainRule,
    normalizeSplitSettings,
    loadSplitSettings: loadSettingsFromStorage,
    saveSplitSettings: saveSettingsToStorage
  } = settingsApi;

  const DEFAULT_FALLBACK_WIDTH_PCT = 50;

  const state = {
    isInspecting: false,
    highlightBox: null,
    highlightLabel: null,
    currentHoveredElement: null,
    lastRealHoveredElement: null,
    inspectorBodyCursor: null,
    currentSiteRule: null,

    splitPanel: null,
    splitShadowHost: null,
    splitShadowRoot: null,
    currentMode: 'rich',
    currentContent: '',
    currentExtractedItems: [],
    currentSourceElements: [],
    currentSourceUrl: '',
    lastSyncedAt: 0,
    isSyncing: false,
    extractionRequestId: 0,
    notificationTimer: null,

    splitSettingsCache: deepClone(DEFAULT_SPLIT_SETTINGS),
    currentLayoutProfile: {
      widthPct: DEFAULT_FALLBACK_WIDTH_PCT,
      matchedDomain: null,
      isWhitelisted: false
    }
  };

  async function loadSplitSettings() {
    try {
      return await loadSettingsFromStorage(chrome.storage.local);
    } catch (err) {
      console.warn('SplitView: load settings failed, use defaults.', err);
      return deepClone(DEFAULT_SPLIT_SETTINGS);
    }
  }

  async function saveSplitSettings(settings) {
    return saveSettingsToStorage(chrome.storage.local, settings);
  }

  function getLayoutProfile(hostname, settings) {
    const normalized = normalizeSplitSettings(settings);
    const matchedDomain = normalized.whitelist.enabled
      ? matchDomainRule(hostname, normalized.whitelist.domains)
      : null;

    if (!matchedDomain) {
      return {
        widthPct: DEFAULT_FALLBACK_WIDTH_PCT,
        matchedDomain: null,
        isWhitelisted: false
      };
    }

    const override = normalized.siteOverrides[matchedDomain];
    const widthPct = override
      ? clampWidth(
          override.widthPct,
          normalized.global.minWidthPct,
          normalized.global.maxWidthPct
        )
      : clampWidth(
          normalized.global.defaultWidthPct,
          normalized.global.minWidthPct,
          normalized.global.maxWidthPct
        );

    return {
      widthPct,
      matchedDomain,
      isWhitelisted: true
    };
  }

  global.SplitViewReader = {
    runtimeVersion,
    protocol,
    settingsApi,
    state,
    constants: Object.freeze({
      STORAGE_KEY_SPLIT_SETTINGS,
      DEFAULT_FALLBACK_WIDTH_PCT,
      SPLIT_SHADOW_HOST_ID: 'splitview-shadow-host'
    }),
    helpers: {
      deepClone,
      clampWidth,
      normalizeDomain,
      getDomainKey,
      matchDomainRule,
      normalizeSplitSettings,
      loadSplitSettings,
      saveSplitSettings,
      getLayoutProfile
    },
    inspector: null,
    extractor: null,
    layout: null,
    panel: null
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);

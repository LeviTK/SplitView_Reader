/**
 * 分屏面板模块：Shadow DOM UI、设置、拖拽、渲染、复制与 PDF 导出。
 */
(function initPanelModule(global) {
  'use strict';

  const app = global.SplitViewReader;
  if (!app) throw new Error('SplitView core must load before panel module.');

  const state = app.state;
  const SHADOW_PANEL_STYLES = `
    :host {
      all: initial;
      --sv-bg: rgb(255, 255, 255);
      --sv-text: rgb(15, 20, 25);
      --sv-secondary: rgb(83, 100, 113);
      --sv-border: rgb(239, 243, 244);
      --sv-hover: rgba(15, 20, 25, 0.1);
      --sv-surface: rgb(247, 249, 249);
      --sv-accent: rgb(29, 155, 240);
      --sv-font-family: TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      display: block;
      position: fixed;
      top: 0;
      right: 0;
      width: var(--sv-panel-width, 50vw);
      height: 100vh;
      z-index: 2147483646;
      transform: translateX(100%);
      transition: transform 0.18s ease-out;
      container-type: inline-size;
    }

    :host(.open) { transform: translateX(0); }
    :host(.sv-dragging) { transition: none !important; }

    #splitview-panel {
      width: 100%;
      height: 100%;
      background: var(--sv-bg);
      color: var(--sv-text);
      display: flex;
      flex-direction: column;
      border-left: 1px solid var(--sv-border);
      font-family: var(--sv-font-family);
      box-sizing: border-box;
      position: relative;
    }

    .sv-resize-handle {
      position: absolute;
      top: 0;
      left: -6px;
      width: 12px;
      height: 100%;
      cursor: col-resize;
      z-index: 8;
      outline: none;
    }

    .sv-resize-handle::after {
      content: '';
      position: absolute;
      top: 0;
      left: 5px;
      width: 1px;
      height: 100%;
      background: var(--sv-border);
      transition: background 0.15s;
    }

    .sv-resize-handle::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 3px;
      width: 5px;
      height: 36px;
      border: 1px solid var(--sv-border);
      border-radius: 999px;
      background: var(--sv-bg);
      transform: translateY(-50%);
      z-index: 1;
      transition: border-color 0.15s, background 0.15s;
    }

    .sv-resize-handle:hover::after,
    .sv-resize-handle.active::after,
    .sv-resize-handle:focus-visible::after { background: var(--sv-accent); }

    .sv-resize-handle:hover::before,
    .sv-resize-handle.active::before,
    .sv-resize-handle:focus-visible::before {
      border-color: var(--sv-accent);
      background: color-mix(in srgb, var(--sv-accent) 12%, var(--sv-bg));
    }

    .sv-header {
      min-height: 64px;
      display: flex;
      align-items: center;
      padding: 0 16px 0 20px;
      background: var(--sv-bg);
      border-bottom: 1px solid var(--sv-border);
      gap: 10px;
      box-sizing: border-box;
      flex: 0 0 auto;
    }

    .sv-brand-mark {
      width: 24px;
      height: 24px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 3px;
      flex: 0 0 auto;
    }

    .sv-brand-mark::before,
    .sv-brand-mark::after {
      content: '';
      border: 2px solid currentColor;
      border-radius: 4px;
      box-sizing: border-box;
    }

    .sv-brand-mark::after {
      border-color: var(--sv-accent);
      background: color-mix(in srgb, var(--sv-accent) 12%, transparent);
    }

    .sv-title-group {
      min-width: 0;
      flex: 1;
    }

    .sv-title {
      color: var(--sv-text);
      font-size: 15px;
      font-weight: 700;
      line-height: 19px;
      white-space: nowrap;
    }

    .sv-subtitle {
      display: flex;
      align-items: center;
      gap: 5px;
      color: var(--sv-secondary);
      font-size: 12px;
      line-height: 16px;
      min-width: 0;
      white-space: nowrap;
    }

    .sv-subtitle span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sv-meta-separator {
      flex: 0 0 auto;
      overflow: visible !important;
    }

    #sv-sync-status {
      flex: 0 0 auto;
      overflow: visible;
    }

    .sv-header-actions {
      display: flex;
      align-items: center;
      gap: 2px;
      flex: 0 0 auto;
    }

    .sv-icon-btn,
    .sv-action-btn,
    .sv-mode-btn {
      appearance: none;
      border: 0;
      color: var(--sv-text);
      font-family: var(--sv-font-family);
      font-weight: 600;
      cursor: pointer;
      box-sizing: border-box;
      transition: background 0.15s, color 0.15s, opacity 0.15s;
    }

    .sv-icon-btn {
      width: 36px;
      height: 36px;
      padding: 8px;
      display: grid;
      place-items: center;
      border-radius: 999px;
      background: transparent;
      flex: 0 0 auto;
    }

    .sv-icon-btn:disabled {
      cursor: wait;
      opacity: 0.58;
    }

    .sv-icon-btn svg {
      width: 20px;
      height: 20px;
      fill: currentColor;
    }

    .sv-icon-btn.is-syncing svg {
      animation: sv-spin 0.8s linear infinite;
    }

    .sv-icon-btn.is-syncing {
      color: var(--sv-accent);
      background: var(--sv-surface);
    }

    @keyframes sv-spin {
      to { transform: rotate(360deg); }
    }

    .sv-icon-btn:hover,
    .sv-action-btn:hover,
    .sv-mode-btn:hover { background: var(--sv-hover); }

    .sv-icon-btn:focus-visible,
    .sv-action-btn:focus-visible,
    .sv-mode-btn:focus-visible {
      outline: 2px solid var(--sv-accent);
      outline-offset: 2px;
    }

    .sv-toolbar {
      min-height: 52px;
      padding: 0 16px 0 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      border-bottom: 1px solid var(--sv-border);
      box-sizing: border-box;
      flex: 0 0 auto;
    }

    .sv-mode-switch,
    .sv-export-actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .sv-mode-switch {
      align-self: stretch;
      gap: 22px;
      flex: 0 0 auto;
    }

    .sv-mode-btn {
      min-width: 44px;
      padding: 0 2px;
      background: transparent;
      color: var(--sv-secondary);
      font-size: 13px;
      position: relative;
    }

    .sv-mode-btn.active {
      color: var(--sv-text);
    }

    .sv-mode-btn.active::after {
      content: '';
      position: absolute;
      right: 2px;
      bottom: 0;
      left: 2px;
      height: 3px;
      border-radius: 999px 999px 0 0;
      background: var(--sv-accent);
    }

    .sv-export-actions {
      min-width: 0;
      overflow-x: auto;
      scrollbar-width: none;
    }

    .sv-export-actions::-webkit-scrollbar { display: none; }

    .sv-action-btn {
      min-height: 32px;
      padding: 6px 10px;
      border: 1px solid transparent;
      border-radius: 999px;
      background: transparent;
      color: var(--sv-secondary);
      font-size: 13px;
      white-space: nowrap;
    }

    .sv-content {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      background: var(--sv-bg);
      color: var(--sv-text);
      font-family: var(--sv-font-family);
      box-sizing: border-box;
    }

    .sv-cards {
      width: 100%;
      max-width: 780px;
      min-height: 100%;
      margin: 0 auto;
      padding: 36px 40px 96px;
      display: flex;
      flex-direction: column;
      gap: 28px;
      box-sizing: border-box;
    }

    .sv-card {
      width: 100%;
      overflow: visible;
      padding-bottom: 28px;
      border-bottom: 1px solid var(--sv-border);
    }

    .sv-card:last-child {
      padding-bottom: 0;
      border-bottom: 0;
    }

    .sv-card-header { display: none; }
    .sv-card-body {
      width: 100%;
      max-width: 700px;
      min-width: 0;
      margin: 0 auto;
      overflow-x: hidden;
    }
    .sv-card-body > * {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    .sv-settings-panel {
      display: none;
      position: absolute;
      top: 58px;
      right: 12px;
      width: min(320px, calc(100% - 24px));
      border: 1px solid var(--sv-border);
      border-radius: 16px;
      background: var(--sv-bg);
      padding: 16px;
      gap: 12px;
      flex-direction: column;
      box-sizing: border-box;
      box-shadow: 0 8px 28px rgba(15, 20, 25, 0.16);
      z-index: 7;
    }

    .sv-settings-panel.open { display: flex; }

    .sv-settings-line {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 13px;
      color: var(--sv-text);
    }

    .sv-settings-line input[type="range"] { flex: 1; accent-color: var(--sv-accent); }
    .sv-settings-save {
      align-self: flex-start;
      border: 0;
      border-radius: 999px;
      padding: 8px 16px;
      background: var(--sv-text);
      color: var(--sv-bg);
      font-family: var(--sv-font-family);
      font-weight: 700;
      cursor: pointer;
    }

    .sv-content.markdown-mode {
      padding: 32px max(32px, calc((100% - 700px) / 2)) 96px;
      font-family: 'SF Mono', Monaco, Menlo, Consolas, monospace;
      white-space: pre-wrap;
      font-size: 14px;
      line-height: 1.65;
    }

    .sv-content img,
    .sv-content video {
      max-width: 100%;
    }

    @container (max-width: 620px) {
      .sv-header { padding-inline: 14px 10px; }
      .sv-toolbar { padding-inline: 14px 10px; gap: 10px; }
      .sv-mode-switch { gap: 14px; }
      .sv-cards { padding: 28px 24px 72px; }
    }

    @container (max-width: 500px) {
      .sv-header {
        min-height: 58px;
        padding-inline: 12px 8px;
        gap: 8px;
      }
      .sv-brand-mark { display: none; }
      .sv-header-actions { gap: 0; }
      .sv-icon-btn {
        width: 34px;
        height: 34px;
        padding: 7px;
      }
      .sv-toolbar {
        min-height: 88px;
        padding: 8px 10px;
        flex-direction: column;
        align-items: stretch;
        justify-content: center;
        gap: 6px;
      }
      .sv-mode-switch {
        width: 100%;
        min-height: 34px;
        align-self: auto;
        justify-content: center;
      }
      .sv-mode-btn { min-height: 34px; }
      .sv-export-actions {
        width: 100%;
        justify-content: center;
      }
      .sv-cards { padding: 24px 18px 64px; }
      .sv-content.markdown-mode {
        padding: 24px 18px 64px;
      }
      .sv-settings-panel {
        top: 52px;
        right: 8px;
        width: calc(100% - 16px);
      }
    }
  `;

  function getPanelElementById(id) {
    return state.splitPanel ? state.splitPanel.querySelector(`#${id}`) : null;
  }

  function getPanelContentElement() {
    return getPanelElementById('sv-content-body');
  }

  function getRgbChannels(color) {
    const match = String(color || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    return match ? match.slice(1, 4).map(Number) : [255, 255, 255];
  }

  function syncPanelTheme() {
    if (!state.splitShadowHost) return;
    const bodyStyle = getComputedStyle(document.body);
    const sample =
      document.querySelector('[data-testid="twitterArticleRichTextView"] span') ||
      document.querySelector('[data-testid="tweetText"] span') ||
      document.querySelector('article span');
    const sampleStyle = sample ? getComputedStyle(sample) : bodyStyle;
    const background = bodyStyle.backgroundColor === 'rgba(0, 0, 0, 0)'
      ? 'rgb(255, 255, 255)'
      : bodyStyle.backgroundColor;
    const [red, green, blue] = getRgbChannels(background);
    const isDark = (red * 299 + green * 587 + blue * 114) / 1000 < 128;

    const variables = {
      '--sv-bg': background,
      '--sv-text': sampleStyle.color || (isDark ? 'rgb(231, 233, 234)' : 'rgb(15, 20, 25)'),
      '--sv-secondary': isDark ? 'rgb(113, 118, 123)' : 'rgb(83, 100, 113)',
      '--sv-border': isDark ? 'rgb(47, 51, 54)' : 'rgb(239, 243, 244)',
      '--sv-hover': isDark ? 'rgba(239, 243, 244, 0.1)' : 'rgba(15, 20, 25, 0.1)',
      '--sv-surface': isDark ? 'rgb(22, 24, 28)' : 'rgb(247, 249, 249)',
      '--sv-accent': 'rgb(29, 155, 240)',
      '--sv-font-family': sampleStyle.fontFamily ||
        'TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    };
    for (const [name, value] of Object.entries(variables)) {
      state.splitShadowHost.style.setProperty(name, value);
    }
    state.splitShadowHost.dataset.svTheme = isDark ? 'dark' : 'light';
  }

  function ensureSplitPanelShadowRoot() {
    if (
      state.splitShadowRoot &&
      state.splitShadowHost &&
      state.splitShadowHost.isConnected
    ) {
      return state.splitShadowRoot;
    }

    state.splitShadowHost = document.getElementById(app.constants.SPLIT_SHADOW_HOST_ID);
    if (!state.splitShadowHost) {
      state.splitShadowHost = document.createElement('div');
      state.splitShadowHost.id = app.constants.SPLIT_SHADOW_HOST_ID;
      document.body.appendChild(state.splitShadowHost);
    }

    state.splitShadowRoot =
      state.splitShadowHost.shadowRoot ||
      state.splitShadowHost.attachShadow({ mode: 'open' });

    let style = state.splitShadowRoot.querySelector('style[data-sv-shadow-style]');
    if (!style) {
      style = document.createElement('style');
      style.setAttribute('data-sv-shadow-style', '1');
      state.splitShadowRoot.appendChild(style);
    }
    style.textContent = SHADOW_PANEL_STYLES;
    syncPanelTheme();
    return state.splitShadowRoot;
  }

  function getSettingsElements() {
    if (!state.splitPanel) return null;
    return {
      panel: getPanelElementById('sv-settings-panel'),
      hostLabel: getPanelElementById('sv-settings-host'),
      whitelistToggle: getPanelElementById('sv-site-whitelist'),
      overrideToggle: getPanelElementById('sv-site-override'),
      widthRange: getPanelElementById('sv-width-range'),
      widthValue: getPanelElementById('sv-width-value')
    };
  }

  function syncSettingsPanelValues() {
    const elements = getSettingsElements();
    if (!elements) return;

    const exactDomain = app.helpers.getDomainKey(window.location.hostname);
    const matchedDomain = state.currentLayoutProfile.matchedDomain;
    const settingsDomain = matchedDomain || exactDomain;
    const globalSettings = state.splitSettingsCache.global;
    const hasOverride = Boolean(state.splitSettingsCache.siteOverrides[settingsDomain]);
    const suggestedWidth = hasOverride
      ? state.splitSettingsCache.siteOverrides[settingsDomain].widthPct
      : state.currentLayoutProfile.widthPct;

    elements.hostLabel.textContent = exactDomain || '-';
    const sourceLabel = getPanelElementById('sv-reader-source');
    const syncStatus = getPanelElementById('sv-sync-status');
    if (sourceLabel) {
      const itemCount = Math.max(1, state.currentExtractedItems.length);
      sourceLabel.textContent = `${exactDomain || '当前页面'} · ${itemCount} 项`;
      sourceLabel.title = document.title || exactDomain || '当前页面';
    }
    if (syncStatus) {
      syncStatus.textContent = state.isSyncing
        ? '同步中…'
        : state.lastSyncedAt
          ? '刚刚同步'
          : '等待同步';
    }
    elements.whitelistToggle.checked = Boolean(state.currentLayoutProfile.isWhitelisted);
    elements.overrideToggle.checked = hasOverride;
    elements.widthRange.min = String(globalSettings.minWidthPct);
    elements.widthRange.max = String(globalSettings.maxWidthPct);
    elements.widthRange.step = String(globalSettings.stepPct);
    elements.widthRange.value = String(
      app.helpers.clampWidth(
        suggestedWidth,
        globalSettings.minWidthPct,
        globalSettings.maxWidthPct
      )
    );
    elements.widthValue.textContent = `${elements.widthRange.value}%`;
    const handle = getPanelElementById('sv-resize-handle');
    if (handle) {
      handle.setAttribute('aria-valuemin', String(globalSettings.minWidthPct));
      handle.setAttribute('aria-valuemax', String(globalSettings.maxWidthPct));
      handle.setAttribute('aria-valuenow', elements.widthRange.value);
    }
  }

  function updateWidthPreview() {
    const elements = getSettingsElements();
    if (elements) elements.widthValue.textContent = `${elements.widthRange.value}%`;
  }

  async function handleSaveSettingsFromPanel() {
    const elements = getSettingsElements();
    if (!elements) return;

    const exactDomain = app.helpers.getDomainKey(window.location.hostname);
    if (!exactDomain) {
      showNotification('当前页面域名不可配置');
      return;
    }

    const next = app.helpers.normalizeSplitSettings(state.splitSettingsCache);
    const matchedDomain = state.currentLayoutProfile.matchedDomain;
    const settingsDomain = matchedDomain || exactDomain;
    const widthPct = app.helpers.clampWidth(
      elements.widthRange.value,
      next.global.minWidthPct,
      next.global.maxWidthPct
    );
    const domains = new Set(next.whitelist.domains);

    if (elements.whitelistToggle.checked) {
      domains.add(settingsDomain);
    } else {
      domains.delete(settingsDomain);
    }
    next.whitelist.domains = Array.from(domains).sort();

    if (elements.overrideToggle.checked && elements.whitelistToggle.checked) {
      next.siteOverrides[settingsDomain] = { widthPct };
    } else {
      delete next.siteOverrides[settingsDomain];
    }

    state.splitSettingsCache = await app.helpers.saveSplitSettings(next);
    app.layout.refreshLayoutFromSettings();
    showNotification('分屏设置已保存');
  }

  function renderContent() {
    const container = getPanelContentElement();
    if (!container) throw new Error('SplitView content container missing');

    if (state.currentMode === 'rich') {
      container.innerHTML = state.currentContent;
      container.classList.remove('markdown-mode');
      return;
    }

    const markdown = state.currentExtractedItems.length > 0
      ? state.currentExtractedItems
        .map((item, index) => `## 第 ${index + 1} 项\n\n${app.extractor.htmlToMarkdown(item.html)}`)
        .join('\n\n')
      : app.extractor.htmlToMarkdown(state.currentContent);
    container.textContent = markdown;
    container.classList.add('markdown-mode');
  }

  function renderContentSafe() {
    try {
      renderContent();
      return true;
    } catch (err) {
      console.error('SplitView: render failed.', err);
      showNotification('渲染失败，请重试');
      return false;
    }
  }

  function initResizeHandle() {
    const handle = getPanelElementById('sv-resize-handle');
    if (!handle) return;

    let dragging = false;
    let startX = 0;
    let startWidthPx = 0;
    let bodySnapshot = null;

    function applyRatio(widthPct) {
      const globalSettings = state.splitSettingsCache.global;
      const clamped = app.helpers.clampWidth(
        widthPct,
        globalSettings.minWidthPct,
        globalSettings.maxWidthPct
      );

      app.layout.applyPanelWidth(clamped);
      app.layout.enableSplitLayout(clamped);
      state.currentLayoutProfile.widthPct = clamped;
      handle.setAttribute('aria-valuenow', String(clamped));

      const elements = getSettingsElements();
      if (elements) {
        elements.widthRange.value = String(clamped);
        elements.widthValue.textContent = `${clamped}%`;
      }
      return clamped;
    }

    handle.addEventListener('mousedown', (event) => {
      event.preventDefault();
      dragging = true;
      startX = event.clientX;
      startWidthPx = state.splitShadowHost.getBoundingClientRect().width;
      bodySnapshot = app.layout.captureInlineProperties(
        document.body,
        ['user-select', 'cursor']
      );
      document.body.style.setProperty('user-select', 'none');
      document.body.style.setProperty('cursor', 'col-resize');
      handle.classList.add('active');
      state.splitShadowHost.classList.add('sv-dragging');
    });

    document.addEventListener('mousemove', (event) => {
      if (!dragging) return;
      const delta = startX - event.clientX;
      const newWidthPx = Math.max(0, startWidthPx + delta);
      const newWidthPct = Math.round((newWidthPx / window.innerWidth) * 100);
      applyRatio(newWidthPct);
    });

    document.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      app.layout.restoreInlineProperties(document.body, bodySnapshot);
      bodySnapshot = null;
      handle.classList.remove('active');
      state.splitShadowHost.classList.remove('sv-dragging');
    });

    handle.addEventListener('dblclick', () => {
      applyRatio(50);
      showNotification('已恢复 1:1 分屏');
    });

    handle.addEventListener('keydown', (event) => {
      let nextWidth = state.currentLayoutProfile.widthPct;
      if (event.key === 'ArrowLeft') nextWidth += 2;
      else if (event.key === 'ArrowRight') nextWidth -= 2;
      else if (event.key === 'Home' || event.key === '0') nextWidth = 50;
      else return;

      event.preventDefault();
      applyRatio(nextWidth);
    });
  }

  async function syncFromSource() {
    if (state.isSyncing) return false;

    const syncButton = getPanelElementById('sv-sync');
    const content = getPanelContentElement();
    state.isSyncing = true;
    if (syncButton) {
      syncButton.disabled = true;
      syncButton.classList.add('is-syncing');
    }
    if (content) content.setAttribute('aria-busy', 'true');
    syncSettingsPanelValues();

    try {
      await app.extractor.loadSiteRule();
      const autoRoot = await app.extractor.findAutoExtractionRoot(1200);
      const sameSourceUrl = state.currentSourceUrl === window.location.href;
      const connectedRoots = sameSourceUrl
        ? state.currentSourceElements.filter(
            (element) => element instanceof Element && element.isConnected
          )
        : [];
      const roots = autoRoot ? [autoRoot] : connectedRoots;

      if (roots.length === 0) {
        showNotification('当前左侧页面未找到可同步的阅读内容');
        return false;
      }
      if (!state.splitShadowHost || !state.splitShadowHost.classList.contains('open')) {
        return false;
      }

      const synced = await app.inspector.processExtraction(roots, {
        source: 'manual-sync',
        preservePanelScroll: sameSourceUrl,
        notifyProgress: false
      });
      if (synced) showNotification('已从左侧页面同步');
      return synced;
    } catch (err) {
      console.error('SplitView: manual sync failed.', err);
      showNotification('同步失败，请稍后重试');
      return false;
    } finally {
      state.isSyncing = false;
      if (syncButton) {
        syncButton.disabled = false;
        syncButton.classList.remove('is-syncing');
      }
      if (content) content.removeAttribute('aria-busy');
      syncSettingsPanelValues();
    }
  }

  function createSplitPanel() {
    if (state.splitPanel && state.splitPanel.isConnected) return;
    const shadowRoot = ensureSplitPanelShadowRoot();
    const stalePanel = shadowRoot.querySelector('#splitview-panel');
    if (stalePanel) stalePanel.remove();

    state.splitPanel = document.createElement('div');
    state.splitPanel.id = 'splitview-panel';
    state.splitPanel.setAttribute('role', 'region');
    state.splitPanel.setAttribute('aria-label', 'SplitView 阅读页面');
    state.splitPanel.innerHTML = `
      <div
        class="sv-resize-handle"
        id="sv-resize-handle"
        role="separator"
        aria-label="调整左右页面比例"
        aria-orientation="vertical"
        aria-valuemin="20"
        aria-valuemax="80"
        aria-valuenow="50"
        tabindex="0"
        title="拖动调整比例，双击恢复 1:1"
      ></div>
      <div class="sv-header">
        <span class="sv-brand-mark" aria-hidden="true"></span>
        <div class="sv-title-group">
          <div class="sv-title">阅读页面</div>
          <div class="sv-subtitle">
            <span id="sv-reader-source">当前页面</span>
            <span class="sv-meta-separator" aria-hidden="true">·</span>
            <span id="sv-sync-status" aria-live="polite">等待同步</span>
          </div>
        </div>
        <div class="sv-header-actions">
          <button
            type="button"
            class="sv-icon-btn"
            id="sv-sync"
            title="从左侧页面重新同步"
            aria-label="从左侧页面重新同步"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.9 9.25 1 1 0 1 0-1.98-.31A6 6 0 1 1 16.24 7.76L14.5 9.5H20V4l-2.35 2.35z"/>
            </svg>
          </button>
          <button
            type="button"
            class="sv-icon-btn"
            id="sv-settings"
            title="阅读设置"
            aria-label="阅读设置"
            aria-expanded="false"
            aria-controls="sv-settings-panel"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 8.25A3.75 3.75 0 1 0 12 15.75 3.75 3.75 0 0 0 12 8.25zm0 5.5A1.75 1.75 0 1 1 12 10.25a1.75 1.75 0 0 1 0 3.5zm8.06-2.72-1.6-.93a6.9 6.9 0 0 0-.56-1.35l.47-1.79a1 1 0 0 0-.26-.97l-1.1-1.1a1 1 0 0 0-.97-.26l-1.79.47a6.9 6.9 0 0 0-1.35-.56l-.93-1.6A1 1 0 0 0 11.1 2H9.55a1 1 0 0 0-.87.5l-.93 1.6c-.47.14-.92.33-1.35.56l-1.79-.47a1 1 0 0 0-.97.26l-1.1 1.1a1 1 0 0 0-.26.97l.47 1.79c-.23.43-.42.88-.56 1.35l-1.6.93a1 1 0 0 0-.5.87v1.55a1 1 0 0 0 .5.87l1.6.93c.14.47.33.92.56 1.35l-.47 1.79a1 1 0 0 0 .26.97l1.1 1.1a1 1 0 0 0 .97.26l1.79-.47c.43.23.88.42 1.35.56l.93 1.6a1 1 0 0 0 .87.5h1.55a1 1 0 0 0 .87-.5l.93-1.6c.47-.14.92-.33 1.35-.56l1.79.47a1 1 0 0 0 .97-.26l1.1-1.1a1 1 0 0 0 .26-.97l-.47-1.79c.23-.43.42-.88.56-1.35l1.6-.93a1 1 0 0 0 .5-.87v-1.55a1 1 0 0 0-.5-.87z"/>
            </svg>
          </button>
          <button
            type="button"
            class="sv-icon-btn"
            id="sv-close"
            title="关闭阅读页面"
            aria-label="关闭阅读页面"
            aria-keyshortcuts="Escape"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18.36 5.64a1 1 0 0 0-1.42 0L12 10.59 7.05 5.64a1 1 0 1 0-1.41 1.41L10.59 12l-4.95 4.95a1 1 0 1 0 1.41 1.41L12 13.41l4.94 4.95a1 1 0 0 0 1.42-1.41L13.41 12l4.95-4.95a1 1 0 0 0 0-1.41z"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="sv-toolbar" role="toolbar" aria-label="阅读与导出工具">
        <div class="sv-mode-switch" role="tablist" aria-label="阅读模式">
          <button type="button" class="sv-mode-btn active" data-mode="rich" role="tab" aria-selected="true">原文</button>
          <button type="button" class="sv-mode-btn" data-mode="markdown" role="tab" aria-selected="false">Markdown</button>
        </div>
        <div class="sv-export-actions">
          <button type="button" class="sv-action-btn" id="sv-copy">复制</button>
          <button type="button" class="sv-action-btn" id="sv-copy-source" title="复制 HTML 源码">HTML</button>
          <button type="button" class="sv-action-btn" id="sv-xhtml" title="下载 XHTML 文件">XHTML</button>
          <button type="button" class="sv-action-btn" id="sv-pdf">打印</button>
        </div>
      </div>
      <div class="sv-settings-panel" id="sv-settings-panel">
        <div class="sv-settings-line">当前站点：<span id="sv-settings-host">-</span></div>
        <label class="sv-settings-line">
          <input type="checkbox" id="sv-site-whitelist">
          当前站点启用参数化分屏
        </label>
        <label class="sv-settings-line">
          <input type="checkbox" id="sv-site-override">
          当前站点使用单独宽度
        </label>
        <div class="sv-settings-line">
          <span>阅读页宽度</span>
          <input type="range" id="sv-width-range" min="20" max="80" step="1" value="50">
          <span id="sv-width-value">50%</span>
        </div>
        <button type="button" class="sv-settings-save" id="sv-settings-save">保存设置</button>
      </div>
      <div
        class="sv-content"
        id="sv-content-body"
        role="document"
        aria-label="提取的阅读内容"
        tabindex="0"
      ></div>
    `;
    shadowRoot.appendChild(state.splitPanel);

    getPanelElementById('sv-close').addEventListener('click', closeSplitView);
    getPanelElementById('sv-sync').addEventListener('click', () => {
      syncFromSource().catch((err) => {
        console.error('SplitView: sync handler failed.', err);
        showNotification('同步失败，请稍后重试');
      });
    });
    getPanelElementById('sv-settings').addEventListener('click', (event) => {
      const settingsPanel = getPanelElementById('sv-settings-panel');
      const isOpen = settingsPanel.classList.toggle('open');
      event.currentTarget.setAttribute('aria-expanded', String(isOpen));
    });
    getPanelElementById('sv-width-range').addEventListener('input', updateWidthPreview);
    getPanelElementById('sv-settings-save').addEventListener('click', () => {
      handleSaveSettingsFromPanel().catch((err) => {
        console.error('SplitView: save settings failed.', err);
        showNotification('保存失败，请稍后重试');
      });
    });
    getPanelElementById('sv-copy').addEventListener('click', copyContent);
    getPanelElementById('sv-copy-source').addEventListener('click', copyHtmlSource);
    getPanelElementById('sv-xhtml').addEventListener('click', exportToXhtml);
    getPanelElementById('sv-pdf').addEventListener('click', exportToPDF);

    const modeButtons = state.splitPanel.querySelectorAll('[data-mode]');
    modeButtons.forEach((button) => {
      button.addEventListener('click', (event) => {
        modeButtons.forEach((item) => {
          item.classList.remove('active');
          item.setAttribute('aria-selected', 'false');
        });
        event.currentTarget.classList.add('active');
        event.currentTarget.setAttribute('aria-selected', 'true');
        state.currentMode = event.currentTarget.dataset.mode;
        renderContentSafe();
      });
    });

    state.splitPanel.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const settingsPanel = getPanelElementById('sv-settings-panel');
      const settingsButton = getPanelElementById('sv-settings');
      if (settingsPanel.classList.contains('open')) {
        settingsPanel.classList.remove('open');
        settingsButton.setAttribute('aria-expanded', 'false');
        settingsButton.focus();
        return;
      }
      closeSplitView();
    });

    initResizeHandle();
  }

  async function showSplitView(content, extractedItems = [], options = {}) {
    const { preserveScroll = false, requestId = state.extractionRequestId } = options;
    if (!app.extractor.isMeaningfulHtml(content)) {
      showNotification('未提取到可显示内容');
      return false;
    }

    if (!state.splitPanel || !state.splitPanel.isConnected) createSplitPanel();
    const contentElement = getPanelContentElement();
    const previousScrollTop = preserveScroll && contentElement
      ? contentElement.scrollTop
      : 0;
    const wasOpen = Boolean(
      state.splitShadowHost &&
      state.splitShadowHost.classList.contains('open') &&
      app.layout.isActive()
    );

    if (!wasOpen && app.layout.isActive()) app.layout.resetSplitLayout();
    state.currentContent = content;
    state.currentExtractedItems = extractedItems;

    syncPanelTheme();
    if (!wasOpen) {
      state.splitSettingsCache = await app.helpers.loadSplitSettings();
      if (requestId !== state.extractionRequestId) return false;
      app.layout.refreshLayoutFromSettings({ reapplyOpenLayout: false });
    }
    if (!renderContentSafe()) return false;
    syncSettingsPanelValues();

    requestAnimationFrame(() => {
      const nextContent = getPanelContentElement();
      if (nextContent) nextContent.scrollTop = preserveScroll ? previousScrollTop : 0;
    });

    if (wasOpen) return true;

    // 首次打开必须显式激活布局；不能依赖 body 上已经存在的 class。
    app.layout.enableSplitLayout(state.currentLayoutProfile.widthPct);
    requestAnimationFrame(() => state.splitShadowHost.classList.add('open'));
    return true;
  }

  function closeSplitView() {
    state.extractionRequestId += 1;
    state.isSyncing = false;
    if (state.splitShadowHost) {
      state.splitShadowHost.classList.remove('open', 'sv-dragging');
    }
    const settingsPanel = getPanelElementById('sv-settings-panel');
    const settingsButton = getPanelElementById('sv-settings');
    const syncButton = getPanelElementById('sv-sync');
    if (settingsPanel) settingsPanel.classList.remove('open');
    if (settingsButton) settingsButton.setAttribute('aria-expanded', 'false');
    if (syncButton) {
      syncButton.disabled = false;
      syncButton.classList.remove('is-syncing');
    }
    try {
      app.layout.resetSplitLayout();
    } catch (err) {
      console.error('SplitView: failed to reset layout while closing.', err);
      document.body.classList.remove('sv-split-active');
      const layoutStyle = document.getElementById('splitview-layout-style');
      if (layoutStyle) layoutStyle.remove();
    }
  }

  function setButtonFeedback(button, text) {
    const original = button.textContent;
    button.textContent = text;
    setTimeout(() => {
      if (button.isConnected) button.textContent = original;
    }, 1500);
  }

  function applyCollapseStyleFix(root) {
    const fix = state.currentSiteRule && state.currentSiteRule.collapseStyleFix;
    if (!fix) return;
    [root, ...root.querySelectorAll('*')].forEach((element) => {
      if (fix.maxHeight) element.style.maxHeight = fix.maxHeight;
      if (fix.overflow) element.style.overflow = fix.overflow;
      if (fix.lineClamp) element.style.lineClamp = fix.lineClamp;
      if (fix['-webkit-line-clamp']) {
        element.style.webkitLineClamp = fix['-webkit-line-clamp'];
      }
    });
  }

  async function writeRichClipboard(html, text) {
    if (typeof ClipboardItem === 'undefined') {
      await navigator.clipboard.writeText(text);
      return;
    }
    const item = new ClipboardItem({
      'text/html': new Blob([html], { type: 'text/html' }),
      'text/plain': new Blob([text], { type: 'text/plain' })
    });
    try {
      await navigator.clipboard.write([item]);
    } catch (err) {
      await navigator.clipboard.writeText(text);
    }
  }

  async function copyContent() {
    const button = getPanelElementById('sv-copy');
    const container = getPanelContentElement();
    if (!button || !container) {
      showNotification('无可复制内容');
      return;
    }

    try {
      if (state.currentMode === 'markdown') {
        await navigator.clipboard.writeText(container.textContent || '');
      } else {
        const selection = window.getSelection();
        let contentToCopy;
        if (
          selection &&
          selection.rangeCount > 0 &&
          container.contains(selection.getRangeAt(0).commonAncestorContainer)
        ) {
          contentToCopy = selection.getRangeAt(0).cloneContents();
        } else {
          contentToCopy = container.cloneNode(true);
        }
        const temp = document.createElement('div');
        temp.appendChild(contentToCopy);
        applyCollapseStyleFix(temp);
        await writeRichClipboard(
          temp.innerHTML,
          temp.innerText || temp.textContent || ''
        );
      }
      setButtonFeedback(button, '已复制');
    } catch (err) {
      console.error('SplitView: copy failed.', err);
      setButtonFeedback(button, '失败');
      showNotification('复制失败，请检查剪贴板权限');
    }
  }

  function getComputedStyleString(element) {
    const computed = window.getComputedStyle(element);
    const whitelist = [
      'font-family', 'font-size', 'font-weight', 'font-style', 'color',
      'background-color', 'line-height', 'text-align', 'text-decoration',
      'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
      'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
      'border', 'border-radius', 'display', 'list-style', 'width', 'max-width'
    ];
    return whitelist
      .map((property) => [property, computed.getPropertyValue(property)])
      .filter(([, value]) =>
        value &&
        !['none', 'auto', 'initial', 'normal', '0px'].includes(value)
      )
      .map(([property, value]) => `${property}:${value};`)
      .join('');
  }

  async function copyHtmlSource() {
    const container = getPanelContentElement();
    const button = getPanelElementById('sv-copy-source');
    if (!container || !button) {
      showNotification('无可复制内容');
      return;
    }

    try {
      const clone = container.cloneNode(true);
      const originals = container.querySelectorAll('*');
      const clones = clone.querySelectorAll('*');
      for (let index = 0; index < originals.length && index < clones.length; index++) {
        const styleText = getComputedStyleString(originals[index]);
        if (styleText) {
          clones[index].setAttribute(
            'style',
            `${clones[index].getAttribute('style') || ''}${styleText}`
          );
        }
        if (clones[index].tagName === 'IMG' && originals[index].src) {
          clones[index].setAttribute('src', originals[index].src);
        }
        if (clones[index].tagName === 'A' && originals[index].href) {
          clones[index].setAttribute('href', originals[index].href);
        }
      }
      app.extractor.sanitizeClone(clone);
      await navigator.clipboard.writeText(clone.innerHTML);
      setButtonFeedback(button, '已复制');
    } catch (err) {
      console.error('SplitView: copy source failed.', err);
      setButtonFeedback(button, '失败');
      showNotification('复制源码失败，请检查剪贴板权限');
    }
  }

  function getExportTitle(container) {
    const titleElement =
      container.querySelector('[data-testid="twitter-article-title"]') ||
      container.querySelector('h1') ||
      container.querySelector('h2');
    return (titleElement && titleElement.textContent || document.title || 'SplitView Export')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function buildXhtmlDocument(container) {
    const namespace = 'http://www.w3.org/1999/xhtml';
    const xmlDocument = document.implementation.createDocument(namespace, 'html', null);
    const html = xmlDocument.documentElement;
    html.setAttribute('lang', document.documentElement.lang || 'zh-CN');

    const head = xmlDocument.createElementNS(namespace, 'head');
    const meta = xmlDocument.createElementNS(namespace, 'meta');
    meta.setAttribute('charset', 'utf-8');
    const title = xmlDocument.createElementNS(namespace, 'title');
    title.textContent = getExportTitle(container);
    const style = xmlDocument.createElementNS(namespace, 'style');
    style.setAttribute('type', 'text/css');
    style.textContent = `
      html, body { margin: 0; padding: 0; background: #fff; color: #0f1419; }
      body { font-family: TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
      .sv-export { width: min(100% - 40px, 700px); margin: 0 auto; padding: 40px 0 80px; box-sizing: border-box; }
      .sv-cards { display: block; }
      .sv-card { margin: 0 0 32px; padding: 0 0 32px; border-bottom: 1px solid #eff3f4; }
      .sv-card:last-child { margin-bottom: 0; padding-bottom: 0; border-bottom: 0; }
      .sv-card-header { display: none; }
      img, video, svg { max-width: 100%; }
      a { color: #1d9bf0; }
      @media (prefers-color-scheme: dark) {
        html, body { background: #000; color: #e7e9ea; }
        .sv-card { border-color: #2f3336; }
      }
    `;
    head.append(meta, title, style);

    const body = xmlDocument.createElementNS(namespace, 'body');
    const exportRoot = xmlDocument.createElementNS(namespace, 'main');
    exportRoot.setAttribute('class', 'sv-export');
    const clone = container.cloneNode(true);
    app.extractor.sanitizeClone(clone);
    for (const child of Array.from(clone.childNodes)) {
      exportRoot.appendChild(xmlDocument.importNode(child, true));
    }
    body.appendChild(exportRoot);
    html.append(head, body);

    return {
      title: title.textContent,
      source:
        '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n' +
        new XMLSerializer().serializeToString(xmlDocument)
    };
  }

  function exportToXhtml() {
    const container = getPanelContentElement();
    const button = getPanelElementById('sv-xhtml');
    if (!container || !button) {
      showNotification('无可导出内容');
      return;
    }

    try {
      const { title, source } = buildXhtmlDocument(container);
      const safeName =
        title.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').slice(0, 80) ||
        'splitview-export';
      const blob = new Blob([source], {
        type: 'application/xhtml+xml;charset=utf-8'
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${safeName}.xhtml`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setButtonFeedback(button, '已保存');
      showNotification('XHTML 已保存');
    } catch (err) {
      console.error('SplitView: XHTML export failed.', err);
      setButtonFeedback(button, '失败');
      showNotification('XHTML 保存失败，请重试');
    }
  }

  function exportToPDF() {
    const container = getPanelContentElement();
    if (!container) {
      showNotification('无可导出内容');
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.style.cssText =
      'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);

    const iframeWindow = iframe.contentWindow;
    if (!iframeWindow) {
      iframe.remove();
      showNotification('PDF 导出失败：无法创建打印上下文');
      return;
    }

    const cleanup = () => iframe.remove();
    const onAfterPrint = () => {
      iframeWindow.removeEventListener('afterprint', onAfterPrint);
      cleanup();
    };
    iframeWindow.addEventListener('afterprint', onAfterPrint);

    const documentForPrint = iframeWindow.document;
    documentForPrint.open();
    documentForPrint.write(`
      <html>
        <head>
          <title>SplitView Export</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.6; color: #333; padding: 20px; }
            img { max-width: 100%; height: auto; margin: 10px 0; }
            blockquote { border-left: 4px solid #0071e3; margin: 0; padding-left: 16px; color: #666; }
            pre { background: #f5f5f7; padding: 12px; border-radius: 8px; overflow-x: auto; white-space: pre-wrap; }
            h1, h2, h3 { color: #111; margin-top: 1.5em; }
            a { color: #0071e3; text-decoration: none; }
          </style>
        </head>
        <body>${container.innerHTML}</body>
      </html>
    `);
    documentForPrint.close();

    setTimeout(() => {
      try {
        iframeWindow.focus();
        iframeWindow.print();
      } catch (err) {
        console.error('SplitView: PDF print failed.', err);
        showNotification('PDF 导出失败，请稍后重试');
        cleanup();
      }
    }, 300);
    setTimeout(cleanup, 15000);
  }

  function showNotification(message) {
    let notification = document.getElementById('splitview-notification');
    if (!notification) {
      notification = document.createElement('div');
      notification.id = 'splitview-notification';
      document.body.appendChild(notification);
    }

    if (state.notificationTimer) clearTimeout(state.notificationTimer);
    notification.textContent = message;
    notification.classList.add('show');
    state.notificationTimer = setTimeout(() => {
      notification.classList.remove('show');
      state.notificationTimer = null;
    }, 3000);
  }

  app.panel = Object.freeze({
    showSplitView,
    closeSplitView,
    showNotification,
    syncSettingsPanelValues,
    renderContent
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);

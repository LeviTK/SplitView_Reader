/**
 * SplitView Reader 内容脚本启动器。
 * 模块加载顺序由 background.js 保证，本文件只负责消息与存储事件。
 */
(function bootstrapSplitView(global) {
  'use strict';

  const app = global.SplitViewReader;
  if (!app || !app.inspector || !app.extractor || !app.layout || !app.panel) {
    throw new Error('SplitView content modules are incomplete.');
  }

  async function startSelection() {
    await app.extractor.loadSiteRule();
    const autoExtractionRoot = await app.extractor.findAutoExtractionRoot();
    if (autoExtractionRoot) {
      await app.inspector.processExtraction([autoExtractionRoot]);
      return;
    }
    app.inspector.initInspector();
  }

  function handleRuntimeMessage(request, sender, sendResponse) {
    if (!request || request.action !== app.protocol.START_SELECTION) {
      return false;
    }

    startSelection()
      .then(() => sendResponse({ ok: true, version: app.runtimeVersion }))
      .catch((err) => {
        console.error('SplitView: failed to start inspector.', err);
        app.panel.showNotification('启动检查模式失败，请重试');
        sendResponse({ ok: false, error: err.message || String(err) });
      });
    return true;
  }

  function handleStorageChange(changes, areaName) {
    if (areaName !== 'local') return;
    const change = changes[app.constants.STORAGE_KEY_SPLIT_SETTINGS];
    if (!change) return;

    const nextSettings = app.helpers.normalizeSplitSettings(change.newValue);
    if (
      JSON.stringify(nextSettings) ===
      JSON.stringify(app.state.splitSettingsCache)
    ) {
      return;
    }
    app.state.splitSettingsCache = nextSettings;
    app.layout.refreshLayoutFromSettings();
  }

  if (global.splitViewMessageHandler) {
    chrome.runtime.onMessage.removeListener(global.splitViewMessageHandler);
  }
  global.splitViewMessageHandler = handleRuntimeMessage;
  chrome.runtime.onMessage.addListener(global.splitViewMessageHandler);

  if (global.splitViewStorageChangeHandler) {
    chrome.storage.onChanged.removeListener(global.splitViewStorageChangeHandler);
  }
  global.splitViewStorageChangeHandler = handleStorageChange;
  chrome.storage.onChanged.addListener(global.splitViewStorageChangeHandler);

  global.splitViewRuntimeVersion = app.runtimeVersion;
  global.splitViewInitialized = true;
})(typeof globalThis !== 'undefined' ? globalThis : window);

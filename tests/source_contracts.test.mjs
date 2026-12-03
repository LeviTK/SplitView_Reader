import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

function read(path) {
  return fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

test('后台按依赖顺序注入模块且不再注入 markdown-it', () => {
  const background = read('background.js');
  const expectedOrder = [
    'message_protocol.js',
    'split_settings.js',
    'content_core.js',
    'content_inspector.js',
    'content_extractor.js',
    'content_layout.js',
    'content_panel.js',
    'content.js'
  ];
  let previousIndex = -1;
  for (const filename of expectedOrder) {
    const index = background.indexOf(`'${filename}'`);
    assert.ok(index > previousIndex, `${filename} 注入顺序不正确`);
    previousIndex = index;
  }
  assert.equal(background.includes('markdown-it'), false);
});

test('首次显示在打开面板前显式启用分屏布局', () => {
  const panel = read('content_panel.js');
  const functionStart = panel.indexOf('async function showSplitView');
  const functionEnd = panel.indexOf('function closeSplitView', functionStart);
  const body = panel.slice(functionStart, functionEnd);
  const enableIndex = body.indexOf('app.layout.enableSplitLayout');
  const openIndex = body.indexOf("classList.add('open')");
  assert.ok(enableIndex >= 0, 'showSplitView 缺少 enableSplitLayout');
  assert.ok(openIndex > enableIndex, '面板在页面布局启用前被打开');
});

test('布局恢复不再覆盖 html 或 body 的完整 cssText', () => {
  const layout = read('content_layout.js');
  assert.equal(layout.includes('.style.cssText ='), false);
  assert.equal(layout.includes('originalBodyStyle'), false);
  assert.equal(layout.includes('originalHtmlStyle'), false);
  assert.ok(layout.includes('getPropertyPriority'));
});

test('DOM 提取先复制同构样式，再执行安全清理', () => {
  const extractor = read('content_extractor.js');
  const functionStart = extractor.indexOf('function extractElementContent');
  const functionEnd = extractor.indexOf('function isMeaningfulHtml', functionStart);
  const body = extractor.slice(functionStart, functionEnd);
  assert.ok(body.indexOf('inlineStyles(') < body.indexOf('sanitizeClone('));
  assert.ok(extractor.includes("name.startsWith('on')"));
  assert.ok(extractor.includes("'object'"));
  assert.ok(extractor.includes("'embed'"));
});

test('X 站点规则默认识别 Article、自动提取并启用窄边栏', () => {
  for (const filename of ['site_rules/x.com.json', 'site_rules/twitter.com.json']) {
    const rule = JSON.parse(read(filename));
    assert.deepEqual(rule.extractRootSelectors, [
      "[data-testid='twitterArticleReadView']"
    ]);
    assert.deepEqual(rule.autoExtractSelectors, [
      "[data-testid='twitterArticleReadView']"
    ]);
    assert.equal(rule.defaultPanelWidthPct, 50);
    assert.equal(rule.compactMode.type, 'x-navigation');
    assert.equal(rule.compactMode.compactCanvasMaxWidthPx, 987);
    assert.equal(rule.compactMode.fluidMainBreakpointPx, 688);
    assert.equal(rule.compactMode.smallNavigationMaxWidthPx, 599);
    assert.equal(rule.compactMode.smallNavigationColumnWidthPx, 68);
    assert.equal(rule.compactMode.smallNavigationRailWidthPx, 60);
    assert.equal(rule.compactMode.navigationColumnWidthPx, 88);
    assert.equal(rule.compactMode.navigationRailWidthPx, 72);
    assert.equal(rule.compactMode.primaryColumnWidthPx, 600);
    assert.ok(rule.removeSelectors.includes("[role='group']"));
    assert.ok(rule.hideOnSplit.includes("[data-testid='sidebarColumn']"));
  }
});

test('启动时优先自动提取当前 Article，否则进入检查器', () => {
  const launcher = read('content.js');
  const findIndex = launcher.indexOf('findAutoExtractionRoot');
  const processIndex = launcher.indexOf('processExtraction', findIndex);
  const inspectorIndex = launcher.indexOf('initInspector', findIndex);
  assert.ok(findIndex >= 0);
  assert.ok(processIndex > findIndex);
  assert.ok(inspectorIndex > processIndex);
});

test('X 窄边栏只由站点规则启用并随分屏样式恢复', () => {
  const layout = read('content_layout.js');
  assert.ok(layout.includes("compactMode.type !== 'x-navigation'"));
  assert.ok(layout.includes('container-name: sv-x-source'));
  assert.ok(layout.includes('@container sv-x-source'));
  assert.ok(layout.includes('header[role="banner"]'));
  assert.ok(layout.includes('main[role="main"]'));
  assert.ok(layout.includes('[data-testid="primaryColumn"]'));
  assert.ok(layout.includes('[data-testid="SideNav_NewTweet_Button"]'));
  assert.ok(layout.includes('X_POST_ICON_MASK'));
  assert.ok(layout.includes('compactCanvasMaxWidthPx'));
  assert.ok(layout.includes('fluidMainBreakpointPx'));
  assert.ok(layout.includes('smallNavigationMaxWidthPx'));
  assert.ok(layout.includes('navigationRailWidthPx'));
  assert.equal(layout.includes('interpolateHeaderWidth'), false);
  assert.equal(layout.includes('articleHeaderWidthPoints'), false);
});

test('双页面交互默认 1:1 且分隔线支持恢复比例', () => {
  const core = read('content_core.js');
  const panel = read('content_panel.js');
  assert.ok(core.includes('DEFAULT_FALLBACK_WIDTH_PCT = 50'));
  assert.ok(panel.includes('var(--sv-panel-width, 50vw)'));
  assert.ok(panel.includes('role="separator"'));
  assert.ok(panel.includes("handle.addEventListener('dblclick'"));
  assert.ok(panel.includes("handle.addEventListener('keydown'"));
});

test('提取流程会先解析站点阅读根', () => {
  const inspector = read('content_inspector.js');
  const resolveIndex = inspector.indexOf('resolveExtractionRoot');
  const expandIndex = inspector.indexOf('expandContent', resolveIndex);
  assert.ok(resolveIndex >= 0);
  assert.ok(expandIndex > resolveIndex);
});

test('面板提供真正的 XHTML 文件导出', () => {
  const panel = read('content_panel.js');
  assert.ok(panel.includes('function exportToXhtml'));
  assert.ok(panel.includes('application/xhtml+xml;charset=utf-8'));
  assert.ok(panel.includes('new XMLSerializer()'));
  assert.ok(panel.includes('link.download = `${safeName}.xhtml`'));
  assert.ok(panel.includes('id="sv-xhtml"'));
});

test('阅读面板使用 X 风格主题变量和 700px 阅读列', () => {
  const panel = read('content_panel.js');
  assert.ok(panel.includes('--sv-accent: rgb(29, 155, 240)'));
  assert.ok(panel.includes('max-width: 700px'));
  assert.ok(panel.includes('TwitterChirp'));
  assert.ok(panel.includes('syncPanelTheme'));
});

test('通知层不再遮挡关闭按钮且关闭动作优先隐藏面板', () => {
  const css = read('content.css');
  const notificationStart = css.indexOf('#splitview-notification {');
  const notificationEnd = css.indexOf('}', notificationStart);
  assert.ok(
    css.slice(notificationStart, notificationEnd).includes('pointer-events: none')
  );

  const panel = read('content_panel.js');
  const closeStart = panel.indexOf('function closeSplitView');
  const closeEnd = panel.indexOf('function setButtonFeedback', closeStart);
  const closeBody = panel.slice(closeStart, closeEnd);
  assert.ok(closeBody.indexOf("classList.remove('open', 'sv-dragging')") >= 0);
  assert.ok(
    closeBody.indexOf("classList.remove('open', 'sv-dragging')") <
      closeBody.indexOf('app.layout.resetSplitLayout')
  );
  assert.ok(closeBody.includes('state.extractionRequestId += 1'));
});

test('右侧阅读页支持从左侧手动同步且打开时不重置分屏比例', () => {
  const panel = read('content_panel.js');
  assert.ok(panel.includes('id="sv-sync"'));
  assert.ok(panel.includes('async function syncFromSource'));
  assert.ok(panel.includes('await app.extractor.loadSiteRule()'));
  assert.ok(panel.includes('await app.extractor.findAutoExtractionRoot(1200)'));
  assert.ok(panel.includes("source: 'manual-sync'"));
  assert.ok(panel.includes('preservePanelScroll: sameSourceUrl'));
  assert.ok(panel.includes('if (wasOpen) return true'));
  assert.ok(panel.includes('@container (max-width: 500px)'));
});

test('重注入时替换残留面板并接管旧布局样式节点', () => {
  const panel = read('content_panel.js');
  const layout = read('content_layout.js');
  assert.ok(panel.includes("const stalePanel = shadowRoot.querySelector('#splitview-panel')"));
  assert.ok(panel.includes('if (stalePanel) stalePanel.remove()'));
  assert.ok(layout.includes("document.getElementById('splitview-layout-style')"));
});

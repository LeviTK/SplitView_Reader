/**
 * 分屏布局模块：页面挤压、fixed 元素调整、站点隐藏规则与安全恢复。
 */
(function initLayoutModule(global) {
  'use strict';

  const app = global.SplitViewReader;
  if (!app) throw new Error('SplitView core must load before layout module.');

  const state = app.state;
  const layoutState = {
    active: false,
    styleElement: null,
    originalRootStyles: new Map(),
    hiddenElements: new Map()
  };
  const X_POST_ICON_MASK =
    'url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZD0iTTEwLjkzOCA0LjVIOS45Yy0xLjEzNiAwLTEuOTI5IDAtMi41NDYuMDUtLjYwNS4wNS0uOTUzLjE0My0xLjIxNi4yNzctLjU2NC4yODgtMS4wMjMuNzQ3LTEuMzEgMS4zMS0uMTM1LjI2NC0uMjI4LjYxMi0uMjc3IDEuMjE4QzQuNSA3Ljk3IDQuNSA4Ljc2NSA0LjUgOS45djQuMmMwIDEuMTM2IDAgMS45MjkuMDUgMi41NDYuMDUuNjA1LjE0My45NTMuMjc3IDEuMjE2LjI4OC41NjUuNzQ3IDEuMDIzIDEuMzEgMS4zMS4yNjQuMTM1LjYxMi4yMjggMS4yMTcuMjc3LjYxNy4wNSAxLjQxLjA1MSAyLjU0Ni4wNTFoNC4yYzEuMTM2IDAgMS45MjkgMCAyLjU0NS0uMDUuNjA2LS4wNS45NTQtLjE0MyAxLjIxNy0uMjc3LjU2NS0uMjg4IDEuMDIzLS43NDYgMS4zMS0xLjMxLjEzNS0uMjY0LjIyOC0uNjEyLjI3Ny0xLjIxNy4wNS0uNjE3LjA1MS0xLjQxLjA1MS0yLjU0NnYtMS4wMzdoMlYxNC4xYzAgMS4xMDMuMDAxIDEuOTkyLS4wNTggMi43MDktLjA2LjcyOC0uMTg1IDEuMzY4LS40ODcgMS45Ni0uNDguOTQxLTEuMjQ1IDEuNzA3LTIuMTg1IDIuMTg2LS41OTMuMzAyLTEuMjMzLjQyOC0xLjk2MS40ODgtLjcxOC4wNTgtMS42MDYuMDU3LTIuNzEuMDU3SDkuOWMtMS4xMDMgMC0xLjk5MS4wMDEtMi43MDktLjA1OC0uNzI4LS4wNi0xLjM2OC0uMTg1LTEuOTYtLjQ4Ny0uOTQxLS40OC0xLjcwNy0xLjI0NS0yLjE4Ni0yLjE4NS0uMzAyLS41OTMtLjQyOC0xLjIzMy0uNDg3LTEuOTYxLS4wNTktLjcxOC0uMDU4LTEuNjA2LS4wNTgtMi43MVY5LjljMC0xLjEwMy0uMDAxLTEuOTkxLjA1OC0yLjcwOS4wNi0uNzI4LjE4NS0xLjM2OC40ODctMS45Ni40OC0uOTQxIDEuMjQ1LTEuNzA3IDIuMTg1LTIuMTg2LjU5My0uMzAyIDEuMjMzLS40MjggMS45NjEtLjQ4Ny43MTgtLjA1OSAxLjYwNi0uMDU4IDIuNzEtLjA1OGgxLjAzN3YyeiIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgZD0iTTE2LjI5MyAzLjI5M2MxLjIxOS0xLjIxOSAzLjE5NS0xLjIxOSA0LjQxNCAwIDEuMjE5IDEuMjE5IDEuMjE5IDMuMTk1IDAgNC40MTRsLTUuNDkxIDUuNDkxYy0uNTMzLjUzMy0uODkuODk2LTEuMzEgMS4xNzktLjM1Ni4yNC0uNzQyLjQzMy0xLjE0OC41NzQtLjQ3OC4xNjctLjk4My4yMzQtMS43MjkuMzQxbC0yLjcwOC4zODcuMzg3LTIuNzA4Yy4xMDctLjc0Ni4xNzQtMS4yNS4zNC0xLjcyOS4xNDItLjQwNS4zMzUtLjc5Mi41NzUtMS4xNDguMjgzLS40Mi42NDYtLjc3NyAxLjE3OS0xLjMxbDUuNDkxLTUuNDkxem0zIDEuNDE0Yy0uNDM4LS40MzgtMS4xNDgtLjQzOC0xLjU4NiAwbC01LjQ5MSA1LjQ5MWMtLjU4Ny41ODctLjc4NC43OS0uOTM0IDEuMDEzLS4xNDQuMjE0LS4yNi40NDUtLjM0NS42ODgtLjA4OC4yNTQtLjEzMS41MzMtLjI0OCAxLjM1NGwtLjAxLjA2Ny4wNjgtLjAwOGMuODItLjExOCAxLjEtLjE2MSAxLjM1NC0uMjUuMjQzLS4wODQuNDc0LS4yLjY4OC0uMzQ0LjIyMy0uMTUuNDI2LS4zNDcgMS4wMTMtLjkzNGw1LjQ5MS01LjQ5MWMuNDM4LS40MzguNDM4LTEuMTQ4IDAtMS41ODZ6Ii8+PC9zdmc+")';

  function captureInlineProperties(element, properties) {
    const snapshot = {};
    for (const property of properties) {
      snapshot[property] = {
        value: element.style.getPropertyValue(property),
        priority: element.style.getPropertyPriority(property)
      };
    }
    return snapshot;
  }

  function restoreInlineProperties(element, snapshot) {
    if (!(element instanceof HTMLElement) || !snapshot) return;
    for (const [property, saved] of Object.entries(snapshot)) {
      if (saved.value) {
        element.style.setProperty(property, saved.value, saved.priority);
      } else {
        element.style.removeProperty(property);
      }
    }
  }

  function getEffectiveWidthPct(requestedWidthPct) {
    const host = state.splitShadowHost;
    if (host && window.innerWidth > 0) {
      const rect = host.getBoundingClientRect();
      if (rect.width > 0) {
        return app.helpers.clampWidth(
          (rect.width / window.innerWidth) * 100,
          1,
          99
        );
      }
    }
    return requestedWidthPct;
  }

  const fixedSqueezer = (function createFixedSqueezer() {
    const adjusted = new Set();
    let originals = new WeakMap();
    const pending = new Set();
    let enabled = false;
    let currentWidthPct = app.constants.DEFAULT_FALLBACK_WIDTH_PCT;
    let offsetPx = 0;
    let observer = null;
    let onResize = null;
    let rafScheduled = false;

    function isSplitViewElement(element) {
      if (!(element instanceof Element)) return false;
      return [
        app.constants.SPLIT_SHADOW_HOST_ID,
        'splitview-highlight-box',
        'splitview-highlight-label',
        'splitview-notification',
        'splitview-layout-style'
      ].includes(element.id);
    }

    function getPanelOffsetPx(widthPct) {
      if (state.splitShadowHost) {
        const rect = state.splitShadowHost.getBoundingClientRect();
        if (rect.width > 0) return Math.round(rect.width);
      }
      return Math.round(window.innerWidth * (widthPct / 100));
    }

    function availableRight() {
      return window.innerWidth - offsetPx;
    }

    function adjustFixed(element) {
      if (!(element instanceof HTMLElement) || isSplitViewElement(element)) return;
      const computed = window.getComputedStyle(element);
      if (computed.position !== 'fixed' || computed.display === 'none') return;

      const rect = element.getBoundingClientRect();
      if (rect.right <= availableRight() + 1) return;

      if (!originals.has(element)) {
        originals.set(
          element,
          captureInlineProperties(element, ['right', 'max-width', 'box-sizing'])
        );
      }

      element.style.setProperty('box-sizing', 'border-box');
      const isFullWidth = rect.left <= 1 && rect.width >= window.innerWidth * 0.8;
      if (isFullWidth) {
        element.style.setProperty('right', `${offsetPx}px`);
      } else {
        const currentRight = Number.parseFloat(computed.right);
        if (Number.isFinite(currentRight) && computed.right !== 'auto') {
          element.style.setProperty('right', `${currentRight + offsetPx}px`);
        } else {
          element.style.setProperty(
            'max-width',
            `${Math.max(0, availableRight() - rect.left)}px`
          );
        }
      }
      element.dataset.svFixedManaged = '1';
      adjusted.add(element);
    }

    function scanAll(root = document.documentElement) {
      root.querySelectorAll('*').forEach(adjustFixed);
    }

    function restoreAll() {
      for (const element of adjusted) {
        if (!(element instanceof HTMLElement)) continue;
        restoreInlineProperties(element, originals.get(element));
        delete element.dataset.svFixedManaged;
      }
      adjusted.clear();
    }

    function flushPending() {
      rafScheduled = false;
      for (const node of pending) {
        if (!(node instanceof Element)) continue;
        adjustFixed(node);
        node.querySelectorAll('*').forEach(adjustFixed);
      }
      pending.clear();
    }

    function schedulePending() {
      if (rafScheduled) return;
      rafScheduled = true;
      requestAnimationFrame(flushPending);
    }

    function startObserver() {
      if (observer) return;
      observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) pending.add(node);
          });
          if (mutation.type === 'attributes' && mutation.target instanceof Element) {
            pending.add(mutation.target);
          }
        }
        if (pending.size > 0) schedulePending();
      });
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class']
      });
    }

    function stopObserver() {
      if (observer) observer.disconnect();
      observer = null;
      pending.clear();
      rafScheduled = false;
    }

    return {
      enable(widthPct) {
        currentWidthPct = widthPct;
        if (enabled) restoreAll();
        enabled = true;
        offsetPx = getPanelOffsetPx(currentWidthPct);
        scanAll();
        startObserver();
        if (!onResize) {
          onResize = () => {
            if (!enabled) return;
            offsetPx = getPanelOffsetPx(currentWidthPct);
            restoreAll();
            scanAll();
          };
          window.addEventListener('resize', onResize, { passive: true });
        }
      },
      disable() {
        enabled = false;
        stopObserver();
        if (onResize) window.removeEventListener('resize', onResize);
        onResize = null;
        restoreAll();
        originals = new WeakMap();
      }
    };
  })();

  function ensureLayoutStyle() {
    if (layoutState.styleElement && layoutState.styleElement.isConnected) {
      return layoutState.styleElement;
    }
    const existingStyle = document.getElementById('splitview-layout-style');
    if (existingStyle) {
      layoutState.styleElement = existingStyle;
      return layoutState.styleElement;
    }
    layoutState.styleElement = document.createElement('style');
    layoutState.styleElement.id = 'splitview-layout-style';
    (document.head || document.documentElement).appendChild(layoutState.styleElement);
    return layoutState.styleElement;
  }

  function isSplitViewNode(element) {
    return element && [
      app.constants.SPLIT_SHADOW_HOST_ID,
      'splitview-highlight-box',
      'splitview-highlight-label',
      'splitview-notification',
      'splitview-layout-style'
    ].includes(element.id);
  }

  function squeezePageRoots(widthPct) {
    const contentWidth = `${100 - widthPct}vw`;
    for (const child of document.body.children) {
      if (!(child instanceof HTMLElement) || isSplitViewNode(child)) continue;

      const computed = getComputedStyle(child);
      const rect = child.getBoundingClientRect();
      const needsSqueezing =
        layoutState.originalRootStyles.has(child) ||
        rect.width >= window.innerWidth * 0.9 ||
        computed.position === 'fixed' ||
        computed.position === 'absolute';
      if (!needsSqueezing) continue;

      if (!layoutState.originalRootStyles.has(child)) {
        layoutState.originalRootStyles.set(
          child,
          captureInlineProperties(child, [
            'width',
            'max-width',
            'min-width',
            'box-sizing',
            'overflow-x'
          ])
        );
      }

      child.style.setProperty('max-width', contentWidth, 'important');
      child.style.setProperty('min-width', '0', 'important');
      child.style.setProperty('box-sizing', 'border-box', 'important');
      child.style.setProperty('overflow-x', 'hidden', 'important');
      if (computed.position === 'fixed') {
        child.style.setProperty('width', contentWidth, 'important');
      }
    }
  }

  function restorePageRoots() {
    for (const [element, snapshot] of layoutState.originalRootStyles) {
      restoreInlineProperties(element, snapshot);
    }
    layoutState.originalRootStyles.clear();
  }

  function applyHideOnSplit() {
    const selectors =
      state.currentSiteRule && Array.isArray(state.currentSiteRule.hideOnSplit)
        ? state.currentSiteRule.hideOnSplit
        : [];
    for (const selector of selectors) {
      try {
        document.querySelectorAll(selector).forEach((element) => {
          if (!(element instanceof HTMLElement) || layoutState.hiddenElements.has(element)) return;
          layoutState.hiddenElements.set(
            element,
            captureInlineProperties(element, ['display'])
          );
          element.style.setProperty('display', 'none', 'important');
        });
      } catch (err) {
        console.warn('SplitView: invalid hideOnSplit selector:', selector);
      }
    }
  }

  function restoreHideOnSplit() {
    for (const [element, snapshot] of layoutState.hiddenElements) {
      restoreInlineProperties(element, snapshot);
    }
    layoutState.hiddenElements.clear();
  }

  function applyPanelWidth(widthPct) {
    if (!state.splitShadowHost) return;
    state.splitShadowHost.style.setProperty('--sv-panel-width', `${widthPct}vw`);
  }

  function getCompactModeConfig() {
    const compactMode = state.currentSiteRule && state.currentSiteRule.compactMode;
    const isLegacyCompactMode = compactMode === 'x-navigation';
    if (
      !isLegacyCompactMode &&
      (!compactMode || compactMode.type !== 'x-navigation')
    ) {
      return null;
    }

    const clampPixels = (value, fallback, min, max) => {
      const number = Number(value);
      return Number.isFinite(number)
        ? Math.max(min, Math.min(max, Math.round(number)))
        : fallback;
    };
    const config = isLegacyCompactMode ? {} : compactMode;
    const navigationColumnWidthPx = clampPixels(
      config.navigationColumnWidthPx,
      88,
      72,
      120
    );
    const navigationRailWidthPx = clampPixels(
      config.navigationRailWidthPx,
      72,
      56,
      navigationColumnWidthPx
    );
    const primaryColumnWidthPx = clampPixels(
      config.primaryColumnWidthPx,
      600,
      480,
      720
    );
    const fluidMainBreakpointPx = clampPixels(
      config.fluidMainBreakpointPx,
      primaryColumnWidthPx + navigationColumnWidthPx,
      600,
      1100
    );
    const smallNavigationMaxWidthPx = Math.min(
      fluidMainBreakpointPx - 1,
      clampPixels(
        config.smallNavigationMaxWidthPx,
        599,
        320,
        800
      )
    );
    const compactCanvasMaxWidthPx = Math.max(
      fluidMainBreakpointPx,
      clampPixels(
        config.compactCanvasMaxWidthPx,
        987,
        688,
        1600
      )
    );

    return {
      type: 'x-navigation',
      compactCanvasMaxWidthPx,
      fluidMainBreakpointPx,
      smallNavigationMaxWidthPx,
      smallNavigationColumnWidthPx: clampPixels(
        config.smallNavigationColumnWidthPx,
        68,
        56,
        navigationColumnWidthPx
      ),
      smallNavigationRailWidthPx: clampPixels(
        config.smallNavigationRailWidthPx,
        60,
        48,
        navigationRailWidthPx
      ),
      navigationColumnWidthPx,
      navigationRailWidthPx,
      primaryColumnWidthPx
    };
  }

  function getCompactModeCss() {
    const compactMode = getCompactModeConfig();
    if (!compactMode) return '';
    const {
      compactCanvasMaxWidthPx,
      fluidMainBreakpointPx,
      smallNavigationMaxWidthPx,
      smallNavigationColumnWidthPx,
      smallNavigationRailWidthPx,
      navigationColumnWidthPx,
      navigationRailWidthPx,
      primaryColumnWidthPx
    } = compactMode;
    const fluidMainMaxWidthPx = fluidMainBreakpointPx - 1;

    return `
      /*
       * X 的 JS 响应式只读取 window.innerWidth，页面内分屏不会触发重渲染。
       * 这里使用源页面根容器作为查询容器，并按 CDP 实测断点复刻窄屏布局。
       */
      body.sv-split-active > #react-root {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        box-sizing: border-box !important;
        overflow-x: hidden !important;
        container-name: sv-x-source;
        container-type: inline-size;
      }
      body.sv-split-active
        > #react-root
        div:has(> header[role="banner"]):has(> main[role="main"]) {
        width: min(100%, ${compactCanvasMaxWidthPx}px) !important;
        max-width: ${compactCanvasMaxWidthPx}px !important;
        margin-left: auto !important;
        margin-right: auto !important;
      }
      body.sv-split-active header[role="banner"] {
        flex: 1 0 ${navigationColumnWidthPx}px !important;
        width: auto !important;
        min-width: 0 !important;
        max-width: none !important;
      }
      body.sv-split-active header[role="banner"] > div {
        margin-left: 0 !important;
      }
      body.sv-split-active header[role="banner"] > div,
      body.sv-split-active header[role="banner"] > div > div,
      body.sv-split-active header[role="banner"] > div > div > div {
        width: ${navigationColumnWidthPx}px !important;
        min-width: ${navigationColumnWidthPx}px !important;
        max-width: ${navigationColumnWidthPx}px !important;
      }
      body.sv-split-active header[role="banner"] > div > div > div > div {
        align-items: center !important;
        width: ${navigationRailWidthPx}px !important;
        min-width: ${navigationRailWidthPx}px !important;
        max-width: ${navigationRailWidthPx}px !important;
      }
      body.sv-split-active header[role="banner"] nav[role="navigation"] {
        align-items: center !important;
      }
      body.sv-split-active header[role="banner"] nav[role="navigation"],
      body.sv-split-active header[role="banner"] nav[role="navigation"] a[role="link"],
      body.sv-split-active header[role="banner"] nav[role="navigation"] button[role="button"] {
        width: ${navigationRailWidthPx}px !important;
        min-width: ${navigationRailWidthPx}px !important;
        max-width: ${navigationRailWidthPx}px !important;
      }
      body.sv-split-active
        header[role="banner"]
        nav[role="navigation"]
        a[role="link"] > div,
      body.sv-split-active
        header[role="banner"]
        nav[role="navigation"]
        button[role="button"] > div {
        width: 50px !important;
        min-width: 50px !important;
        max-width: 50px !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
      }
      body.sv-split-active
        header[role="banner"]
        nav[role="navigation"]
        a[role="link"] > div > div:not(:first-child),
      body.sv-split-active
        header[role="banner"]
        nav[role="navigation"]
        button[role="button"] > div > div:not(:first-child) {
        display: none !important;
      }
      body.sv-split-active main[role="main"] {
        flex: 2 1 ${primaryColumnWidthPx}px !important;
      }
      body.sv-split-active main[role="main"] > div {
        width: ${primaryColumnWidthPx}px !important;
        min-width: 0 !important;
        max-width: ${primaryColumnWidthPx}px !important;
      }
      body.sv-split-active [data-testid="primaryColumn"] {
        width: ${primaryColumnWidthPx}px !important;
        max-width: ${primaryColumnWidthPx}px !important;
      }
      body.sv-split-active
        header[role="banner"]
        div:has(> [data-testid="SideNav_NewTweet_Button"]),
      body.sv-split-active
        header[role="banner"]
        div:has(> [data-testid="SideNav_AccountSwitcher_Button"]) {
        align-items: center !important;
        width: ${navigationRailWidthPx}px !important;
        min-width: ${navigationRailWidthPx}px !important;
        max-width: ${navigationRailWidthPx}px !important;
      }
      body.sv-split-active header[role="banner"] [data-testid="SideNav_NewTweet_Button"] {
        box-sizing: border-box !important;
        width: 52px !important;
        min-width: 52px !important;
        max-width: 52px !important;
        height: 52px !important;
        padding: 0 !important;
        overflow: hidden !important;
        color: transparent !important;
      }
      body.sv-split-active
        header[role="banner"]
        [data-testid="SideNav_NewTweet_Button"] > * {
        visibility: hidden !important;
      }
      body.sv-split-active header[role="banner"] [data-testid="SideNav_NewTweet_Button"]::after {
        content: "";
        position: absolute;
        inset: 14px;
        width: 24px;
        height: 24px;
        background-color: rgb(255, 255, 255);
        -webkit-mask-image: ${X_POST_ICON_MASK};
        mask-image: ${X_POST_ICON_MASK};
        -webkit-mask-position: center;
        mask-position: center;
        -webkit-mask-repeat: no-repeat;
        mask-repeat: no-repeat;
        -webkit-mask-size: contain;
        mask-size: contain;
      }
      body.sv-split-active header[role="banner"] [data-testid="SideNav_AccountSwitcher_Button"] {
        box-sizing: border-box !important;
        width: 64px !important;
        min-width: 64px !important;
        max-width: 64px !important;
        height: 64px !important;
        padding-left: 12px !important;
        padding-right: 12px !important;
        overflow: hidden !important;
      }
      body.sv-split-active
        header[role="banner"]
        [data-testid="SideNav_AccountSwitcher_Button"] > div {
        width: 40px !important;
        min-width: 40px !important;
        max-width: 40px !important;
      }
      body.sv-split-active
        header[role="banner"]
        [data-testid="SideNav_AccountSwitcher_Button"] > div > :not(:first-child) {
        display: none !important;
      }
      body.sv-split-active [data-testid="sidebarColumn"] {
        display: none !important;
      }

      @container sv-x-source (max-width: ${fluidMainMaxWidthPx}px) {
        body.sv-split-active header[role="banner"] {
          flex: 0 0 ${navigationColumnWidthPx}px !important;
          width: ${navigationColumnWidthPx}px !important;
          min-width: ${navigationColumnWidthPx}px !important;
          max-width: ${navigationColumnWidthPx}px !important;
        }
        body.sv-split-active main[role="main"] {
          flex: 1 1 0% !important;
          width: auto !important;
          min-width: 0 !important;
        }
        body.sv-split-active main[role="main"] > div {
          width: 100% !important;
          max-width: 100% !important;
        }
        body.sv-split-active [data-testid="primaryColumn"] {
          width: 100% !important;
          max-width: ${primaryColumnWidthPx}px !important;
          min-width: 0 !important;
        }
      }

      @container sv-x-source (max-width: ${smallNavigationMaxWidthPx}px) {
        body.sv-split-active header[role="banner"] {
          flex: 0 0 ${smallNavigationColumnWidthPx}px !important;
          width: ${smallNavigationColumnWidthPx}px !important;
          min-width: ${smallNavigationColumnWidthPx}px !important;
          max-width: ${smallNavigationColumnWidthPx}px !important;
        }
        body.sv-split-active header[role="banner"] > div,
        body.sv-split-active header[role="banner"] > div > div,
        body.sv-split-active header[role="banner"] > div > div > div {
          width: ${smallNavigationColumnWidthPx}px !important;
          min-width: ${smallNavigationColumnWidthPx}px !important;
          max-width: ${smallNavigationColumnWidthPx}px !important;
        }
        body.sv-split-active header[role="banner"] > div > div > div {
          padding-left: 4px !important;
          padding-right: 4px !important;
        }
        body.sv-split-active header[role="banner"] > div > div > div > div,
        body.sv-split-active header[role="banner"] nav[role="navigation"],
        body.sv-split-active
          header[role="banner"]
          nav[role="navigation"] a[role="link"],
        body.sv-split-active
          header[role="banner"]
          nav[role="navigation"] button[role="button"] {
          width: ${smallNavigationRailWidthPx}px !important;
          min-width: ${smallNavigationRailWidthPx}px !important;
          max-width: ${smallNavigationRailWidthPx}px !important;
        }
        body.sv-split-active
          header[role="banner"]
          div:has(> [data-testid="SideNav_NewTweet_Button"]),
        body.sv-split-active
          header[role="banner"]
          div:has(> [data-testid="SideNav_AccountSwitcher_Button"]) {
          width: ${smallNavigationRailWidthPx}px !important;
          min-width: ${smallNavigationRailWidthPx}px !important;
          max-width: ${smallNavigationRailWidthPx}px !important;
        }
      }
    `;
  }

  function applyPreferredSiteWidth(profile) {
    if (profile.isWhitelisted) return profile;
    const preferred =
      state.currentSiteRule && Number(state.currentSiteRule.defaultPanelWidthPct);
    if (!Number.isFinite(preferred)) return profile;

    const globalSettings = state.splitSettingsCache.global;
    return {
      ...profile,
      widthPct: app.helpers.clampWidth(
        preferred,
        globalSettings.minWidthPct,
        globalSettings.maxWidthPct
      )
    };
  }

  function enableSplitLayout(requestedWidthPct) {
    if (!document.body) return;
    const effectiveWidthPct = getEffectiveWidthPct(requestedWidthPct);
    layoutState.active = true;
    document.body.classList.add('sv-split-active');

    const contentWidth = `${100 - effectiveWidthPct}vw`;
    const styleElement = ensureLayoutStyle();
    styleElement.textContent = `
      html {
        overflow-x: hidden !important;
        width: ${contentWidth} !important;
        max-width: ${contentWidth} !important;
      }
      body.sv-split-active {
        overflow-x: hidden !important;
        box-sizing: border-box !important;
        width: 100% !important;
        max-width: 100% !important;
      }
      ${getCompactModeCss()}
    `;

    squeezePageRoots(effectiveWidthPct);
    applyHideOnSplit();
    fixedSqueezer.enable(effectiveWidthPct);
  }

  function resetSplitLayout() {
    if (!layoutState.styleElement) {
      layoutState.styleElement = document.getElementById('splitview-layout-style');
    }
    if (
      !layoutState.active &&
      !layoutState.styleElement &&
      !document.body.classList.contains('sv-split-active')
    ) {
      return;
    }
    fixedSqueezer.disable();
    restoreHideOnSplit();
    restorePageRoots();
    if (layoutState.styleElement) layoutState.styleElement.remove();
    layoutState.styleElement = null;
    document.body.classList.remove('sv-split-active');
    layoutState.active = false;
  }

  function refreshLayoutFromSettings(options = {}) {
    const { reapplyOpenLayout = true } = options;
    state.currentLayoutProfile = applyPreferredSiteWidth(
      app.helpers.getLayoutProfile(
        window.location.hostname,
        state.splitSettingsCache
      )
    );
    applyPanelWidth(state.currentLayoutProfile.widthPct);
    if (app.panel) app.panel.syncSettingsPanelValues();

    const panelOpen =
      state.splitShadowHost && state.splitShadowHost.classList.contains('open');
    if (reapplyOpenLayout && (layoutState.active || panelOpen)) {
      enableSplitLayout(state.currentLayoutProfile.widthPct);
    }
  }

  app.layout = Object.freeze({
    applyPanelWidth,
    enableSplitLayout,
    resetSplitLayout,
    refreshLayoutFromSettings,
    captureInlineProperties,
    restoreInlineProperties,
    isActive: () => layoutState.active
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);

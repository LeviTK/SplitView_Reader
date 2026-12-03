/**
 * 元素检查器模块：悬停高亮、单项提取、同级批量提取。
 */
(function initInspectorModule(global) {
  'use strict';

  const app = global.SplitViewReader;
  if (!app) throw new Error('SplitView core must load before inspector module.');

  const state = app.state;

  function notify(message) {
    if (app.panel) app.panel.showNotification(message);
  }

  function createHighlightElements() {
    state.highlightBox = document.createElement('div');
    state.highlightBox.id = 'splitview-highlight-box';
    document.body.appendChild(state.highlightBox);

    state.highlightLabel = document.createElement('div');
    state.highlightLabel.id = 'splitview-highlight-label';
    state.highlightLabel.setAttribute('data-action', 'siblings');
    state.highlightBox.appendChild(state.highlightLabel);
  }

  function highlightElement(element) {
    if (!element || !state.highlightBox || !state.highlightLabel) return;

    const rect = element.getBoundingClientRect();
    state.highlightBox.style.display = 'block';
    state.highlightBox.style.top = `${rect.top + window.scrollY}px`;
    state.highlightBox.style.left = `${rect.left + window.scrollX}px`;
    state.highlightBox.style.width = `${rect.width}px`;
    state.highlightBox.style.height = `${rect.height}px`;

    const tagName = element.tagName.toLowerCase();
    const id = element.id ? `#${element.id}` : '';
    const className =
      typeof element.className === 'string' && element.className
        ? `.${element.className.split(/\s+/)[0]}`
        : '';

    state.highlightLabel.style.display = 'block';
    state.highlightLabel.textContent = `${tagName}${id}${className}`;

    const visibleTop = Math.max(rect.top, 0);
    const labelOffset = visibleTop - rect.top;
    state.highlightLabel.style.top = rect.top < 24 ? `${labelOffset + 4}px` : '-24px';
    state.highlightLabel.style.bottom = 'auto';
  }

  function isPanelEvent(event) {
    const host = state.splitShadowHost;
    if (!host) return false;
    if (event.target === host) return true;
    return typeof event.composedPath === 'function' && event.composedPath().includes(host);
  }

  function handleMouseMove(event) {
    if (!state.isInspecting || isPanelEvent(event)) return;

    const element = document.elementFromPoint(event.clientX, event.clientY);
    if (
      !element ||
      element === state.highlightBox ||
      element === state.highlightLabel ||
      element.id === 'splitview-highlight-label' ||
      element.id === app.constants.SPLIT_SHADOW_HOST_ID
    ) {
      return;
    }

    if (element !== state.currentHoveredElement) {
      state.currentHoveredElement = element;
      state.lastRealHoveredElement = element;
      highlightElement(element);
    }
  }

  function getSiblings(target) {
    const parent = target && target.parentElement;
    if (!parent) return target ? [target] : [];

    const children = Array.from(parent.children);
    const tagName = target.tagName;
    const testId = target.getAttribute('data-testid');
    const getClassName = (element) => {
      if (typeof element.className === 'string') return element.className;
      if (element.className && typeof element.className.baseVal === 'string') {
        return element.className.baseVal;
      }
      return '';
    };
    const targetClass = getClassName(target);

    return children.filter((element) => {
      if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(element.tagName)) return false;
      if (getComputedStyle(element).display === 'none') return false;
      if (testId) {
        return element.tagName === tagName && element.getAttribute('data-testid') === testId;
      }
      return element.tagName === tagName && getClassName(element) === targetClass;
    });
  }

  async function processExtraction(elements, options = {}) {
    const {
      source = 'selection',
      preservePanelScroll = false,
      notifyProgress = true
    } = options;
    const requestId = ++state.extractionRequestId;
    stopInspector();
    const roots = Array.from(
      new Set(elements.map((element) => app.extractor.resolveExtractionRoot(element)))
    ).filter(Boolean);
    if (roots.length === 0) {
      notify(source === 'manual-sync' ? '未找到可同步的左侧内容' : '未找到可提取内容');
      return false;
    }
    if (notifyProgress) {
      notify(
        source === 'manual-sync'
          ? `正在同步 ${roots.length} 项内容…`
          : `正在提取 ${roots.length} 项内容…`
      );
    }

    try {
      await Promise.all(roots.map((element) => app.extractor.expandContent(element)));
      if (requestId !== state.extractionRequestId) return false;

      const extractedItems = roots
        .map((element, index) => ({
          index: index + 1,
          html: app.extractor.extractElementContent(element)
        }))
        .filter((item) => app.extractor.isMeaningfulHtml(item.html));

      if (extractedItems.length === 0) {
        notify('未提取到可显示内容');
        return false;
      }

      const finalContent = app.extractor.buildCardsHtml(extractedItems);
      state.currentSourceElements = roots;
      state.currentSourceUrl = window.location.href;
      state.lastSyncedAt = Date.now();
      return await app.panel.showSplitView(finalContent, extractedItems, {
        preserveScroll: preservePanelScroll,
        requestId
      });
    } catch (err) {
      console.error('SplitView: extraction failed.', err);
      notify('提取失败，请重试');
      return false;
    }
  }

  function handleLabelClick(target) {
    if (!target) return;
    const siblings = getSiblings(target);
    if (siblings.length <= 1) {
      notify('未找到可批量提取的同级元素');
      return;
    }

    if (confirm(`确认提取 ${siblings.length} 个相似项目？`)) {
      processExtraction(siblings);
    }
  }

  function handleClick(event) {
    if (!state.isInspecting || isPanelEvent(event)) return;

    if (event.target === state.highlightLabel) {
      event.preventDefault();
      event.stopPropagation();
      handleLabelClick(state.lastRealHoveredElement || state.currentHoveredElement);
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    if (state.currentHoveredElement) {
      processExtraction([state.currentHoveredElement]);
    }
  }

  function handleKeyDown(event) {
    if (!state.isInspecting || event.key !== 'Escape') return;
    stopInspector();
    notify('已退出检查模式');
  }

  function initInspector() {
    if (state.isInspecting) return;
    state.isInspecting = true;

    if (!state.highlightBox || !state.highlightBox.isConnected) {
      createHighlightElements();
    }

    document.addEventListener('mousemove', handleMouseMove, true);
    document.addEventListener('click', handleClick, true);
    document.addEventListener('keydown', handleKeyDown, true);

    state.inspectorBodyCursor = {
      value: document.body.style.getPropertyValue('cursor'),
      priority: document.body.style.getPropertyPriority('cursor')
    };
    document.body.style.setProperty('cursor', 'default');

    notify('检查模式：点击提取，点击蓝色标签可提取同级元素');
    console.log('SplitView Inspector Started');
  }

  function stopInspector() {
    state.isInspecting = false;
    document.removeEventListener('mousemove', handleMouseMove, true);
    document.removeEventListener('click', handleClick, true);
    document.removeEventListener('keydown', handleKeyDown, true);

    if (state.highlightBox) state.highlightBox.style.display = 'none';
    if (state.highlightLabel) state.highlightLabel.style.display = 'none';

    if (state.inspectorBodyCursor) {
      const { value, priority } = state.inspectorBodyCursor;
      if (value) {
        document.body.style.setProperty('cursor', value, priority);
      } else {
        document.body.style.removeProperty('cursor');
      }
      state.inspectorBodyCursor = null;
    }
  }

  app.inspector = Object.freeze({
    initInspector,
    stopInspector,
    getSiblings,
    processExtraction
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);

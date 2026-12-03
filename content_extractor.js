/**
 * 内容提取模块：站点规则、自动展开、DOM 清理、样式内联与 Markdown 转换。
 */
(function initExtractorModule(global) {
  'use strict';

  const app = global.SplitViewReader;
  if (!app) throw new Error('SplitView core must load before extractor module.');

  const state = app.state;
  const REMOVED_TAGS = [
    'script',
    'style',
    'link',
    'meta',
    'noscript',
    'iframe',
    'frame',
    'object',
    'embed',
    'base',
    'template',
    'svg script',
    'foreignObject'
  ];
  const DANGEROUS_URL_ATTRS = new Set([
    'href',
    'src',
    'srcset',
    'xlink:href',
    'action',
    'formaction',
    'poster'
  ]);

  const INLINE_WHITELIST = [
    'font-family', 'font-size', 'font-weight', 'font-style', 'color',
    'background-color', 'background-image', 'background',
    'line-height', 'letter-spacing', 'text-align', 'text-decoration',
    'text-indent', 'text-transform', 'white-space', 'word-break', 'word-spacing',
    'overflow-wrap',
    'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'border', 'border-top', 'border-right', 'border-bottom', 'border-left',
    'border-radius', 'border-color', 'border-style', 'border-width',
    'display', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'gap',
    'flex-grow', 'flex-shrink', 'flex-basis', 'align-self', 'order',
    'grid-template-columns', 'grid-template-rows', 'grid-gap',
    'list-style', 'list-style-type', 'list-style-position',
    'width', 'max-width', 'min-width', 'height', 'max-height', 'min-height',
    'overflow', 'overflow-x', 'overflow-y',
    'box-sizing', 'vertical-align', 'opacity',
    'position', 'inset', 'top', 'right', 'bottom', 'left', 'z-index',
    'float', 'clear', 'object-fit', 'object-position', 'aspect-ratio',
    'visibility', 'clip-path', 'filter', 'transform', '-webkit-line-clamp'
  ];

  const ALWAYS_SKIP = new Set(['auto', 'initial', 'inherit', 'unset']);
  const SKIP_FOR_PROP = {
    'background-color': new Set(['transparent', 'rgba(0, 0, 0, 0)']),
    'background-image': new Set(['none']),
    'background': new Set(['transparent', 'rgba(0, 0, 0, 0)']),
    'text-indent': new Set(['0px']),
    'letter-spacing': new Set(['normal']),
    'word-spacing': new Set(['0px']),
    'opacity': new Set(['1']),
    'visibility': new Set(['visible']),
    'z-index': new Set(['auto']),
    'order': new Set(['0']),
    'float': new Set(['none']),
    'clear': new Set(['none']),
    'clip-path': new Set(['none']),
    'filter': new Set(['none']),
    'transform': new Set(['none']),
    'flex-grow': new Set(['0']),
    'flex-shrink': new Set(['1']),
    'flex-basis': new Set(['auto']),
    'align-self': new Set(['auto']),
    'object-fit': new Set(['fill']),
    'aspect-ratio': new Set(['auto']),
    '-webkit-line-clamp': new Set(['none']),
    'overflow-wrap': new Set(['normal'])
  };

  function getRuleCandidates(hostname) {
    const normalized = hostname.replace(/^www\./, '').toLowerCase();
    const parts = normalized.split('.').filter(Boolean);
    const candidates = [];
    for (let index = 0; index < Math.max(1, parts.length - 1); index++) {
      const candidate = parts.slice(index).join('.');
      if (candidate.includes('.')) candidates.push(candidate);
    }
    return Array.from(new Set(candidates));
  }

  async function loadSiteRule() {
    state.currentSiteRule = null;
    for (const domain of getRuleCandidates(window.location.hostname)) {
      const rulePath = chrome.runtime.getURL(`site_rules/${domain}.json`);
      try {
        const response = await fetch(rulePath);
        if (!response.ok) continue;
        state.currentSiteRule = await response.json();
        console.log('SplitView: Loaded site rule for', domain);
        return state.currentSiteRule;
      } catch (err) {
        // 当前候选没有对应规则时继续回退。
      }
    }
    return null;
  }

  function isNavigationRiskNode(element) {
    if (!(element instanceof Element)) return true;
    if (
      (element.tagName === 'A' && element.hasAttribute('href')) ||
      element.closest('a[href]')
    ) {
      return true;
    }

    if (element.tagName === 'INPUT') {
      const type = (element.getAttribute('type') || '').toLowerCase();
      if (type === 'submit' || type === 'image') return true;
    }
    if (element.tagName === 'BUTTON') {
      const type = (element.getAttribute('type') || '').toLowerCase();
      if (type === 'submit' && element.closest('form')) return true;
    }
    return false;
  }

  function isSafeExpandableElement(element) {
    if (!(element instanceof HTMLElement) || isNavigationRiskNode(element)) return false;
    const role = (element.getAttribute('role') || '').toLowerCase();
    return element.tagName === 'BUTTON' || role === 'button';
  }

  function getExpansionSignature(rootElement, clickedElements) {
    return {
      height: rootElement.scrollHeight,
      textLength: (rootElement.innerText || rootElement.textContent || '').length,
      expanded: clickedElements.some((element) => element.getAttribute('aria-expanded') === 'true'),
      connected: clickedElements.filter((element) => element.isConnected).length
    };
  }

  async function waitForExpansion(rootElement, clickedElements, before) {
    const timeoutMs = 800;
    const startedAt = Date.now();
    while (Date.now() - startedAt < timeoutMs) {
      await new Promise((resolve) => setTimeout(resolve, 80));
      const after = getExpansionSignature(rootElement, clickedElements);
      if (
        after.height !== before.height ||
        after.textLength !== before.textLength ||
        after.expanded !== before.expanded ||
        after.connected !== before.connected
      ) {
        await new Promise((resolve) => setTimeout(resolve, 80));
        return;
      }
    }
  }

  async function expandContent(rootElement) {
    const rule = state.currentSiteRule;
    if (!rule || !(rootElement instanceof Element)) return;

    const clickedElements = [];
    const selectors = Array.isArray(rule.expandSelectors) ? rule.expandSelectors : [];
    for (const selector of selectors) {
      let matches = [];
      try {
        matches = Array.from(rootElement.querySelectorAll(selector));
      } catch (err) {
        console.warn('SplitView: invalid expand selector:', selector);
      }
      for (const element of matches) {
        if (!isSafeExpandableElement(element)) {
          console.log('SplitView: Skipped unsafe expand target:', selector);
          continue;
        }
        clickedElements.push(element);
      }
    }

    if (clickedElements.length === 0 && Array.isArray(rule.expandText)) {
      const candidates = rootElement.querySelectorAll('button, [role="button"]');
      for (const element of candidates) {
        if (!isSafeExpandableElement(element)) continue;
        const text = element.innerText || element.textContent || '';
        if (rule.expandText.some((keyword) => text.includes(keyword))) {
          clickedElements.push(element);
          break;
        }
      }
    }

    if (clickedElements.length === 0) return;
    const before = getExpansionSignature(rootElement, clickedElements);
    clickedElements.forEach((element) => element.click());
    await waitForExpansion(rootElement, clickedElements, before);
  }

  function resolveExtractionRoot(selectedElement) {
    if (!(selectedElement instanceof Element)) return selectedElement;
    const selectors =
      state.currentSiteRule && Array.isArray(state.currentSiteRule.extractRootSelectors)
        ? state.currentSiteRule.extractRootSelectors
        : [];

    for (const selector of selectors) {
      try {
        const closest = selectedElement.closest(selector);
        if (closest) return closest;

        const container = selectedElement.closest('article') || selectedElement;
        const nested = container.querySelector(selector);
        if (nested) return nested;
      } catch (err) {
        console.warn('SplitView: invalid extract root selector:', selector);
      }
    }
    return selectedElement;
  }

  function queryAutoExtractionRoot() {
    const selectors =
      state.currentSiteRule && Array.isArray(state.currentSiteRule.autoExtractSelectors)
        ? state.currentSiteRule.autoExtractSelectors
        : [];

    for (const selector of selectors) {
      try {
        const root = document.querySelector(selector);
        if (
          root instanceof HTMLElement &&
          root.isConnected &&
          root.getClientRects().length > 0
        ) {
          return root;
        }
      } catch (err) {
        console.warn('SplitView: invalid auto extract selector:', selector);
      }
    }
    return null;
  }

  async function findAutoExtractionRoot(timeoutMs = 1200) {
    if (
      !state.currentSiteRule ||
      !Array.isArray(state.currentSiteRule.autoExtractSelectors) ||
      state.currentSiteRule.autoExtractSelectors.length === 0
    ) {
      return null;
    }

    const deadline = Date.now() + Math.max(0, timeoutMs);
    let root = queryAutoExtractionRoot();
    while (!root && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      root = queryAutoExtractionRoot();
    }
    return root;
  }

  function hasDangerousUrl(value) {
    const compact = String(value || '').trim().replace(/[\u0000-\u0020]+/g, '');
    if (/^(javascript|vbscript):/i.test(compact)) return true;
    return /^data:/i.test(compact) && !/^data:image\//i.test(compact);
  }

  function sanitizeAttributes(element) {
    for (const attribute of Array.from(element.attributes || [])) {
      const name = attribute.name.toLowerCase();
      if (
        name.startsWith('on') ||
        name === 'srcdoc' ||
        name === 'autofocus' ||
        name === 'contenteditable'
      ) {
        element.removeAttribute(attribute.name);
        continue;
      }
      if (DANGEROUS_URL_ATTRS.has(name) && hasDangerousUrl(attribute.value)) {
        element.removeAttribute(attribute.name);
      }
    }

    if (element.tagName === 'A' && element.hasAttribute('href')) {
      element.setAttribute('target', '_blank');
      element.setAttribute('rel', 'noopener noreferrer');
    }
  }

  function applyRuleRemovals(root) {
    const selectors =
      state.currentSiteRule && Array.isArray(state.currentSiteRule.removeSelectors)
        ? state.currentSiteRule.removeSelectors
        : [];
    for (const selector of selectors) {
      try {
        if (root.matches && root.matches(selector)) return false;
        root.querySelectorAll(selector).forEach((element) => element.remove());
      } catch (err) {
        console.warn('SplitView: invalid remove selector:', selector);
      }
    }
    return true;
  }

  function sanitizeClone(root) {
    if (!(root instanceof Element)) return null;
    if (root.matches(REMOVED_TAGS.join(','))) return null;
    if (!applyRuleRemovals(root)) return null;

    root.querySelectorAll(REMOVED_TAGS.join(',')).forEach((element) => element.remove());
    [root, ...root.querySelectorAll('*')].forEach(sanitizeAttributes);
    return root;
  }

  function normalizeResourceUrls(original, clone) {
    if (clone.tagName === 'IMG') {
      if (original.currentSrc || original.src) {
        clone.setAttribute('src', original.currentSrc || original.src);
      }
    } else if (clone.tagName === 'A' && original.href) {
      clone.setAttribute('href', original.href);
    } else if (
      ['VIDEO', 'AUDIO', 'SOURCE'].includes(clone.tagName) &&
      original.src
    ) {
      clone.setAttribute('src', original.src);
    }
  }

  function inlineStyles(original, clone) {
    const computed = window.getComputedStyle(original);
    let styleText = '';
    for (const property of INLINE_WHITELIST) {
      const value = computed.getPropertyValue(property);
      if (!value || ALWAYS_SKIP.has(value)) continue;
      const skippedValues = SKIP_FOR_PROP[property];
      if (skippedValues && skippedValues.has(value)) continue;
      if (property === 'position' && value === 'fixed') {
        styleText += 'position:relative;';
      } else {
        styleText += `${property}:${value};`;
      }
    }
    if (styleText) {
      const existing = clone.getAttribute('style') || '';
      clone.setAttribute('style', `${existing}${styleText}`);
    }
    normalizeResourceUrls(original, clone);
  }

  function extractElementContent(element) {
    if (!(element instanceof Element)) return '';
    const clone = element.cloneNode(true);

    // 克隆与原 DOM 完全同构时先复制样式，再执行删除，避免节点索引错位。
    const originals = [element, ...element.querySelectorAll('*')];
    const clones = [clone, ...clone.querySelectorAll('*')];
    for (let index = 0; index < originals.length && index < clones.length; index++) {
      inlineStyles(originals[index], clones[index]);
    }

    const sanitized = sanitizeClone(clone);
    return sanitized ? sanitized.outerHTML : '';
  }

  function isMeaningfulHtml(html) {
    if (!html || typeof html !== 'string') return false;
    const temp = document.createElement('div');
    temp.innerHTML = html;
    temp.querySelectorAll('br, hr').forEach((element) => element.remove());
    const text = (temp.textContent || '').replace(/\s+/g, '');
    if (text.length > 0) return true;
    return Boolean(temp.querySelector('img, video, audio, svg, canvas, table, ul, ol, pre, code'));
  }

  function buildCardsHtml(items) {
    const cards = items.map((item, index) => `
      <article class="sv-card" data-sv-index="${index + 1}">
        <header class="sv-card-header">第 ${index + 1} 项</header>
        <section class="sv-card-body">${item.html}</section>
      </article>
    `).join('');
    return `<div class="sv-cards">${cards}</div>`;
  }

  function htmlToMarkdown(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;

    function processNode(node) {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent;
      if (node.nodeType !== Node.ELEMENT_NODE) return '';

      const tag = node.tagName.toLowerCase();
      if (tag === 'pre') {
        return `\n\`\`\`\n${node.textContent.replace(/\n+$/, '')}\n\`\`\`\n\n`;
      }
      if (tag === 'ol') {
        let index = 1;
        let list = '';
        node.childNodes.forEach((child) => {
          if (child.nodeType === Node.ELEMENT_NODE && child.tagName.toLowerCase() === 'li') {
            list += `${index}. ${Array.from(child.childNodes).map(processNode).join('').trim()}\n`;
            index += 1;
          } else {
            list += processNode(child);
          }
        });
        return `\n${list}\n`;
      }

      const content = Array.from(node.childNodes).map(processNode).join('');
      switch (tag) {
        case 'h1': return `# ${content}\n\n`;
        case 'h2': return `## ${content}\n\n`;
        case 'h3': return `### ${content}\n\n`;
        case 'h4': return `#### ${content}\n\n`;
        case 'h5': return `##### ${content}\n\n`;
        case 'h6': return `###### ${content}\n\n`;
        case 'p': return `${content}\n\n`;
        case 'strong':
        case 'b': return `**${content}**`;
        case 'em':
        case 'i': return `*${content}*`;
        case 'li': return `- ${content}\n`;
        case 'ul': return `\n${content}\n`;
        case 'br': return '\n';
        case 'hr': return '\n---\n';
        case 'blockquote': return `${content.split('\n').map((line) => `> ${line}`).join('\n')}\n\n`;
        case 'code': return `\`${content.replace(/`/g, '\\`')}\``;
        case 'a': return `[${content}](${node.getAttribute('href') || ''})`;
        case 'img': return `![${node.getAttribute('alt') || ''}](${node.getAttribute('src') || ''})`;
        case 'tr': return `${content} |\n`;
        case 'td':
        case 'th': return ` ${content} |`;
        default: return content;
      }
    }

    return processNode(temp).trim();
  }

  app.extractor = Object.freeze({
    loadSiteRule,
    resolveExtractionRoot,
    findAutoExtractionRoot,
    expandContent,
    extractElementContent,
    sanitizeClone,
    isMeaningfulHtml,
    buildCardsHtml,
    htmlToMarkdown
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);

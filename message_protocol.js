/**
 * SplitView 跨上下文消息协议。
 * background 与内容脚本必须共同加载本文件，避免消息字符串漂移。
 */
(function initSplitViewProtocol(global) {
  'use strict';

  global.SplitViewProtocol = Object.freeze({
    START_SELECTION: 'splitview:start-selection'
  });
})(typeof globalThis !== 'undefined' ? globalThis : self);

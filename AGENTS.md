# AGENTS.md

本文件用于说明如何协作维护 SplitView Reader Chrome MV3 扩展。

## 交互语言要求
与用户沟通时一律使用中文（含问题、说明、总结与提问），除非用户明确要求使用其他语言。

## 项目目标
SplitView Reader 在页面内注入检查器，允许用户点击元素（或确认同级批量提取），并在右侧分屏面板渲染提取内容。支持富文本/Markdown 切换、复制/导出，以及站点规则驱动的内容展开。

## 入口与运行流程
- `background.js`（Service Worker）：处理 `chrome.action.onClicked`，按顺序注入协议、设置与四个内容模块，并发送 `splitview:start-selection`。
- `content_core.js`：维护共享状态、设置读写与模块契约。
- `content_inspector.js`：检查器、悬停高亮、单项与同级提取。
- `content_extractor.js`：站点规则、内容展开、DOM 安全清理、样式内联和 Markdown 转换。
- `content_layout.js`：并排布局、页面根容器挤压、fixed 元素调整与安全恢复。
- `content_panel.js`：Shadow DOM 面板、拖拽、设置、复制和 PDF。
- `content.js`：绑定消息和 storage 事件的轻量启动器。
- `content.css`：高亮框、标签、通知与分屏面板样式。
- `manifest.json`：MV3 配置、权限与 `web_accessible_resources`（站点规则）。

典型流程：
1. 用户点击扩展图标。
2. 后台注入 CSS/JS 并发送 `startSelection`。
3. 内容脚本加载当前域名站点规则，启动检查器。
4. 悬停更新高亮框/标签；点击提取当前元素；点击标签弹出同级提取确认。
5. 提取的 HTML 在分屏面板显示；可切换模式与复制/导出。

## 关键状态与行为
- 共享状态统一位于 `globalThis.SplitViewReader.state`。
- 检查器状态：`isInspecting`、`currentHoveredElement`、高亮元素引用。
- 分屏面板状态：`splitPanel`、`splitShadowHost`、`currentMode`、`currentContent`；主题变量从宿主页面同步。
- `loadSiteRule()` 先尝试完整域名，再回退根域；规则文件位于 `site_rules/`。
- 提取流程：`expandContent()` → `extractElementContent()`。

## 站点规则格式
文件：`site_rules/<domain>.json`。
常用字段：
- `expandSelectors`：在提取根内点击的 CSS 选择器。
- `expandText`：按钮/链接文本匹配关键字。
- `extractRootSelectors`：把用户点击节点提升为站点稳定阅读根。
- `removeSelectors`：从提取克隆中移除的节点。
- `hideOnSplit`：分屏期间临时隐藏的页面节点。
- `collapseStyleFix`：复制/导出时的样式修复。

新增规则：
- 文件名使用域名（如 `example.com.json`）。
- JSON 必须合法（双引号、无尾逗号）。
- `manifest.json` 已暴露 `site_rules/*.json`。

## 必须保持的 DOM ID/类名
- `#splitview-highlight-box`、`#splitview-highlight-label`
- `#splitview-panel`、`.sv-header`、`.sv-content`、`.sv-btn`
- `#splitview-notification`
- `body.sv-split-active`

修改这些 ID/类名时，需同步更新 `content.js` 与 `content.css`。

## 重要约束与注意点
- 内容脚本使用捕获阶段监听（`addEventListener(..., true)`）拦截页面事件。
- `#splitview-highlight-label` 必须保持 `pointer-events: auto`，否则点击标签无法触发。
- 分屏布局按左侧源页面、右侧阅读页面的 1:1 模型实现；关闭需恢复原始内联样式。
- HTML→Markdown 为轻量自实现，无第三方运行时依赖。
- 复制源码会内联白名单样式，保证 EPUB 友好。
- XHTML 导出必须使用 `application/xhtml+xml`、XML 声明、XHTML 命名空间与 `.xhtml` 后缀。
- PDF 导出通过 iframe + `window.print`；如需替换需提供等效策略。

## 本地开发/测试
无需构建步骤。
1. 打开 Chrome → `chrome://extensions/` → 开启开发者模式。
2. 点击“加载已解压的扩展程序”，选择项目根目录。
3. 打开网页后点击扩展图标，验证：
   - 悬停高亮/标签
   - 点击单项提取
   - 点击标签 → 同级提取确认
   - 富文本/Markdown 切换、复制、复制源码、PDF、关闭

## 文件一览
| 文件/目录 | 说明 |
|-----------|------|
| `background.js` | Service Worker，注入模块与启动信号 |
| `message_protocol.js` | 跨上下文消息常量 |
| `split_settings.js` | 设置 Schema 与 storage 契约 |
| `content_core.js` | 共享状态与模块契约 |
| `content_inspector.js` | 检查器交互 |
| `content_extractor.js` | 内容展开、清理、提取与 Markdown |
| `content_layout.js` | 并排布局与页面样式恢复 |
| `content_panel.js` | Shadow DOM 面板与导出 |
| `content.js` | 消息/storage 启动器 |
| `content.css` | 高亮框、标签、通知等页面级样式 |
| `manifest.json` | MV3 配置、权限声明 |
| `site_rules/` | 站点规则 JSON（twitter.com、x.com） |
| `tests/` | Node 内置测试与源代码契约回归 |
| `icons/` | 扩展图标（16/48/128px） |

## 核心函数速查
| 函数 | 作用 |
|------|------|
| `inspector.initInspector()` | 启动检查器，绑定事件监听 |
| `inspector.processExtraction(elements)` | 并行展开 → 提取 HTML → 显示面板 |
| `extractor.loadSiteRule()` | 加载当前域名及回退域名的站点规则 |
| `extractor.expandContent(root)` | 安全点击展开按钮 |
| `extractor.extractElementContent(el)` | 样式内联并清理 DOM |
| `layout.enableSplitLayout(width)` | 激活真正并排布局 |
| `layout.resetSplitLayout()` | 只恢复插件实际修改的属性 |
| `panel.showSplitView(html)` | 创建/更新 Shadow DOM 面板 |
| `panel.closeSplitView()` | 关闭面板并恢复页面 |

## 站点规则示例
```json
// site_rules/twitter.com.json
{
  "host": "twitter.com",
  "expandSelectors": ["button[data-testid='tweet-text-show-more-link']"],
  "expandText": ["显示更多", "Show more", "Read more"],
  "removeSelectors": [],
  "collapseStyleFix": {
    "maxHeight": "none",
    "overflow": "visible",
    "-webkit-line-clamp": "unset"
  }
}
```

## 调试技巧
- **Service Worker 日志**：`chrome://extensions/` → 点击扩展的"Service Worker"链接
- **内容脚本日志**：目标页面的 DevTools Console
- **重新加载扩展**：修改代码后点击扩展卡片的刷新按钮
- **检查注入状态**：Console 输入 `window.splitViewInitialized`

## 版本发布规范
- 每次创建 Git Tag 前，必须先更新 `CHANGELOG.md` 中对应版本段落，写明本次变更内容（至少包含新增/修复/调整）。
- Tag 必须使用带注释标签（Annotated Tag），并在注释中包含对应版本更新摘要。
- 每次创建 Git Tag 后，需按顺序推送：先推送 `main`，再单独推送对应 Tag 到远程仓库。
- 如需修改已发布版本（例如 `v1.1.0`）的变更描述，必须在仓库中补充提交并同步更新该 Tag 指向。
- 更新已发布 Tag（重打 Tag）后，必须显式使用 `--force` 推送该 Tag，并在提交/沟通中说明“Tag 已重写”。

## 常见问题排查
| 问题 | 排查方向 |
|------|----------|
| 点击图标无反应 | 检查 `chrome.scripting` 权限、页面是否为 `chrome://` |
| 高亮框不跟随 | 检查 `highlightBox` 是否创建、z-index 冲突 |
| 标签点击无效 | 确认 `pointer-events: auto` 样式存在 |
| 站点规则未生效 | 检查文件名、JSON 格式、`web_accessible_resources` |

## 当前稳定性基线（v1.4.0）

- 首次打开必须直接启用并排布局；关闭和二次提取不得覆盖页面完整 `cssText`。
- 所有被修改的内联属性必须连同原始优先级一起保存和恢复。
- 面板快速设置使用精确主机名；根域覆盖只能由用户显式配置。
- 提取前先在同构 DOM 上复制样式，再删除节点；必须移除事件属性和危险 URL。
- 自动展开只允许安全按钮，同级批量展开并行执行。
- 四个内容模块必须保持职责边界，`content.js` 只负责启动。
- 每次变更至少运行 `node --test tests/*.test.mjs`，并按 README 清单完成 Chrome 手工回归。

---

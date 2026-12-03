# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [v1.4.3] - 2026-07-31

### 新增
- 阅读页顶栏新增“从左侧页面重新同步”按钮：X Article 优先重新识别当前文章根，普通页面回退到仍在文档中的原提取节点。
- 阅读页副标题新增来源、条目数与同步状态，更新同一页面内容时保留阅读滚动位置。

### 修复
- 修复顶部通知层覆盖阅读页右上角，导致关闭按钮看似可点击但事件实际落在通知上的问题。
- 关闭动作改为先隐藏面板、再恢复源页面布局，并使关闭操作能够取消尚未完成的提取或同步，避免阅读页被异步任务重新打开。
- 内容脚本重注入时替换遗留的 Shadow DOM 面板并接管已有布局样式节点，避免旧监听器和重复面板残留。

### 调整
- 重排阅读页顶栏操作区与工具栏；窄阅读宽度下改为两行工具布局，并收紧内容留白和设置面板尺寸。
- 手动同步已打开的阅读页时不再重置用户拖动后的分屏比例。
- `manifest.json` 版本升级到 `1.4.3`。

## [v1.4.2] - 2026-07-31

### 修复
- 修复 X 在页面内分屏后仍保留桌面响应式结构，导致主容器宽度、导航定位和发帖按钮样式错位的问题。
- 修复拖动分隔线跨过窄屏边界时，左侧源页面依赖固定插值而无法按实际可用宽度响应的问题。

### 调整
- 基于 CDP 采集的 X 原生盒模型，将窄屏规则改为源页面容器查询：`<600px` 使用 68/60px 导航，`600–687px` 使用 88/72px 导航和流动主栏，`>=688px` 使用 600px 主栏与 1:2 弹性分配。
- X 紧凑画布上限设为 987px；更宽的源页面保持图标导航并居中紧凑画布。
- 发帖按钮改用 X 原生 24px 图标轮廓，不再使用文本符号模拟。
- `manifest.json` 版本升级到 `1.4.2`。

## [v1.4.1] - 2026-07-31

### 新增
- 将分屏交互重构为左侧源页面、右侧阅读页面的 Split View 模型，两侧独立滚动且源页面保持可操作。
- 分隔线新增键盘调节；双击或按 `Home` / `0` 可恢复 1:1。
- 新增 X Article 自动提取：当前页存在稳定阅读根时，点击扩展图标直接加载文章并跳过检查器。

### 调整
- 默认阅读页面宽度由 40% 调整为 50%，配置 Schema 升级到 v3，并迁移旧版 40/60 默认值到 50/80。
- X 分屏默认启用站点规则驱动的窄屏模型：Article 导航区按 630/755/841/864px 实测响应点在 88–147px 间插值，导航列保持 88px、图标轨道保持 72px，并持续隐藏右侧推荐栏。
- 右侧 UI 收敛为阅读页面顶栏、模式栏和独立内容区，减少对提取正文原始 CSS 的覆盖。
- `manifest.json` 版本升级到 `1.4.1`。

## [v1.4.0] - 2026-07-31

### 新增
- 将内容脚本拆分为共享内核、检查器、提取器、布局和面板模块，保留轻量 `content.js` 启动器。
- 新增共享消息协议 `message_protocol.js`，后台启动消息现在返回明确确认结果。
- 新增 Node 内置自动化回归，覆盖模块注入顺序、首次分屏生命周期、样式恢复、域名和规则契约。
- DOM 提取新增属性级安全清理：移除事件处理器、危险 URL、`object/embed/iframe` 等主动内容。
- 新增 XHTML 文件导出，包含 XML 声明、XHTML 命名空间和 `application/xhtml+xml` 类型。
- 新增 X Article 默认阅读根识别，点击文章内部节点会提升到 `twitterArticleReadView`。

### 修复
- 修复首次提取只打开覆盖面板、未启用真正并排布局的问题。
- 修复未激活布局时关闭面板可能清空页面 `html/body` 内联样式的问题。
- 修复拖拽后浏览器 resize 使用旧宽度，以及根容器在连续调整时不更新宽度的问题。
- 修复 `news.bbc.co.uk` 被错误归类为 `co.uk` 的公共后缀域名问题。
- 修复提取前删除节点导致原 DOM 与克隆 DOM 样式映射错位的问题。
- 修复通知定时器互相覆盖和检查器/拖拽破坏页面原有 cursor、user-select 的问题。

### 调整
- 自动展开改为并行处理批量元素，并将单项等待上限收敛为 800ms。
- 移除未被实际使用的 `markdown-it` 运行时依赖，Markdown 统一由内置转换器生成。
- 站点规则正式支持 `extractRootSelectors`、`removeSelectors` 与 `hideOnSplit`。
- 分屏 UI 改为参考 X 专注模式的纯色背景、TwitterChirp 字体、X 主题变量和 700px 居中阅读列。
- X Article 默认移除互动按钮/统计区，并在分屏时隐藏右侧栏。
- `manifest.json` 版本升级到 `1.4.0`。

## [v1.3.0] - 2026-02-09

### 新增
- 分屏面板从覆盖层改为真正的并排分屏：Shadow Host 作为右侧固定侧边栏，与左侧源页面同层并排，不再浮在页面上方。
- 新增 `resetSplitLayout()`：统一清理挤压/fixed 调整/隐藏元素/样式注入，供关闭和重入复用。

### 修复
- 修复检查器激活时无法点击面板 X 按钮关闭：`handleClick` 捕获阶段放行 Shadow Host 区域的点击事件。
- 修复第二次提取无法覆盖上一轮布局样式：`showSplitView` 在重新显示前先调用 `resetSplitLayout()` 清理旧状态。

### 调整
- 移除 `#splitview-shadow-root` 全屏中间层，面板直接挂载到 Shadow Root。
- 面板定位/动画/拖拽 class 从 `splitPanel` 迁移到 `splitShadowHost`（`:host(.open)` / `:host(.sv-dragging)`）。
- `applyPanelWidth` 改为设置 Host 的 CSS 变量。
- `closeSplitView` 复用 `resetSplitLayout()`，消除重复代码。
- `manifest.json` 版本升级到 `1.3.0`。

## [v1.2.5] - 2026-02-09

### 修复
- 修复 Shadow DOM 内提取内容丢失页面原始样式的问题：`extractElementContent` 提取时将关键计算样式内联到克隆节点，确保进入 Shadow DOM 后保留原始外观。
- 修复 Twitter/X 推文图片无法正常显示：保留 `position: absolute`（仅降级 `fixed`），补充 `inset` 属性捕获，移除对 img/video 的强制 `height: auto` 覆盖，恢复 padding-bottom 纵横比布局。

### 调整
- 内联样式白名单大幅扩充：新增 flex 三件套（`flex-grow`/`flex-shrink`/`flex-basis`）、`width`/`height`、`position`/`inset`、`object-fit`/`filter`/`transform` 等属性。
- 样式过滤从全局黑名单改为分属性跳过（`SKIP_FOR_PROP`），避免 `none`/`0px`/`normal` 等有意义值被误过滤。
- Shadow DOM 归一化规则收敛：`max-width: 100%` 仅约束直接子元素，移除 SVG 强制 `height: auto`，移除基于属性选择器的 position 覆盖。
- 提取返回值由 `innerHTML` 改为 `outerHTML`，保留根元素及其内联样式。
- `manifest.json` 版本升级到 `1.2.5`。

## [v1.2.4] - 2026-02-08

### 新增
- 分屏面板迁移到 Shadow DOM：新增 Shadow Host/Root 挂载与面板内部样式隔离机制。

### 修复
- 修复宿主页面样式污染分屏面板的问题：面板样式不再依赖页面全局 CSS，复杂站点下按钮、排版与布局更稳定。

### 调整
- `content.css` 收敛为页面级样式（高亮框/标签/通知），面板相关样式迁入内容脚本 Shadow 样式。
- 面板内部元素查询改为基于 `splitPanel` 的局部查询，适配 Shadow DOM 渲染上下文。
- `manifest.json` 版本升级到 `1.2.4`。

## [v1.2.3] - 2026-02-08

### 新增
- 增加 `chrome.storage.onChanged` 监听：当 `splitViewSettings` 在其他上下文变更时，内容脚本可实时同步配置。
- 新增 `refreshLayoutFromSettings()`：统一执行“根据最新设置刷新分屏宽度、布局和设置面板”的流程。

### 修复
- 修复已打开页面设置不同步问题：Options 页面修改白名单、站点宽度或全局宽度后，当前页面分屏布局可即时生效，无需重开检查器。

### 调整
- 将保存设置与首次展示分屏的刷新逻辑统一为同一入口，减少重复分支。
- `manifest.json` 版本升级到 `1.2.3`。

## [v1.2.2] - 2026-02-08

### 新增
- 新增共享设置模块 `split_settings.js`：集中提供 `splitViewSettings` 的 schema、归一化、域名工具、storage 读写封装。
- 新增设置迁移入口（schema version `2`），为后续配置结构演进提供统一迁移通道。

### 修复
- 修复多上下文配置契约漂移：`content.js` 与 `options.js` 不再各自维护默认值与归一化逻辑，统一复用共享模块。
- 统一全局宽度归一化顺序（`min -> max -> default`），消除此前两处实现不一致问题。

### 调整
- 动态注入顺序调整：`background.js` 注入内容脚本时先注入 `split_settings.js`，再注入业务脚本。
- `options.html` 调整脚本加载顺序：先加载 `split_settings.js` 再加载 `options.js`。
- `manifest.json` 版本升级到 `1.2.2`。

## [v1.2.1] - 2026-02-08

### 新增
- 展开点击安全守卫：新增 `isNavigationRiskNode` 与 `isSafeExpandableElement`，统一评估展开目标是否可安全点击。

### 修复
- 修复 `expandSelectors` 路径直接点击导致的风险：匹配元素不再无条件 `click()`，改为先通过安全校验后再执行。
- `expandText` 路径复用同一套安全校验逻辑，避免两条分支判断标准不一致。

### 调整
- `manifest.json` 版本升级到 `1.2.1`。

## [v1.2.0] - 2026-02-06

### 新增
- 分屏布局完整挤压：新增三层挤压策略（html 宽度约束 + body 子容器限制 + fixed 元素调整），解决 x.com 等 SPA 站点页面内容未被挤压的问题。
- Fixed 元素智能处理（`svFixedSqueezer`）：自动扫描并调整 `position: fixed` 元素的宽度/偏移，使用 MutationObserver 处理动态新增的 fixed 元素，窗口 resize 时自动重算。
- 拖动分割线调整面板宽度：面板左侧新增可拖动的 resize handle，支持实时拖拽调整分屏比例（范围 20%~60%），拖动时禁用面板过渡动画以保持流畅。
- 站点规则新增 `hideOnSplit` 字段：支持在分屏模式下按 CSS 选择器隐藏指定元素，关闭面板后自动恢复。

### 修复
- 高亮标签顶部溢出：当元素贴近视口顶部时，标签自动移入高亮框可见区域内侧，避免超出页面不可见。

### 调整
- `manifest.json` 版本升级到 `1.2.0`。

## [v1.1.1] - 2026-02-06

- 修复选中后右侧不显示问题：提取链路增加异常兜底与显示前有效内容判定。
- 当提取结果为空时，不打开右侧面板，改为提示“未提取到可显示内容”。
- 右侧内容改为卡片式渲染：每条提取结果独立卡片展示，提升可读性。
- 分屏布局保持右侧固定面板 + 左侧挤压，并强化渲染稳定性。
- 增加内容脚本版本握手与监听去重：检测到旧版本脚本时自动重注入，避免刷新后仍运行旧逻辑。
- `manifest.json` 版本升级到 `1.1.1`。

## [v1.1.0] - 2026-02-06

- 新增分屏参数化配置：全局默认宽度（20%~60%，步长 1%）+ 站点独立宽度覆盖。
- 新增白名单站点策略：仅白名单站点使用参数化分屏，非白名单保持默认 40%。
- 面板内新增“设置”入口，可快速切换当前站点白名单和宽度覆盖并即时生效。
- 新增扩展设置页：`options.html`、`options.css`、`options.js`，支持完整配置管理。
- `manifest.json` 新增 `options_page` 并升级版本到 `1.1.0`。
- 分屏宽度由固定值改为动态配置：支持站点命中后自动应用有效宽度并实时调整页面 `padding-right`。
- 增加配置存储结构 `splitViewSettings`（`chrome.storage.local`），支持默认值回填与配置归一化。
- 分屏参数化（`content.js` + `content.css`）：新增配置模型 `splitViewSettings`、白名单站点匹配（含子域）、全局默认宽度 + 站点独立宽度覆盖；非白名单站点保持默认 40%；分屏宽度改为动态 CSS 变量（不再固定 `40vw`）。
- 面板内设置入口（`content.js`）：新增“设置”按钮；支持当前站点加入/移除白名单；支持当前站点独立宽度覆盖；支持实时保存并即时生效。
- 新增 Options 页面：`options.html`、`options.css`、`options.js`；支持全局宽度设置、白名单管理、站点覆盖管理、重置默认。
- 配置与文档更新：`manifest.json` 升级到 `1.1.0` 并新增 `options_page`；`README.md` 补充分屏参数化与设置页说明；`CHANGELOG.md` 新增 `v1.1.0` 版本记录。

## [v1.0.9] - 2026-02-06

- 清理 `content.js` 中已下线批量模式相关遗留注释，降低维护噪音。
- 移除 `content.css` 中未使用的 `.splitview-batch-overlay` 样式及相关说明。
- 升级扩展清单版本：`manifest.json` `1.0.0 -> 1.0.9`。

## [v1.0.8] - 2026-02-06

- 针对受保护页面（如 `chrome://`）注入失败新增错误识别与降级处理。
- `insertCSS` 与 `executeScript` 遇到受保护 URL 错误时改为 `warn + return`，避免噪音错误日志。

## [v1.0.7] - 2026-02-06

- 完成本轮修复收尾，更新 `FIX_TODO.md` 全部任务状态。
- 执行脚本语法检查与仓库状态检查，确认当前修复链路可交付。

## [v1.0.6] - 2026-02-06

- 消息协议常量化：`background.js` 与 `content.js` 使用统一 `ACTION_START_SELECTION` 常量。
- 更新 `README.md`，移除失效的批量锁定/Enter/覆盖层描述，改为当前真实交互流程。
- 同步修正 `content.js` 文件头注释描述。

## [v1.0.5] - 2026-02-06

- 移除 `manifest.json` 中不必要的 `host_permissions`。
- 将 `web_accessible_resources.matches` 从 `<all_urls>` 收敛为 `http://*/*` 与 `https://*/*`。

## [v1.0.4] - 2026-02-06

- 增强复制流程错误处理，补齐 Markdown/Rich Text 分支失败兜底与提示。
- `copyHtmlSource` 增加空内容与失败提示保护。
- `exportToPDF` 增加上下文校验、`afterprint` 清理与超时清理兜底。

## [v1.0.3] - 2026-02-06

- 收紧 `expandContent` 文本匹配点击范围。
- 默认仅允许按钮类节点触发展开，不再点击 `a[href]`，避免页面跳转风险。

## [v1.0.2] - 2026-02-06

- 修复标签点击目标漂移：新增 `lastRealHoveredElement`。
- `handleMouseMove` 排除 `#splitview-highlight-label` 参与悬停目标计算。
- 点击标签时优先使用最后真实悬停元素进行同级提取。

## [v1.0.1] - 2026-02-06

- 新增 `.gitignore` 并忽略 `.DS_Store`。
- 将已跟踪的 `.DS_Store` 从 Git 索引移除（保留本地文件）。
- 新增修复文档：`REPAIR_PLAN.md`、`FIX_TODO.md`、`CHANGELOG.md`。

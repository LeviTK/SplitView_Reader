# SplitView Reader - Chrome MV3 分屏阅读插件

SplitView Reader 是一个按需注入的 Chrome MV3 扩展：在网页内选择内容，并在右侧真正的并排面板中阅读、复制或导出。

## 核心特性

- Split View 双页面：左侧源页面与右侧阅读页面默认 1:1 并排、独立滚动，源页面保持可交互。
- 元素检查器：支持悬停高亮、单项提取，以及点击蓝色标签后确认同级批量提取。
- 站点规则：可安全点击“显示更多”等按钮，并支持提取清理、分屏隐藏和复制样式修复。
- X 自动适配：左侧源页面按 600/688px 断点切换 68/60px 与 88/72px 导航，并按 1:2 弹性分配主区；当前页为 X Article 时点击扩展即可直接加载正文。
- X 风格阅读界面：同步页面明暗主题、TwitterChirp 字体和 X 的颜色/间距体系，使用约 700px 居中阅读列。
- 手动同步：左侧源页面内容或 X Article 路由更新后，可从阅读页顶栏重新同步；同页更新保留阅读位置与当前分屏比例。
- 双模式阅读：原文模式保留源节点计算样式；Markdown 使用内置轻量转换器，无第三方运行时依赖。
- 导出能力：复制富文本、复制带内联样式的 HTML、下载 XHTML、通过打印上下文导出 PDF。
- 参数化设置：默认 50% 阅读页，支持拖动分隔线、双击恢复 1:1、键盘调节和站点独立比例。
- Shadow DOM 隔离：面板 UI 与宿主页面样式隔离。

## 运行链路

1. 用户点击扩展图标。
2. `background.js` 注入页面级 CSS、消息协议、设置模块和四个内容模块。
3. 后台发送 `splitview:start-selection`，内容脚本确认启动结果。
4. X Article 自动识别当前阅读根并直接提取；其他页面进入检查器选择元素。
5. 布局模块按 1:1 分配源页面与阅读页面；两侧保持独立滚动，中间分隔线可调节比例。
6. 用户可从阅读页顶栏同步左侧内容，也可切换 Markdown、复制 HTML、下载 XHTML、打印或关闭面板。

## 文件结构

| 文件 | 作用 |
|---|---|
| `manifest.json` | MV3 配置、权限、Options 页面和站点规则资源声明 |
| `background.js` | Action 点击、动态注入、启动消息与确认 |
| `message_protocol.js` | background/content 共用消息常量 |
| `split_settings.js` | 设置 Schema、迁移、域名与 storage 读写 |
| `content_core.js` | 内容脚本共享状态和模块契约 |
| `content_inspector.js` | 悬停高亮、单项/同级提取交互 |
| `content_extractor.js` | 站点规则、展开、清理、样式内联、HTML→Markdown |
| `content_layout.js` | 页面挤压、fixed 调整、站点隐藏与安全恢复 |
| `content_panel.js` | X 风格 Shadow DOM 面板、设置、拖拽、复制、XHTML 与 PDF |
| `content.js` | 消息和 storage 事件启动器 |
| `content.css` | 高亮框、标签和通知等页面级样式 |
| `options.html/js/css` | 完整设置页 |
| `site_rules/*.json` | 站点规则 |
| `tests/*.test.mjs` | Node 内置测试与关键源代码契约回归 |

## 站点规则

文件名使用域名，例如 `site_rules/x.com.json`：

```json
{
  "host": "x.com",
  "expandSelectors": ["button[data-testid='tweet-text-show-more-link']"],
  "expandText": ["显示更多", "Show more", "Read more"],
  "extractRootSelectors": ["[data-testid='twitterArticleReadView']"],
  "autoExtractSelectors": ["[data-testid='twitterArticleReadView']"],
  "defaultPanelWidthPct": 50,
  "compactMode": {
    "type": "x-navigation",
    "compactCanvasMaxWidthPx": 987,
    "fluidMainBreakpointPx": 688,
    "smallNavigationMaxWidthPx": 599,
    "smallNavigationColumnWidthPx": 68,
    "smallNavigationRailWidthPx": 60,
    "navigationColumnWidthPx": 88,
    "navigationRailWidthPx": 72,
    "primaryColumnWidthPx": 600
  },
  "removeSelectors": ["[role='group']", "button"],
  "hideOnSplit": ["[data-testid='sidebarColumn']"],
  "collapseStyleFix": {
    "maxHeight": "none",
    "overflow": "visible",
    "-webkit-line-clamp": "unset"
  }
}
```

- `expandSelectors`：仅点击安全的 `button` 或 `[role="button"]`。
- `expandText`：选择器未命中时按按钮文本回退。
- `extractRootSelectors`：从用户点击位置提升到稳定阅读根；X Article 默认提取 `twitterArticleReadView`。
- `autoExtractSelectors`：点击扩展后优先查找当前阅读根，命中时跳过检查器并直接打开面板。
- `defaultPanelWidthPct`：站点未配置独立比例时使用的阅读页面默认宽度。
- `compactMode`：分屏站点紧凑布局。X 使用源页面容器查询而不是浏览器视口查询，按 CDP 实测的 `600 / 688 / 988px` 分界复刻原生窄栏，并将紧凑画布限制在 987px。
- `removeSelectors`：从提取克隆中删除不需要的节点。
- `hideOnSplit`：分屏打开时隐藏页面节点，关闭时恢复原值和优先级。
- `collapseStyleFix`：复制富文本时解除折叠样式。

面板快速设置使用精确主机名，避免将 `news.bbc.co.uk` 错误归为 `co.uk`。Options 页面仍可手工添加 `example.co.uk`，显式让规则覆盖其子域。

## 安装与开发

1. 打开 `chrome://extensions/` 并开启开发者模式。
2. 点击“加载已解压的扩展程序”，选择项目根目录。
3. 修改文件后，在扩展卡片点击刷新，并重新加载测试页面。

运行自动化回归：

```bash
node --test tests/*.test.mjs
```

## 最小手工回归清单

- [ ] 点击扩展图标后进入检查模式，悬停高亮和蓝色标签位置正确。
- [ ] 首次打开后左右严格接近 1:1，左侧源页面和右侧阅读页面可分别滚动。
- [ ] X 分屏后左侧导航在 599/600px 与 687/688px 两个边界正确切换，右栏持续隐藏；关闭面板后恢复 X 原布局。
- [ ] X Article 页面点击扩展图标后不进入检查器，直接加载当前文章。
- [ ] 更新左侧 X Article 后点击阅读页同步按钮，右侧正文更新；同页同步不改变分屏比例和阅读位置。
- [ ] 拖动分隔线可实时调整比例；双击或聚焦后按 Home/0 恢复 1:1。
- [ ] 点击单个元素后，首次打开即为真正并排布局，不覆盖左侧页面。
- [ ] 点击蓝色标签、确认后可提取同级项目；“显示更多”不会触发页面跳转。
- [ ] 原文与 Markdown 可切换；X Article 标题为 34/44px、正文为 17/28px，图片和链接正常。
- [ ] 复制、HTML、XHTML 可用；下载的 `.xhtml` 可由 XML 解析器打开；打印按钮能打开独立打印上下文。
- [ ] 拖动宽度后页面与面板同步变化，浏览器 resize 后宽度不回退。
- [ ] 关闭和二次提取后，页面原有 `html/body` 及根容器内联样式保持不变。
- [ ] 提取通知显示期间仍可立即点击关闭；关闭同步中的阅读页后不会被异步任务重新打开。
- [ ] Options 或面板修改设置后，已打开的分屏实时刷新。

## License

MIT License

# 多端兼容适配与防坑清单（`AI了喵特级菜谱`）

目标覆盖：**Android 手机 / iPhone (iOS Safari) / iPad 与安卓平板 / macOS / Windows 桌面端**。

---

## 一、响应式网格断点矩阵

| 设备区间 | 宽度 | 食谱卡片墙 | 点菜卡片网格 | 筛选下拉组件 | 详情页布局 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Windows / macOS 桌面 | `> 1024px` | 4 列 | 3 列 | 绝对定位磨砂浮层 | 左配料 sticky + 右步骤双栏 |
| iPad / 安卓平板 | `721px – 1024px` | 3 列 | 2 列 | 绝对定位磨砂浮层 | 单栏纵向流（配料不粘滞） |
| iPhone / Android 手机 | `<= 720px` | 2 列 | 2 列 | **固定底部圆角抽屉**（带遮罩、把手、完成按钮） | 单栏纵向流 + 顶部操作按钮网格 |

---

## 二、逐端必查坑点与标准解法

### 1. iPhone / iPad（iOS Safari）
- **视口高度与安全区**：弹窗与底部悬浮托盘使用 `100dvh` 和 `env(safe-area-inset-bottom)`，避免被 Home Indicator 遮挡。
- **bfcache 后退卡黑屏**：双扇门过渡幕必须监听 `window.addEventListener('pageshow', clearDoor)`，从详情页滑回时不卡住黑幕。
- **原生 `<select>` 灰色滚轮破坏质感**：绝不使用 `<select>`；统一用 `.c-dd` 自研按钮 + 底部圆角抽屉，每行选项 `min-height: 46px`。
- **Web Audio 与 `<audio>` 自动播放策略**：必须在用户首次点击手势里 `AudioContext.resume()`；音频播放 `play().catch(...)` 必须优雅降级 `speechSynthesis` 或静默不报错。
- **语音识别（`webkitSpeechRecognition`）**：仅在 HTTPS 或 `localhost` 生效，且 iOS 停顿几秒后可能自动触发 `onend`——实现受控自动重连（遇到 `not-allowed` / `audio-capture` 立即停重连并提示）。
- **微信内置浏览器**：检测 `/MicroMessenger/i.test(navigator.userAgent)`，当无 `SpeechRecognition` 时明确提示「微信内不支持网页语音识别，请用 Safari / Chrome 打开或直接左右滑动屏幕切步」。

### 2. Android 手机（Chrome / Edge / 国产浏览器）
- **横竖屏切换零溢出**：`overflow-x: hidden` 兜底，但优先保证每个 flex/grid 子项加 `min-width: 0`，禁止写死像素宽度撑破 360px/390px。
- **滑动手势防误触滚动**：专注烹饪弹窗 `.focus-body` 仅在 `Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4` 时触发左右切步，且监听器使用 `{ passive: true }`，不阻塞上下滚动长步骤。
- **语音播报防回声**：播放步骤语音时暂置 `asrMuted = true`，`ended`/`stopVoice` 延迟 `220ms` 后恢复监听，避免外放把 AI 自己的话识别成口令。

### 3. macOS / Windows 桌面端
- **键盘无障碍**：定制下拉支持 `ArrowDown` / `ArrowUp` / `Escape`；焦点态保持 `:focus-visible` 可见金边。
- **鼠标悬停微动效**：卡片悬停轻抬 `-2px` 并亮起柔和金辉（仅在支持悬停设备上自然生效），不依赖悬停才能点到关键按钮。
- **减弱动态（Reduced Motion）**：`@media (prefers-reduced-motion: reduce)` 下关闭双扇门、晃盖、射线爆发与切页滑入动画，直出结果。

## 三、v2.0.0 新增真机体验防坑要点

- **Web Audio 严格手势解锁**：页面首次 `pointerdown` / `keydown` 之前绝不创建 `AudioContext`，确保浏览器控制台 0 `AudioContext was not allowed to start` 警告。
- **Toast 与悬浮计时器 / 点餐托盘防重叠**：`showToast()` 动态检测 `#timer-dock` 与 `#order-tray` 可见顶部位置，自动把 Toast 抬高至控件上方 `14px` 处。
- **开屏遮罩右侧滚动条白边修复**：开屏激活期间为 `html.is-splash-active` 设置 `overflow: hidden; scrollbar-gutter: auto;`，避免桌面端 `scrollbar-gutter: stable` 留出 15px 空白槽。
- **手机 `390px` 专注模式头部两行排版**：第 1 行放步骤进度与「退出」，第 2 行均匀铺开 `[大字] [语音控制] [语音播报] [屏幕常亮]`，杜绝单个按钮掉行。
- **详情页手机操作栏均衡 2 列**：主按钮满行 `grid-column: 1 / -1`，次级两按钮均分 `repeat(2, 1fr)`，避免留出 1/3 空白。
- **灶台大字阅读模式**：`html.is-big-text` 状态持久化到 `localStorage('recipe-bigtext')`，同步放大详情配料/步骤与专注弹窗字号。
- **屏幕常亮偏好与友好提示**：记住用户上次 `wakeLock` 选择；遇到不支持的旧版 WebView 时不再静默禁用，而是弹出友好提示建议调整手机息屏时间。

### 4. 存储与隐私边界
- 所有状态（`theme` / `sfx` / `voice` / `order` / `basket` / `pantry` / `queue` / `timers` / `logs` / `checks`）仅存本机 `localStorage`，**统一使用 `recipe-` 前缀**避免与同域其他页面冲突。
- 客人远程点单码 `ORD-<Base64UTF8>` 纯本地编码/解码，零后端上传。
- 建议部署到 HTTPS 站点（Cloudflare Pages / Vercel / Netlify / GitHub Pages），以确保麦克风权限与 `Wake Lock` 屏幕常亮可用。

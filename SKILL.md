---
name: ai-lemiao-special-recipe
version: 1.1.0
description: >-
  「AI了喵特级菜谱」独立全栈静态菜谱网页 Skill：让任意零配置 AI Agent 支持「贴一个 B 站 / YouTube / 小红书等链接一键收录新菜」，
  自动完成视频解析、结构化入库、三级 AI 自动生图（Agent 原生生图 / 豆包专业版 Seedream API / 网页兜底）、
  可选 AI 真声增量配音，生成具备宣纸鎏金/黑漆描金双色视觉、大号「特」字双扇门开场动画、
  可扩容 4/3/2 列菜牌墙、定制下拉与手机底部抽屉、三段式揭盖发光抽签、独立「点菜」栏（含微信 ORD- 导入码）、
  买菜排期一键开火总控台、专注烹饪队列无缝接力、免湿手语音控制与滑屏兜底的多端自适应中华料理网页应用
  （适配 Android / iPhone / iPad / macOS / Windows）。
  当用户贴出做菜视频链接说「帮我收录这个菜谱」，或提到「AI了喵特级菜谱」「做一份中华风格个人菜谱网站」
  「可点菜可排期可语音跟做的菜谱」时使用。
---

# AI 了喵特级菜谱（`ai-lemiao-special-recipe`）

一份**完全独立、零后端、零外部框架依赖、开箱即用**的多端中华家常菜谱网页规范与工程模板。任意 Agent 读取本 Skill 后，即可帮用户把**做菜视频 / 口述菜谱**变成可部署到任意静态托管平台（Cloudflare Pages / Vercel / Netlify / GitHub Pages）的完整厨房系统。

> **随包资源（按需读取）**：
> - [references/video-to-recipe-workflow.md](references/video-to-recipe-workflow.md) — **必读全流程**：B站/YouTube/小红书平台解析矩阵 → 抽取结构化数据 → 自动生图与三档语音 → 构建部署 → 日常 5 步使用闭环。
> - [references/image-generation-guide.md](references/image-generation-guide.md) — **三级 AI 自动生图规范**（Agent 原生生图如 Nano Banana → 豆包专业版 Seedream API → 豆包网页兜底）与统一中式美食摄影 Prompt。
> - [references/design-system.md](references/design-system.md) — 双色设计令牌、9px 几何回纹织带、164px「特」字徽章、竖排菜牌签、定制下拉/底部抽屉与揭盖三段关键帧 CSS。
> - [references/multi-device-compat.md](references/multi-device-compat.md) — Android / iPhone Safari / iPad / macOS / Windows 多端兼容、微信 WebView 边界与 iOS 音频/语音防坑清单。
> - [templates/starter-recipes.json](templates/starter-recipes.json) — 标准菜谱 JSON 数据结构示例（3 道经典示范菜）。
> - [scripts/gen_image_doubao.py](scripts/gen_image_doubao.py) — 无内置生图能力的 Agent 专用的豆包专业版 / 火山方舟 Seedream API 自动生图脚本（支持 `--dry-run` 与零 Key 安全提示）。
> - [scripts/gen_voice_template.py](scripts/gen_voice_template.py) — 跨平台可选 Fish Audio 增量配音脚本（SHA-256 缓存 + `ffmpeg` 压制，零 Key 时优雅跳过）。

---

## 零、核心触发场景：「贴一个链接，一键收录新菜」

当用户甩出 **B 站 / YouTube / 小红书 / 抖音** 链接（或文字/截图）并说「帮我把这个菜谱收录到我的菜谱里」时，Agent **必须主动一条龙执行以下 5 步**（完整细则见 [references/video-to-recipe-workflow.md](references/video-to-recipe-workflow.md) 与 [references/image-generation-guide.md](references/image-generation-guide.md)）：

1. **合规抓取 / 解析菜谱**：
   - **B 站**：公开 view + subtitle 接口拿字幕 → 无字幕用 `yt-dlp` + `whisper` 转写 → 必要时 `ffmpeg` 抽帧核对；
   - **YouTube**：`yt-dlp` 抓字幕 → 无字幕转音频跑 `whisper`；
   - **小红书 / 抖音等登录态站点**：若已授权浏览器/MCP 直接读；若遇登录墙/验证码/HTTP 403/567，**严禁伪造 Cookie 或绕过反爬**，直接礼貌请用户贴文字或发 1–2 张截图。
2. **结构化入库 `recipes.json`**：抽取真实克数、主料反推基准（`mainIng`）、火候节奏分段（`rhythm` + `watchMins`）、带明确时长的分步做法（`≥ 6` 步）、易翻车避坑点（`≥ 3` 条）与 `fridgeTags`；纠偏 ASR 同音错字，**绝不编造假菜谱**。多视频同主题（如小碗蒸菜）做去重合并为 `bowls` 拼碗合集。
3. **主动 AI 生图（省去用户找图）**：严格按三级路由执行——
   - **第 1 级（首选）**：Agent 自带生图能力（如 Antigravity 内置生图 / Nano Banana、ChatGPT/Gemini 等），直接自动生成 `4:3` 美食图存至 `raw-img/<slug>.jpg`；
   - **第 2 级**：无内置生图能力的 CLI Agent，运行 `scripts/gen_image_doubao.py`（豆包专业版 / 火山方舟 Seedream API，读 `ARK_API_KEY` + `ARK_IMAGE_MODEL`）；
   - **第 3 级**：两者皆无时，输出可直接粘贴到豆包专业版网页/App 的标准统一 Prompt。
4. **增量配音与构建**：若配置了 `FISH_API_KEY` + `FISH_REFERENCE_ID` 则运行 `scripts/gen_voice_template.py`（SHA-256 增量缓存，只合成新菜）；否则保持零配置浏览器语音兜底。然后重新构建纯静态 `dist/`（全相对路径 `assets/...`）。
5. **验收与部署**：确认新图已打包、1440 / 768 / 390 + 亮暗双色零横向溢出，部署至 Cloudflare Pages / Vercel / Netlify / GitHub Pages，引导用户跑通日常 5 步闭环（抽签/点菜 `ORD-` 码 → 买菜排期折叠常备 → 一键开火 → 免湿手语音/滑屏跟做 → 盖章点亮「特」字金徽）。

---

## 一、设计灵魂与硬性底线

1. **视觉气质**：亮色「**宣纸鎏金**」（`#F5F1E8` 宣纸底 + `#B42823` 朱砂 + `#9E701F`/`#C9963A` 鎏金 + `#246A56` 青玉），暗色「**黑漆描金**」（`#0E0D0C` 黑漆底 + `#DF5242` + `#DDB055`/`#EAC26E` + `#5CC49E`）。
2. **标志性中华元素**：
   - 顶栏顶部 `9px` **几何回纹金带**（纯 CSS/SVG 平铺，锐利有筋骨，绝不用廉价波浪线）。
   - **大号「特」字漆金双扇门开场**（桌面 `164px` / 手机 `128px`）：暗红双环描金 + 四向金钉 + 粗笔「特」字 + 斜扫鎏金高光；全程 `< 0.9s`，仅在首次进站时播放，站内刷新/切详情页不重播，并兼容 `prefers-reduced-motion` 与浏览器 `pageshow` 后退复原。
   - 卡片左上角 **竖排 2 字味型菜牌签**（红烧 / 猛火 / 酸甜 / 清炖），详情页「红笔避坑」面板配 **四角回纹角饰**。
   - 盖下「**特级封神**」印章后，点亮菜卡右上角 **迷你「特」字金徽**。
3. **排版纪律**：禁宋体（移动端易发虚），主字体用清晰现代无衬线栈，全站 `font-weight <= 700`；必须包含亮/暗双 `meta[name="theme-color"]`。
4. **内容克制（少即是多）**：
   - **不要**在页面文案里写任何受版权保护的原作餐厅名或角色名。
   - **首页卡片只保留**：大图 + 竖排签 + `+ 篮` + 菜名/耗时 + 一句话核心秘诀 + 底栏左右对齐的 `▶ 听一句` 和 `避坑 ↻`（隐藏多余厨具/份量字样）。
   - **详情页次要信息默认折叠**：火候节奏时间轴折成单行摘要、厨房单位换算折进 `? 厨房单位换算参考`、`打印本页菜谱` 弱化到页底。
   - **只放用户真实提供的菜谱**，绝不自行编造假菜谱。

---

## 二、5 大核心栏目（按动线排序 + 高级交互）

顶部主导航固定按以下顺序排列，配备**弹性滑动鎏金指示条（`.nav-indicator`）** + **方向感知滑入切页动画（向右进 / 向左退）** + **手机端自动居中滚动**：

1. **食谱（总览）**：
   - **可扩展布局**：桌面 4 列 / 平板 3 列 / 手机 2 列紧凑菜牌墙，支持 **「卡片墙 | 名录表」** 一键切换。
   - **3D 翻面避坑卡**：点卡片右下「避坑 ↻」翻到背面查看 3 条核心翻车点与上次下厨笔记。
   - **禁止原生 `<select>` 下拉框**：分类 / 厨具 / 耗时排序全部用自研 `.c-dd` 组件——桌面弹出金边磨砂浮层（支持键盘上下键与 `Esc`），手机 `<= 720px` 自动切换为**底部圆角选单抽屉**（带把手、完成按钮、≥46px 触控行），配合可移除的激活条件标签条。
   - **揭盖发光抽签盲盒（三段式演出）**：
     - 0–420ms **蓄力晃盖**：锅盖左右震颤 + 蒸汽上涌 + 槽位快速洗牌 + 瓷盖轻叩与热气白噪 Web Audio 音效；
     - 420–780ms **掀盖爆金光**：锅盖斜飞掀起 + 放射金光脉冲 + 铜铃「叮」与中国五声音阶（宫商角徵羽）和弦；
     - 780ms **菜牌落印**：主菜/配菜弹入盖章，并随机播放 1 条短揭盖台词（可选 MP3 或降级）。支持「抽一道 / 一荤一素」、单格锁定、一键加入买菜篮，以及 `?roulette=1` 直达。
2. **点菜（给客人 / 家人用）**：
   - 顶部支持选「用餐人数（2/4/6人+）」与「忌口/口味标签」，下方按**硬菜主菜 / 清爽配菜 / 蒸菜拼碗 / 甜品早餐**分组展示干净大图卡（隐藏克数、步骤与避坑）。
   - 底部悬浮**黑漆描金点餐托盘**，实时统计几荤几素与预计总耗时。
   - **纯静态双轨交单（零后端）**：
     - 当面递手机：打开「今日点菜单」小票写备注，一键「同步进买菜篮」；
     - 远程微信点菜：复制专属 **`?mode=order`** 链接（自动隐藏其他后台栏目，仅留点菜界面）；客人选完点「复制点菜单发大厨」，生成可读文字 + **`ORD-<Base64UTF8>`** 离线导入码，大厨粘贴到「导入客人点单」一键还原菜品、份数、忌口、备注与拼碗选项。
3. **买菜排期（今晚开火总控台）**：
   - 左侧合并采购清单：自动按 **肉蛋海鲜 / 蔬菜菌菇 / 乳品烘焙 / 调味干货** 分区合并克数，支持 `1× / 2×` 倍率；标为「家里有」的常备调料**默认折叠**进底部 `<details>`，逛超市只看真要买的菜。
   - 右侧**今晚灶台接力排期条**：按耗时倒序排列同出锅时间轴，提供顶部主按钮 **`按排期一键开火 →`** 与每道菜的 **`专注做这道 →`**，写入 `localStorage` 队列后直跳详情页并**自动打开专注烹饪弹窗**（`?focus=1&queue=1`）。
4. **下厨手记**：
   - 16 周烟火热力日历 + 累计/本月开火 KPI + 拿手菜次数榜 + 历史印章与微调笔记列表（支持删除）。
5. **冰箱找菜**：
   - 独立页签放置（不挤占首页首屏），勾选现有食材后按「**材料齐活 / 只差 1 样**」分组反查。

---

## 三、详情页与「免湿手」专注烹饪闭环

1. **语音导览条**：黑漆描金播放条（优先播预生成 MP3，无音频文件时自动降级浏览器 `speechSynthesis`）。
2. **份量联动与备菜勾选**：支持 `0.5× / 1× / 1.5× / 2×` 倍率 + **按手里主料克数反推全部调料**；备菜清单勾选带进度环与木鱼音阶，全部勾完播报开火提示。
3. **正文可点倒计时芯片**：自动识别步骤中「N 秒 / N 分钟 / N 小时」生成按钮，支持**跨页面持久化多路倒计时**（`localStorage` 存储 `endAt` 时间戳，切菜切页不中断），到时响铜铃并语音提醒。
4. **合集拼碗模式（可选）**：对多小碗蒸菜类合集，提供「先荤后素」拼碗选菜台，自动只展开已选小碗的配料与步骤。
5. **专注烹饪弹窗（全流程接力）**：
   - **队列接力条（`#focus-queue-bar`）**：展示今晚队列 `1/N` 可点击药丸。
   - **长计时穿插提示**：在专注模式下点击 `>= 10 分钟` 计时芯片，自动弹出黑金衔接条「趁空可先开下一道（计时后台继续跑）→」。
   - **出锅连做提示**：完成最后一步时自动标记队列完成，浮出「顺手盖章 / 直接开火下一道 →」。
   - **免湿手语音控制（`Web Speech API`）**：支持口令 `下一步 / 下一个 / 好了`、`上一步 / 上一个`、`完成了`、`重播 / 再念一遍`、`暂停 / 别念`、`开始计时`、`看配料 / 关配料`；**播报期间自动闭麦防回声**；同时内置**全屏左右滑动手势**作为湿手与微信内置浏览器的兜底。
   - 支持 **屏幕常亮（Wake Lock API）**。

---

## 四、推荐工程结构（纯静态，任意平台直传）

```text
my-recipe-book/
├── recipes.json                 # 菜谱数据（参考 templates/starter-recipes.json）
├── build.py                     # 静态生成器（Python 3，仅依赖 Pillow 压缩图片）
├── src/
│   ├── style.css                # 令牌、回纹、组件与响应式样式
│   └── app.js                   # 纯原生 ES5/ES6 交互引擎（零框架依赖）
├── raw-img/                     # 菜品原图（构建时缩至 900px JPEG q=82）
├── scripts/
│   └── gen_voice_template.py    # 可选 AI 配音增量生成脚本（需自行配 Env）
├── assets/audio/                # 可选 MP3 输出目录 + audio-manifest.json
└── dist/                        # 最终纯静态站点（全相对路径，随处部署）
```

> **全相对路径铁律**：所有 CSS / JS / 图片 / MP3 一律用 `assets/...` 相对路径，不写死 `/assets/...` 根路径，确保部署到根域名或子目录都能正常跑。

---

## 五、给任意零配置 Agent 的分步执行流程

1. **收集真实菜谱**：请用户提供要做菜的视频、字幕/口播文字或家庭菜谱，以及图片（或允许示意占位图），整理为 `recipes.json`（参照 [templates/starter-recipes.json](templates/starter-recipes.json) 与 [references/video-to-recipe-workflow.md](references/video-to-recipe-workflow.md)）。
2. **搭建视觉与页面**：按 [references/design-system.md](references/design-system.md) 写出 `src/style.css` 与 `build.py`，先确保亮/暗双色、大号「特」字开场门幕、4列/3列/2列响应式网格、定制下拉与底部抽屉完整落地。
3. **实现交互闭环**：在 `src/app.js` 实现状态持久化（统一 `recipe-` 前缀）、点菜 `ORD-` 编解码、排期队列接力、三段揭盖动画 + Web Audio 合成音效、免湿手语音控制 + 滑屏兜底、多路倒计时。
4. **多端自查**：逐条核对 [references/multi-device-compat.md](references/multi-device-compat.md) 中的 Android / iPhone / iPad / macOS / Windows 兼容细节。
5. **（可选）语音配音**：若用户有 Fish Audio 或其他 TTS Key，用 [scripts/gen_voice_template.py](scripts/gen_voice_template.py) 读取环境变量增量合成 MP3；若无 Key，直接跳过，页面自动用浏览器自带语音无缝兜底。
6. **交付前必跑验收**：
   - JS 语法检查：`node --check src/app.js`（或浏览器控制台零报错）。
   - 构建静态产物：`python3 build.py`（检查图片体积与相对路径）。
   - **多视口实看截图**：桌面 `1440×900`（亮/暗）+ 平板 `768×1024` + 手机 `390×844`（亮/暗），确认零横向溢出（`scrollWidth <= clientWidth`）、定制底部抽屉不越界、卡片底栏与排期条无文字裁切、悬浮托盘不遮挡最后一行。
   - **部署与上线验证**：把 `dist/` 推送到 Cloudflare Pages / Vercel / Netlify / GitHub Pages，核验首页、`?mode=order`、详情页与音频资源均返回 HTTP 200（HTTPS 下才可用语音控制与屏幕常亮）。

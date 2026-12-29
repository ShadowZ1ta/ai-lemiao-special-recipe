---
name: ai-lemiao-special-recipe
version: 2.0.0
description: >-
  「AI了喵特级菜谱」独立全栈静态菜谱网页 Skill：内置开箱即用的完整工程模板（templates/site/），
  支持两种极简触发——① 丢一段口语化菜谱/备忘录/配料表/零散笔记 1 分钟秒建站；② 贴 B 站 / YouTube / 小红书等视频链接一键收录。
  自动生成具备宣纸鎏金/黑漆描金双色视觉、方案 A「玉龙暗印」青龙特级厨师徽章 2.2s 开屏动画（可自定义主厨印章名号，默认「AI了喵」）、
  料理发光特效 + 纯前端 Canvas 特级分享长图、五维风味罗盘签、下厨手记段位晋升、大字灶台模式、
  4/3/2 列可扩展菜牌墙、定制下拉与手机底部抽屉、三段式揭盖发光抽签、独立「点菜」栏（含微信 ORD- 导入码）、
  买菜排期一键开火总控台、免湿手语音控制与滑屏兜底的多端中华料理网页应用。
  当用户甩出做菜视频链接或口语化菜谱笔记，或提到「AI了喵特级菜谱」「特级厨师徽章菜谱」「做一份中华风格个人菜谱网站」时使用。
---

# AI 了喵特级菜谱（`ai-lemiao-special-recipe` v2.0.0）

一份**完全独立、零后端、零框架依赖、内置可运行完整工程模板（`templates/site/`）**的多端中华家常菜谱 Skill。
任意 Agent 读取本 Skill 后，**严禁凭空手重写 CSS/JS**——直接复制 `templates/site/` 作为脚手架，只需写入 `recipes.json` 与 `site.config.json` 并运行 `python3 build.py`，即可 100% 稳定复现同等高水准网页、青龙特级徽章开屏与全套厨房交互！

> **随包资源（按需读取）**：
> - `templates/site/` — **核心自包含工程模板**（`build.py`、`site.config.json`、`src/style.css`、`src/app.js`），复制即构建、零破图（缺图自动生成 4:3 中式菜牌占位图）。
> - [templates/starter-recipes.json](templates/starter-recipes.json) — 标准菜谱 JSON 数据结构示例（3 道示范菜，含可选 `flavorProfile` 五维风味数组）。
> - [references/video-to-recipe-workflow.md](references/video-to-recipe-workflow.md) — **必读全流程**：链接解析矩阵 & 口语笔记快轨 → 结构化数据 → 自动生图与三档语音 → 构建部署。
> - [references/image-generation-guide.md](references/image-generation-guide.md) — **三级 AI 自动生图规范**（Agent 原生生图 → 豆包专业版 Seedream API → 网页兜底）。
> - [references/design-system.md](references/design-system.md) — 双色令牌、9px 几何回纹、方案 A「玉龙暗印」青龙特级徽章 SVG 结构、4 段开屏分镜与关键帧。
> - [references/multi-device-compat.md](references/multi-device-compat.md) — Android / iPhone / iPad / macOS / Windows 多端兼容、触控热区、Toast 防重叠与语音休眠自愈清单。
> - [scripts/gen_image_doubao.py](scripts/gen_image_doubao.py) — 无内置生图能力 Agent 专用的豆包专业版 / Seedream API 自动生图脚本。
> - [scripts/gen_voice_template.py](scripts/gen_voice_template.py) — 跨平台可选 Fish Audio 增量配音脚本（零 Key 优雅跳过）。
> - [scripts/audit_privacy.py](scripts/audit_privacy.py) — 发布前 5 项隐私与解耦硬门禁自检。

---

## 零、双入口极速建站流程（开箱即用，严禁手重写前端）

### 入口 A：用户丢出「口语化菜谱 / 手机备忘录 / 配料表 / 零散笔记」（1 分钟出站）
1. **拷贝模板**：把 `templates/site/` 完整复制到目标目录（如 `./my-recipe-book/`）。
2. **自定义 `site.config.json`**（核心可配置字段）：
   ```json
   {
     "brandTitle": "我的私房菜谱",
     "brandSub": "私房食单 · 传承家味",
     "chefSeal": "AI了喵",
     "splashSubtitle": "特级料理 · 开火",
     "enableSplashOnFirstVisit": true,
     "splashDurationMs": 2200,
     "featuredOrder": [],
     "imgSrc": "raw-img",
     "footerNote": "我的私房菜谱 · 开源模板"
   }
   ```
   - `chefSeal` 会同步渲染在 **开屏青龙徽章底部的微型朱砂方印**、**Canvas 高清分享长图右下角** 以及 **页脚署名** 上，默认 `AI了喵`，开源使用者可一键改成自己的主厨名号。
   - `featuredOrder` 控制首页卡片墙默认排序（推荐把最硬的招牌菜放第一格）。
3. **整理 `recipes.json`**：将用户的零散口语笔记补全为结构化条目（缺失的克数/火候时间按家常经验温和补齐，并在 `source` 诚实标注 `"口语笔记整理"` 或提醒用户核对咸淡）。支持可选字段：
   - `flavorProfile`: `[鲜, 咸, 甜, 辣, 锅气]`（1–5 整数；不填也会根据味型与配料自动推断）。
   - `plaque` / `plaqueCls`: 竖排 2 字菜牌签与配色（`""` 朱砂 / `"is-lacquer"` 黑漆金 / `"is-jade"` 青玉）。
4. **配图（可选）**：有图放入 `raw-img/<slug>.jpg`；**若暂未生图也完全没关系**，`build.py` 会自动生成精美 `900×675`（4:3）黑漆描金中式菜牌占位图，杜绝破图。
5. **一键构建**：`python3 build.py` → 产出全相对路径纯静态 `dist/`，直接部署或本地预览！

### 入口 B：用户贴「B 站 / YouTube / 小红书 / 抖音」链接一键收录新菜
按 [references/video-to-recipe-workflow.md](references/video-to-recipe-workflow.md) 执行：
1. **合规解析**：B 站公开字幕 / `yt-dlp + whisper` 转写；YouTube `yt-dlp` 字幕；小红书/抖音等登录墙站点诚实请用户贴文字或截图，**严禁伪造 Cookie 或绕过反爬**。
2. **结构化入库 `recipes.json`**：真实克数、`mainIng`、`rhythm` + `watchMins`、`≥ 6` 步带清晰时长（正文会自动包裹成一体式 `⏱ 3 分钟` 金色倒计时胶囊）、`≥ 3` 条避坑点与 `fridgeTags`。
3. **三级 AI 自动生图**：首选 Agent 原生生图 → 次选 `scripts/gen_image_doubao.py` → 兜底豆包网页版即拷即用 Prompt（见 [references/image-generation-guide.md](references/image-generation-guide.md)）。
4. **可选增量配音**：配置 `FISH_API_KEY` + `FISH_REFERENCE_ID` 后跑 `scripts/gen_voice_template.py`（SHA-256 增量缓存）；无 Key 自动降级浏览器语音。
5. **重建与验收**：`python3 build.py` + `node --check src/app.js` + 桌面 `1440×900` / 手机 `390×844` 实测零报错零警告。

---

## 一、设计灵魂与硬性底线

1. **视觉气质**：亮色「**宣纸鎏金**」（`#F5F1E8` 极细宣纸微肌理 + `#B42823` 朱砂 + `#9E701F`/`#C9963A` 鎏金 + `#246A56` 青玉），暗色「**黑漆描金**」（`#0E0D0C` 黑漆底 + `#DF5242` + `#DDB055`/`#EAC26E` + `#5CC49E`）。
2. **方案 A「玉龙暗印」青龙特级厨师徽章（80% 经典 + 20% 个人印记）**：
   - 分层纯矢量 SVG（景泰蓝青玉盘龙 + 朱砂火焰背鬃 + 34 节立体扭绳金环 + 双层墨金鳞纹 + 龙头双角龙爪 + **手绘矢量碑楷「特」字**，不依赖任何系统字体，4K 屏全锐利）。
   - 12 点钟对称祥云火焰微尖猫耳暗廓 + 底部独立**可配置微型朱砂方印（默认 `AI了喵`）** + 副标。
   - **2.2s 四段分镜动画**：`0.00s` 沉稳浮现 → `0.45s` 25° 双斜向金属扫光 → `1.05s` 双层金色圣光放射 + 24 粒金粉微粒爆发 + 朱砂印落印 → `1.65s` 双扇黑漆描金厨门干脆拉开。
   - **体验兜底**：支持任意点击 / `Esc` 随时跳过、`sessionStorage` 会话记忆不反复打扰、顶栏常驻迷你青龙金徽「**亮徽章**」按钮随时重播（配 Web Audio 沉鼓+扫光+五声和弦音效）、兼容 `prefers-reduced-motion` 与 `pageshow` bfcache；`?mode=order` 客人点菜模式自动跳过开屏。
3. **4 大 B 站传播彩蛋（零外链全本地）**：
   - **出锅/掀盖「料理发光」+ 纯前端 Canvas 高清分享卡 PNG**：详情页主图支持一键触发金色射线与粒子爆发（全步完成或盖「特级封神」自动触发）；盖章弹窗与详情页底部可导出 `750×1120` 宣纸风特级食谱海报（含成品图、核心秘诀、主要配料、个人手记、迷你青龙金徽与可配置朱砂印）。
   - **五维风味罗盘签**：详情页内置轻量 SVG 五边形风味蛛网图（`鲜 / 咸 / 甜 / 辣 / 锅气`）。
   - **下厨手记段位晋升**：按封神菜数从 `灶台新秀 → 掌勺小当家 → 御膳名厨 → 特级厨师` 自动晋级，满级点亮青龙鎏金外晕。
   - **品牌徽章 3 连点彩蛋**：连续轻敲左上角徽章 3 次飘散 8 颗小金星并弹出随机热血料理台词 Toast。
4. **厨房真实可用性底线**：
   - **一体式倒计时胶囊**：正文时长直接转化为 `[⏱ 3 分钟]` 可点按钮，绝不重复文字；多路倒计时持久化（`localStorage` 存 `endAt`）。
   - **Toast 与悬浮计时器零重叠**：活跃计时器或点餐托盘显示时自动抬高 Toast。
   - **灶台大字阅读模式**：详情页与专注弹窗支持一键切换「大字」（正文 `17.5px` / 专注 `21px+`），记忆偏好。
   - **Web Audio 严格手势解锁**：首次用户交互前绝不创建 `AudioContext`，确保控制台 **0 Error & 0 Warning**。
   - **触控热区 & 排版纪律**：手机 `390px` 下按钮均分饱满无空洞、高频热区 `>= 30–42px`；禁宋体、全站 `font-weight <= 700`、不含任何受版权保护的原作餐厅名。

---

## 二、5 大核心栏目与免湿手专注闭环

1. **食谱（总览）**：桌面 4 列 / 平板 3 列 / 手机 2 列菜牌墙 + `卡片墙 | 名录表` 切换 + 3D 翻面避坑卡 + 自研定制下拉（手机自动切底部圆角抽屉）+ **三段式揭盖发光抽签盲盒**（蓄力晃盖 → 掀盖爆金光五声音阶 → 落印定菜单）。
2. **点菜（客人视角）**：独立 `?mode=order` 专属链接隐藏后台，微信复制含 **`ORD-<Base64UTF8>`** 离线导入码的点菜单，大厨一键还原菜品、份数、忌口与备注。
3. **买菜排期（今晚开火总控台）**：自动合并克数并按超市动线分区，常备调料默认折叠；右侧显示同出锅接力条与 4 阶段智能统筹预览（`① 合并备菜 → ② 慢炖/蒸先开火 → ③ 穿插快炒 → ④ 收汁同上桌`）。
4. **下厨手记**：**特级厨师段位晋升卡** + 16 周烟火热力日历 + 拿手菜次数榜 + 盖章微调笔记。
5. **冰箱找菜**：独立页签按现有食材反查「材料齐活 / 只差 1 样」。
6. **免湿手整桌统筹专注烹饪台**：单页弹窗全程不断麦 `SpeechRecognition` 跨菜操控（共用 `createAsrController`，播报防回声打断、否定前缀拦截、游标去重、语音控计时、`切到<菜名>` 模糊直跳、可折叠口令表、iOS 休眠轻点恢复、左右滑屏兜底、屏幕常亮偏好记忆 + 不支持时友好提示）。

---

## 三、交付前必跑验收清单

```bash
# 1. 语法检查
node --check src/app.js
# 2. 构建纯静态产物（全相对路径）
python3 build.py
# 3. 脱敏与解耦检查（开源分享前）
python3 scripts/audit_privacy.py
```

**浏览器实测 6 项必查**：
- 开屏青龙徽章与自定义朱砂印（`chefSeal`）清晰锐利、右侧零白边、可跳过、会话记忆不重播、顶栏「亮徽章」可重播；
- 首页桌面 `1440×900` 与手机 `390×844`（亮/暗）零横向溢出；
- 详情页 390px 操作按钮 2 列均分、五维风味罗盘无孤字换行、一体式计时胶囊不重复；
- 开启计时器时触发 Toast，二者零重叠；
- 点击「开动发光」出现圣光特效，打开「生成分享长图」Canvas 正常绘制并含自定义印章；
- Console 严格 **0 JS Exception、0 Error、0 AudioContext Warning**。

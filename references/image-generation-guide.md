# AI 自动生图策略与提示词规范（`AI了喵特级菜谱`）

收录新菜时，**不要让用户自己去网上找图**。Agent 必须按以下 **三级路由** 主动完成 `4:3` 成品图生成并落盘至 `raw-img/<slug>.jpg`（并在 `recipes.json` 诚实标注 `img_note: "图片为 AI 示意图。"`）。

---

## 一、三级自动生图路由（从优先到兜底）

| 优先级 | 适用环境 | 调用方式 | 用户需要做什么 |
| :--- | :--- | :--- | :--- |
| **第 1 级 · Agent 原生生图**（首选） | Antigravity（自带 Nano Banana）、ChatGPT / Gemini 等自带生图工具的 Agent | Agent **直接自动调用内置生图工具**，传入下方统一中式美食摄影 Prompt，生成 `4:3` 图存为 `raw-img/<slug>.jpg` | **什么都不用做**，等成品图生成即可 |
| **第 2 级 · 豆包专业版 / 火山方舟 Seedream API** | Claude Code / Codex / Gemini CLI 等无原生生图能力的终端 Agent | 运行随包脚本 `scripts/gen_image_doubao.py`，读取环境变量 `ARK_API_KEY` + `ARK_IMAGE_MODEL` 自动生图落盘（支持 `--only-slug` 与 `--dry-run`，已存在自动跳过） | 仅需提前配一次环境变量 Key，后续全自动 |
| **第 3 级 · 豆包专业版网页 / App 零代码兜底** | 既无原生生图、也没配 API Key | Agent **自动拼出可直接复制的标准提示词**发给用户；用户粘贴进豆包专业版（`doubao.com`）出图保存为 `raw-img/<slug>.jpg` 即可 | 复制粘贴 1 次，不用自己想 Prompt |

> **安全红线**：API Key 只从本机环境变量或被 `.gitignore` 忽略的 `.env` 中读取，**严禁硬编码到前端、JSON 或上传到 GitHub**。

---

## 二、统一「中式家常美食杂志」摄影 Prompt 模板

为了让整站菜牌墙看起来像同一本杂志拍出来的，**所有菜必须沿用同一套光线与器皿风格**（只替换菜品主体与盛具）：

```text
[菜名]（例如：本帮红烧肉），真实中式家常美食杂志摄影，45度微俯视角，
盛放在温润哑光[盛具，如：深棕粗陶深盘 / 手工黑铁炒锅 / 素白骨瓷汤碗]中，
置于[桌面，如：深胡桃木餐桌 / 暖灰亚麻餐布]上，
自然侧逆窗光，食物表面光泽诱人，伴随轻微热气，背景自然浅景深虚化，
4:3 横图构图，画面干净无任何文字、水印、LOGO、店招或餐具花字。
```

### 英文等价模板（适合偏爱英文 Prompt 的生图模型）

```text
Authentic Chinese home-style culinary magazine photography of [Dish Name in English and key ingredients],
45-degree slightly elevated angle, served in a matte [ceramic bowl / cast-iron wok / stoneware plate]
on a [dark walnut table / warm linen cloth], soft natural side-back window light, gentle rising steam,
appetizing glossy sauce texture, shallow depth of field, 4:3 landscape composition,
strictly no text, no watermark, no logo, no restaurant signage.
```

---

## 三、生图后自检清单

1. **尺寸与比例**：确保接近 `4:3` 横图（避免竖图被卡片 `object-fit: cover` 裁掉主体）。
2. **无假字无水印**：检查图片四角与盘沿无乱码文字、AI 伪汉字或水印。
3. **风格统一**：和已收录菜品放在同一屏菜牌墙里色调协调、亮度不过曝。
4. **诚实标注**：在菜谱条目写入 `"img_note": "图片为 AI 示意图。"`，不冒充实拍图。

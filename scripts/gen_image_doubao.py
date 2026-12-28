# -*- coding: utf-8 -*-
"""gen_image_doubao.py —— 跨平台豆包专业版 / 火山方舟 Seedream API 自动生图脚本（AI了喵特级菜谱）

适用场景：
  给没有内置生图能力的 CLI Agent（如 Claude Code / Codex / Gemini CLI）自动补齐 4:3 菜品配图。

使用方式：
  1. 设置环境变量：
       ARK_API_KEY       火山方舟 API Key（必填；仅在内存读取，绝不打印或落盘）
       ARK_IMAGE_MODEL   模型名或推理接入点 ID（默认 doubao-seedream-3-0-t2i-250415）
       ARK_BASE_URL      可选，默认 https://ark.cn-beijing.volces.com/api/v3/images/generations
  2. 先预览 Prompt：
       python3 scripts/gen_image_doubao.py --recipes templates/starter-recipes.json --dry-run
  3. 正式生图（已存在 raw-img/<slug>.jpg 自动跳过）：
       python3 scripts/gen_image_doubao.py --recipes recipes.json --only-slug hongshaorou
  4. 若未配置 ARK_API_KEY，脚本会安全输出可复制到豆包专业版网页/App 的标准 Prompt 并退出 0。
"""
import argparse
import base64
import json
import os
from pathlib import Path
import sys
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_RECIPES = ROOT / 'recipes.json'
DEFAULT_OUT_DIR = ROOT / 'raw-img'
DEFAULT_URL = 'https://ark.cn-beijing.volces.com/api/v3/images/generations'
DEFAULT_MODEL = 'doubao-seedream-3-0-t2i-250415'

STOVE_VESSEL = {
    'wok': '手工黑铁炒锅或哑光深瓷盘',
    'stew': '深棕粗陶炖锅或温润深釉碗',
    'steam': '竹蒸笼内的小陶碗',
    'nofire': '素雅磨砂瓷盘或木质食盒',
}


def build_prompt(d: dict) -> str:
    name = d.get('name', '家常菜')
    stove = d.get('stove', 'wok')
    vessel = STOVE_VESSEL.get(stove, '温润哑光粗陶盘')
    ing_pairs = d.get('ing') or []
    if not ing_pairs and d.get('ing_groups'):
        for _, items in d['ing_groups']:
            ing_pairs.extend(items)
    top_ings = '、'.join(p[0] for p in ing_pairs[:4] if p and p[0])
    ing_hint = f'（主要可见食材：{top_ings}）' if top_ings else ''
    return (
        f'{name}{ing_hint}，真实中式家常美食杂志摄影，45度微俯视角，'
        f'盛放在{vessel}中，置于深胡桃木餐桌与暖灰亚麻餐布上，'
        '自然侧逆窗光，色泽鲜亮有轻微热气，浅景深虚化背景，'
        '4:3 横图构图，画面干净无任何文字、水印、LOGO、店招或餐具花字。'
    )


def save_jpeg(raw_bytes: bytes, out_path: Path):
    out_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        import io
        from PIL import Image
        im = Image.open(io.BytesIO(raw_bytes)).convert('RGB')
        w, h = im.size
        s = 900 / max(w, h)
        if s < 1:
            im = im.resize((max(1, int(w * s)), max(1, int(h * s))), Image.LANCZOS)
        im.save(out_path, 'JPEG', quality=86, optimize=True, progressive=True)
    except ImportError:
        out_path.write_bytes(raw_bytes)


def generate_one(prompt: str, out_path: Path, api_key: str, model: str, base_url: str):
    payload = json.dumps({
        'model': model,
        'prompt': prompt,
        'size': '1024x768',
        'response_format': 'b64_json',
        'watermark': False,
    }, ensure_ascii=False).encode('utf-8')
    headers = {
        'Authorization': f'Bearer {api_key}',
        'Content-Type': 'application/json',
    }
    req = urllib.request.Request(base_url, data=payload, headers=headers, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode('utf-8', errors='replace')[:240]
        raise RuntimeError(f'Seedream API HTTP {exc.code}: {body}') from exc

    item = (data.get('data') or [{}])[0]
    if item.get('b64_json'):
        save_jpeg(base64.b64decode(item['b64_json']), out_path)
    elif item.get('url'):
        with urllib.request.urlopen(item['url'], timeout=60) as img_resp:
            save_jpeg(img_resp.read(), out_path)
    else:
        raise RuntimeError('Seedream API returned neither b64_json nor url')


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--recipes', default=str(DEFAULT_RECIPES))
    ap.add_argument('--out-dir', default=str(DEFAULT_OUT_DIR))
    ap.add_argument('--only-slug', default='')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()

    bundle = json.loads(Path(args.recipes).read_text(encoding='utf-8'))
    out_dir = Path(args.out_dir)
    img_map = bundle.get('imgMap') or {}

    jobs = []
    for d in bundle.get('recipes') or []:
        slug = d['slug']
        if args.only_slug and slug != args.only_slug:
            continue
        key = d.get('img') or slug
        fname = img_map.get(key) or f'{key}.jpg'
        out_path = out_dir / fname
        if out_path.is_file() and not args.force:
            continue
        jobs.append((slug, out_path, build_prompt(d)))

    if not jobs:
        print('SKIP: 所有菜品图片均已存在（如需重生成请加 --force）。')
        return 0

    if args.dry_run:
        print(f'DRY-RUN: {len(jobs)} image job(s) pending')
        for slug, out_path, prompt in jobs:
            print(f'  [{slug}] -> {out_path.name}')
            print(f'    PROMPT: {prompt}')
        return 0

    api_key = os.environ.get('ARK_API_KEY', '').strip()
    model = os.environ.get('ARK_IMAGE_MODEL', DEFAULT_MODEL).strip() or DEFAULT_MODEL
    base_url = os.environ.get('ARK_BASE_URL', DEFAULT_URL).strip() or DEFAULT_URL
    if not api_key:
        print('SKIP: 未检测到 ARK_API_KEY 环境变量，请使用 Agent 内置生图或复制以下 Prompt 到豆包专业版网页/App 生成：')
        for slug, out_path, prompt in jobs:
            print(f'  [{slug}] 保存为 raw-img/{out_path.name}')
            print(f'    {prompt}')
        return 0

    for slug, out_path, prompt in jobs:
        generate_one(prompt, out_path, api_key, model, base_url)
        print(f'[OK] {slug} -> {out_path}')
    print(f'DONE: generated {len(jobs)} image(s).')
    return 0


if __name__ == '__main__':
    sys.exit(main())

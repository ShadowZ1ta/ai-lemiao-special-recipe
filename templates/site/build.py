# -*- coding: utf-8 -*-
"""build-recipe-book.py (v8) —— 中华家常菜谱静态站点生成器

视觉：宣纸鎏金（亮）/ 黑漆描金（暗）+ 9px 几何万字回纹织带 + 方案A「玉龙暗印」青龙特级徽章 + 竖排味型菜牌签
布局：4 列清爽可扩展卡片墙（手机 2 列）+ 名录表视图 + 冰箱找菜独立页签 + 揭盖发光抽签盲盒
交互：2.2s 青龙开屏（跳过/会话记忆/重播）+ 料理发光 + Canvas 分享长图 + 五维风味罗盘 + 段位晋升 + 大字灶台模式
"""
import argparse
import datetime
import html as _html
import io
import json
import math
import os
import re
import shutil
import sys

from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding='utf-8')

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_JSON = os.path.join(HERE, 'recipes.json')
CONFIG_JSON = os.path.join(HERE, 'site.config.json')
STYLE_CSS = os.path.join(HERE, 'src', 'style.css')
APP_JS = os.path.join(HERE, 'src', 'app.js')
AUDIO_SRC = os.path.join(HERE, 'assets', 'audio')
AUDIO_MANIFEST = os.path.join(AUDIO_SRC, 'audio-manifest.json')

DEFAULT_CONFIG = {
    'brandTitle': '中华家常菜谱',
    'brandSub': '私房食单 · 传承家味',
    'chefSeal': 'AI了喵',
    'splashSubtitle': '特级料理 · 开火',
    'enableSplashOnFirstVisit': True,
    'splashDurationMs': 2200,
    'featuredOrder': [],
    'imgSrc': 'raw-img',
    'footerNote': '中华家常菜谱 · 私房真菜',
}

PLAQUE_COLOR_MAP = {}

STOVE_SHORT = {
    'wok': '铁炒锅',
    'stew': '慢炖锅',
    'steam': '竹蒸笼',
    'nofire': '免开火',
}

CHINESE_FONT_CANDIDATES = [
    r'C:\Windows\Fonts\msyhbd.ttc',
    r'C:\Windows\Fonts\msyh.ttc',
    r'C:\Windows\Fonts\simhei.ttf',
    '/System/Library/Fonts/PingFang.ttc',
    '/System/Library/Fonts/STHeiti Medium.ttc',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',
    '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
]


def load_site_config():
    cfg = dict(DEFAULT_CONFIG)
    if os.path.isfile(CONFIG_JSON):
        try:
            raw = json.loads(io.open(CONFIG_JSON, 'r', encoding='utf-8-sig').read())
            if isinstance(raw, dict):
                cfg.update(raw)
        except Exception as exc:
            print('WARN: 读取 site.config.json 失败，使用默认配置:', exc)
    return cfg


def esc(s):
    return _html.escape(str(s), quote=True)


def fmt(s):
    safe = _html.escape(str(s), quote=False)
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', safe, flags=re.S)


def get_plaque(d, cat_name):
    slug = d['slug']
    if d.get('plaque'):
        cls = d.get('plaqueCls', '')
        return d['plaque'][:2], cls
    if slug in PLAQUE_COLOR_MAP:
        return PLAQUE_COLOR_MAP[slug]
    ft = str(d.get('flavorTag') or '').strip()
    if len(ft) >= 2:
        role = d.get('role', 'veg')
        cls = 'is-jade' if d.get('stove') in ('steam', 'nofire') else ('is-lacquer' if role != 'meat' else '')
        return ft[:2], cls
    cn = cat_name.get(d['cat'], '家常')
    return cn[:2], ''


def _build_rope_segments_svg(cx, cy, r_mid, count=34):
    """生成立体扭绳金环的 34 枚编织浮雕节段（暗琥珀槽 + 24K 金瓣 + 象牙高光）。"""
    parts = []
    for i in range(count):
        ang = (2 * math.pi * i) / count
        deg = math.degrees(ang)
        sx = cx + r_mid * math.cos(ang)
        sy = cy + r_mid * math.sin(ang)
        parts.append(
            '<g transform="translate(%.1f %.1f) rotate(%.1f)">'
            '<ellipse cx="0" cy="0" rx="5.2" ry="3.3" transform="rotate(34)" fill="#D9A33E" stroke="#6F440B" stroke-width="1.05"/>'
            '<path d="M-3.1 -0.6 Q0 -2.4 3.1 -0.4" fill="none" stroke="#FFF4C8" stroke-width="1.35" stroke-linecap="round" transform="rotate(34)" opacity=".92"/>'
            '</g>' % (sx, sy, deg + 90)
        )
    return ''.join(parts)


def _build_dragon_scales_svg(cx, cy, r_body):
    """沿青玉龙身弧度布置双层墨金鳞纹。"""
    angles_deg = [-146, -128, -110, -90, -70, -50, -30, -10, 10, 28, 44]
    parts = []
    for deg in angles_deg:
        rad = math.radians(deg)
        sx = cx + r_body * math.cos(rad)
        sy = cy + r_body * math.sin(rad)
        rot = deg + 90
        parts.append(
            '<g transform="translate(%.1f %.1f) rotate(%.1f)" opacity=".6">'
            '<path d="M-9 -4 Q-4.5 3.5 0 -3 Q4.5 3.5 9 -4" fill="none" stroke="#082417" stroke-width="1.9" stroke-linecap="round"/>'
            '<path d="M-6 2 Q0 8 6 2" fill="none" stroke="#D8B35C" stroke-width="1.0" stroke-linecap="round"/>'
            '<path d="M-3 -5 Q0 -1 3 -5" fill="none" stroke="#7AE0A6" stroke-width="0.9" stroke-linecap="round" opacity=".65"/>'
            '</g>' % (sx, sy, rot)
        )
    return ''.join(parts)


def render_master_crest_svg(uid='ms', size_cls='ms-crest-svg'):
    """方案 A「玉龙暗印」：80% 经典青龙朱焰扭绳浮雕 + 12 点钟柔和云纹猫耳暗廓 + 手绘矢量「特」字（全字无遮挡）。"""
    cx, cy = 120.0, 112.0
    rope_svg = _build_rope_segments_svg(cx, cy, 61.5, 34)
    scales_svg = _build_dragon_scales_svg(cx, cy, 78.5)

    # 手绘碑楷「特」字矢量笔画（左 牜 + 右 寺），占暖金内盘约 72%，居中微提确保龙头永不遮挡
    te_paths = (
        'M88 83 L95 82 L92 103 L84 105 Z'
        'M89 93 L112 90 L113 97 L89 100 Z'
        'M97 72 L106 71 L106 147 L97 149 Z'
        'M81 120 L114 109 L116 117 L82 129 Z'
        'M121 85 L151 82 L152 90 L121 93 Z'
        'M131 71 L140 70 L140 104 L131 105 Z'
        'M116 102 L161 98 L162 107 L116 110 Z'
        'M118 119 L159 115 L160 123 L118 127 Z'
        'M142 107 L151 107 L151 142 Q151 153 139 152 L128 149 L131 140 L140 143 Q142 143 142 138 Z'
        'M123 130 L131 128 L136 139 L127 142 Z'
    )

    return (
        '<svg class="%s" viewBox="0 0 240 244" aria-hidden="true">'
        '<defs>'
        '<linearGradient id="%s-jade" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0%%" stop-color="#52BF82"/><stop offset="46%%" stop-color="#1E6E49"/><stop offset="100%%" stop-color="#0D3421"/></linearGradient>'
        '<linearGradient id="%s-jade-hi" x1="0" y1="0" x2="0" y2="1">'
        '<stop offset="0%%" stop-color="#87E6AE" stop-opacity=".62"/><stop offset="100%%" stop-color="#185C3D" stop-opacity="0"/></linearGradient>'
        '<linearGradient id="%s-flame" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0%%" stop-color="#FF844D"/><stop offset="48%%" stop-color="#CC2E20"/><stop offset="100%%" stop-color="#7A140E"/></linearGradient>'
        '<linearGradient id="%s-gold" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0%%" stop-color="#FFF5C8"/><stop offset="28%%" stop-color="#EAC26E"/><stop offset="56%%" stop-color="#B67E20"/>'
        '<stop offset="80%%" stop-color="#F5D792"/><stop offset="100%%" stop-color="#8A5C12"/></linearGradient>'
        '<radialGradient id="%s-plate" cx="44%%" cy="36%%" r="68%%">'
        '<stop offset="0%%" stop-color="#FFF7D6"/><stop offset="60%%" stop-color="#F1D182"/><stop offset="100%%" stop-color="#C89337"/></radialGradient>'
        '<linearGradient id="%s-te" x1="0" y1="0" x2="0.2" y2="1">'
        '<stop offset="0%%" stop-color="#F04535"/><stop offset="55%%" stop-color="#BD261F"/><stop offset="100%%" stop-color="#7E130F"/></linearGradient>'
        '<linearGradient id="%s-horn" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0%%" stop-color="#FFFFFF"/><stop offset="55%%" stop-color="#DCD4C4"/><stop offset="100%%" stop-color="#9A9080"/></linearGradient>'
        '<linearGradient id="%s-shine" x1="0" y1="0" x2="1" y2="0">'
        '<stop offset="0%%" stop-color="rgba(255,255,255,0)"/>'
        '<stop offset="38%%" stop-color="rgba(255,249,220,0)"/>'
        '<stop offset="50%%" stop-color="rgba(255,249,220,0.88)"/>'
        '<stop offset="62%%" stop-color="rgba(255,249,220,0)"/>'
        '<stop offset="100%%" stop-color="rgba(255,255,255,0)"/></linearGradient>'
        '<clipPath id="%s-clip"><path d="M120 12 C169 12 215 56 215 112 C215 176 169 230 118 230 C63 230 17 178 17 112 C17 60 65 12 120 12 Z"/></clipPath>'
        '</defs>'

        # Layer 1: 朱砂火焰背鬃外廓 + 12 点钟柔和卷云微尖猫耳暗廓
        '<g stroke="#3A0B08" stroke-width="1.6" stroke-linejoin="round">'
        '<path fill="url(#%s-flame)" d="'
        'M32 106 Q22 90 31 80 Q28 68 40 62 Q38 47 54 42 Q59 29 76 28 '
        'C83 22 88 12 95 10 C101 11 107 20 113 23 Q120 26 127 23 C133 20 139 11 145 10 '
        'C152 12 157 22 164 28 Q181 29 186 42 Q202 47 200 62 Q212 68 209 80 Q218 90 208 106 '
        'Q218 120 206 134 Q211 149 198 160 Q196 175 180 182 L165 160 L182 112 '
        'Q182 52 120 40 Q58 52 58 112 L72 160 L44 164 Q31 150 34 134 Q22 120 32 106 Z"/>'
        '<path fill="none" stroke="#F8DF98" stroke-width="1.2" opacity=".82" stroke-linecap="round" '
        'd="M84 28 C89 21 92 15 96 14 C100 15 103 21 109 25 M131 25 C137 21 140 15 144 14 C148 15 151 21 156 28"/>'
        '</g>'

        # Layer 2: 青玉珐琅盘龙身躯 + 7-8 点钟朱焰龙尾
        '<g>'
        '<path d="M52 148 A78 78 0 1 1 174 172" fill="none" stroke="#0C2C1D" stroke-width="29" stroke-linecap="round"/>'
        '<path d="M52 148 A78 78 0 1 1 174 172" fill="none" stroke="url(#%s-jade)" stroke-width="25" stroke-linecap="round"/>'
        '<path d="M52 148 A78 78 0 1 1 174 172" fill="none" stroke="url(#%s-jade-hi)" stroke-width="9" stroke-linecap="round"/>'
        '<path d="M108 197 Q80 223 54 199 Q38 186 35 164" fill="none" stroke="#0C2C1D" stroke-width="18" stroke-linecap="round"/>'
        '<path d="M108 197 Q80 223 54 199 Q38 186 35 164" fill="none" stroke="url(#%s-jade)" stroke-width="14.5" stroke-linecap="round"/>'
        '<path fill="url(#%s-flame)" stroke="#3A0B08" stroke-width="1.5" stroke-linejoin="round" '
        'd="M42 170 Q24 162 20 142 Q32 146 37 153 Q27 135 28 118 Q44 134 49 152 Q52 136 58 130 Q58 150 53 166 Q56 177 48 183 Q39 181 42 170 Z"/>'
        '%s'
        '</g>'

        # Layer 3: 立体扭绳金环 + 暖米金圆盘
        '<circle cx="120" cy="112" r="67" fill="#4A2E08" stroke="url(#%s-gold)" stroke-width="3.2"/>'
        '<circle cx="120" cy="112" r="61.5" fill="none" stroke="#7A4C0D" stroke-width="9.5"/>'
        '%s'
        '<circle cx="120" cy="112" r="56.5" fill="url(#%s-plate)" stroke="#6E440B" stroke-width="1.8"/>'
        '<circle cx="120" cy="112" r="51.2" fill="none" stroke="url(#%s-gold)" stroke-width="1.15" opacity=".82"/>'

        # Layer 4: 手绘矢量碑楷「特」字（黑墨底影 → 白金亮边 → 朱砂亮漆）
        '<g stroke-linejoin="round" stroke-linecap="round">'
        '<path d="%s" fill="none" stroke="#1E100C" stroke-width="8.2" transform="translate(0 1.4)" opacity=".92"/>'
        '<path d="%s" fill="none" stroke="#FFF8E2" stroke-width="4.4"/>'
        '<path d="%s" fill="url(#%s-te)"/>'
        '</g>'

        # Layer 5a: 左上扣环龙爪（9:30）
        '<g stroke="#0C2C1D" stroke-width="1.6" stroke-linejoin="round">'
        '<path fill="url(#%s-jade)" d="M44 100 Q51 84 64 88 Q70 91 66 99 Q60 104 54 106 Z"/>'
        '<path fill="url(#%s-horn)" d="M62 89 L72 85 L68 93 Z M65 96 L75 95 L69 101 Z M61 102 L70 106 L62 108 Z"/>'
        '</g>'

        # Layer 5b: 右下踏稳龙爪（5 点钟）
        '<g stroke="#0C2C1D" stroke-width="1.6" stroke-linejoin="round">'
        '<path fill="url(#%s-jade)" d="M168 175 Q180 184 180 202 Q174 212 162 211 L155 204 Q165 201 165 190 Z"/>'
        '<path fill="url(#%s-horn)" d="M160 205 L150 208 L155 214 Z M167 210 L162 221 L170 216 Z M176 207 L178 218 L183 211 Z"/>'
        '</g>'

        # Layer 5c: 威严青龙龙头（下移 10px，双角后掠，保证「特」字 100% 舒展无遮挡）
        '<g transform="translate(0 10)" stroke-linejoin="round">'
        '<path fill="url(#%s-gold)" stroke="#5B3908" stroke-width="1.4" '
        'd="M142 162 Q160 154 176 160 Q165 168 181 174 Q163 180 173 190 Q157 187 151 196 L133 186 Z"/>'
        '<path fill="url(#%s-horn)" stroke="#2F2924" stroke-width="1.3" '
        'd="M135 164 L152 146 L157 150 L141 167 Z M143 168 L166 151 L170 156 L149 172 Z"/>'
        '<path fill="url(#%s-jade)" stroke="#0A281A" stroke-width="1.8" '
        'd="M88 177 Q97 166 113 166 Q128 159 144 166 Q155 173 151 187 Q145 199 131 199 '
        'L113 202 Q97 205 92 192 L113 187 Q101 184 88 177 Z"/>'
        '<path fill="#D93626" stroke="#4D0E0A" stroke-width="1" d="M97 190 Q111 183 123 188 Q112 195 97 190 Z"/>'
        '<path fill="#FFFDF5" stroke="#2A241E" stroke-width="0.7" '
        'd="M94 178 L98 183 L101 178 L105 183 L108 179 Z M97 192 L101 188 L104 193 L108 188 L111 192 Z"/>'
        '<path fill="none" stroke="#F4D58D" stroke-width="1.6" stroke-linecap="round" d="M90 176 Q76 171 70 180 M124 200 Q122 210 113 212"/>'
        '<ellipse cx="122" cy="173" rx="5.2" ry="3.2" transform="rotate(-14 122 173)" fill="#FFF2A8" stroke="#1E140A" stroke-width="1.1"/>'
        '<line x1="122" y1="170.5" x2="122" y2="175.5" stroke="#1E140A" stroke-width="1.3"/>'
        '<circle cx="96" cy="173" r="1.4" fill="#0B281B"/>'
        '</g>'

        # Layer 6: 斜向金属扫光层
        '<g clip-path="url(#%s-clip)" pointer-events="none">'
        '<rect class="ms-shine-bar" x="-110" y="-20" width="96" height="284" fill="url(#%s-shine)"/>'
        '<rect class="ms-shine-bar ms-shine-bar-2" x="-110" y="-20" width="38" height="284" fill="url(#%s-shine)" opacity=".65"/>'
        '</g>'
        '</svg>'
    ) % (
        size_cls,
        uid, uid, uid, uid, uid, uid, uid, uid, uid,
        uid,
        uid, uid, uid, uid, scales_svg,
        uid, rope_svg, uid, uid,
        te_paths, te_paths, te_paths, uid,
        uid, uid,
        uid, uid,
        uid, uid, uid,
        uid, uid, uid,
    )


def render_mini_replay_svg():
    """顶栏重播入口：迷你青龙特字金徽。"""
    return (
        '<svg class="replay-crest-ico" viewBox="0 0 36 36" aria-hidden="true">'
        '<circle cx="18" cy="18" r="16.2" fill="#164A32" stroke="#EAC26E" stroke-width="1.8"/>'
        '<path d="M10 6.5 L12.5 3.2 L15 6.2 M21 6.2 L23.5 3.2 L26 6.5" fill="none" stroke="#DF5242" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'
        '<circle cx="18" cy="18" r="11.6" fill="#F4D788" stroke="#9E6E1C" stroke-width="1.1"/>'
        '<text x="18" y="23.2" text-anchor="middle" font-size="14" font-weight="700" fill="#B42823" '
        'font-family="-apple-system, Microsoft YaHei, sans-serif">特</text>'
        '</svg>'
    )


def render_splash_html(cfg):
    seal = str(cfg.get('chefSeal') or 'AI了喵').strip() or 'AI了喵'
    sub = str(cfg.get('splashSubtitle') or '特级料理 · 开火').strip()
    sparks = []
    for i in range(24):
        ang = (2 * math.pi * i) / 24.0 + (0.12 if i % 2 else -0.08)
        dist = 135 + (i % 4) * 38
        tx = round(math.cos(ang) * dist, 1)
        ty = round(math.sin(ang) * dist, 1)
        sz = 3.5 + (i % 3) * 1.8
        dl = round((i % 6) * 0.045, 3)
        sparks.append(
            '<i class="ms-spark" style="--tx:%.1fpx;--ty:%.1fpx;--sz:%.1fpx;--dl:%ss"></i>'
            % (tx, ty, sz, dl)
        )
    return (
        '<div id="master-splash" class="master-splash" role="dialog" aria-modal="true" aria-label="特级厨师徽章开屏" hidden>'
        '<div class="ms-leaf ms-left"><span class="ms-trim"></span></div>'
        '<div class="ms-leaf ms-right"><span class="ms-trim"></span></div>'
        '<div class="ms-seam"></div>'
        '<div class="ms-stage">'
        '<div class="ms-rays ms-rays-a" aria-hidden="true"></div>'
        '<div class="ms-rays ms-rays-b" aria-hidden="true"></div>'
        '<div class="ms-sparks" aria-hidden="true">%s</div>'
        '<div class="ms-crest-wrap">'
        '<div class="ms-crest">%s</div>'
        '<div class="ms-seal-row">'
        '<span class="ms-cinnabar-seal">%s</span>'
        '<span class="ms-sub">%s</span>'
        '</div>'
        '</div>'
        '</div>'
        '<button type="button" id="ms-skip" class="ms-skip">轻点跳过</button>'
        '</div>'
    ) % (''.join(sparks), render_master_crest_svg('ms', 'ms-crest-svg'), esc(seal), esc(sub))


def infer_flavor_profile(d):
    """返回五维风味得分 [鲜, 咸, 甜, 辣, 锅气]，每项 1-5。优先读取 JSON 显式 flavorProfile。"""
    fp = d.get('flavorProfile')
    if isinstance(fp, list) and len(fp) == 5:
        return [max(1, min(5, int(round(float(x))))) for x in fp]
    text = (d.get('name', '') + ' ' + d.get('flavorTag', '') + ' ' + d.get('intro', '') + ' ' + ' '.join(all_ing_names(d)))
    stove = d.get('stove', 'wok')
    umami, salty, sweet, spicy, wok = 3, 3, 2, 1, 3
    if re.search(r'肉|鸡|牛|虾|排骨|腊|蛋|豆豉|蚝油|生抽|蒸鱼', text):
        umami += 1
    if re.search(r'清炖|蒸|鲜|菌|菇', text):
        umami = min(5, umami + 1)
    if re.search(r'盐|生抽|老抽|豆豉|黄豆酱|甜面酱|酱油|咸', text):
        salty += 1
    if d.get('cat') in ('cake', 'breakfast') or re.search(r'甜|糖|冰糖|可乐|番茄|酸甜|香蕉|提拉米苏|奶油|可可', text):
        sweet = 5 if re.search(r'提拉米苏|甜品|香蕉', text) else 4
    if re.search(r'辣椒|剁椒|小米辣|干辣椒|花椒|辣|麻辣|泡椒', text):
        spicy = 4 if re.search(r'剁椒|小米辣|干辣椒', text) else 3
    if stove == 'wok':
        wok = 5
    elif stove == 'stew':
        wok = 4
    elif stove == 'steam':
        wok = 2
    else:
        wok = 1
    if d.get('cat') in ('cake', 'breakfast'):
        salty = 1
    return [min(5, umami), min(5, salty), min(5, sweet), min(5, spicy), min(5, wok)]


def render_flavor_radar_svg(scores):
    """生成轻量 128x118 五维风味罗盘签 SVG（鲜 / 咸 / 甜 / 辣 / 锅气）。"""
    labels = ['鲜', '咸', '甜', '辣', '锅气']
    cx, cy, r_max = 64.0, 58.0, 34.0

    def pt(idx, radius):
        ang = -math.pi / 2 + (2 * math.pi * idx) / 5.0
        return cx + radius * math.cos(ang), cy + radius * math.sin(ang)

    rings = []
    for lv in (1.0, 0.66, 0.33):
        coords = ' '.join('%.1f,%.1f' % pt(i, r_max * lv) for i in range(5))
        rings.append('<polygon points="%s" fill="none" stroke="var(--line2)" stroke-width="0.9"/>' % coords)
    axes = []
    lbls = []
    for i, lbl in enumerate(labels):
        px, py = pt(i, r_max)
        axes.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="var(--line)" stroke-width="0.9"/>' % (cx, cy, px, py))
        lx, ly = pt(i, r_max + 15.0)
        lbls.append('<text x="%.1f" y="%.1f" text-anchor="middle" dominant-baseline="central" font-size="10.5" font-weight="700" fill="var(--ink2)">%s</text>' % (lx, ly, lbl))
    val_coords = ' '.join('%.1f,%.1f' % pt(i, r_max * (scores[i] / 5.0)) for i in range(5))
    dots = ''.join(
        '<circle cx="%.1f" cy="%.1f" r="2.4" fill="var(--vermilion)" stroke="var(--surface)" stroke-width="1"/>'
        % pt(i, r_max * (scores[i] / 5.0)) for i in range(5)
    )
    return (
        '<svg class="flavor-radar-svg" viewBox="0 0 128 116" role="img" aria-label="风味五维：鲜%d 咸%d 甜%d 辣%d 锅气%d">'
        '%s%s'
        '<polygon points="%s" fill="var(--gold-soft)" stroke="var(--vermilion)" stroke-width="1.6"/>'
        '%s%s</svg>'
    ) % (scores[0], scores[1], scores[2], scores[3], scores[4], ''.join(rings), ''.join(axes), val_coords, dots, ''.join(lbls))


BRAND_BADGE_SVG = (
    '<svg class="brand-badge" viewBox="0 0 48 48" aria-hidden="true">'
    '<circle cx="24" cy="24" r="22" fill="#171412" stroke="#D4A24B" stroke-width="2"/>'
    '<circle cx="24" cy="24" r="18.2" fill="none" stroke="#1E6E49" stroke-width="2.4"/>'
    '<circle cx="24" cy="24" r="16.4" fill="none" stroke="#EAC26E" stroke-width="0.9"/>'
    '<path d="M16 5.5 L18.5 2 L21.2 5.2 M26.8 5.2 L29.5 2 L32 5.5" fill="none" stroke="#DF5242" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
    '<rect x="13.5" y="13.5" width="21" height="21" rx="3" fill="#B42823" stroke="#EAC26E" stroke-width="1.2"/>'
    '<text x="24" y="30" text-anchor="middle" font-size="15.5" font-weight="700" fill="#FFFDF8" font-family="-apple-system, Microsoft YaHei, sans-serif">特</text>'
    '</svg>'
)

MINI_MASTER_SVG = (
    '<svg class="mini-master" data-master-badge="%s" hidden viewBox="0 0 32 32" aria-label="特级封神">'
    '<circle cx="16" cy="16" r="14.5" fill="#143E2B" stroke="#EAC26E" stroke-width="1.8"/>'
    '<circle cx="16" cy="16" r="11" fill="#F4D788" stroke="#9E6E1C" stroke-width=".9"/>'
    '<text x="16" y="20.4" text-anchor="middle" font-size="12" font-weight="700" fill="#B42823" font-family="-apple-system, Microsoft YaHei, sans-serif">特</text>'
    '</svg>'
)

CLOCHE_SVG = (
    '<svg id="cloche-svg" class="cloche-svg" viewBox="0 0 96 88" aria-hidden="true">'
    '<g class="cloche-rays" stroke="#EAC26E" stroke-width="1.6" stroke-linecap="round">'
    '<line x1="48" y1="4" x2="48" y2="15"/><line x1="22" y1="14" x2="29" y2="22"/>'
    '<line x1="74" y1="14" x2="67" y2="22"/><line x1="9" y1="36" x2="19" y2="39"/>'
    '<line x1="87" y1="36" x2="77" y2="39"/><line x1="34" y1="8" x2="38" y2="17"/>'
    '<line x1="62" y1="8" x2="58" y2="17"/></g>'
    '<g class="cloche-steam" fill="none" stroke="#F6DFA2" stroke-width="1.6" stroke-linecap="round" opacity="0">'
    '<path d="M36 52c-3-5 3-9 0-14"/><path d="M48 50c-3-6 3-10 0-16"/><path d="M60 52c-3-5 3-9 0-14"/></g>'
    '<g class="cloche-lid">'
    '<path d="M22 54a26 26 0 0 1 52 0Z" fill="#2A2218" stroke="#EAC26E" stroke-width="2"/>'
    '<path d="M28 50a20 20 0 0 1 20-18" fill="none" stroke="#F7E3AC" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>'
    '<circle cx="48" cy="25" r="4.5" fill="#EAC26E" stroke="#FFF4CE" stroke-width="1"/></g>'
    '<g class="cloche-plate">'
    '<rect x="16" y="56" width="64" height="6.5" rx="3.2" fill="#B42823" stroke="#EAC26E" stroke-width="1.5"/>'
    '<path d="M26 66h44l-4.5 7.5H30.5Z" fill="#1F1914" stroke="#C9963A" stroke-width="1.4"/></g></svg>'
)

CHEVRON_ICO = '<svg class="c-dd-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>'
ICO_CAT = '<svg class="c-dd-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h6"/></svg>'
ICO_STOVE = '<svg class="c-dd-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>'
ICO_TIME = '<svg class="c-dd-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>'
CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
PLAY_ICO = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>'

_TIMER_RE = re.compile(r'(\d+(?:\.\d+)?)\s*(?:[–\-~到至]\s*(\d+(?:\.\d+)?)\s*)?(秒|分钟|小时)')


def make_theme_head_js(enable_first_splash):
    flag_js = 'true' if enable_first_splash else 'false'
    return (
        '<script>(function(){try{var q=new URLSearchParams(location.search);var p=q.get("theme");'
        'var t=p||localStorage.getItem("recipe-theme");'
        'if(t==="dark"){document.documentElement.classList.add("dark");}'
        'else if(t==="light"){document.documentElement.classList.add("light");}'
        'if(localStorage.getItem("recipe-bigtext")==="1"){document.documentElement.classList.add("is-big-text");}'
        'var rm=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;'
        'var isGuest=q.get("mode")==="order";'
        'if(!rm&&!isGuest){var fx=Number(sessionStorage.getItem("recipe-enter-fx")||0);'
        'var fromFlag=fx&&Date.now()-fx<4500;'
        'var nav=performance&&performance.getEntriesByType&&performance.getEntriesByType("navigation")[0];'
        'var navType=nav?nav.type:"navigate";'
        'var ref=document.referrer||"";'
        'var fromOther=ref&&ref.indexOf(location.origin)===0&&ref.indexOf("/p/recipe/")===-1&&navType==="navigate";'
        'var isHome=/(?:^|\\/)(?:index\\.html)?$/.test(location.pathname);'
        'var seen=sessionStorage.getItem("recipe-splash-seen")==="1";'
        'var firstHome=%s&&isHome&&!seen;'
        'if(fromFlag||fromOther||firstHome){document.documentElement.classList.add("is-splash-active");}}'
        '}catch(e){}})();</script>'
    ) % flag_js


def fmt_step(s, step_idx):
    """一体式计时芯片：直接把「3 分钟」包裹为可点金色计时按钮，消除重复文字。"""
    html_text = fmt(s)

    def _inject(m):
        raw_num, unit = m.group(1), m.group(3)
        secs = int(round(float(raw_num) * (1 if unit == '秒' else (60 if unit == '分钟' else 3600))))
        if secs < 5 or secs > 86400:
            return m.group(0)
        cn = raw_num[:-2] if raw_num.endswith('.0') else raw_num
        lbl = '第%d步 · %s%s' % (step_idx, cn, unit)
        return (
            '<button type="button" class="timer-chip" data-seconds="%d" data-label="%s" title="点击开始倒计时">'
            '<span class="tc-ico" aria-hidden="true">⏱</span>%s</button>'
        ) % (secs, esc(lbl), m.group(0))

    return _TIMER_RE.sub(_inject, html_text)


def all_ing_names(d):
    if d.get('ing'):
        return [n for n, _ in d['ing']]
    return [n for _, items in d.get('ing_groups', []) for n, _ in items]


def all_ing_pairs(d):
    if d.get('ing'):
        return [[n, a] for n, a in d['ing']]
    out = []
    for _, items in d.get('ing_groups', []):
        out.extend([[n, a] for n, a in items])
    return out


def parse_active_minutes(time_str):
    m = re.search(r'(\d+(?:\.\d+)?)\s*(分钟|小时)', str(time_str))
    if not m:
        return 30
    return int(round(float(m.group(1)) * (60 if m.group(2) == '小时' else 1)))


def classify_step_phase(slug, stove, idx, total, title, text, is_bowl_anth=False):
    """为整桌统筹编排器给每一步打阶段标签（通用规则）。"""
    if is_bowl_anth:
        return 'steam_bowl'
    if idx <= max(1, total // 2) and re.search(r'备料|预处理|切|洗|撕|打蛋|腌|调汁|铺碗底|分两用', title):
        return 'prep'
    if stove in ('stew', 'steam'):
        if idx >= total - 1 and re.search(r'收汁|出锅|装盘|调味|上桌|撒', title):
            return 'simmer_finish'
        return 'simmer_setup'
    return 'quick_cook'


def depth_issues(d):
    bad = []
    if len(d['steps']) < 3:
        bad.append('步骤只有 %d 步' % len(d['steps']))
    short = [t for t, tx in d['steps'] if len(tx) < 10]
    if short:
        bad.append('步骤太短：' + '、'.join(short))
    if not d.get('ing_groups') and len(d.get('ing') or []) < 3:
        bad.append('配料太少')
    if len(d.get('tips') or []) < 1:
        bad.append('建议至少写 1 条避坑点')
    return bad


def shrink(src, dst, box=900, q=82):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    s = box / max(w, h)
    if s < 1:
        im = im.resize((max(1, int(w * s)), max(1, int(h * s))), Image.LANCZOS)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, 'JPEG', quality=q, optimize=True, progressive=True)
    return os.path.getsize(dst)


def _find_cn_font(size):
    for fp in CHINESE_FONT_CANDIDATES:
        if os.path.isfile(fp):
            try:
                return ImageFont.truetype(fp, size)
            except Exception:
                continue
    return ImageFont.load_default()


def make_placeholder_img(dst, title, plaque_txt, chef_seal='AI了喵'):
    """当 raw-img 缺少菜品图片时，生成 4:3（900×675）中式黑漆描金菜牌占位图，杜绝破图。"""
    w, h = 900, 675
    im = Image.new('RGB', (w, h), (26, 21, 17))
    dr = ImageDraw.Draw(im)

    # 中心暖金径向微晕
    for i in range(18, 0, -1):
        rr = 360 * (i / 18.0)
        tone = int(26 + (18 - i) * 1.4)
        dr.ellipse((w / 2 - rr, h / 2 - rr * 0.78, w / 2 + rr, h / 2 + rr * 0.78), fill=(tone + 10, tone + 2, tone - 6))

    # 双层回纹金框
    dr.rectangle((34, 34, w - 34, h - 34), outline=(212, 162, 75), width=3)
    dr.rectangle((48, 48, w - 48, h - 48), outline=(146, 108, 44), width=1)
    # 四角折线装饰
    for cx0, cy0, dx, dy in ((60, 60, 1, 1), (w - 60, 60, -1, 1), (60, h - 60, 1, -1), (w - 60, h - 60, -1, -1)):
        dr.line((cx0, cy0, cx0 + 28 * dx, cy0), fill=(234, 194, 110), width=3)
        dr.line((cx0, cy0, cx0, cy0 + 28 * dy), fill=(234, 194, 110), width=3)

    # 顶部迷你青玉金圆章
    dr.ellipse((w / 2 - 42, 140, w / 2 + 42, 224), fill=(24, 92, 61), outline=(234, 194, 110), width=4)
    dr.ellipse((w / 2 - 31, 151, w / 2 + 31, 213), fill=(242, 210, 128), outline=(156, 110, 32), width=2)
    f_badge = _find_cn_font(34)
    dr.text((w / 2, 182), '特', fill=(180, 40, 35), font=f_badge, anchor='mm')

    # 中部味型标签
    f_sub = _find_cn_font(24)
    tag_w = max(120, len(plaque_txt) * 32 + 48)
    dr.rounded_rectangle((w / 2 - tag_w / 2, 260, w / 2 + tag_w / 2, 304), radius=6, fill=(180, 40, 35), outline=(234, 194, 110), width=2)
    dr.text((w / 2, 282), plaque_txt, fill=(255, 250, 238), font=f_sub, anchor='mm')

    # 菜名大字
    f_title = _find_cn_font(58 if len(title) <= 7 else 44)
    dr.text((w / 2, 382), title, fill=(255, 245, 220), font=f_title, anchor='mm')

    # 底部署名与提示
    dr.line((w / 2 - 140, 456, w / 2 + 140, 456), fill=(180, 136, 56), width=1)
    f_foot = _find_cn_font(22)
    dr.text((w / 2, 498), '%s · 私房菜牌示意图' % chef_seal, fill=(214, 194, 154), font=f_foot, anchor='mm')

    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, 'JPEG', quality=86, optimize=True, progressive=True)
    return os.path.getsize(dst)


def render_ing_li(name, amount):
    return (
        '<li><label class="ing-row"><input type="checkbox" class="ing-input">'
        '<span class="ing-check" aria-hidden="true">%s</span>'
        '<span class="ing-name">%s</span>'
        '<span class="ing-amt" data-orig="%s">%s</span></label></li>'
    ) % (CHECK_SVG, esc(name), esc(amount), esc(amount))


def render_header(nav_html, cfg):
    brand_title = esc(cfg.get('brandTitle') or '中华家常菜谱')
    brand_sub = esc(cfg.get('brandSub') or '私房食单 · 传承家味')
    tools = (
        '<button type="button" id="replay-splash" class="tool-btn replay-btn" title="重播特级厨师徽章" aria-label="重播特级厨师徽章">'
        '%s<span class="hide-sm">亮徽章</span></button>'
        '<button type="button" id="theme-toggle" class="tool-btn" aria-label="切换宣纸/黑漆主题">'
        '<svg class="ico-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
        '<svg class="ico-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l1.41 1.41"/></svg>'
        '<span id="theme-txt" class="hide-sm">宣纸</span></button>'
        '<button type="button" id="sfx-toggle" class="tool-btn" aria-pressed="true" aria-label="切换厨房音效">'
        '<svg class="sfx-on-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>'
        '<svg class="sfx-off-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'
        '<span class="hide-sm">音效</span></button>'
        '<button type="button" id="basket-open" class="tool-btn basket-btn" aria-label="打开买菜篮">'
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11l4-7"/><path d="M19 11l-4-7"/><path d="M2 11h20"/><path d="M3.5 11l1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"/></svg>'
        '<span class="hide-sm">买菜篮</span><span class="bcnt basket-count" hidden>0</span></button>'
    ) % render_mini_replay_svg()
    return (
        '<header class="masthead"><div class="fret-band" aria-hidden="true"></div><div class="mh-row">'
        '<a class="brand" href="index.html" id="brand-home">%s<span class="brand-txt">'
        '<strong>%s</strong><span class="vsep">｜</span><small>%s</small>'
        '</span></a>%s<div class="mh-tools">%s</div></div></header>'
    ) % (BRAND_BADGE_SVG, brand_title, brand_sub, nav_html, tools)


BASKET_DIALOG_HTML = (
    '<dialog id="basket-dialog" class="modal-card" aria-labelledby="basket-title">'
    '<div class="modal-hd"><h3 id="basket-title">买菜篮 · 分区采购与排期</h3>'
    '<button type="button" id="basket-close" class="btn-outline" style="min-height:34px;padding:0 12px">关闭</button></div>'
    '<div class="modal-bd" id="basket-body"></div>'
    '<div class="modal-ft"><button type="button" data-basket-clear="1" class="link-btn">清空全部</button>'
    '<button type="button" data-basket-copy="1" id="basket-copy" class="btn-vermilion" style="min-height:36px">复制分区清单</button></div>'
    '</dialog>'
)

STAMP_DIALOG_HTML = (
    '<dialog id="stamp-dialog" class="modal-card" aria-labelledby="stamp-title">'
    '<div class="modal-hd"><h3 id="stamp-title">上菜盖章 · <span id="stamp-dish-name"></span></h3>'
    '<button type="button" id="stamp-close" class="btn-outline" style="min-height:34px;padding:0 12px">关闭</button></div>'
    '<div class="modal-bd"><p style="font-size:13.5px;color:var(--ink2)">选一枚闲章记下这次火候；盖「特级封神」会点亮菜卡右上角青龙金徽并触发料理发光：</p>'
    '<div class="stamp-opts" role="group" aria-label="选择结果印章">'
    '<button type="button" class="stamp-opt on" data-stamp="特级封神">特级封神</button>'
    '<button type="button" class="stamp-opt" data-stamp="上品刚好">上品刚好</button>'
    '<button type="button" class="stamp-opt" data-stamp="偏咸·减盐">偏咸·减盐</button>'
    '<button type="button" class="stamp-opt" data-stamp="控火·微调">控火·微调</button></div>'
    '<label for="stamp-note" style="display:block;font-size:12.5px;font-weight:700;color:var(--dim);margin-top:14px">一句话微调笔记（选填）</label>'
    '<textarea id="stamp-note" class="note-ta" placeholder="例如：冰糖 30g 刚刚好，收汁多留两勺汤拌饭更绝"></textarea></div>'
    '<div class="modal-ft">'
    '<button type="button" id="stamp-share-btn" class="btn-gold" style="min-height:36px">生成分享长图</button>'
    '<button type="button" id="stamp-save" class="btn-vermilion" style="min-height:36px">落印保存</button></div></dialog>'
)

SHARE_CARD_DIALOG_HTML = (
    '<dialog id="share-card-dialog" class="modal-card share-card-dialog" aria-labelledby="share-card-title">'
    '<div class="modal-hd"><h3 id="share-card-title">特级食谱分享卡</h3>'
    '<button type="button" id="share-card-close" class="btn-outline" style="min-height:34px;padding:0 12px">关闭</button></div>'
    '<div class="modal-bd"><div class="share-card-stage">'
    '<canvas id="share-card-canvas" width="750" height="1120"></canvas>'
    '</div></div>'
    '<div class="modal-ft"><span class="mono" style="font-size:11.5px;color:var(--dim)">纯前端绘制，适合发 B 站动态 / 朋友圈</span>'
    '<button type="button" id="share-card-download" class="btn-vermilion" style="min-height:38px">下载高清 PNG</button></div></dialog>'
)

CLOCHE_DIALOG_HTML = (
    '<dialog id="cloche-dialog" class="modal-card cloche-dialog" aria-labelledby="cloche-title">'
    '<div class="modal-hd"><h3 id="cloche-title">揭盖发光 · 今天吃啥</h3>'
    '<button type="button" id="cloche-close" class="btn-gold" style="min-height:32px;padding:0 11px;font-size:12px">关闭</button></div>'
    '<div class="modal-bd"><div class="cloche-stage" id="cloche-stage">'
    '<div class="cloche-visual"><div class="cloche-burst-bg" aria-hidden="true"></div>%s</div>'
    '<div id="cloche-status" class="cloche-status">轻点掀盖，揭晓今晚菜单</div>'
    '<div class="cloche-mode-seg" role="group" aria-label="抽签模式">'
    '<button type="button" data-cmode="single">抽一道</button>'
    '<button type="button" data-cmode="combo" class="on">一荤一素</button></div>'
    '<div class="cloche-slots" id="cloche-slots"></div></div></div>'
    '<div class="modal-ft"><button type="button" id="cloche-reroll" class="btn-gold" style="min-height:36px">再掀一盖</button>'
    '<button type="button" id="cloche-add-all" class="btn-vermilion" style="min-height:36px">全部加入买菜篮</button></div></dialog>'
) % CLOCHE_SVG

ORDER_SLIP_DIALOG_HTML = (
    '<dialog id="order-slip-dialog" class="modal-card" aria-labelledby="order-slip-title">'
    '<div class="modal-hd"><h3 id="order-slip-title">今日点菜单 · 确认与交单</h3>'
    '<button type="button" id="order-slip-close" class="btn-outline" style="min-height:34px;padding:0 12px">关闭</button></div>'
    '<div class="modal-bd">'
    '<div id="order-slip-notes" class="order-slip-notes"></div>'
    '<div id="order-slip-preview" class="order-slip-paper"></div>'
    '</div>'
    '<div class="modal-ft">'
    '<button type="button" id="order-clear" class="link-btn">清空本单</button>'
    '<div class="order-ft-btns">'
    '<button type="button" id="order-copy-guest" class="btn-outline" style="min-height:36px">复制点菜单发大厨</button>'
    '<button type="button" id="order-sync-chef" class="btn-vermilion" style="min-height:36px">同步进买菜篮</button>'
    '</div></div></dialog>'
)

ORDER_IMPORT_DIALOG_HTML = (
    '<dialog id="order-import-dialog" class="modal-card" aria-labelledby="order-import-title">'
    '<div class="modal-hd"><h3 id="order-import-title">导入客人微信点单</h3>'
    '<button type="button" id="order-import-close" class="btn-outline" style="min-height:34px;padding:0 12px">关闭</button></div>'
    '<div class="modal-bd">'
    '<p style="font-size:13px;color:var(--ink2);margin-bottom:8px">把客人微信发来的点单文字整段粘贴进来（含 <code class="mono">ORD-</code> 导入码），会自动识别菜品、份数、忌口与备注：</p>'
    '<textarea id="order-import-input" class="note-ta" style="min-height:110px" placeholder="粘贴客人发来的点菜单内容…"></textarea>'
    '<div id="order-import-preview" class="order-import-preview"></div>'
    '</div>'
    '<div class="modal-ft"><span class="mono" style="font-size:11.5px;color:var(--dim)">纯本地解析，不上传</span>'
    '<button type="button" id="order-import-confirm" class="btn-vermilion" style="min-height:36px" disabled>导入并加入买菜篮</button>'
    '</div></dialog>'
)

DINNER_FOCUS_DIALOG_HTML = (
    '<dialog id="dinner-focus-dialog" class="focus-modal dinner-modal" aria-labelledby="df-step-title">'
    '<div class="focus-bar">'
    '<div class="df-hd-left"><span id="df-progress" class="focus-progress">整桌统筹 · 第 1 / 1 步</span>'
    '<span id="df-phase-badge" class="df-phase-badge">① 合并备菜</span></div>'
    '<div class="focus-tools">'
    '<button type="button" id="df-bigtext-toggle" class="focus-chip-btn js-bigtext-toggle" aria-pressed="false">大字</button>'
    '<button type="button" id="df-asr-toggle" class="focus-chip-btn">语音控制：关</button>'
    '<button type="button" id="df-voice-toggle" class="focus-chip-btn is-on">语音播报：开</button>'
    '<button type="button" id="df-wake-toggle" class="focus-chip-btn">屏幕常亮：关</button>'
    '<button type="button" id="df-close" class="btn-outline" style="min-height:34px;padding:0 12px">退出</button>'
    '</div></div>'
    '<div id="df-asr-bar" class="asr-bar" hidden>'
    '<div class="asr-main">'
    '<span class="asr-dot" aria-hidden="true"></span>'
    '<span id="df-asr-status" class="asr-status">整桌聆听中…</span>'
    '<span id="df-asr-ack" class="asr-ack" hidden></span>'
    '<button type="button" class="asr-help-btn" data-asr-help="df-asr-help" aria-expanded="false">口令表 ▾</button>'
    '</div>'
    '<div id="df-asr-help" class="asr-help-panel" hidden>'
    '<div><b>切步</b>：下一步 · 上一步 · 完成了 · 跳过这步</div>'
    '<div><b>切菜</b>：下一道菜 · 上一道菜 · 下一阶段 · 切到菜名</div>'
    '<div><b>计时</b>：开始计时 · 暂停计时 · 继续计时 · 加一分钟 · 关闭计时</div>'
    '<div><b>播报</b>：重播 · 别念了 · 看进度 · 看配料 · 关闭语音</div>'
    '</div></div>'
    '<div id="df-phase-rail" class="df-phase-rail"></div>'
    '<div id="df-timer-bar" class="focus-timer-bar" aria-live="polite" hidden></div>'
    '<div class="focus-body" id="df-body">'
    '<div id="df-dish-banner" class="df-dish-banner"></div>'
    '<h3 id="df-step-title"></h3>'
    '<p id="df-step-text" class="focus-step-text"></p>'
    '<details class="focus-ing-drawer"><summary>展开当前菜配料速查</summary><ul id="df-ing-list" class="focus-ing-list"></ul></details>'
    '<div id="df-finish-panel" class="df-finish-panel" hidden>'
    '<h4>整桌菜品已全部出锅！</h4>'
    '<p>趁热上桌吧，顺手记录今晚的火候手记：</p>'
    '<div class="df-finish-acts">'
    '<button type="button" id="df-stamp-all" class="btn-vermilion">整桌一键盖「特级封神」印章</button>'
    '<button type="button" id="df-finish-close" class="btn-outline">先去吃，稍后再记</button>'
    '</div></div>'
    '<p class="focus-swipe-hint">湿手免按：全程单页不断麦，喊口令或左右轻滑即可跨菜操控</p>'
    '</div>'
    '<div class="focus-foot df-foot">'
    '<button type="button" id="df-prev" class="btn-outline">← 上一步</button>'
    '<button type="button" id="df-next-dish" class="btn-gold">下一道菜 ⏭</button>'
    '<button type="button" id="df-done" class="btn-outline">完成这一步</button>'
    '<button type="button" id="df-next" class="btn-vermilion">下一步 →</button>'
    '</div></dialog>'
)

FAVICON = (
    'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2040%22%3E'
    '%3Ccircle%20cx%3D%2220%22%20cy%3D%2220%22%20r%3D%2218%22%20fill%3D%22%23144D34%22%20stroke%3D%22%23EAC26E%22%20stroke-width%3D%222%22%2F%3E'
    '%3Ccircle%20cx%3D%2220%22%20cy%3D%2220%22%20r%3D%2212.5%22%20fill%3D%22%23F4D788%22%20stroke%3D%22%239E6E1C%22%20stroke-width%3D%221%22%2F%3E'
    '%3Ctext%20x%3D%2220%22%20y%3D%2225%22%20text-anchor%3D%22middle%22%20font-family%3D%22sans-serif%22%20font-weight%3D%22700%22%20font-size%3D%2214%22%20fill%3D%22%23B42823%22%3E%E7%89%B9%3C%2Ftext%3E%3C%2Fsvg%3E'
)


def render_custom_dd(dd_id, title, ico_html, default_label, options):
    opts_html = []
    for idx, (val, lbl) in enumerate(options):
        on_cls = ' is-on' if idx == 0 else ''
        sel = 'true' if idx == 0 else 'false'
        opts_html.append(
            '<button type="button" class="c-dd-opt%s" role="option" aria-selected="%s" data-val="%s">'
            '<span>%s</span><i class="c-dd-chk" aria-hidden="true">✓</i></button>' % (on_cls, sel, esc(val), esc(lbl))
        )
    return (
        '<div class="c-dd" data-dd="%s">'
        '<button type="button" class="c-dd-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="%s">'
        '%s<span class="c-dd-lbl">%s</span>%s</button>'
        '<div class="c-dd-pop" role="listbox" aria-label="%s" hidden>'
        '<div class="c-dd-sheet-hd"><span class="c-dd-handle" aria-hidden="true"></span>'
        '<strong>%s</strong><button type="button" class="c-dd-close">完成</button></div>'
        '<div class="c-dd-list">%s</div></div></div>'
    ) % (esc(dd_id), esc(title), ico_html, esc(default_label), CHEVRON_ICO, esc(title), esc(title), ''.join(opts_html))


def render_page(title, desc, nav_html, body_html, catalog_json, audio_json, site_cfg_json, updated, cfg, extra_dialogs=''):
    splash_html = render_splash_html(cfg)
    head_js = make_theme_head_js(bool(cfg.get('enableSplashOnFirstVisit', True)))
    foot_note = esc(cfg.get('footerNote') or cfg.get('brandTitle') or '中华家常菜谱')
    return (
        '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#F5F1E8">\n'
        '<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0E0D0C">\n'
        '<title>%s</title>\n<meta name="description" content="%s">\n'
        '<link rel="icon" href="%s">\n%s\n'
        '<link rel="stylesheet" href="assets/style.css">\n</head>\n<body>\n'
        '%s\n%s\n%s\n%s\n%s\n%s\n%s\n<div id="dd-backdrop" class="dd-backdrop" hidden></div>\n'
        '<footer class="pub-foot"><div class="wrap"><div class="foot-row">'
        '<span><b>%s</b> · 主厨印 <b>%s</b></span>'
        '<span class="mono">更新 %s</span></div></div></footer>\n'
        '<script>window.__SITE_CONFIG__ = %s; window.__RECIPE_CATALOG__ = %s; window.__AUDIO_MANIFEST__ = %s;</script>\n'
        '<script src="assets/app.js" defer></script>\n</body></html>\n'
    ) % (
        title, desc, FAVICON, head_js,
        splash_html, render_header(nav_html, cfg), body_html,
        BASKET_DIALOG_HTML, STAMP_DIALOG_HTML, SHARE_CARD_DIALOG_HTML, extra_dialogs,
        foot_note, esc(cfg.get('chefSeal') or 'AI了喵'), updated,
        site_cfg_json, catalog_json, audio_json,
    )


def render_rhythm_bar(rhythm, total_mins, watch_mins):
    segs, legs = [], []
    for seg in rhythm:
        lbl, m, k = esc(seg['label']), max(1, int(seg['mins'])), seg['kind']
        segs.append('<span class="dr-seg %s" style="flex:%d">%s</span>' % (k, m, lbl))
        dc = 'var(--vermilion)' if k == 'watch' else ('var(--jade)' if k == 'wait' else 'var(--line2)')
        legs.append('<span><i style="background:%s"></i>%s %dm</span>' % (dc, lbl, m))
    return (
        '<details class="detail-rhythm-fold">'
        '<summary class="dr-sum"><span>火候节奏 · 总计约 %dm（守锅 %dm）</span><span class="dr-exp">展开时间轴 ▾</span></summary>'
        '<div class="dr-fold-body"><div class="dr-bar">%s</div><div class="dr-legend">%s</div></div>'
        '</details>'
    ) % (total_mins, watch_mins, ''.join(segs), ''.join(legs))


def render_plate_card(d, cat_name, order_idx):
    slug = d['slug']
    mins = parse_active_minutes(d['time'])
    plaque_txt, plaque_cls = get_plaque(d, cat_name)
    kw = re.sub(r'[\s"\'<>]+', ' ', (d['name'] + ' ' + cat_name[d['cat']] + ' ' + plaque_txt + ' ' + d['diff'] + ' ' + d['time'] + ' ' + d['intro'] + ' ' + ' '.join(all_ing_names(d))).lower()).strip()
    tips_li = ''.join('<li>%s</li>' % fmt(t) for t in d['tips'][:3])
    short_tip = d['intro'].split('。')[0]

    # 注意：保持 class 在 data-slug 前，且 <div class="kicker">...</div>\n<h3>...</h3> 紧邻，兼容搜索索引正则
    return (
        '<article class="card" data-slug="%s" data-no="%s" data-order="%d" data-cat="%s" data-stove="%s" data-mins="%d" data-diff="%s" data-kw="%s">'
        '<div class="card-flipper">'
        '<div class="card-face card-front">'
        '<a class="card-link" href="%s.html">'
        '<div class="plate-media"><img src="assets/img/%s.jpg" alt="%s" loading="lazy">'
        '<span class="plaque-tag %s">%s</span>%s'
        '<button type="button" class="quick-basket" data-basket-slug="%s" aria-pressed="false">+ 篮</button></div>'
        '<div class="plate-body">'
        '<div class="kicker">%s</div>\n<h3>%s</h3><span class="pb-time">%dm</span>'
        '<p class="pb-tip">%s</p></div></a>'
        '<div class="pb-meta"><span class="pb-acts">'
        '<button type="button" class="voice-pill" data-play-voice="%s:intro" data-voice-fallback="%s">%s听一句</button>'
        '<button type="button" class="flip-link" data-flip-card="1">避坑 ↻</button>'
        '</span></div></div>'
        '<div class="card-face card-back hui-corners">'
        '<div class="cb-hd"><b>%s</b><span class="stamp">%s</span></div>'
        '<ul class="cb-list">%s</ul>'
        '<div class="cb-note" data-back-note="%s"></div>'
        '<div class="cb-foot"><button type="button" class="link-btn" style="padding:2px 6px;font-size:11.5px" data-open-stamp="%s">盖章</button>'
        '<button type="button" class="flip-link" data-flip-card="1">翻回 ↻</button></div>'
        '</div></div></article>'
    ) % (
        esc(slug), esc(d.get('no', 'NO.%02d' % (order_idx + 1))), order_idx, esc(d['cat']), esc(d.get('stove', 'wok')), mins, esc(d['diff']), esc(kw),
        esc(slug), esc(d.get('card_img') or d['img']), esc(d['name']),
        plaque_cls, esc(plaque_txt), MINI_MASTER_SVG % esc(slug), esc(slug),
        esc(cat_name[d['cat']]), esc(d['name']), mins, esc(short_tip),
        esc(slug), esc(d['name'] + '。' + short_tip), PLAY_ICO,
        esc(d['name']), esc(plaque_txt), tips_li, esc(slug), esc(slug),
    )


def main():
    cfg = load_site_config()
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=os.path.join(HERE, 'dist'))
    ap.add_argument('--img-src', default='')
    ap.add_argument('--allow-thin', action='store_true')
    ap.add_argument('--strict', action='store_true')
    args = ap.parse_args()

    img_src_dir = args.img_src or cfg.get('imgSrc') or 'raw-img'
    if not os.path.isabs(img_src_dir):
        img_src_dir = os.path.join(HERE, img_src_dir)

    bundle = json.loads(io.open(DATA_JSON, 'r', encoding='utf-8-sig').read())
    cats, cat_name = bundle['cats'], dict(bundle['cats'])
    img_map, recipes = bundle.get('imgMap') or {}, bundle['recipes']

    out = os.path.abspath(args.out)
    if os.path.exists(out):
        marker = os.path.join(out, '.recipe-book-dist')
        base = os.path.basename(out)
        if not (os.path.exists(marker) or base in ('dist', 'recipe-book') or base.startswith('recipe-book')):
            raise SystemExit('拒绝清空非构建输出目录：' + out)
        shutil.rmtree(out)
    os.makedirs(os.path.join(out, 'assets', 'img'), exist_ok=True)
    io.open(os.path.join(out, '.recipe-book-dist'), 'w', encoding='utf-8', newline='\n').write('recipe-book dist v8\n')

    thin = []
    for d in recipes:
        if d.get('legacy') and not args.strict:
            continue
        iss = depth_issues(d)
        if iss:
            thin.append((d['name'], iss))
    if thin and not args.allow_thin:
        for nm, iss in thin:
            print('内容偏薄:', nm, iss)
        sys.exit(1)

    # 图片压缩复制；缺失时自动生成 4:3 中式菜牌占位图，杜绝破图
    chef_seal = str(cfg.get('chefSeal') or 'AI了喵').strip() or 'AI了喵'
    total, written, placeholders = 0, 0, 0
    for d in recipes:
        pl_txt, _ = get_plaque(d, cat_name)
        keys = [(d['img'], d['name'], pl_txt)]
        if d.get('card_img') and d['card_img'] != d['img']:
            keys.append((d['card_img'], d['name'], pl_txt))
        if d.get('img2') and d['img2'] not in (d['img'], d.get('card_img')):
            keys.append((d['img2'], d['name'] + ' · 细节', pl_txt))
        for key, label, pt in keys:
            dst = os.path.join(out, 'assets', 'img', key + '.jpg')
            if os.path.isfile(dst):
                continue
            fn = img_map.get(key) or (key + '.jpg')
            src = os.path.join(img_src_dir, fn)
            if os.path.isfile(src):
                total += shrink(src, dst)
                written += 1
            else:
                total += make_placeholder_img(dst, label, pt, chef_seal)
                placeholders += 1

    # 音频 MP3 复制 + 精简清单注入
    audio_map_out = {}
    audio_bytes, audio_cnt = 0, 0
    if os.path.isdir(AUDIO_SRC):
        dst_audio = os.path.join(out, 'assets', 'audio')
        os.makedirs(dst_audio, exist_ok=True)
        for root_dir, _, files in os.walk(AUDIO_SRC):
            for fn in files:
                if not fn.lower().endswith('.mp3'):
                    continue
                sp = os.path.join(root_dir, fn)
                rel = os.path.relpath(sp, AUDIO_SRC)
                dp = os.path.join(dst_audio, rel)
                os.makedirs(os.path.dirname(dp), exist_ok=True)
                shutil.copyfile(sp, dp)
                audio_bytes += os.path.getsize(dp)
                audio_cnt += 1
        if os.path.isfile(AUDIO_MANIFEST):
            try:
                raw_m = json.loads(io.open(AUDIO_MANIFEST, 'r', encoding='utf-8-sig').read())
                for k, v in (raw_m.get('items') or {}).items():
                    if os.path.isfile(os.path.join(out, v['path'])):
                        audio_map_out[k] = {'path': v['path'], 'durSec': v.get('durSec', 0)}
            except Exception:
                pass
    print('图片 %d 张（占位 %d 张，共 %.2f MB） | 语音 %d 条 (%.2f MB)' % (written, placeholders, total / 1048576, audio_cnt, audio_bytes / 1048576))

    shutil.copyfile(STYLE_CSS, os.path.join(out, 'assets', 'style.css'))
    shutil.copyfile(APP_JS, os.path.join(out, 'assets', 'app.js'))

    updated = datetime.date.today().isoformat()
    catalog = []
    for d in recipes:
        pl_txt, pl_cls = get_plaque(d, cat_name)
        fp = infer_flavor_profile(d)
        item = {
            'slug': d['slug'],
            'no': d.get('no', 'NO.01'),
            'name': d['name'],
            'cat': d['cat'],
            'catName': cat_name[d['cat']],
            'plaque': pl_txt,
            'plaqueCls': pl_cls,
            'flavorTag': d.get('flavorTag', pl_txt),
            'flavorProfile': fp,
            'diff': d['diff'],
            'shortTip': d['intro'].split('。')[0],
            'intro': d['intro'],
            'serve': d['serve'],
            'mins': parse_active_minutes(d['time']),
            'watchMins': d.get('watchMins', 10),
            'stove': d.get('stove', 'wok'),
            'role': d.get('role', 'veg'),
            'fridgeTags': d.get('fridgeTags') or [],
            'imgPath': 'assets/img/%s.jpg' % (d.get('card_img') or d['img']),
            'heroImgPath': 'assets/img/%s.jpg' % d['img'],
            'mainIng': d.get('mainIng'),
            'ings': all_ing_pairs(d),
            'tips': d.get('tips') or [],
            'steps': [],
        }
        bowls_src = d.get('bowls') or []
        total_st = len(d['steps'])
        for idx, (st_t, st_tx) in enumerate(d['steps'], start=1):
            st_obj = {
                'idx': idx,
                'title': st_t,
                'html': fmt_step(st_tx, idx),
                'plain': st_tx,
                'voiceKey': '%s:s%02d' % (d['slug'], idx),
                'phase': classify_step_phase(d['slug'], d.get('stove', 'wok'), idx, total_st, st_t, st_tx, is_bowl_anth=bool(bowls_src)),
            }
            if d['slug'] == 'liuyang-zhengcai-heji' and idx - 1 < len(bowls_src):
                st_obj['bowlId'] = bowls_src[idx - 1]['id']
                st_obj['bowlGroup'] = bowls_src[idx - 1].get('group', 'veg')
            item['steps'].append(st_obj)
        if d.get('bowls'):
            item['bowls'] = d['bowls']
        catalog.append(item)

    site_cfg_public = {
        'brandTitle': cfg.get('brandTitle') or '中华家常菜谱',
        'brandSub': cfg.get('brandSub') or '私房食单 · 传承家味',
        'chefSeal': chef_seal,
        'splashSubtitle': cfg.get('splashSubtitle') or '特级料理 · 开火',
        'splashDurationMs': int(cfg.get('splashDurationMs') or 2200),
        'enableSplashOnFirstVisit': bool(cfg.get('enableSplashOnFirstVisit', True)),
    }
    site_cfg_json = json.dumps(site_cfg_public, ensure_ascii=False).replace('</', '<\\/')
    catalog_json = json.dumps(catalog, ensure_ascii=False).replace('</', '<\\/')
    audio_json = json.dumps(audio_map_out, ensure_ascii=False).replace('</', '<\\/')

    brand_title = esc(site_cfg_public['brandTitle'])
    detail_nav = (
        '<nav class="pub-nav" aria-label="主导航">'
        '<a class="pub-link" href="index.html">← 食谱总览</a>'
        '<a class="pub-link" href="index.html#order">点菜</a>'
        '<a class="pub-link" href="index.html#plan">买菜排期<span class="nav-cnt nav-plan-cnt" hidden></span></a>'
        '<a class="pub-link" href="index.html#journal">下厨手记</a>'
        '<a class="pub-link" href="index.html#fridge">冰箱找菜</a></nav>'
    )
    for d in recipes:
        slug = d['slug']
        mins = parse_active_minutes(d['time'])
        is_anth = bool(d.get('bowls')) and len(d.get('bowls') or []) >= 6
        plaque_txt, _ = get_plaque(d, cat_name)
        fp_scores = infer_flavor_profile(d)
        flavor_radar_html = (
            '<div class="flavor-radar-box">'
            '<div class="fr-meta"><b>风味五维</b>'
            '<span>鲜 %d · 咸 %d · 甜 %d</span>'
            '<span>辣 %d · 锅气 %d</span></div>'
            '%s</div>'
        ) % (fp_scores[0], fp_scores[1], fp_scores[2], fp_scores[3], fp_scores[4], render_flavor_radar_svg(fp_scores))

        bowl_planner_html = ''
        if is_anth and d.get('bowls'):
            meat_chips, veg_chips = [], []
            for b in d['bowls']:
                chip = '<label class="bp-chip"><span class="bl"><input type="checkbox" data-bowl-id="%s">%s</span><em>%dm</em></label>' % (esc(b['id']), esc(b['name']), b['mins'])
                (meat_chips if b['group'] == 'meat' else veg_chips).append(chip)
            bowl_planner_html = (
                '<section class="bowl-planner hui-corners" aria-label="一锅拼碗选菜台">'
                '<div class="bp-hd"><h2>一锅拼碗选菜台</h2>'
                '<button type="button" id="bp-show-all" class="btn-outline" aria-pressed="false" style="min-height:32px;font-size:12px">查看全部 %d 碗</button></div>'
                '<div class="bp-groups">'
                '<div class="bp-col"><h3>荤菜与腊味（先放锅底）</h3><div class="bp-grid">%s</div></div>'
                '<div class="bp-col"><h3>素菜与蛋碗（后放快蒸）</h3><div class="bp-grid">%s</div></div></div>'
                '<div class="bp-summary"><span class="js-bowl-tip">勾选小碗后自动计算先荤后素顺序。</span>'
                '<button type="button" class="btn-vermilion js-bowl-btn" data-basket-slug="%s" data-force-add="1" data-keep-label="1" style="min-height:34px">仅加选中碗 →</button></div></section>'
            ) % (len(d['bowls']), ''.join(meat_chips), ''.join(veg_chips), esc(slug))

        scale_ctrl = (
            '<div class="scale-box"><div class="scale-row">'
            '<div class="seg" role="group" aria-label="份量倍率">'
            '<button type="button" data-scale="0.5">0.5×</button>'
            '<button type="button" data-scale="1" class="on">1×</button>'
            '<button type="button" data-scale="1.5">1.5×</button>'
            '<button type="button" data-scale="2">2×</button></div>'
            '<div class="prep-stat"><svg class="prep-ring" viewBox="0 0 20 20" aria-hidden="true">'
            '<circle class="pr-bg" cx="10" cy="10" r="8"/>'
            '<circle id="prep-ring-fg" class="pr-fg" cx="10" cy="10" r="8" stroke-dasharray="50.26" stroke-dashoffset="50.26"/></svg>'
            '<span id="prep-stat">已备 0/0</span>'
            '<button type="button" id="reset-checks" class="link-btn" hidden>重置</button></div></div>'
        )
        if d.get('mainIng'):
            mi = d['mainIng']
            scale_ctrl += (
                '<div class="main-scale"><label for="main-ing-input">按手里%s反推调料</label>'
                '<div class="stepper"><button type="button" id="main-ing-minus">−</button>'
                '<input id="main-ing-input" type="number" step="%s" min="%s" max="%s" value="%s">'
                '<button type="button" id="main-ing-plus">+</button>'
                '<span class="mono" style="font-size:12px;color:var(--dim)">%s</span></div></div>'
            ) % (esc(mi['label']), mi['step'], mi['min'], mi['max'], mi['base'], esc(mi['unit']))
        scale_ctrl += '</div>'

        if is_anth:
            ing_block = '<div class="ingrp"><h3>已选小碗备料 + 通用底味</h3><ul class="ing" id="bowl-selected-ings"></ul></div>'
        elif d.get('ing_groups'):
            ing_block = '\n'.join('<div class="ingrp"><h3>%s</h3><ul class="ing">%s</ul></div>' % (esc(gn), '\n'.join(render_ing_li(n, a) for n, a in items)) for gn, items in d['ing_groups'])
        else:
            ing_block = '<ul class="ing">%s</ul>' % '\n'.join(render_ing_li(n, a) for n, a in d['ing'])

        step_items = []
        bowls_list = d.get('bowls') or []
        for idx, (t, tx) in enumerate(d['steps']):
            b_attr = (' data-step-bowl="%s"' % esc(bowls_list[idx]['id'])) if (is_anth and idx < len(bowls_list)) else ''
            vkey = '%s:s%02d' % (slug, idx + 1)
            step_items.append(
                '<li%s data-voice-key="%s"><div class="step-head"><div class="st">%s</div>'
                '<div class="step-acts"><button type="button" class="voice-pill" data-play-voice="%s" data-voice-fallback="%s">%s听</button>'
                '<button type="button" class="step-toggle">标为完成</button></div></div>'
                '<p>%s</p></li>' % (b_attr, esc(vkey), fmt(t), esc(vkey), esc(t + '。' + tx), PLAY_ICO, fmt_step(tx, idx + 1))
            )

        img2_html = ''
        if d.get('img2'):
            img2_html = '<figure class="detail"><img src="assets/img/%s.jpg" alt="%s" loading="lazy"><figcaption>%s</figcaption></figure>' % (esc(d['img2']), esc(d['name']), esc(d.get('img2_cap', '')))

        voice_bar_html = (
            '<div class="voice-bar">'
            '<button type="button" class="vb-play js-vb-play" data-play-voice="%s:intro" data-voice-fallback="%s" aria-label="播放菜品语音导览">%s</button>'
            '<div class="vb-mid"><div class="vb-label"><strong>%s · 语音导览</strong><span id="vb-cur-time">点击播放</span></div>'
            '<div class="vb-track" id="vb-track"><i id="vb-prog-fill"></i></div></div></div>'
        ) % (esc(slug), esc(d['name'] + '。' + d['intro']), PLAY_ICO, esc(d['name']))

        detail_body = (
            '<main data-dish-slug="%s" class="wrap dhero-wrap">'
            '<section class="dhero"><div class="ph"><img src="assets/img/%s.jpg" alt="%s">'
            '<div class="dish-aura-fx" id="dish-aura-fx" aria-hidden="true">'
            '<div class="da-rays"></div><div class="da-ring"></div>'
            '<span class="da-p p1"></span><span class="da-p p2"></span><span class="da-p p3"></span>'
            '<span class="da-p p4"></span><span class="da-p p5"></span><span class="da-p p6"></span></div>'
            '<span class="plaque-tag">%s</span>%s'
            '<button type="button" id="dish-glow-btn" class="dish-glow-btn" title="掀盖发光彩蛋">✦ 开动发光</button></div>'
            '<div class="info"><div class="crumb-row"><span class="crumb">%s · %s</span><span class="stamp">%s</span></div>'
            '<h1>%s</h1><p class="lede">%s</p>'
            '<div id="last-memo-banner" class="last-memo-banner" data-slug="%s" hidden></div>'
            '<dl class="meta-grid"><div><dt>耗时</dt><dd>%s</dd></div><div><dt>难度</dt><dd>%s</dd></div>'
            '<div><dt>份量</dt><dd id="serve-val" data-orig="%s">%s</dd></div><div><dt>热量</dt><dd>%s</dd></div></dl>'
            '%s'
            '<div class="dish-actions">'
            '<button type="button" id="open-focus" class="btn-vermilion">进入专注烹饪</button>'
            '<button type="button" class="btn-outline" data-basket-slug="%s" aria-pressed="false">+ 买菜篮</button>'
            '<button type="button" class="btn-outline" data-open-stamp="%s">盖章记一笔</button>'
            '</div></div></section>%s%s%s'
            '<div class="dish-grid">'
            '<section class="panel ing-panel"><div class="panel-head"><h2><i>配料</i>按这个准备</h2></div>%s%s'
            '<details class="unit-help"><summary>? 厨房单位换算参考</summary><p>没有厨房秤时，一平汤匙约 15 ml、一茶匙约 5 ml、一勺盐约 6 g。</p></details></section>'
            '<section class="panel"><div class="panel-head"><h2><i>做法</i>%s</h2>'
            '<div class="panel-head-acts"><button type="button" id="bigtext-toggle" class="focus-chip-btn js-bigtext-toggle" aria-pressed="false">大字</button>'
            '<span class="steps-hint">点时长计时</span></div></div>'
            '<ol class="steps">%s</ol>%s</section></div>'
            '<section class="panel tips-panel hui-corners"><div class="panel-head"><h2><i>红笔避坑</i>容易翻车的点</h2></div>'
            '<ul class="tips">%s</ul><div class="tips-foot-row"><p class="note" style="margin:0">来源：%s　｜　%s</p>'
            '<div class="tips-foot-btns"><button type="button" id="open-share-card" class="link-btn">生成分享长图</button>'
            '<button type="button" id="print-recipe" class="link-btn">打印本页菜谱</button></div></div></section>'
            '<dialog id="focus-dialog" class="focus-modal" aria-labelledby="focus-step-title">'
            '<div class="focus-bar"><span id="focus-progress" class="focus-progress">第 1 / 1 步</span>'
            '<div class="focus-tools">'
            '<button type="button" id="focus-bigtext-toggle" class="focus-chip-btn js-bigtext-toggle" aria-pressed="false">大字</button>'
            '<button type="button" id="asr-toggle" class="focus-chip-btn">语音控制：关</button>'
            '<button type="button" id="voice-toggle" class="focus-chip-btn is-on">语音播报：开</button>'
            '<button type="button" id="wake-toggle" class="focus-chip-btn">屏幕常亮：关</button>'
            '<button type="button" id="close-focus" class="btn-outline" style="min-height:34px;padding:0 12px">退出</button></div></div>'
            '<div id="asr-bar" class="asr-bar" hidden>'
            '<div class="asr-main">'
            '<span class="asr-dot" aria-hidden="true"></span>'
            '<span id="asr-status" class="asr-status">正在聆听口令…</span>'
            '<span id="asr-ack" class="asr-ack" hidden></span>'
            '<button type="button" class="asr-help-btn" data-asr-help="asr-help" aria-expanded="false">口令表 ▾</button>'
            '</div>'
            '<div id="asr-help" class="asr-help-panel" hidden>'
            '<div><b>切步</b>：下一步 · 上一步 · 完成了 · 下一道菜</div>'
            '<div><b>计时</b>：开始计时 · 暂停计时 · 继续计时 · 加一分钟 · 关闭计时</div>'
            '<div><b>播报</b>：重播 · 别念了 · 看进度 · 看配料 · 关闭语音</div>'
            '</div></div>'
            '<div id="focus-queue-bar" class="focus-queue-bar" hidden></div>'
            '<div id="focus-timer-bar" class="focus-timer-bar" aria-live="polite" hidden></div>'
            '<div class="focus-body"><h3 id="focus-step-title"></h3><p id="focus-step-text" class="focus-step-text"></p>'
            '<details class="focus-ing-drawer"><summary>展开配料速查</summary><ul id="focus-ing-list" class="focus-ing-list"></ul></details>'
            '<p class="focus-swipe-hint">湿手免按：左右轻滑屏幕也可切换上 / 下一步</p></div>'
            '<div id="focus-handoff-bar" class="focus-handoff-bar" hidden></div>'
            '<div class="focus-foot"><button type="button" id="focus-prev" class="btn-outline">← 上一步</button>'
            '<button type="button" id="focus-done" class="btn-outline">完成这一步</button>'
            '<button type="button" id="focus-next" class="btn-vermilion">下一步 →</button></div></dialog>'
            '<div id="timer-dock" class="timer-dock" aria-live="polite" hidden></div></main>'
        ) % (
            esc(slug), esc(d['img']), esc(d['name']), esc(plaque_txt), MINI_MASTER_SVG % esc(slug),
            esc(d.get('no', 'NO.01')), esc(cat_name[d['cat']]), esc(d.get('flavorTag', plaque_txt)),
            esc(d['name']), fmt(d['intro']), esc(slug),
            esc(d['time']), esc(d['diff']), esc(d['serve']), esc(d['serve']), esc(d['kcal']),
            flavor_radar_html,
            esc(slug), esc(slug),
            voice_bar_html, render_rhythm_bar(d.get('rhythm') or [], mins, d.get('watchMins', 10)), bowl_planner_html,
            scale_ctrl, ing_block,
            '已选小碗步骤' if is_anth else ('%d 步，跟着走' % len(d['steps'])),
            '\n'.join(step_items), img2_html,
            ''.join('<li>%s</li>' % fmt(t) for t in d['tips']), esc(d['source']), esc(d.get('img_note', '图片为示意图。')),
        )
        io.open(os.path.join(out, slug + '.html'), 'w', encoding='utf-8', newline='\n').write(
            render_page('%s · %s' % (esc(d['name']), brand_title), esc(d['intro']), detail_nav, detail_body, catalog_json, audio_json, site_cfg_json, updated, cfg)
        )

    # ── 生成首页 index.html（按 featuredOrder 招牌硬菜优先） ──
    rmap = {d['slug']: d for d in recipes}
    anth = next((d for d in recipes if bool(d.get('bowls')) and len(d.get('bowls') or []) >= 6), None)
    featured = [s for s in (cfg.get('featuredOrder') or []) if s in rmap and (not anth or s != anth['slug'])]
    grid_dishes = [rmap[s] for s in featured] + [
        d for d in recipes if d['slug'] not in featured and (not anth or d['slug'] != anth['slug'])
    ]

    cards_html = '\n'.join(render_plate_card(d, cat_name, i) for i, d in enumerate(grid_dishes))
    list_rows_html = []
    for d in grid_dishes + ([anth] if anth else []):
        mins = parse_active_minutes(d['time'])
        pl_txt = get_plaque(d, cat_name)[0]
        list_rows_html.append(
            '<tr data-slug="%s"><td class="mono" style="color:var(--dim)">%s</td>'
            '<td><a href="%s.html"><strong>%s</strong></a></td>'
            '<td>%s</td><td>%s</td>'
            '<td class="mono" style="color:var(--vermilion);font-weight:700">%dm</td>'
            '<td>%s</td><td><button type="button" class="voice-pill" data-play-voice="%s:intro" data-voice-fallback="%s">%s听</button></td></tr>'
            % (esc(d['slug']), esc(d.get('no', 'NO.01')), esc(d['slug']), esc(d['name']), esc(pl_txt), esc(STOVE_SHORT.get(d.get('stove', 'wok'), '铁炒锅')), mins, esc(d['serve']), esc(d['slug']), esc(d['name']), PLAY_ICO)
        )

    anth_html = ''
    if anth:
        am = parse_active_minutes(anth['time'])
        akw = re.sub(r'[\s"\'<>]+', ' ', (anth['name'] + ' ' + cat_name[anth['cat']] + ' ' + anth['intro'] + ' ' + ' '.join(all_ing_names(anth))).lower()).strip()
        anth_html = (
            '<article class="card anth-strip-card" data-slug="%s" id="anth-strip-card" data-cat="%s" data-stove="steam" data-mins="%d" data-diff="%s" data-kw="%s">'
            '<div class="anthology-strip">'
            '<a class="anth-img" href="%s.html"><img src="assets/img/%s.jpg" alt="%s" loading="lazy"><span class="plaque-tag">合集</span></a>'
            '<div class="anth-mid"><div class="kicker">%s</div>\n<h3>%s</h3><span class="anth-badge">竹笼一锅出 · %d 道小碗任选</span>'
            '<p class="anth-sub">姜蒜辣椒豆豉打底，先荤后素同锅出，不重样。</p></div>'
            '<div class="anth-actions"><a class="btn-vermilion" href="%s.html" style="min-height:38px;font-size:13px">去拼碗选菜 →</a></div>'
            '</div></article>'
        ) % (
            esc(anth['slug']), esc(anth['cat']), am, esc(anth['diff']), esc(akw),
            esc(anth['slug']), esc(anth.get('card_img') or anth['img']), esc(anth['name']),
            esc(cat_name[anth['cat']]), esc(anth['name']), len(anth.get('bowls') or []), esc(anth['slug']),
        )

    cat_dd_opts = [('all', '全部分类 (%d)' % len(recipes))]
    for k, n in cats:
        c = sum(1 for d in recipes if d['cat'] == k)
        if c:
            cat_dd_opts.append((k, '%s (%d)' % (n, c)))

    dd_cat_html = render_custom_dd('cat', '选择菜品分类', ICO_CAT, '全部分类 (%d)' % len(recipes), cat_dd_opts)
    dd_stove_html = render_custom_dd('stove', '选择厨具火候', ICO_STOVE, '全部厨具', [
        ('all', '全部厨具'), ('wok', '猛火铁锅'), ('stew', '慢炖 / 高压锅'), ('steam', '竹笼清蒸'), ('nofire', '免火食盒'),
    ])
    dd_time_html = render_custom_dd('time', '耗时筛选与排序', ICO_TIME, '默认序 · 全耗时', [
        ('all', '默认序 · 全耗时'), ('fast', '≤15分 快手'), ('mid', '16–45分 家常'),
        ('long', '>45分 慢炖'), ('asc', '耗时从短到长'), ('desc', '耗时从长到短'),
    ])

    fridge_pool = []
    for d in recipes:
        for t in (d.get('fridgeTags') or []):
            if t and t not in fridge_pool:
                fridge_pool.append(t)
    fridge_pool = fridge_pool[:12] or ['鸡蛋', '番茄', '五花肉', '包菜', '鸡肉', '土豆']
    fridge_btns_html = ''.join('<button type="button" class="ft-btn" data-ing="%s">%s</button>' % (esc(t), esc(t)) for t in fridge_pool)

    home_nav = (
        '<nav class="pub-nav has-indicator" id="main-nav" aria-label="主导航">'
        '<span class="nav-indicator" id="nav-indicator" aria-hidden="true"></span>'
        '<button type="button" class="pub-link active" data-view-tab="recipes">食谱<span class="nav-cnt">%d</span></button>'
        '<button type="button" class="pub-link" data-view-tab="order">点菜<span class="nav-cnt nav-order-cnt" hidden></span></button>'
        '<button type="button" class="pub-link" data-view-tab="plan">买菜排期<span class="nav-cnt nav-plan-cnt" hidden></span></button>'
        '<button type="button" class="pub-link" data-view-tab="journal">下厨手记</button>'
        '<button type="button" class="pub-link" data-view-tab="fridge">冰箱找菜</button></nav>'
    ) % len(recipes)

    home_body = (
        '<main class="wrap page-body">'
        '<section data-view-panel="recipes">'
        '<div class="control-strip">'
        '<div class="ctrl-left">'
        '<div class="search-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
        '<input id="q" type="search" placeholder="搜菜名、食材、味型…" autocomplete="off" aria-label="搜索菜谱">'
        '<button type="button" id="q-clear" class="search-clear" aria-label="清空搜索" hidden>×</button></div>'
        '%s%s%s</div>'
        '<div class="ctrl-right"><div class="view-seg" data-view-seg role="group" aria-label="切换展示形式">'
        '<button type="button" class="on" data-view-mode="grid"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>卡片墙</button>'
        '<button type="button" data-view-mode="list"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>名录表</button></div>'
        '<button type="button" id="open-cloche" class="lid-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16h16"/><path d="M6 16a6 6 0 0 1 12 0"/><circle cx="12" cy="8" r="1.5"/><path d="M2 19h20"/></svg>揭盖抽签</button></div></div>'
        '<div id="active-filters" class="active-filters" hidden></div>'
        '<div class="grid-meta"><h1>私房食单总览</h1><small id="hit-count">共 %d 道</small></div>'
        '<div id="card-grid" class="card-grid">%s</div>'
        '<div id="list-view" class="list-wrap" hidden><table class="menu-table"><thead><tr><th>编号</th><th>菜名</th><th>味型</th><th>厨具</th><th>耗时</th><th>份量</th><th>语音</th></tr></thead>'
        '<tbody id="list-body">%s</tbody></table></div>'
        '%s'
        '<div class="empty" id="empty" hidden><p>没有匹配的菜，换个关键词或筛选条件试试。</p><button type="button" id="empty-reset" class="btn-outline">清空筛选</button></div>'
        '</section>'
        '<section data-view-panel="order" hidden>'
        '<div class="order-banner hui-corners">'
        '<div class="ob-top"><div><h1>今晚点菜单</h1></div>'
        '<div class="ob-actions">'
        '<button type="button" id="share-order-link" class="btn-outline" style="min-height:36px">发给客人点菜</button>'
        '<button type="button" id="open-order-import" class="btn-gold" style="min-height:36px">导入客人点单</button>'
        '</div></div>'
        '<div id="guest-mode-banner" class="guest-banner" hidden>'
        '<span>当前为客人点菜视角（已隐藏备料与后台栏目）</span>'
        '<button type="button" id="exit-guest-mode" class="link-btn">切换大厨视角</button></div>'
        '<div class="ob-prefs">'
        '<div class="ob-pref-group"><span class="ob-lbl">用餐人数</span>'
        '<button type="button" class="order-pill" data-order-people="2">2 人</button>'
        '<button type="button" class="order-pill on" data-order-people="4">4 人</button>'
        '<button type="button" class="order-pill" data-order-people="6">6 人+</button></div>'
        '<div class="ob-pref-group"><span class="ob-lbl">忌口 / 口味</span>'
        '<button type="button" class="order-pill" data-order-pref="不要辣">不要辣</button>'
        '<button type="button" class="order-pill" data-order-pref="清淡少油">清淡少油</button>'
        '<button type="button" class="order-pill" data-order-pref="少糖">少糖</button>'
        '<button type="button" class="order-pill" data-order-pref="多留汤拌饭">多留汤拌饭</button></div>'
        '</div></div>'
        '<div id="order-menu-grid" class="order-sections"></div>'
        '<div id="order-tray" class="order-tray" hidden>'
        '<div class="ot-info"><strong id="ot-summary">已点 0 道</strong><span id="ot-meta">预计 —</span></div>'
        '<button type="button" id="open-order-slip" class="btn-gold" style="min-height:38px">查看已点 &amp; 提交</button></div>'
        '</section>'
        '<section data-view-panel="fridge" hidden>'
        '<div class="grid-meta"><h2>冰箱找菜 · 剩菜反查</h2><small>勾选冰箱现有食材，找出今晚直接能做的菜</small></div>'
        '<div class="fridge-page"><div class="fridge-tiles" id="fridge-tiles">%s</div>'
        '<div class="fridge-results" id="fridge-results"></div></div></section>'
        '<section data-view-panel="plan" hidden>'
        '<div class="grid-meta"><h2>买菜排期</h2><small>分区采购 · 常备调料跳过 · 多锅同时出锅</small></div>'
        '<div class="plan-grid"><div class="card-box"><h3><span>合并采购清单</span>'
        '<div style="display:flex;gap:8px"><button type="button" class="link-btn" data-basket-clear="1">清空</button>'
        '<button type="button" class="btn-vermilion" data-basket-copy="1" style="min-height:34px;font-size:12.5px">复制分区清单</button></div></h3>'
        '<div id="plan-basket-body"></div></div>'
        '<div class="card-box"><h3>今晚灶台接力排期</h3><div id="plan-relay-body"></div></div></div></section>'
        '<section data-view-panel="journal" hidden>'
        '<div class="grid-meta"><h2>下厨手记</h2><small>16 周烟火热力日历 · 盖「特级封神」点亮青龙金徽与段位晋升</small></div>'
        '<div id="chef-rank-card" class="chef-rank-card hui-corners"></div>'
        '<div class="card-box heat-card"><div class="heat-kpi-row">'
        '<div class="hkpi"><span>累计下厨</span><b id="jk-total">0</b></div>'
        '<div class="hkpi"><span>本月开火</span><b id="jk-month">0</b></div>'
        '<div class="hkpi"><span>最常做拿手菜</span><b id="jk-top" style="font-size:18px;padding-top:4px">—</b></div></div>'
        '<div class="heat-grid" id="heat-grid"></div>'
        '<div class="heat-legend"><span>少</span><i></i><i class="lv1"></i><i class="lv2"></i><i class="lv3"></i><span>多</span></div></div>'
        '<div class="journal-cols"><div class="card-box"><h3>拿手菜次数榜</h3><ul class="rank-list" id="rank-list"></ul></div>'
        '<div class="card-box"><h3>最近盖章与微调笔记</h3><ul class="log-list" id="log-list"></ul></div></div></section>'
        '<div id="timer-dock" class="timer-dock" aria-live="polite" hidden></div></main>'
    ) % (dd_cat_html, dd_stove_html, dd_time_html, len(recipes), cards_html, ''.join(list_rows_html), anth_html, fridge_btns_html)

    io.open(os.path.join(out, 'index.html'), 'w', encoding='utf-8', newline='\n').write(
        render_page(
            '%s · 私房食单' % brand_title,
            '4 列中式菜牌墙 + 青龙特级厨师徽章开屏 + 客人点菜单 + 揭盖抽签 + 料理发光分享卡。',
            home_nav, home_body, catalog_json, audio_json, site_cfg_json, updated, cfg,
            extra_dialogs=CLOCHE_DIALOG_HTML + ORDER_SLIP_DIALOG_HTML + ORDER_IMPORT_DIALOG_HTML + DINNER_FOCUS_DIALOG_HTML,
        )
    )
    print('站点生成完毕：%s（%d 道菜，主厨印：%s）' % (out, len(recipes), chef_seal))


if __name__ == '__main__':
    main()

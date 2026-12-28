# -*- coding: utf-8 -*-
"""gen_voice_template.py —— 跨平台可选 Fish Audio 增量配音脚本（AI了喵特级菜谱）

使用方式：
  1. 设置环境变量：FISH_API_KEY、FISH_REFERENCE_ID（可选 FISH_MODEL）。
  2. 确保本机已安装 ffmpeg 与 ffprobe（macOS: brew install ffmpeg；Windows: winget install Gyan.FFmpeg）。
  3. 先运行 `python3 gen_voice_template.py --dry-run` 预览任务量。
  4. 正式运行 `python3 gen_voice_template.py`（SHA-256 增量缓存，重复跑自动跳过已生成条目）。
  5. 若未配置 API Key，本脚本会安全提示并退出（退出码 0），网页端自动使用浏览器自带语音兜底。
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
RECIPES_JSON = ROOT / 'recipes.json'
AUDIO_DIR = ROOT / 'assets' / 'audio'
MANIFEST_PATH = AUDIO_DIR / 'audio-manifest.json'
FISH_API_URL = 'https://api.fish.audio/v1/tts'


def clean_for_tts(text: str) -> str:
    s = re.sub(r'\*\*(.+?)\*\*', r'\1', str(text or ''))
    for old, new in (('≈', '约'), ('°C', '摄氏度'), ('℃', '摄氏度'), ('→', '，'), ('–', '到'), ('~', '到')):
        s = s.replace(old, new)
    s = re.sub(r'(\d+(?:\.\d+)?)\s*kg\b', r'\1千克', s, flags=re.I)
    s = re.sub(r'(\d+(?:\.\d+)?)\s*ml\b', r'\1毫升', s, flags=re.I)
    s = re.sub(r'(\d+(?:\.\d+)?)\s*cm\b', r'\1厘米', s, flags=re.I)
    s = re.sub(r'(\d+(?:\.\d+)?)\s*g\b', r'\1克', s, flags=re.I)
    return re.sub(r'\s+', ' ', s).strip()


def probe_duration(mp3_path: Path) -> float:
    proc = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
         '-of', 'default=noprint_wrappers=1:nokey=1', str(mp3_path)],
        capture_output=True, text=True, timeout=20,
    )
    try:
        return round(float(proc.stdout.strip()), 2) if proc.returncode == 0 else 0.0
    except Exception:
        return 0.0


def synth_one(text: str, out_mp3: Path, api_key: str, ref_id: str, model: str) -> float:
    headers = {'Authorization': f'Bearer {api_key}', 'Content-Type': 'application/json'}
    if model:
        headers['model'] = model
    payload = json.dumps({
        'text': text,
        'reference_id': ref_id,
        'format': 'mp3',
        'latency': 'normal',
    }, ensure_ascii=False).encode('utf-8')

    raw_bytes = None
    for attempt in range(3):
        req = urllib.request.Request(FISH_API_URL, data=payload, headers=headers, method='POST')
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                data = resp.read()
            if len(data) <= 800:
                raise RuntimeError(f'Audio too small: {len(data)}B')
            raw_bytes = data
            break
        except urllib.error.HTTPError as exc:
            if exc.code in (401, 402, 403):
                raise RuntimeError(f'Auth/Quota HTTP {exc.code}') from exc
            time.sleep(1.5 * (attempt + 1))
    if raw_bytes is None:
        raise RuntimeError('TTS failed after 3 attempts')

    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as tf:
        tf.write(raw_bytes)
        tmp_raw = Path(tf.name)
    try:
        af = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,atempo=1.06'
        subprocess.run(
            ['ffmpeg', '-y', '-v', 'error', '-i', str(tmp_raw), '-af', af,
             '-ar', '24000', '-ac', '1', '-b:a', '48k', str(out_mp3)],
            check=True, timeout=45,
        )
    finally:
        tmp_raw.unlink(missing_ok=True)
    return probe_duration(out_mp3)


def build_jobs(bundle: dict) -> list:
    jobs = []
    for d in bundle['recipes']:
        slug = d['slug']
        jobs.append({'key': f'{slug}:intro', 'rel': f'{slug}/intro.mp3', 'text': clean_for_tts(f"{d['name']}，大约需要{d['time']}。{d['intro']}")})
        for idx, (st_title, st_body) in enumerate(d['steps'], start=1):
            jobs.append({'key': f'{slug}:s{idx:02d}', 'rel': f'{slug}/s{idx:02d}.mp3', 'text': clean_for_tts(f'第{idx}步，{st_title}。{st_body}')})
    for k, rel, txt in (
        ('_cue:prep_done', '_cues/prep_done.mp3', '备菜齐活啦，可以开火下锅喽！'),
        ('_cue:timer_done', '_cues/timer_done.mp3', '时间到啦，快看看锅里的火候！'),
        ('_cue:cloche_01', '_cues/cloche_01.mp3', '铛铛！开盖发光，今晚就吃这道啦！'),
        ('_cue:cloche_02', '_cues/cloche_02.mp3', '好香好香，就按这桌菜单开火吧！'),
        ('_cue:cloche_03', '_cues/cloche_03.mp3', '揭盖大吉，色香味俱全，开干开干！'),
        ('_cue:merged_prep', '_cues/merged_prep.mp3', '先一起把前置洗切备齐，后面开火就顺溜啦！'),
        ('_cue:asr_on', '_cues/asr_on.mp3', '语音控制开啦，直接喊口令就行！'),
        ('_cue:timer_started', '_cues/timer_started.mp3', '计时开始喽，放心忙下一项吧！'),
        ('_cue:no_timer', '_cues/no_timer.mp3', '这一步不用倒计时哦！'),
        ('_cue:paused', '_cues/paused.mp3', '好哒，先不念啦！'),
        ('_cue:all_done', '_cues/all_done.mp3', '整桌菜大功告成，趁热上桌吧！'),
        ('_cue:last_step', '_cues/last_step.mp3', '已经是最后一步啦！'),
        ('_cue:first_step', '_cues/first_step.mp3', '已经在第一步啦！'),
        ('_cue:status_ok', '_cues/status_ok.mp3', '一切都在掌控中，看屏幕上的进度条就行！'),
    ):
        jobs.append({'key': k, 'rel': rel, 'text': txt})
    return jobs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--recipes', default=str(RECIPES_JSON))
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()

    bundle = json.loads(Path(args.recipes).read_text(encoding='utf-8'))
    jobs = build_jobs(bundle)
    if args.dry_run:
        print(f'DRY-RUN: {len(jobs)} jobs, {sum(len(j["text"]) for j in jobs)} chars')
        return

    api_key = os.environ.get('FISH_API_KEY', '').strip()
    ref_id = os.environ.get('FISH_REFERENCE_ID', '').strip()
    model = os.environ.get('FISH_MODEL', '').strip()
    if not api_key or not ref_id:
        print('SKIP: 未检测到 FISH_API_KEY 或 FISH_REFERENCE_ID 环境变量，网页将自动降级使用浏览器语音。')
        return

    manifest = json.loads(MANIFEST_PATH.read_text(encoding='utf-8')) if MANIFEST_PATH.is_file() else {'items': {}}
    items = manifest.setdefault('items', {})
    synth_cnt, skip_cnt = 0, 0
    for j in jobs:
        out_mp3 = AUDIO_DIR / j['rel']
        digest = hashlib.sha256(f'{ref_id}|{j["text"]}'.encode('utf-8')).hexdigest()
        prev = items.get(j['key']) or {}
        if prev.get('hash') == digest and out_mp3.is_file():
            skip_cnt += 1
            continue
        dur = synth_one(j['text'], out_mp3, api_key, ref_id, model)
        items[j['key']] = {'path': f'assets/audio/{j["rel"]}', 'hash': digest, 'durSec': dur}
        AUDIO_DIR.mkdir(parents=True, exist_ok=True)
        tmp = MANIFEST_PATH.with_suffix('.json.tmp')
        tmp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
        tmp.replace(MANIFEST_PATH)
        synth_cnt += 1
        print(f'[OK] {j["key"]} -> {j["rel"]} ({dur}s)')

    print(f'DONE: newly synthesized={synth_cnt}, cached skipped={skip_cnt}')


if __name__ == '__main__':
    sys.exit(main() or 0)

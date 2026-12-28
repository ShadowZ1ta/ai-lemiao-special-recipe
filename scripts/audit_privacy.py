# -*- coding: utf-8 -*-
"""audit_privacy.py —— 公开 Skill 发布前 5 项隐私与解耦硬门禁。"""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {'.git', '__pycache__', 'dist', 'raw-img'}
SKIP_EXTS = {'.zip', '.png', '.jpg', '.jpeg', '.webp', '.mp3', '.pyc'}

CHECKS = [
    ('1_secrets', re.compile(r'AIza[0-9A-Za-z_-]{16,}|ghp_[0-9A-Za-z]{20,}|gho_[0-9A-Za-z]{20,}|sk-[0-9A-Za-z]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----')),
    ('2_local_paths', re.compile(r'C:\\DSH|C:\\Users|/Users/[A-Za-z0-9._-]+|C:/DSH|C:/Users', re.I)),
    ('3_private_coupling', re.compile(r'personal-hub|hub-dock|jeff-personal-hub|工具箱|Discord|大肥鱼|\bTob\b', re.I)),
    ('4_forbidden_names', re.compile(r'菊下楼|阳泉')),
    ('5_personal_email', re.compile(r'[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com)[A-Za-z0-9.-]+\.[A-Za-z]{2,}')),
]


def main() -> int:
    hits = []
    scanned = 0
    for p in sorted(ROOT.rglob('*')):
        if not p.is_file():
            continue
        if any(part in SKIP_DIRS for part in p.parts):
            continue
        if p.suffix.lower() in SKIP_EXTS:
            continue
        if p.name == 'audit_privacy.py':
            continue
        text = p.read_text(encoding='utf-8', errors='replace')
        scanned += 1
        rel = p.relative_to(ROOT).as_posix()
        for label, pat in CHECKS:
            for m in pat.finditer(text):
                ln = text.count('\n', 0, m.start()) + 1
                hits.append((label, rel, ln, m.group(0)[:60]))

    if hits:
        print(f'FAIL: {len(hits)} issue(s) found across {scanned} files:')
        for h in hits:
            print(f'  [{h[0]}] {h[1]}:{h[2]} -> {h[3]}')
        return 1

    print(f'PASS: 5/5 privacy & decoupling checks clean across {scanned} files.')
    return 0


if __name__ == '__main__':
    sys.exit(main())

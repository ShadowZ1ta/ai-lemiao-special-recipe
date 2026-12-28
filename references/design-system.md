# 设计令牌与标志性组件参考（`AI了喵特技菜谱`）

## 一、双色 CSS 变量（宣纸鎏金 / 黑漆描金）

```css
:root {
  --bg: #F5F1E8;
  --surface: #FFFDF8;
  --raised: #ECE4D4;
  --ink: #1C1917;
  --ink2: #4A433B;
  --dim: #73685A;
  --line: #E2D9C8;
  --line2: #CEC1A9;
  --vermilion: #B42823;
  --vermilion-ink: #FFFDF8;
  --vermilion-soft: #F8E6E4;
  --gold: #9E701F;
  --gold-bright: #C9963A;
  --gold-soft: #F6ECD6;
  --jade: #246A56;
  --jade-ink: #F4FAF7;
  --jade-soft: #E1EFEA;
  --lacquer: #191613;
  --header-bg: rgba(245, 241, 232, .94);
  --r-sm: 6px;
  --r-md: 10px;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif;
  --mono: "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace;
}

@media (prefers-color-scheme: dark) {
  html:not(.light) {
    --bg: #0E0D0C;
    --surface: #181614;
    --raised: #231F1B;
    --ink: #F4EFE6;
    --ink2: #CFC6B7;
    --dim: #A19684;
    --line: #2C2721;
    --line2: #433A2E;
    --vermilion: #DF5242;
    --vermilion-ink: #FFFDF8;
    --vermilion-soft: #361A17;
    --gold: #DDB055;
    --gold-bright: #EAC26E;
    --gold-soft: #2D2518;
    --jade: #5CC49E;
    --jade-ink: #0C1A15;
    --jade-soft: #172B24;
    --header-bg: rgba(14, 13, 12, .94);
  }
}
/* 手动切换主题时以 html.dark / html.light 类名覆盖 */
```

---

## 二、9px 几何回纹织带（`.fret-band`）

使用内联 SVG Data URI 平铺，无外链、锐利清晰：

```css
.fret-band {
  height: 9px;
  width: 100%;
  background-color: #1A1612;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='9' viewBox='0 0 24 9'%3E%3Cpath d='M0 1h24M0 8h24M2 8V2h10v5H5V4h4v1M14 8V2h8v6' fill='none' stroke='%23D4A24B' stroke-width='1.1'/%3E%3C/svg%3E");
  background-repeat: repeat-x;
  background-size: 24px 9px;
}
```

---

## 三、大号「特」字漆金徽章（开场双扇门专用，桌面 `164px` / 手机 `128px`）

```html
<svg class="door-crest-svg" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <linearGradient id="dc-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF2BD"/>
      <stop offset="48%" stop-color="#EAC26E"/>
      <stop offset="100%" stop-color="#B98226"/>
    </linearGradient>
    <linearGradient id="dc-shine" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="rgba(255,255,255,0)"/>
      <stop offset="46%" stop-color="rgba(255,248,214,0)"/>
      <stop offset="50%" stop-color="rgba(255,248,214,0.82)"/>
      <stop offset="56%" stop-color="rgba(255,248,214,0)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
    </linearGradient>
    <clipPath id="dc-clip"><circle cx="60" cy="60" r="54"/></clipPath>
  </defs>
  <circle cx="60" cy="60" r="56" fill="#17120F" stroke="url(#dc-gold)" stroke-width="3.6"/>
  <circle cx="60" cy="60" r="49" fill="#6E1614" stroke="#EAC26E" stroke-width="1.6"/>
  <circle cx="60" cy="60" r="43" fill="none" stroke="url(#dc-gold)" stroke-width="1.1" stroke-dasharray="4 3.5"/>
  <path d="M60 4l4 8h-8l4-8ZM60 116l-4-8h8l-4 8ZM4 60l8-4v8l-8-4ZM116 60l-8 4v-8l8 4Z" fill="#EAC26E"/>
  <g fill="#F4D897">
    <circle cx="24" cy="24" r="2.2"/><circle cx="96" cy="24" r="2.2"/>
    <circle cx="24" cy="96" r="2.2"/><circle cx="96" cy="96" r="2.2"/>
  </g>
  <circle cx="60" cy="60" r="36" fill="#B42823" stroke="url(#dc-gold)" stroke-width="2.4"/>
  <circle cx="60" cy="60" r="31.5" fill="none" stroke="#F6DF9F" stroke-width="0.9" opacity=".8"/>
  <text x="60" y="79" text-anchor="middle" font-size="52" font-weight="700"
    fill="#FFFDF5" stroke="#EAC26E" stroke-width="1.2" paint-order="stroke fill"
    font-family="Kaiti SC, STKaiti, KaiTi, BiauKai, PingFang SC, Microsoft YaHei, sans-serif">特</text>
  <g clip-path="url(#dc-clip)">
    <rect class="dc-shine-bar" x="-90" y="-10" width="220" height="140" fill="url(#dc-shine)"/>
  </g>
</svg>
```

---

## 四、竖排味型菜牌签（`.plaque-tag`）

```css
.plaque-tag {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 2;
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding: 6px 4px;
  border-radius: 3px;
  background: #B42823;
  color: #FFFDF8;
  border: 1px solid #E2B862;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: .16em;
  line-height: 1;
  box-shadow: 0 2px 6px rgba(0, 0, 0, .28);
}
.plaque-tag.is-lacquer { background: #171412; color: #F4D897; border-color: #C9963A; }
.plaque-tag.is-jade { background: #1F5B4A; color: #F4FAF7; border-color: #D9B972; }
```

---

## 五、三段揭盖发光核心关键帧

```css
@keyframes lidShake {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  25% { transform: translate(-2px, -3px) rotate(-7deg); }
  50% { transform: translate(1px, -1px) rotate(4deg); }
  75% { transform: translate(2px, -4px) rotate(7deg); }
}
@keyframes lidLiftFly {
  0% { transform: translate(0, 0) rotate(0deg); }
  36% { transform: translate(11px, -25px) rotate(-28deg); }
  70% { transform: translate(9px, -20px) rotate(-23deg); }
  100% { transform: translate(8px, -18px) rotate(-22deg); }
}
@keyframes goldenBurst {
  0% { opacity: 0; transform: scale(.35) rotate(0deg); }
  32% { opacity: 1; transform: scale(1.18) rotate(22deg); }
  100% { opacity: .34; transform: scale(1.06) rotate(46deg); }
}
@keyframes slotStamp {
  0% { opacity: 0; transform: translateY(10px) scale(.94); }
  65% { opacity: 1; transform: translateY(-2px) scale(1.02); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
```

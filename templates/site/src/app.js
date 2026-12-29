/* 中华家常菜谱 v3 · 全套交互与 AI 了喵真声语音引擎 */
(function () {
  'use strict';

  var root = document.documentElement;
  var SITE_CFG = window.__SITE_CONFIG__ || { brandTitle: '中华家常菜谱', chefSeal: 'AI了喵', splashDurationMs: 2200 };
  var CATALOG = window.__RECIPE_CATALOG__ || [];
  var AUDIO_MAP = window.__AUDIO_MANIFEST__ || {};
  var CMAP = {};
  CATALOG.forEach(function (item) { CMAP[item.slug] = item; });

  var KEYS = {
    theme: 'recipe-theme',
    sfx: 'recipe-sfx',
    voice: 'recipe-voice',
    view: 'recipe-view',
    bigText: 'recipe-bigtext',
    wakePref: 'recipe-wake-pref',
    basket: 'recipe-basket:v1',
    bought: 'recipe-basket-bought:v1',
    pantry: 'recipe-pantry:v1',
    bowls: 'recipe-bowls:v1',
    timers: 'recipe-timers:v1',
    logs: 'recipe-logs:v1',
    checks: 'recipe-checks:',
    order: 'recipe-order:v1',
    queue: 'recipe-queue:v1',
  };

  /* ── 0. 方案A「玉龙暗印」2.2s 青龙特级开屏徽章（支持跳过、会话记忆、随时重播、bfcache 兜底） ── */
  var splashEl = document.getElementById('master-splash');
  var splashSkipBtn = document.getElementById('ms-skip');
  var replaySplashBtn = document.getElementById('replay-splash');
  var splashTimers = [];
  var splashActive = false;

  function clearSplashTimers() {
    splashTimers.forEach(function (id) { clearTimeout(id); });
    splashTimers = [];
  }
  function finishSplash() {
    clearSplashTimers();
    splashActive = false;
    root.classList.remove('is-splash-active');
    if (splashEl) {
      splashEl.classList.remove('is-rise', 'is-shine', 'is-burst', 'is-open');
      splashEl.hidden = true;
    }
    try {
      sessionStorage.setItem('recipe-splash-seen', '1');
      sessionStorage.removeItem('recipe-enter-fx');
    } catch (e) {}
  }
  function playMasterSplash(isManualReplay) {
    if (!splashEl) return;
    var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) {
      finishSplash();
      if (isManualReplay) showToast('已开启“减少动态效果”，跳过开屏动画');
      return;
    }
    clearSplashTimers();
    splashActive = true;
    root.classList.add('is-splash-active');
    splashEl.hidden = false;
    splashEl.classList.remove('is-rise', 'is-shine', 'is-burst', 'is-open');
    void splashEl.offsetWidth;
    // 0.00s：青龙徽章沉稳浮现
    splashEl.classList.add('is-rise');
    if (isManualReplay && typeof playMasterFanfare === 'function') playMasterFanfare();
    // 0.45s：25° 双斜向金属扫光
    splashTimers.push(setTimeout(function () {
      if (splashEl) splashEl.classList.add('is-shine');
    }, 450));
    // 1.05s：金色圣光放射 + 24 粒金粉爆发 + 朱砂印落印
    splashTimers.push(setTimeout(function () {
      if (splashEl) splashEl.classList.add('is-burst');
    }, 1050));
    // 1.65s：双扇黑漆描金厨门干脆拉开露出正文
    splashTimers.push(setTimeout(function () {
      if (splashEl) splashEl.classList.add('is-open');
    }, 1650));
    // 2.22s：彻底收幕并记忆本会话
    splashTimers.push(setTimeout(finishSplash, 2220));
  }
  window.addEventListener('pageshow', function (ev) {
    if (ev.persisted) finishSplash();
  });
  if (splashEl) {
    splashEl.addEventListener('click', function () {
      if (splashActive) finishSplash();
    });
    if (splashSkipBtn) {
      splashSkipBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        finishSplash();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && splashActive) finishSplash();
    });
  }
  if (root.classList.contains('is-splash-active') && splashEl) {
    requestAnimationFrame(function () { playMasterSplash(false); });
  }
  if (replaySplashBtn) {
    replaySplashBtn.addEventListener('click', function () { playMasterSplash(true); });
  }

  /* 品牌小徽章 3 连点隐藏彩蛋 */
  var brandHome = document.getElementById('brand-home');
  var brandClicks = [];
  var EGG_QUOTES = [
    '料理，是带给人们幸福的东西！',
    '只要心怀爱意，再普通的食材也能发光！',
    '火候到了，味道自然不会骗人。',
    '特级厨师的秘诀？大概是不敷衍每一顿晚饭吧！',
  ];
  var eggIdx = 0;
  function spawnBrandStars(targetEl) {
    var rect = targetEl.getBoundingClientRect();
    var cx = rect.left + 22, cy = rect.top + rect.height / 2;
    for (var i = 0; i < 8; i++) {
      var st = document.createElement('i');
      st.className = 'brand-star';
      var ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
      var dist = 30 + Math.random() * 28;
      st.style.left = cx + 'px';
      st.style.top = cy + 'px';
      st.style.setProperty('--bx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      st.style.setProperty('--by', (Math.sin(ang) * dist).toFixed(1) + 'px');
      st.addEventListener('animationend', function () { if (this.parentNode) this.parentNode.removeChild(this); });
      document.body.appendChild(st);
    }
  }
  if (brandHome) {
    brandHome.addEventListener('click', function (e) {
      var now = Date.now();
      brandClicks = brandClicks.filter(function (t) { return now - t < 1200; });
      brandClicks.push(now);
      var isHome = /(?:^|\/)(?:index\.html)?$/.test(location.pathname);
      if (isHome && brandClicks.length >= 2) e.preventDefault();
      if (brandClicks.length >= 3) {
        e.preventDefault();
        brandClicks = [];
        spawnBrandStars(brandHome);
        playGoldenReveal();
        showToast(EGG_QUOTES[eggIdx % EGG_QUOTES.length]);
        eggIdx++;
      }
    });
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function loadJson(k, fb) {
    try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; }
  }
  function saveJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fmtQty(n) {
    var r = Math.round(n * 10) / 10;
    return r % 1 === 0 ? String(Math.round(r)) : String(r);
  }
  function fmtDur(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : String(r));
  }
  function showToast(msg) {
    var old = document.querySelector('.native-toast');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var el = document.createElement('div');
    el.className = 'native-toast';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    // 防重叠：若计时器 Dock 或底部点菜托盘正显示，自动把 Toast 抬高
    var offsetBottom = 24;
    var dock = document.getElementById('timer-dock');
    if (dock && !dock.hidden) {
      var dr = dock.getBoundingClientRect();
      if (dr.height > 0) offsetBottom = Math.max(offsetBottom, Math.round(window.innerHeight - dr.top + 14));
    }
    var tray = document.getElementById('order-tray');
    if (tray && !tray.hidden) {
      var tr = tray.getBoundingClientRect();
      if (tr.height > 0) offsetBottom = Math.max(offsetBottom, Math.round(window.innerHeight - tr.top + 14));
    }
    el.style.bottom = offsetBottom + 'px';
    el.addEventListener('animationend', function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    });
    document.body.appendChild(el);
  }

  /* ── 1. Web Audio 厨房拟音（严格用户手势解锁，0 Console Warning）+ 真声单例播放器 ── */
  var userGestureUnlocked = false;
  function unlockAudioGesture() {
    userGestureUnlocked = true;
    if (actx && actx.state === 'suspended') {
      try { actx.resume(); } catch (e) {}
    }
  }
  window.addEventListener('pointerdown', unlockAudioGesture, { capture: true, once: true, passive: true });
  window.addEventListener('keydown', unlockAudioGesture, { capture: true, once: true, passive: true });

  var sfxOn = true;
  try { sfxOn = localStorage.getItem(KEYS.sfx) !== 'off'; } catch (e) {}
  var voiceOn = true;
  try { voiceOn = localStorage.getItem(KEYS.voice) !== 'off'; } catch (e) {}
  var actx = null;
  var masterGain = null;
  var sfxBtn = document.getElementById('sfx-toggle');

  function syncSfxBtn() {
    if (!sfxBtn) return;
    sfxBtn.setAttribute('aria-pressed', sfxOn ? 'true' : 'false');
    sfxBtn.setAttribute('title', sfxOn ? '关闭厨房音效' : '开启厨房音效');
  }
  syncSfxBtn();

  function getAudioCtx() {
    if (!sfxOn || !userGestureUnlocked) return null;
    try {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        actx = new AC();
        masterGain = actx.createGain();
        masterGain.gain.value = 0.22;
        masterGain.connect(actx.destination);
      }
      if (actx.state === 'suspended') actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  function playMasterFanfare() {
    var c = getAudioCtx();
    if (!c) return;
    var t = c.currentTime;
    // 0.00s: 沉稳低鼓起势
    var drum = c.createOscillator(), dg = c.createGain();
    drum.type = 'triangle';
    drum.frequency.setValueAtTime(118, t);
    drum.frequency.exponentialRampToValueAtTime(46, t + 0.34);
    dg.gain.setValueAtTime(0.001, t);
    dg.gain.linearRampToValueAtTime(0.45, t + 0.015);
    dg.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    drum.connect(dg); dg.connect(masterGain);
    drum.start(t); drum.stop(t + 0.45);
    // 0.45s: 金属斜向扫光（滤波白噪）
    try {
      var len = Math.floor(c.sampleRate * 0.46);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var ch = buf.getChannelData(0);
      for (var j = 0; j < len; j++) ch[j] = (Math.random() * 2 - 1) * Math.sin((j / len) * Math.PI);
      var src = c.createBufferSource(); src.buffer = buf;
      var filt = c.createBiquadFilter();
      filt.type = 'bandpass'; filt.Q.setValueAtTime(2.6, t + 0.45);
      filt.frequency.setValueAtTime(1600, t + 0.45);
      filt.frequency.exponentialRampToValueAtTime(5200, t + 0.90);
      var ng = c.createGain();
      ng.gain.setValueAtTime(0.001, t + 0.45);
      ng.gain.linearRampToValueAtTime(0.18, t + 0.64);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
      src.connect(filt); filt.connect(ng); ng.connect(masterGain);
      src.start(t + 0.45);
    } catch (e) {}
    // 1.05s: 圣光五声音阶暖金和弦
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      var o = c.createOscillator(), g = c.createGain();
      var st = t + 1.05 + i * 0.06;
      o.type = 'sine'; o.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.15, st + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0008, st + 0.68);
      o.connect(g); g.connect(masterGain);
      o.start(st); o.stop(st + 0.72);
    });
  }
  function playTone(freq, endFreq, dur, type, vol) {
    var c = getAudioCtx();
    if (!c) return;
    var t = c.currentTime;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol || 0.22, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(masterGain);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function playScaleTick(mult) { playTone(840 + Math.min(mult || 1, 3) * 120, 520, 0.05, 'sine', 0.2); }
  function playWoodCheck(idx, total, checked) {
    var scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    var f = checked ? scale[Math.min(scale.length - 1, idx % scale.length)] : 392;
    playTone(f, checked ? f * 1.02 : 293.66, 0.095, 'triangle', checked ? 0.28 : 0.16);
  }
  function playStampImpactNoise(c, startTime, vol, cutoff) {
    // 物理印章砸纸/案板的瞬态冲击白噪（「啪/咚」脆实感）
    try {
      var len = Math.floor(c.sampleRate * 0.065);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
      }
      var src = c.createBufferSource();
      src.buffer = buf;
      var filt = c.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(cutoff || 920, startTime);
      filt.frequency.exponentialRampToValueAtTime(160, startTime + 0.06);
      var ng = c.createGain();
      ng.gain.setValueAtTime(vol || 0.65, startTime);
      ng.gain.exponentialRampToValueAtTime(0.001, startTime + 0.065);
      src.connect(filt); filt.connect(ng); ng.connect(c.destination);
      src.start(startTime);
    } catch (e) {}
  }
  function playStampSound() {
    var c = getAudioCtx();
    if (!c) return;
    var t = c.currentTime;
    // 实体木印砸纸：低频闷咚 + 纸面拍击瞬态 + 清音小尾韵
    var o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(195, t);
    o.frequency.exponentialRampToValueAtTime(62, t + 0.11);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.46, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + 0.15);
    playStampImpactNoise(c, t, 0.42, 1100);
    setTimeout(function () { playTone(659.25, 880, 0.14, 'sine', 0.16); }, 70);
  }
  function playMasterStampSound() {
    var c = getAudioCtx();
    if (!c) return;
    var t = c.currentTime;
    // 1) 0ms-145ms: 大印破空下坠风声
    try {
      var wLen = Math.floor(c.sampleRate * 0.145);
      var wBuf = c.createBuffer(1, wLen, c.sampleRate);
      var wCh = wBuf.getChannelData(0);
      for (var k = 0; k < wLen; k++) wCh[k] = (Math.random() * 2 - 1) * (k / wLen);
      var wSrc = c.createBufferSource(); wSrc.buffer = wBuf;
      var wFilt = c.createBiquadFilter(); wFilt.type = 'bandpass'; wFilt.Q.setValueAtTime(1.8, t);
      wFilt.frequency.setValueAtTime(2200, t);
      wFilt.frequency.exponentialRampToValueAtTime(420, t + 0.14);
      var wg = c.createGain();
      wg.gain.setValueAtTime(0.001, t);
      wg.gain.linearRampToValueAtTime(0.28, t + 0.12);
      wg.gain.exponentialRampToValueAtTime(0.001, t + 0.145);
      wSrc.connect(wFilt); wFilt.connect(wg); wg.connect(c.destination);
      wSrc.start(t);
    } catch (e) {}

    // 2) 150ms 撞击瞬间: 超重玉玺砸案（Sub 鼓点 + 木箱共振 + 纸面爆拍）
    var hit = t + 0.15;
    playStampImpactNoise(c, hit, 0.62, 1280);
    var sub = c.createOscillator(), sg = c.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, hit);
    sub.frequency.exponentialRampToValueAtTime(36, hit + 0.28);
    sg.gain.setValueAtTime(0.001, hit);
    sg.gain.linearRampToValueAtTime(0.58, hit + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.001, hit + 0.34);
    sub.connect(sg); sg.connect(c.destination);
    sub.start(hit); sub.stop(hit + 0.36);

    var wood = c.createOscillator(), woodG = c.createGain();
    wood.type = 'triangle';
    wood.frequency.setValueAtTime(260, hit);
    wood.frequency.exponentialRampToValueAtTime(102, hit + 0.14);
    woodG.gain.setValueAtTime(0.001, hit);
    woodG.gain.linearRampToValueAtTime(0.36, hit + 0.005);
    woodG.gain.exponentialRampToValueAtTime(0.001, hit + 0.16);
    wood.connect(woodG); woodG.connect(c.destination);
    wood.start(hit); wood.stop(hit + 0.18);

    // 3) 165ms: 黄铜圣钟共鸣泛音
    [[523.25, 0.18, 0.9], [1046.5, 0.22, 0.85], [1576, 0.11, 0.62], [2102, 0.06, 0.45]].forEach(function (p) {
      var bo = c.createOscillator(), bg = c.createGain();
      bo.type = 'sine'; bo.frequency.setValueAtTime(p[0], hit + 0.015);
      bg.gain.setValueAtTime(0.001, hit + 0.015);
      bg.gain.linearRampToValueAtTime(p[1], hit + 0.025);
      bg.gain.exponentialRampToValueAtTime(0.0008, hit + 0.015 + p[2]);
      bo.connect(bg); bg.connect(c.destination);
      bo.start(hit + 0.015); bo.stop(hit + 0.05 + p[2]);
    });

    // 4) 220ms: 金色气流扫光 + 中华五声音阶辉煌上行和弦
    try {
      var sLen = Math.floor(c.sampleRate * 0.56);
      var sBuf = c.createBuffer(1, sLen, c.sampleRate);
      var sCh = sBuf.getChannelData(0);
      for (var j = 0; j < sLen; j++) sCh[j] = (Math.random() * 2 - 1) * Math.sin((j / sLen) * Math.PI);
      var sSrc = c.createBufferSource(); sSrc.buffer = sBuf;
      var sFilt = c.createBiquadFilter(); sFilt.type = 'bandpass'; sFilt.Q.setValueAtTime(2.4, hit + 0.06);
      sFilt.frequency.setValueAtTime(1200, hit + 0.06);
      sFilt.frequency.exponentialRampToValueAtTime(5600, hit + 0.58);
      var sng = c.createGain();
      sng.gain.setValueAtTime(0.001, hit + 0.06);
      sng.gain.linearRampToValueAtTime(0.16, hit + 0.24);
      sng.gain.exponentialRampToValueAtTime(0.001, hit + 0.62);
      sSrc.connect(sFilt); sFilt.connect(sng); sng.connect(c.destination);
      sSrc.start(hit + 0.06);
    } catch (e) {}
    [523.25, 587.33, 659.25, 783.99, 880, 1046.5].forEach(function (f, i) {
      var fo = c.createOscillator(), fg = c.createGain();
      var st = hit + 0.08 + i * 0.052;
      fo.type = 'sine'; fo.frequency.setValueAtTime(f, st);
      fg.gain.setValueAtTime(0.001, st);
      fg.gain.linearRampToValueAtTime(0.14, st + 0.015);
      fg.gain.exponentialRampToValueAtTime(0.0008, st + 0.58);
      fo.connect(fg); fg.connect(c.destination);
      fo.start(st); fo.stop(st + 0.62);
    });
  }
  function playCmdAck() {
    playTone(783.99, 0, 0.055, 'sine', 0.16);
    setTimeout(function () { playTone(1046.5, 0, 0.085, 'sine', 0.16); }, 55);
  }
  function playLidWobble() {
    var c = getAudioCtx();
    if (!c) return;
    var t = c.currentTime;
    // 4 声轻颤瓷盖轻叩节奏
    [0, 0.10, 0.21, 0.31].forEach(function (off, i) {
      var o = c.createOscillator();
      var g = c.createGain();
      var st = t + off;
      o.type = 'triangle';
      o.frequency.setValueAtTime(1180 + i * 70, st);
      o.frequency.exponentialRampToValueAtTime(420, st + 0.045);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.18 + i * 0.02, st + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.052);
      o.connect(g); g.connect(masterGain);
      o.start(st); o.stop(st + 0.06);
    });
    // 热气轻嘶白噪
    try {
      var len = Math.floor(c.sampleRate * 0.36);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var ch = buf.getChannelData(0);
      for (var j = 0; j < len; j++) ch[j] = (Math.random() * 2 - 1) * Math.sin((j / len) * Math.PI);
      var src = c.createBufferSource();
      src.buffer = buf;
      var filt = c.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(2600, t);
      filt.frequency.exponentialRampToValueAtTime(4200, t + 0.36);
      filt.Q.setValueAtTime(1.6, t);
      var ng = c.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.09, t + 0.14);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      src.connect(filt); filt.connect(ng); ng.connect(masterGain);
      src.start(t);
    } catch (e) {}
  }
  function playGoldenReveal() {
    playChefBell();
    var c = getAudioCtx();
    if (!c) return;
    var t = c.currentTime + 0.04;
    // 中国五声音阶（宫商角徵羽）暖金上行和弦
    [523.25, 587.33, 659.25, 783.99, 880, 1046.5].forEach(function (f, i) {
      var o = c.createOscillator();
      var g = c.createGain();
      var st = t + i * 0.055;
      o.type = 'sine';
      o.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.14, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, st + 0.42);
      o.connect(g); g.connect(masterGain);
      o.start(st); o.stop(st + 0.45);
    });
  }
  function playChefBell() {
    var c = getAudioCtx();
    if (!c) return;
    var t = c.currentTime;
    [0, 0.34].forEach(function (off) {
      [[1046.5, 0.26, 0.95], [2093, 0.13, 0.7], [3160, 0.06, 0.42]].forEach(function (p) {
        var o = c.createOscillator();
        var g = c.createGain();
        var st = t + off;
        o.type = 'sine';
        o.frequency.setValueAtTime(p[0], st);
        g.gain.setValueAtTime(0.001, st);
        g.gain.linearRampToValueAtTime(p[1], st + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0008, st + p[2]);
        o.connect(g); g.connect(masterGain);
        o.start(st); o.stop(st + p[2] + 0.04);
      });
    });
  }
  if (sfxBtn) {
    sfxBtn.addEventListener('click', function () {
      sfxOn = !sfxOn;
      try { localStorage.setItem(KEYS.sfx, sfxOn ? 'on' : 'off'); } catch (e) {}
      syncSfxBtn();
      if (sfxOn) playScaleTick(1);
    });
  }

  /* AI 了喵 Fish Audio MP3 单例播放器（有真声包时严禁混用浏览器机械 TTS） */
  var HAS_VOICE_PACK = Object.keys(AUDIO_MAP).length > 0;
  var voiceAudio = new Audio();
  voiceAudio.preload = 'none';
  var curVoiceKey = '';
  var curVoiceBtn = null;
  var voicePlaying = false;
  var voiceHooks = { onStart: null, onEnd: null };

  function isVoicePlaying() { return voicePlaying; }
  function notifyVoiceEnd() {
    if (voiceHooks.onEnd) { try { voiceHooks.onEnd(); } catch (e) {} }
  }
  function stopVoice(silent) {
    voicePlaying = false;
    try { voiceAudio.pause(); voiceAudio.currentTime = 0; } catch (e) {}
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    if (curVoiceBtn) { curVoiceBtn.classList.remove('is-playing'); curVoiceBtn = null; }
    curVoiceKey = '';
    Array.prototype.forEach.call(document.querySelectorAll('.js-vb-play'), function (b) { b.classList.remove('is-playing'); });
    var barFill = document.getElementById('vb-prog-fill');
    if (barFill) barFill.style.width = '0%';
    if (!silent) notifyVoiceEnd();
  }

  function speakFallback(text) {
    if (HAS_VOICE_PACK || !('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text).replace(/\s+/g, ' '));
      u.lang = 'zh-CN';
      u.rate = 1.02;
      u.onstart = function () { voicePlaying = true; if (voiceHooks.onStart) voiceHooks.onStart(); };
      u.onend = function () { voicePlaying = false; notifyVoiceEnd(); };
      u.onerror = function () { voicePlaying = false; notifyVoiceEnd(); };
      window.speechSynthesis.speak(u);
    } catch (e) { voicePlaying = false; notifyVoiceEnd(); }
  }

  function playCue(cueKey, fallbackText) {
    if (!voiceOn) return;
    if (AUDIO_MAP[cueKey]) {
      playVoiceKey(cueKey, '', null, true);
    } else if (!HAS_VOICE_PACK && fallbackText) {
      speakFallback(fallbackText);
    }
  }

  function playVoiceKey(key, fallbackText, triggerBtn, forceAuto) {
    if (!forceAuto && curVoiceKey === key && !voiceAudio.paused) {
      stopVoice(false);
      return;
    }
    stopVoice(true);
    var entry = AUDIO_MAP[key];
    if (entry && entry.path) {
      curVoiceKey = key;
      curVoiceBtn = triggerBtn || null;
      voicePlaying = true;
      if (curVoiceBtn) curVoiceBtn.classList.add('is-playing');
      voiceAudio.src = entry.path;
      if (voiceHooks.onStart) { try { voiceHooks.onStart(); } catch (e) {} }
      var pr = voiceAudio.play();
      if (pr && pr.catch) {
        pr.catch(function () {
          voicePlaying = false;
          if (curVoiceBtn) { curVoiceBtn.classList.remove('is-playing'); curVoiceBtn = null; }
          curVoiceKey = '';
          if (!HAS_VOICE_PACK && fallbackText) {
            speakFallback(fallbackText);
          } else {
            notifyVoiceEnd();
            if (!forceAuto) showToast('已静音等待，点「重播」可听 AI 了喵播报');
          }
        });
      }
      return;
    }
    if (!HAS_VOICE_PACK && fallbackText) speakFallback(fallbackText);
    else notifyVoiceEnd();
  }

  voiceAudio.addEventListener('ended', function () {
    voicePlaying = false;
    if (curVoiceBtn) { curVoiceBtn.classList.remove('is-playing'); curVoiceBtn = null; }
    curVoiceKey = '';
    Array.prototype.forEach.call(document.querySelectorAll('.js-vb-play'), function (b) { b.classList.remove('is-playing'); });
    notifyVoiceEnd();
  });
  voiceAudio.addEventListener('timeupdate', function () {
    var fill = document.getElementById('vb-prog-fill');
    var curT = document.getElementById('vb-cur-time');
    if (fill && voiceAudio.duration > 0) {
      fill.style.width = Math.min(100, (voiceAudio.currentTime / voiceAudio.duration) * 100) + '%';
    }
    if (curT && curVoiceKey && curVoiceKey.indexOf(':intro') >= 0) {
      curT.textContent = fmtDur(voiceAudio.currentTime) + ' / ' + fmtDur(voiceAudio.duration || 0);
    }
  });
  voiceAudio.addEventListener('error', function () {
    voicePlaying = false;
    if (curVoiceBtn) { curVoiceBtn.classList.remove('is-playing'); curVoiceBtn = null; }
    curVoiceKey = '';
    notifyVoiceEnd();
  });

  document.addEventListener('click', function (e) {
    var vb = e.target.closest('[data-play-voice]');
    if (!vb) return;
    e.preventDefault();
    e.stopPropagation();
    var k = vb.getAttribute('data-play-voice');
    var fb = vb.getAttribute('data-voice-fallback') || '';
    playVoiceKey(k, fb, vb, false);
  });

  var vbTrack = document.getElementById('vb-track');
  if (vbTrack) {
    vbTrack.addEventListener('click', function (e) {
      if (!voiceAudio.duration) return;
      var rect = vbTrack.getBoundingClientRect();
      var pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      voiceAudio.currentTime = pct * voiceAudio.duration;
    });
  }

  /* ── 2. 双主题切换（宣纸 / 黑漆）+ 灶台大字阅读模式 ── */
  function isDarkNow() {
    if (root.classList.contains('dark')) return true;
    if (root.classList.contains('light')) return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function syncThemeLabel() {
    var txt = document.getElementById('theme-txt');
    if (txt) txt.textContent = isDarkNow() ? '黑漆' : '宣纸';
  }
  syncThemeLabel();
  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var mode = isDarkNow() ? 'light' : 'dark';
      root.classList.remove('dark', 'light');
      root.classList.add(mode);
      try { localStorage.setItem(KEYS.theme, mode); } catch (e) {}
      syncThemeLabel();
      playScaleTick(mode === 'dark' ? 0.7 : 1.2);
    });
  }
  function syncBigTextUI() {
    var on = root.classList.contains('is-big-text');
    Array.prototype.forEach.call(document.querySelectorAll('.js-bigtext-toggle'), function (btn) {
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? '大字：开' : '大字';
    });
  }
  syncBigTextUI();
  document.addEventListener('click', function (e) {
    var bt = e.target.closest('.js-bigtext-toggle');
    if (!bt) return;
    var on = root.classList.toggle('is-big-text');
    try { localStorage.setItem(KEYS.bigText, on ? '1' : '0'); } catch (err) {}
    syncBigTextUI();
    playScaleTick(on ? 1.3 : 0.85);
    showToast(on ? '已开启灶台大字模式' : '已切回标准字号');
  });

  /* ── 3. 共享状态：买菜篮 / 常备调料 / 浏阳拼碗 / 下厨手记 ── */
  var basket = loadJson(KEYS.basket, {});
  var boughtMap = loadJson(KEYS.bought, {});
  var pantryMap = loadJson(KEYS.pantry, {});
  var selectedBowls = loadJson(KEYS.bowls, ['b01', 'b04', 'b16']);
  if (!Array.isArray(selectedBowls)) selectedBowls = ['b01', 'b04', 'b16'];
  var cookLogs = loadJson(KEYS.logs, []);
  if (!Array.isArray(cookLogs)) cookLogs = [];

  var LIUYANG = CMAP['liuyang-zhengcai-heji'] || null;
  var BOWL_MAP = {};
  if (LIUYANG && Array.isArray(LIUYANG.bowls)) {
    LIUYANG.bowls.forEach(function (b) { BOWL_MAP[b.id] = b; });
  }

  var UNIT_SCALE_RE = /(?:(\d+(?:\.\d+)?)\s*(?:([–\-~])\s*(\d+(?:\.\d+)?))?|(半))\s*(g|kg|ml|L|个|根|片|段|瓣|颗|大勺|小勺|勺|汤匙|茶匙|把)(?![A-Za-z])/g;
  function scaleAmtSimple(orig, mult) {
    if (mult === 1) return orig;
    if (/比例换算|少许|按口味|一丢丢|适量|1:1:1/.test(orig)) return orig;
    return String(orig).replace(UNIT_SCALE_RE, function (m, n1, sep, n2, half, unit) {
      if (half) return fmtQty(0.5 * mult) + ' ' + unit;
      var v1 = fmtQty(parseFloat(n1) * mult);
      if (n2) return v1 + sep + fmtQty(parseFloat(n2) * mult) + ' ' + unit;
      return v1 + ' ' + unit;
    });
  }
  function baseIngName(raw) {
    return String(raw || '').replace(/（[^）]*）|\([^)]*\)/g, '').trim() || String(raw || '').trim();
  }
  function parseSingleMeasure(str) {
    var m = String(str || '').trim().match(/^(\d+(?:\.\d+)?)\s*(g|kg|ml|L|个|根|片|段|瓣|颗|大勺|小勺|勺|汤匙|茶匙|把)$/);
    if (!m) return null;
    var val = parseFloat(m[1]);
    var unit = m[2];
    if (unit === 'kg') { val *= 1000; unit = 'g'; }
    if (unit === 'L') { val *= 1000; unit = 'ml'; }
    return { val: val, unit: unit };
  }
  var PANTRY_RE = /^(盐|白糖|细砂糖|冰糖|生抽|老抽|料酒|香醋|陈醋|食用油|菜籽油|猪油|花椒油|蚝油|蒸鱼豉油|味精|鸡精|白胡椒粉|胡椒粉|花椒|八角|干辣椒|粗辣椒面|细辣椒粉|熟白芝麻|甜面酱|黄豆酱|豆豉|浏阳豆豉|白芷|姜|姜片|姜蒜末|蒜|生蒜蓉|小葱|葱|葱花|热水|清水)$/;
  function classifyZone(name) {
    if (/肉|鸡|鸭|牛|鱼|虾|蛋|腊|血丸子|排骨/.test(name)) return '肉蛋海鲜';
    if (/奶油|牛奶|奶|芝士|马斯卡彭|酸奶|饼干|可可|香草|咖啡|摩卡|马萨拉|燕麦|奇亚籽|核桃|蓝莓|香蕉/.test(name)) return '乳品烘焙';
    if (/番茄|包菜|萝卜|青椒|螺丝椒|小米辣|茄子|芋头|土豆|青豆|豆角|南瓜|冬瓜|蘑菇|木耳|香干|豆腐|腌笋|干菜|菱角|玉米|胡萝卜|百合|红枣|皮蛋/.test(name)) return '蔬菜菌菇';
    return '调味干货';
  }
  function getDishIngs(slug) {
    var d = CMAP[slug];
    if (!d) return [];
    if (slug === 'liuyang-zhengcai-heji' && selectedBowls.length && d.bowls) {
      var list = [];
      selectedBowls.forEach(function (bid) {
        var b = BOWL_MAP[bid];
        if (b && Array.isArray(b.mainIngs)) b.mainIngs.forEach(function (p) { list.push(p); });
      });
      [['姜蒜末', '各少许'], ['剁辣椒', '1 勺'], ['浏阳豆豉', '几粒'], ['生抽', '1–2 勺'], ['食用油/茶油/猪油', '1 勺'], ['葱花', '出锅撒']].forEach(function (p) { list.push(p); });
      return list;
    }
    return d.ings || [];
  }
  function mergeBasketItems() {
    var groups = {};
    var order = [];
    Object.keys(basket).forEach(function (sl) {
      var mult = Number(basket[sl]) || 0;
      if (!CMAP[sl] || mult <= 0) return;
      getDishIngs(sl).forEach(function (pair) {
        var name = baseIngName(pair[0]);
        if (/比例换算|^或/.test(name)) return;
        var amt = scaleAmtSimple(pair[1], mult);
        if (!groups[name]) { groups[name] = { name: name, sums: {}, extras: [], zone: classifyZone(name) }; order.push(name); }
        var p = parseSingleMeasure(amt);
        if (p) groups[name].sums[p.unit] = (groups[name].sums[p.unit] || 0) + p.val;
        else if (groups[name].extras.indexOf(amt) < 0) groups[name].extras.push(amt);
      });
    });
    return order.map(function (k) {
      var g = groups[k];
      var parts = Object.keys(g.sums).map(function (u) { return fmtQty(g.sums[u]) + ' ' + u; });
      return { name: g.name, zone: g.zone, amt: parts.concat(g.extras).join(' + ') || '适量', isPantry: !!pantryMap[g.name] };
    });
  }

  /* ── v6. 智能并行整桌烹饪编排器（合并前置备菜 + 穿插快炒 + 同步收尾） ── */
  var PHASE_META = {
    prep: { key: 'prep', label: '① 合并备菜', short: '合备' },
    simmer_setup: { key: 'simmer_setup', label: '② 慢炖/蒸先开火', short: '先炖蒸' },
    quick_cook: { key: 'quick_cook', label: '③ 穿插快炒', short: '穿插炒' },
    simmer_finish: { key: 'simmer_finish', label: '④ 收汁同上桌', short: '同出锅' },
  };
  var AROMATIC_RE = /^(姜|姜片|姜蒜末|蒜|生蒜蓉|葱|小葱|葱花|干辣椒|小米辣|青椒|螺丝椒|剁辣椒|八角|花椒|鸡蛋)$/;

  function getDishStepsForDinner(d) {
    var raw = Array.isArray(d.steps) ? d.steps : [];
    if (d.slug === 'liuyang-zhengcai-heji') {
      return raw.filter(function (st) { return !st.bowlId || selectedBowls.indexOf(st.bowlId) >= 0; });
    }
    return raw;
  }

  function compileDinnerTimeline(slugs) {
    var list = slugs.map(function (s) { return CMAP[s]; }).filter(Boolean)
      .sort(function (a, b) { return (b.mins || 20) - (a.mins || 20); });
    if (!list.length) return { steps: [], phases: [], dishes: [] };

    // 单道菜直接按原顺序走，不插虚拟汇总卡
    if (list.length === 1) {
      var d0 = list[0];
      var seq = getDishStepsForDinner(d0).map(function (st) {
        var ph = st.phase === 'steam_bowl' ? 'simmer_setup' : (st.phase || 'quick_cook');
        return {
          dishSlug: d0.slug, dishName: d0.name, phase: ph,
          phaseLabel: (PHASE_META[ph] || PHASE_META.quick_cook).label,
          title: st.title, html: st.html, plain: st.plain, voiceKey: st.voiceKey,
          reason: '单道专注模式，跟着步骤走就行', isVirtual: false,
        };
      });
      return { steps: seq, phases: [{ key: 'quick_cook', label: d0.name, count: seq.length, startIdx: 0 }], dishes: list };
    }

    var prepSteps = [], simmerSetup = [], steamMeat = [], steamVeg = [], quickSteps = [], finishSteps = [];
    var sharedCounts = {};
    list.forEach(function (d) {
      var seen = {};
      (d.ings || []).forEach(function (pair) {
        var nm = baseIngName(pair[0]);
        if (AROMATIC_RE.test(nm) && !seen[nm]) {
          seen[nm] = true;
          sharedCounts[nm] = (sharedCounts[nm] || 0) + 1;
        }
      });
    });
    var sharedNames = Object.keys(sharedCounts).filter(function (k) { return sharedCounts[k] >= 2; });
    var prepDishes = [];

    list.forEach(function (d) {
      var dSteps = getDishStepsForDinner(d);
      var hasPrep = false;
      dSteps.forEach(function (st) {
        var base = {
          dishSlug: d.slug, dishName: d.name,
          title: st.title, html: st.html, plain: st.plain, voiceKey: st.voiceKey,
          isVirtual: false,
        };
        if (st.phase === 'prep') {
          hasPrep = true;
          prepSteps.push(Object.assign({}, base, { phase: 'prep', phaseLabel: PHASE_META.prep.label, reason: '合并前置备菜 · 一次洗切不折腾' }));
        } else if (st.phase === 'steam_bowl') {
          if (st.bowlGroup === 'meat') steamMeat.push(Object.assign({}, base, { phase: 'simmer_setup', phaseLabel: PHASE_META.simmer_setup.label, reason: '耐蒸荤碗先放锅底，先蒸 12–15 分钟' }));
          else steamVeg.push(Object.assign({}, base, { phase: 'quick_cook', phaseLabel: PHASE_META.quick_cook.label, reason: '趁荤碗/炖菜进行中，后放快熟素碗同蒸' }));
        } else if (st.phase === 'simmer_setup') {
          simmerSetup.push(Object.assign({}, base, { phase: 'simmer_setup', phaseLabel: PHASE_META.simmer_setup.label, reason: '长耗时主菜先下锅，后面空档穿插快手菜' }));
        } else if (st.phase === 'simmer_finish') {
          finishSteps.push(Object.assign({}, base, { phase: 'simmer_finish', phaseLabel: PHASE_META.simmer_finish.label, reason: '收尾收汁，让整桌热乎齐上桌！' }));
        } else {
          quickSteps.push(Object.assign({}, base, { phase: 'quick_cook', phaseLabel: PHASE_META.quick_cook.label, reason: '趁慢炖/蒸的空档炒好快手菜，不干等' }));
        }
      });
      if (hasPrep) prepDishes.push(d.name);
    });

    var out = [];
    if (prepSteps.length && (prepDishes.length >= 2 || sharedNames.length >= 2)) {
      var sharedTxt = sharedNames.length ? ('先一次切齐共用料：' + sharedNames.join('、') + '；紧接着把') : '先把';
      var pText = sharedTxt + prepDishes.map(function (n) { return '【' + n + '】'; }).join('、') +
        '的前置洗切备菜一并做完，后面开火全程不用反复洗砧板！';
      out.push({
        dishSlug: list[0].slug, dishName: '整桌统筹',
        phase: 'prep', phaseLabel: PHASE_META.prep.label,
        title: '合并前置备菜（一次洗切更省心）',
        html: escHtml(pText), plain: pText, voiceKey: '_cue:merged_prep',
        reason: '系统已识别跨菜共用配料与前置工作', isVirtual: true,
      });
    }
    prepSteps.forEach(function (s) { out.push(s); });
    simmerSetup.forEach(function (s) { out.push(s); });
    steamMeat.forEach(function (s) { out.push(s); });
    quickSteps.forEach(function (s) { out.push(s); });
    steamVeg.forEach(function (s) { out.push(s); });
    finishSteps.forEach(function (s) { out.push(s); });

    var phases = [];
    var seenPh = {};
    out.forEach(function (st, idx) {
      if (!seenPh[st.phase]) {
        seenPh[st.phase] = { key: st.phase, label: (PHASE_META[st.phase] || PHASE_META.quick_cook).label, count: 0, startIdx: idx };
        phases.push(seenPh[st.phase]);
      }
      seenPh[st.phase].count++;
    });
    return { steps: out, phases: phases, dishes: list };
  }

  function buildRelayHtml(slugs) {
    if (!slugs.length) {
      return '<p style="font-size:13px;color:var(--dim)">买菜篮还是空的。加入菜谱后这里会自动统筹前置备菜与穿插炒菜顺序，并支持整桌不断麦语音跟做。</p>';
    }
    var list = slugs.map(function (s) { return CMAP[s]; }).filter(Boolean).sort(function (a, b) { return (b.mins || 20) - (a.mins || 20); });
    var totalT = Math.max.apply(null, list.map(function (d) { return d.mins || 20; }));
    var orderAttr = escHtml(list.map(function (d) { return d.slug; }).join(','));
    var html = '<div class="relay-hd"><h3>今晚开火总控 · ' + list.length + ' 道预计 ' + totalT + 'm 同出锅</h3>' +
      '<button type="button" class="btn-vermilion" data-start-dinner="' + orderAttr + '" style="min-height:36px;font-size:12.5px">一键统筹开火（整桌语音）→</button></div>' +
      '<div class="relay-tracks">';
    list.forEach(function (d) {
      var m = d.mins || 20;
      var w = d.watchMins || Math.round(m * 0.5);
      var startAt = Math.max(0, totalT - m);
      var waitPart = Math.max(0, m - w);
      html += '<div class="relay-track-card">' +
        '<div class="rt-top"><div class="track-name">' + escHtml(d.name) + ' <small>' +
        (startAt === 0 ? ('0m 先开火 · 守锅 ' + w + 'm') : ('出锅前 ' + m + 'm 开始')) + '</small></div>' +
        '<button type="button" class="relay-go-btn" data-focus-dish="' + escHtml(d.slug) + '" data-queue-list="' + orderAttr + '">单做这道 →</button></div>' +
        '<div class="track-bar">';
      if (startAt > 0) html += '<span class="t-seg idle" style="flex:' + startAt + '">待命</span>';
      if (waitPart > 0 && d.stove !== 'wok') {
        var head = Math.min(w, Math.round(m * 0.2));
        var tail = Math.max(0, w - head);
        if (head > 0) html += '<span class="t-seg active" style="flex:' + head + '">前备</span>';
        html += '<span class="t-seg simmer" style="flex:' + waitPart + '">' + waitPart + 'm 慢煮/蒸</span>';
        if (tail > 0) html += '<span class="t-seg active" style="flex:' + tail + '">收尾</span>';
      } else {
        html += '<span class="t-seg active" style="flex:' + m + '">' + m + 'm 制作</span>';
      }
      html += '</div></div>';
    });
    html += '</div><div class="track-ruler" style="margin-left:0"><span>0m</span><span>' + Math.round(totalT / 2) + 'm</span><span>' + totalT + 'm 同出锅</span></div>';

    var compiled = compileDinnerTimeline(slugs);
    if (compiled.phases.length > 1) {
      html += '<div class="dinner-preview-strip"><div class="dps-hd">智能统筹动线 · 全程单页不断麦语音（共 ' + compiled.steps.length + ' 步）</div><div class="dps-flow">' +
        compiled.phases.map(function (p) {
          return '<span class="dps-pill">' + escHtml(p.label) + ' <small class="mono">' + p.count + '步</small></span>';
        }).join('<span class="dps-arr">→</span>') + '</div></div>';
    }
    return html;
  }

  document.addEventListener('click', function (e) {
    var sd = e.target.closest('[data-start-dinner]');
    if (sd) {
      var sls = (sd.getAttribute('data-start-dinner') || '').split(',').filter(Boolean);
      if (!sls.length) return;
      saveJson(KEYS.queue, { slugs: sls, done: [], updatedAt: Date.now() });
      playStampSound();
      if (typeof openDinnerFocus === 'function' && document.getElementById('dinner-focus-dialog')) {
        openDinnerFocus(sls);
      } else {
        location.href = sls[0] + '.html?focus=1&queue=1';
      }
      return;
    }
    var fd = e.target.closest('[data-focus-dish]');
    if (fd) {
      var targetSlug = fd.getAttribute('data-focus-dish');
      var qStr = fd.getAttribute('data-queue-list') || '';
      var qList = qStr ? qStr.split(',').filter(Boolean) : [targetSlug];
      saveJson(KEYS.queue, { slugs: qList, done: [], updatedAt: Date.now() });
      playScaleTick(1.2);
      location.href = targetSlug + '.html?focus=1&queue=1';
    }
  });

  function buildBasketContentHtml() {
    var slugs = Object.keys(basket).filter(function (k) { return Number(basket[k]) > 0 && CMAP[k]; });
    if (!slugs.length) {
      return '<p style="color:var(--dim);text-align:center;padding:22px 0">买菜篮还是空的，在食谱墙或详情页点「+ 篮」加入。</p>';
    }
    var html = '<div class="basket-sec-title"><span>已选菜谱（' + slugs.length + ' 道）</span></div><div class="basket-dishes">';
    slugs.forEach(function (sl) {
      var d = CMAP[sl];
      var m = Number(basket[sl]) || 1;
      var extra = sl === 'liuyang-zhengcai-heji' ? (' · ' + selectedBowls.length + ' 碗') : '';
      html += '<div class="basket-dish-row"><b>' + escHtml(d.name) + extra + '</b><div class="basket-dish-acts">' +
        '<button type="button" data-bm="' + sl + ':1" class="' + (m === 1 ? 'on' : '') + '">1×</button>' +
        '<button type="button" data-bm="' + sl + ':2" class="' + (m === 2 ? 'on' : '') + '">2×</button>' +
        '<button type="button" data-bdel="' + sl + '">移除</button></div></div>';
    });
    var merged = mergeBasketItems();
    var toBuy = merged.filter(function (it) { return !it.isPantry; });
    var skipped = merged.filter(function (it) { return it.isPantry; });
    html += '</div><div class="basket-sec-title"><span>待买清单（' + toBuy.length + ' 项）</span>' +
      '<button type="button" class="link-btn" data-pantry-auto="1">一键跳过家里常备</button></div>';
    ['肉蛋海鲜', '蔬菜菌菇', '乳品烘焙', '调味干货'].forEach(function (z) {
      var items = toBuy.filter(function (it) { return it.zone === z; });
      if (!items.length) return;
      html += '<div class="basket-zone-title">' + z + '（' + items.length + '）</div><ul class="basket-list">';
      items.forEach(function (it) {
        var checked = !!boughtMap[it.name];
        html += '<li class="' + (checked ? 'is-bought' : '') + '">' +
          '<input type="checkbox" data-bbuy="' + escHtml(it.name) + '"' + (checked ? ' checked' : '') + '>' +
          '<span>' + escHtml(it.name) + '</span>' +
          '<button type="button" class="pantry-btn" data-pantry="' + escHtml(it.name) + '">家里有</button>' +
          '<span class="b-amt">' + escHtml(it.amt) + '</span></li>';
      });
      html += '</ul>';
    });
    if (skipped.length) {
      html += '<details class="pantry-fold"><summary>已跳过 ' + skipped.length + ' 项家里常备调料（点此展开恢复）</summary><ul class="basket-list">';
      skipped.forEach(function (it) {
        html += '<li class="is-pantry"><span>' + escHtml(it.name) + '</span>' +
          '<button type="button" class="pantry-btn on" data-pantry="' + escHtml(it.name) + '">放回待买</button>' +
          '<span class="b-amt">' + escHtml(it.amt) + '</span></li>';
      });
      html += '</ul></details>';
    }
    return html;
  }

  function syncBasketUI() {
    var slugs = Object.keys(basket).filter(function (k) { return Number(basket[k]) > 0 && CMAP[k]; });
    Array.prototype.forEach.call(document.querySelectorAll('.basket-count'), function (el) {
      el.textContent = String(slugs.length);
      el.hidden = slugs.length === 0;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.nav-plan-cnt'), function (el) {
      el.textContent = slugs.length ? String(slugs.length) : '';
      el.hidden = slugs.length === 0;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-basket-slug]'), function (btn) {
      var sl = btn.getAttribute('data-basket-slug');
      var added = Number(basket[sl]) > 0;
      btn.setAttribute('aria-pressed', added ? 'true' : 'false');
      if (!btn.hasAttribute('data-keep-label')) {
        var isQuick = btn.classList.contains('quick-basket');
        btn.textContent = isQuick ? (added ? '已加' : '+ 篮') : (added ? '已在篮中' : '+ 买菜篮');
      }
    });
    var dlg = document.getElementById('basket-dialog');
    if (dlg && dlg.open) {
      var bodyEl = document.getElementById('basket-body');
      if (bodyEl) bodyEl.innerHTML = buildBasketContentHtml() + (slugs.length >= 2 ? ('<div style="margin-top:16px">' + buildRelayHtml(slugs) + '</div>') : '');
      var cb = document.getElementById('basket-copy'); if (cb) cb.disabled = !slugs.length;
      var cl = document.getElementById('basket-clear'); if (cl) cl.disabled = !slugs.length;
    }
    var pBox = document.getElementById('plan-basket-body');
    var pRelay = document.getElementById('plan-relay-body');
    if (pBox) pBox.innerHTML = buildBasketContentHtml();
    if (pRelay) pRelay.innerHTML = buildRelayHtml(slugs);
  }

  document.addEventListener('click', function (e) {
    var addBtn = e.target.closest('[data-basket-slug]');
    if (addBtn) {
      e.preventDefault();
      e.stopPropagation();
      var sl = addBtn.getAttribute('data-basket-slug');
      if (addBtn.getAttribute('data-force-add') === '1') {
        basket[sl] = basket[sl] || 1;
        playScaleTick(1.4);
        showToast('已更新买菜篮：' + ((CMAP[sl] || {}).name || sl));
      } else if (Number(basket[sl]) > 0) {
        delete basket[sl];
        playScaleTick(0.6);
        showToast('已移出买菜篮');
      } else {
        basket[sl] = 1;
        playScaleTick(1.4);
        showToast('已加入买菜篮：' + ((CMAP[sl] || {}).name || sl));
      }
      saveJson(KEYS.basket, basket);
      syncBasketUI();
      return;
    }
    var bm = e.target.closest('[data-bm]');
    if (bm) {
      var p = bm.getAttribute('data-bm').split(':');
      basket[p[0]] = Number(p[1]) || 1;
      saveJson(KEYS.basket, basket);
      syncBasketUI();
      return;
    }
    var bdel = e.target.closest('[data-bdel]');
    if (bdel) {
      delete basket[bdel.getAttribute('data-bdel')];
      saveJson(KEYS.basket, basket);
      syncBasketUI();
      return;
    }
    var pbtn = e.target.closest('[data-pantry]');
    if (pbtn) {
      var pn = pbtn.getAttribute('data-pantry');
      if (pantryMap[pn]) delete pantryMap[pn]; else pantryMap[pn] = true;
      saveJson(KEYS.pantry, pantryMap);
      syncBasketUI();
      return;
    }
    if (e.target.closest('[data-pantry-auto]')) {
      var cnt = 0;
      mergeBasketItems().forEach(function (it) {
        if (PANTRY_RE.test(it.name) && !pantryMap[it.name]) { pantryMap[it.name] = true; cnt++; }
      });
      saveJson(KEYS.pantry, pantryMap);
      playWoodCheck(2, 10, true);
      showToast(cnt ? ('已标 ' + cnt + ' 项常备调料家里有') : '常备调料都已标过了');
      syncBasketUI();
      return;
    }
    if (e.target.closest('[data-basket-copy]')) {
      var slugs = Object.keys(basket).filter(function (k) { return Number(basket[k]) > 0 && CMAP[k]; });
      if (!slugs.length) { showToast('买菜篮还是空的'); return; }
      var lines = ['【今晚买菜清单】', '菜谱：' + slugs.map(function (s) {
        return CMAP[s].name + (s === 'liuyang-zhengcai-heji' ? ('(' + selectedBowls.length + '碗)') : '');
      }).join('、')];
      var merged = mergeBasketItems().filter(function (x) { return !x.isPantry; });
      ['肉蛋海鲜', '蔬菜菌菇', '乳品烘焙', '调味干货'].forEach(function (z) {
        var items = merged.filter(function (it) { return it.zone === z; });
        if (!items.length) return;
        lines.push('', '— ' + z + ' —');
        items.forEach(function (it) { lines.push((boughtMap[it.name] ? '[x] ' : '[ ] ') + it.name + '  ' + it.amt); });
      });
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lines.join('\n')).then(function () { showToast('已复制分区买菜清单'); }).catch(function () { showToast('复制失败'); });
      }
      return;
    }
    if (e.target.closest('[data-basket-clear]')) {
      basket = {}; boughtMap = {};
      saveJson(KEYS.basket, basket); saveJson(KEYS.bought, boughtMap);
      syncBasketUI();
      showToast('已清空买菜篮');
    }
  });
  document.addEventListener('change', function (e) {
    var cb = e.target.closest('[data-bbuy]');
    if (!cb) return;
    var k = cb.getAttribute('data-bbuy');
    if (cb.checked) boughtMap[k] = true; else delete boughtMap[k];
    saveJson(KEYS.bought, boughtMap);
    var li = cb.closest('li');
    if (li) li.classList.toggle('is-bought', cb.checked);
    playWoodCheck(cb.checked ? 2 : 0, 99, cb.checked);
  });
  var basketOpenBtn = document.getElementById('basket-open');
  var basketDlg = document.getElementById('basket-dialog');
  var basketCloseBtn = document.getElementById('basket-close');
  if (basketOpenBtn && basketDlg) {
    basketOpenBtn.addEventListener('click', function () {
      if (basketDlg.showModal) basketDlg.showModal(); else basketDlg.setAttribute('open', '');
      syncBasketUI();
    });
    if (basketCloseBtn) basketCloseBtn.addEventListener('click', function () {
      if (basketDlg.close) basketDlg.close(); else basketDlg.removeAttribute('open');
    });
    basketDlg.addEventListener('click', function (e) {
      if (e.target === basketDlg && basketDlg.close) basketDlg.close();
    });
  }

  /* ── 4. 浏阳 19 碗拼碗选菜台同步 ── */
  function syncBowlUI() {
    var bowls = selectedBowls.map(function (id) { return BOWL_MAP[id]; }).filter(Boolean);
    var hasMeat = bowls.some(function (b) { return b.group === 'meat' && b.mins >= 20; });
    var hasVeg = bowls.some(function (b) { return b.group === 'veg' || b.mins <= 15; });
    var n = bowls.length;
    var tip = !n ? '至少勾 1 碗，我来帮你算先荤后素顺序。'
      : (hasMeat && hasVeg ? ('先放耐蒸荤碗蒸 12–15 分，再放快熟素碗/蛋碗同蒸出锅（共 ' + n + ' 碗）。')
      : (hasMeat ? ('全为耐蒸荤碗，一锅同蒸约 25–30 分钟（共 ' + n + ' 碗）。')
      : ('全为快熟素碗/蛋碗，一锅同蒸约 10–15 分钟（共 ' + n + ' 碗）。')));

    Array.prototype.forEach.call(document.querySelectorAll('[data-bowl-id]'), function (cb) {
      var on = selectedBowls.indexOf(cb.getAttribute('data-bowl-id')) >= 0;
      cb.checked = on;
      var wrap = cb.closest('.b-chip, .bp-chip');
      if (wrap) wrap.classList.toggle('is-on', on);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.js-bowl-tip'), function (el) { el.textContent = tip; });
    Array.prototype.forEach.call(document.querySelectorAll('.js-bowl-btn'), function (el) {
      el.textContent = n ? ('仅加这 ' + n + ' 碗 →') : '请先选菜';
      el.disabled = !n;
    });
    var showAllBtn = document.getElementById('bp-show-all');
    var showAll = showAllBtn && showAllBtn.getAttribute('aria-pressed') === 'true';
    var rows = Array.prototype.slice.call(document.querySelectorAll('[data-step-bowl]'));
    if (rows.length) {
      rows.forEach(function (li) {
        li.hidden = (!showAll && n > 0 && selectedBowls.indexOf(li.getAttribute('data-step-bowl')) < 0);
      });
    }
    var ul = document.getElementById('bowl-selected-ings');
    if (ul && LIUYANG) {
      ul.innerHTML = getDishIngs('liuyang-zhengcai-heji').map(function (p) {
        return '<li><label class="ing-row"><input type="checkbox" class="ing-input">' +
          '<span class="ing-check" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>' +
          '<span class="ing-name">' + escHtml(p[0]) + '</span><span class="ing-amt">' + escHtml(p[1]) + '</span></label></li>';
      }).join('');
    }
  }
  document.addEventListener('change', function (e) {
    var cb = e.target.closest('[data-bowl-id]');
    if (!cb) return;
    var bid = cb.getAttribute('data-bowl-id');
    var i = selectedBowls.indexOf(bid);
    if (cb.checked && i < 0) selectedBowls.push(bid);
    else if (!cb.checked && i >= 0) selectedBowls.splice(i, 1);
    saveJson(KEYS.bowls, selectedBowls);
    playScaleTick(cb.checked ? 1.2 : 0.8);
    syncBowlUI();
    syncBasketUI();
  });
  var showAllBowlsBtn = document.getElementById('bp-show-all');
  if (showAllBowlsBtn) {
    showAllBowlsBtn.addEventListener('click', function () {
      var next = showAllBowlsBtn.getAttribute('aria-pressed') !== 'true';
      showAllBowlsBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
      showAllBowlsBtn.textContent = next ? '只看已选小碗' : '查看全部 19 碗';
      syncBowlUI();
    });
  }

  /* ── 5. 上菜盖章 + 特级金徽点亮 + 16 周烟火热力日历 ── */
  function latestLogFor(slug) { return cookLogs.find(function (l) { return l.slug === slug; }) || null; }
  function hasMasterStamp(slug) { return cookLogs.some(function (l) { return l.slug === slug && l.stamp === '特级封神'; }); }

  function syncMasterBadgesAndNotes() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-master-badge]'), function (el) {
      el.hidden = !hasMasterStamp(el.getAttribute('data-master-badge'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-back-note]'), function (el) {
      var lg = latestLogFor(el.getAttribute('data-back-note'));
      el.innerHTML = lg
        ? ('<b>上次 · ' + escHtml(lg.date.slice(5)) + '（' + escHtml(lg.stamp) + '）</b><br>' + escHtml(lg.note || '已打卡记录。'))
        : '还没做过？做完点「盖章记一笔」，封神会点亮右上角特级金徽。';
    });
    var memo = document.getElementById('last-memo-banner');
    if (memo) {
      var lg2 = latestLogFor(memo.getAttribute('data-slug'));
      if (lg2) {
        memo.hidden = false;
        var cls = lg2.stamp === '特级封神' ? 'stamp is-gold' : 'stamp';
        memo.innerHTML = '<span class="' + cls + '">' + escHtml(lg2.stamp) + ' · ' + escHtml(lg2.date.slice(5)) + '</span><span>上次手记：' + escHtml(lg2.note || '顺利出锅。') + '</span>';
      } else {
        memo.hidden = true;
      }
    }
  }
  function renderChefRankCard() {
    var el = document.getElementById('chef-rank-card');
    if (!el) return;
    var masterSet = {};
    cookLogs.forEach(function (l) { if (l.stamp === '特级封神') masterSet[l.slug] = true; });
    var mCnt = Object.keys(masterSet).length;
    var total = cookLogs.length;
    var tiers = [
      { min: 0, badge: '初', name: '灶台新秀', desc: '点亮第 1 道「特级封神」即可晋升掌勺小当家' },
      { min: 1, badge: '掌', name: '掌勺小当家', desc: '已征服 ' + mCnt + ' 道招牌菜，集满 3 道封神晋升御膳名厨' },
      { min: 3, badge: '御', name: '御膳名厨', desc: '火候纯熟！再封神 ' + Math.max(0, 6 - mCnt) + ' 道即可加冕特级厨师' },
      { min: 6, badge: '特', name: '特级厨师', desc: '青龙徽章满耀加冕 · 已累计开火 ' + total + ' 次！' },
    ];
    var tier = tiers[0];
    var nextMin = 1;
    for (var i = tiers.length - 1; i >= 0; i--) {
      if (mCnt >= tiers[i].min) {
        tier = tiers[i];
        nextMin = tiers[i + 1] ? tiers[i + 1].min : tiers[i].min;
        break;
      }
    }
    var pct = tier.min >= 6 ? 100 : Math.min(100, Math.round(((mCnt - tier.min) / Math.max(1, nextMin - tier.min)) * 100));
    el.classList.toggle('is-grandmaster', mCnt >= 6);
    el.innerHTML =
      '<div class="crc-badge">' + tier.badge + '</div>' +
      '<div class="crc-body">' +
      '<div class="crc-title-row"><b>当前段位：' + tier.name + '</b>' +
      '<span class="stamp' + (mCnt >= 6 ? ' is-gold' : '') + '">封神 ' + mCnt + ' 道</span></div>' +
      '<div class="crc-sub">' + escHtml(tier.desc) + '</div>' +
      '<div class="crc-bar"><i style="width:' + pct + '%"></i></div></div>';
  }
  function renderJournal() {
    renderChefRankCard();
    var grid = document.getElementById('heat-grid');
    if (!grid) return;
    var byDate = {}, bySlug = {}, monthCnt = 0;
    var mp = todayStr().slice(0, 7);
    cookLogs.forEach(function (l) {
      byDate[l.date] = (byDate[l.date] || 0) + 1;
      bySlug[l.slug] = (bySlug[l.slug] || 0) + 1;
      if (String(l.date).indexOf(mp) === 0) monthCnt++;
    });
    var topSlug = Object.keys(bySlug).sort(function (a, b) { return bySlug[b] - bySlug[a]; })[0];
    var tEl = document.getElementById('jk-total'), mEl = document.getElementById('jk-month'), tpEl = document.getElementById('jk-top');
    if (tEl) tEl.textContent = String(cookLogs.length);
    if (mEl) mEl.textContent = String(monthCnt);
    if (tpEl) tpEl.textContent = topSlug && CMAP[topSlug] ? CMAP[topSlug].name : '—';

    var now = new Date();
    var start = new Date(now);
    start.setDate(now.getDate() - ((now.getDay() + 6) % 7) - 15 * 7);
    var wds = ['一', '二', '三', '四', '五', '六', '日'];
    var cells = '';
    for (var r = 0; r < 7; r++) {
      cells += '<span class="heat-wd">' + (r % 2 === 0 ? wds[r] : '') + '</span>';
      for (var c = 0; c < 16; c++) {
        var d = new Date(start);
        d.setDate(start.getDate() + c * 7 + r);
        var ds = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        var cnt = byDate[ds] || 0;
        var lv = cnt >= 3 ? ' lv3' : (cnt === 2 ? ' lv2' : (cnt === 1 ? ' lv1' : ''));
        cells += '<span class="hcell' + lv + '" title="' + ds + ' · ' + cnt + ' 次"></span>';
      }
    }
    grid.innerHTML = cells;

    var rankUl = document.getElementById('rank-list');
    if (rankUl) {
      var ranked = Object.keys(bySlug).sort(function (a, b) { return bySlug[b] - bySlug[a]; });
      rankUl.innerHTML = ranked.length
        ? ranked.slice(0, 6).map(function (sl, i) {
          return '<li class="rank-row"><a href="' + sl + '.html"><b>' + (i + 1) + '. ' + escHtml((CMAP[sl] || {}).name || sl) + '</b></a><span class="stamp">' + bySlug[sl] + ' 次</span></li>';
        }).join('')
        : '<li style="color:var(--dim);font-size:13px">还没有下厨记录，做完点「盖章记一笔」这里会排出拿手菜。</li>';
    }
    var logUl = document.getElementById('log-list');
    if (logUl) {
      logUl.innerHTML = cookLogs.length
        ? cookLogs.slice(0, 20).map(function (l) {
          var sCls = l.stamp === '特级封神' ? 'stamp is-gold' : 'stamp';
          return '<li class="log-row"><div class="log-top"><div><b>' + escHtml(l.name) + '</b> <span class="mono" style="font-size:11.5px;color:var(--dim)">' + escHtml(l.date) + '</span></div>' +
            '<div style="display:flex;align-items:center;gap:6px"><span class="' + sCls + '">' + escHtml(l.stamp) + '</span><button type="button" class="log-del" data-log-del="' + escHtml(l.id) + '">删除</button></div></div>' +
            (l.note ? ('<p class="log-note">' + escHtml(l.note) + '</p>') : '') + '</li>';
        }).join('')
        : '<li style="color:var(--dim);font-size:13px">这里还是空的，今晚开火做第一道吧。</li>';
    }
  }
  document.addEventListener('click', function (e) {
    var del = e.target.closest('[data-log-del]');
    if (!del) return;
    cookLogs = cookLogs.filter(function (l) { return String(l.id) !== String(del.getAttribute('data-log-del')); });
    saveJson(KEYS.logs, cookLogs);
    renderJournal(); syncMasterBadgesAndNotes();
    showToast('已删除这条手记');
  });

  var stampDlg = document.getElementById('stamp-dialog');
  var stampSaveBtn = document.getElementById('stamp-save');
  var stampShareBtn = document.getElementById('stamp-share-btn');
  var stampCloseBtn = document.getElementById('stamp-close');
  var stampNoteIn = document.getElementById('stamp-note');
  var activeStamp = '特级封神', activeStampSlug = '';
  function openStampDialog(sl) {
    if (!stampDlg || !CMAP[sl]) return;
    activeStampSlug = sl; activeStamp = '特级封神';
    var t = document.getElementById('stamp-dish-name'); if (t) t.textContent = CMAP[sl].name;
    Array.prototype.forEach.call(stampDlg.querySelectorAll('.stamp-opt'), function (b) { b.classList.toggle('on', b.getAttribute('data-stamp') === activeStamp); });
    if (stampNoteIn) stampNoteIn.value = '';
    if (stampDlg.showModal) stampDlg.showModal(); else stampDlg.setAttribute('open', '');
  }
  document.addEventListener('click', function (e) {
    var ob = e.target.closest('[data-open-stamp]');
    if (ob) { openStampDialog(ob.getAttribute('data-open-stamp')); return; }
    var opt = e.target.closest('.stamp-opt');
    if (opt && stampDlg) {
      activeStamp = opt.getAttribute('data-stamp') || '特级封神';
      Array.prototype.forEach.call(stampDlg.querySelectorAll('.stamp-opt'), function (b) { b.classList.toggle('on', b === opt); });
      playScaleTick(1.1);
    }
  });
  if (stampCloseBtn && stampDlg) stampCloseBtn.addEventListener('click', function () { if (stampDlg.close) stampDlg.close(); else stampDlg.removeAttribute('open'); });
  if (stampDlg) stampDlg.addEventListener('click', function (e) { if (e.target === stampDlg && stampDlg.close) stampDlg.close(); });
  if (stampShareBtn) {
    stampShareBtn.addEventListener('click', function () {
      var noteVal = stampNoteIn ? stampNoteIn.value.trim() : '';
      if (stampDlg && stampDlg.close) stampDlg.close();
      openShareCardDialog(activeStampSlug, activeStamp, noteVal);
    });
  }
  /* ── 「一印封神」震撼大招盖章演出（320px 青龙大印俯冲砸案 + 闪屏震屏 + 双波双光 + 1.85s 可跳过） ── */
  var stampFxTimers = [];
  var stampFxEl = null;
  function clearStampFx() {
    stampFxTimers.forEach(function (id) { clearTimeout(id); });
    stampFxTimers = [];
    root.classList.remove('is-stamp-active');
    if (stampFxEl) {
      stampFxEl.classList.remove('is-show', 'is-out', 'is-master');
      stampFxEl.hidden = true;
    }
  }
  function cloneDragonCrestSvgHtml() {
    var src = document.querySelector('#master-splash .ms-crest-svg');
    if (!src) return '';
    var raw = src.outerHTML;
    // 替换内部 defs 渐变与 clipPath ID，避免与开屏 DOM 冲突导致渐变失效
    return raw.replace(/id="ms-/g, 'id="sfx-').replace(/url\(#ms-/g, 'url(#sfx-');
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && stampFxEl && !stampFxEl.hidden) clearStampFx();
  });
  function playStampCeremony(stampText, dishTitle, noteText) {
    var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) return;
    if (!stampFxEl) {
      stampFxEl = document.createElement('div');
      stampFxEl.id = 'stamp-fx-overlay';
      stampFxEl.className = 'stamp-fx-overlay';
      stampFxEl.setAttribute('role', 'status');
      stampFxEl.setAttribute('aria-live', 'polite');
      stampFxEl.addEventListener('click', clearStampFx);
      document.body.appendChild(stampFxEl);
    }
    clearStampFx();
    var isMaster = stampText === '特级封神';
    var chefSeal = String((SITE_CFG && SITE_CFG.chefSeal) || 'AI了喵');
    var sparkCnt = isMaster ? 32 : 12;
    var sparksHtml = '';
    for (var i = 0; i < sparkCnt; i++) {
      var ang = (Math.PI * 2 * i) / sparkCnt + (i % 2 ? 0.13 : -0.09);
      var dist = (isMaster ? 180 : 108) + (i % 4) * (isMaster ? 48 : 24);
      var tx = (Math.cos(ang) * dist).toFixed(1);
      var ty = (Math.sin(ang) * dist).toFixed(1);
      var sz = (isMaster ? 4.5 : 4) + (i % 4) * (isMaster ? 1.8 : 1.2);
      var dl = ((i % 6) * 0.028).toFixed(3);
      sparksHtml += '<i class="sfx-spark" style="--tx:' + tx + 'px;--ty:' + ty + 'px;--sz:' + sz + 'px;--dl:' + dl + 's"></i>';
    }
    var subText = noteText ? String(noteText).slice(0, 32) : (isMaster ? '青龙金徽已点亮 · 趁热上桌开动！' : ('已记入手记 · ' + todayStr()));
    if (isMaster) {
      var dragonSvg = cloneDragonCrestSvgHtml();
      stampFxEl.innerHTML =
        '<div class="sfx-flash" aria-hidden="true"></div>' +
        '<div class="sfx-stage">' +
        '<div class="sfx-rays sfx-rays-a" aria-hidden="true"></div>' +
        '<div class="sfx-rays sfx-rays-b" aria-hidden="true"></div>' +
        '<div class="sfx-ring sfx-ring-1" aria-hidden="true"></div>' +
        '<div class="sfx-ring sfx-ring-2" aria-hidden="true"></div>' +
        '<div class="sfx-sparks" aria-hidden="true">' + sparksHtml + '</div>' +
        '<div class="sfx-dragon-seal">' + (dragonSvg || '<div class="sfx-stamp-txt">特</div>') + '</div>' +
        '<div class="sfx-banner">' +
        '<div class="sfx-banner-title">特级封神</div>' +
        '<div class="sfx-banner-meta">' +
        '<span class="sfx-banner-dish">《' + escHtml(dishTitle) + '》</span>' +
        '<span class="sfx-seal-mark is-red">' + escHtml(chefSeal) + ' · ' + escHtml(todayStr().slice(5)) + '</span></div>' +
        '<div class="sfx-banner-note">' + escHtml(subText) + '</div>' +
        '</div></div>' +
        '<span class="sfx-skip-tip">轻点任意处跳过</span>';
    } else {
      stampFxEl.innerHTML =
        '<div class="sfx-stage">' +
        '<div class="sfx-ring sfx-ring-1" aria-hidden="true"></div>' +
        '<div class="sfx-sparks" aria-hidden="true">' + sparksHtml + '</div>' +
        '<div class="sfx-stamp">' +
        '<span class="sfx-stamp-txt">' + escHtml(stampText) + '</span>' +
        '<span class="sfx-seal-mark">' + escHtml(chefSeal) + ' · ' + escHtml(todayStr().slice(5)) + '</span></div>' +
        '<div class="sfx-caption"><b>《' + escHtml(dishTitle) + '》</b><span>' + escHtml(subText) + '</span></div></div>';
    }
    stampFxEl.classList.toggle('is-master', isMaster);
    root.classList.add('is-stamp-active');
    stampFxEl.hidden = false;
    void stampFxEl.offsetWidth;
    stampFxEl.classList.add('is-show');
    var outAt = isMaster ? 1480 : 1080;
    var endAt = isMaster ? 1860 : 1420;
    stampFxTimers.push(setTimeout(function () {
      if (stampFxEl) stampFxEl.classList.add('is-out');
    }, outAt));
    stampFxTimers.push(setTimeout(clearStampFx, endAt));
  }

  if (stampSaveBtn && stampDlg) {
    stampSaveBtn.addEventListener('click', function () {
      var d = CMAP[activeStampSlug]; if (!d) return;
      var noteVal = stampNoteIn ? stampNoteIn.value.trim() : '';
      cookLogs.unshift({ id: String(Date.now()), slug: activeStampSlug, name: d.name, date: todayStr(), stamp: activeStamp, note: noteVal });
      saveJson(KEYS.logs, cookLogs);
      if (activeStamp === '特级封神') playMasterStampSound();
      else playStampSound();
      if (stampDlg.close) stampDlg.close(); else stampDlg.removeAttribute('open');
      syncMasterBadgesAndNotes(); renderJournal();
      playStampCeremony(activeStamp, d.name, noteVal);
      if (activeStamp === '特级封神' && typeof triggerDishGlow === 'function') triggerDishGlow(true);
    });
  }

  /* ── 彩蛋1b：纯前端 Canvas「特级料理分享卡 PNG」生成器 ── */
  var shareDlg = document.getElementById('share-card-dialog');
  var shareClose = document.getElementById('share-card-close');
  var shareDownload = document.getElementById('share-card-download');
  var shareCanvas = document.getElementById('share-card-canvas');
  var shareCurSlug = '';

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var chars = String(text || '').split('');
    var line = '', lines = 0;
    for (var i = 0; i < chars.length; i++) {
      var testLine = line + chars[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        lines++;
        if (maxLines && lines >= maxLines) return y + lineHeight;
        line = chars[i];
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) ctx.fillText(line, x, y);
    return y + lineHeight;
  }
  function drawShareCardPoster(dish, stampText, noteText) {
    if (!shareCanvas) return;
    var ctx = shareCanvas.getContext('2d');
    var W = 750, H = 1120;
    var fontStack = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
    var chefSeal = String((SITE_CFG && SITE_CFG.chefSeal) || 'AI了喵');
    var brandTitle = String((SITE_CFG && SITE_CFG.brandTitle) || '中华家常菜谱');

    // 宣纸暖底 + 细框
    ctx.fillStyle = '#F5F1E8';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#17120E';
    ctx.fillRect(0, 0, W, 24);
    ctx.fillStyle = '#D4A24B';
    for (var fx = 8; fx < W; fx += 28) ctx.fillRect(fx, 8, 14, 8);
    ctx.strokeStyle = '#C9963A';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 42, W - 48, H - 66);
    ctx.strokeStyle = '#DFD5C3';
    ctx.lineWidth = 1;
    ctx.strokeRect(32, 50, W - 64, H - 82);

    function finishText(imgLoaded) {
      // 味型竖牌
      ctx.fillStyle = '#B42823';
      ctx.fillRect(56, 72, 34, 72);
      ctx.strokeStyle = '#EAC26E';
      ctx.lineWidth = 2;
      ctx.strokeRect(56, 72, 34, 72);
      ctx.fillStyle = '#FFFDF5';
      ctx.font = '700 18px ' + fontStack;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var pq = String(dish.plaque || '家常');
      ctx.fillText(pq.charAt(0) || '特', 73, 96);
      ctx.fillText(pq.charAt(1) || '级', 73, 124);

      // 菜名与元信息
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#1C1816';
      ctx.font = '700 44px ' + fontStack;
      ctx.fillText(dish.name, 48, 560);

      // 印章标签
      var stLabel = stampText || '特级封神';
      ctx.font = '700 20px ' + fontStack;
      var stW = ctx.measureText(stLabel).width + 28;
      ctx.fillStyle = stLabel === '特级封神' ? '#191512' : '#F9E8E7';
      ctx.fillRect(W - 48 - stW, 566, stW, 38);
      ctx.strokeStyle = stLabel === '特级封神' ? '#EAC26E' : '#B42823';
      ctx.lineWidth = 2;
      ctx.strokeRect(W - 48 - stW, 566, stW, 38);
      ctx.fillStyle = stLabel === '特级封神' ? '#F6DC99' : '#B42823';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stLabel, W - 48 - stW / 2, 585);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#6F6457';
      ctx.font = '600 21px ' + fontStack;
      ctx.fillText(dish.mins + ' 分钟  ·  ' + dish.diff + '  ·  ' + dish.serve, 48, 618);

      // 金色分隔线
      ctx.strokeStyle = '#C9963A';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(48, 658); ctx.lineTo(W - 48, 658); ctx.stroke();

      // 一句话秘诀
      ctx.fillStyle = '#B42823';
      ctx.font = '700 20px ' + fontStack;
      ctx.fillText('核心秘诀', 48, 678);
      ctx.fillStyle = '#2B2520';
      ctx.font = '500 23px ' + fontStack;
      var nextY = wrapCanvasText(ctx, dish.intro || dish.shortTip || '', 48, 712, W - 96, 34, 2);

      // 关键配料（前 8 项，两列）
      var ingY = Math.max(792, nextY + 14);
      ctx.fillStyle = '#B42823';
      ctx.font = '700 20px ' + fontStack;
      ctx.fillText('主要配料', 48, ingY);
      ctx.font = '500 19px ' + fontStack;
      ctx.fillStyle = '#4A423A';
      var ings = (dish.ings || []).slice(0, 8);
      ings.forEach(function (pair, i) {
        var col = i % 2, row = Math.floor(i / 2);
        var ix = 48 + col * 332;
        var iy = ingY + 34 + row * 31;
        ctx.fillText('· ' + pair[0] + ' ' + pair[1], ix, iy);
      });

      // 手记笔记框
      if (noteText) {
        ctx.fillStyle = '#FCF8EC';
        ctx.fillRect(48, 956, W - 96, 62);
        ctx.strokeStyle = '#E0CFA3';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(48, 956, W - 96, 62);
        ctx.fillStyle = '#4A3B1B';
        ctx.font = '500 19px ' + fontStack;
        wrapCanvasText(ctx, '手记：' + noteText, 64, 976, W - 128, 26, 2);
      }

      // 底部品牌 + 迷你青龙金徽 + 朱砂方印
      ctx.fillStyle = '#6F6457';
      ctx.font = '600 18px ' + fontStack;
      ctx.fillText(brandTitle + '  ·  ' + todayStr(), 48, 1048);

      // 朱砂方印
      ctx.font = '700 18px ' + fontStack;
      var sealW = Math.max(82, ctx.measureText(chefSeal).width + 24);
      var sealX = W - 48 - sealW;
      ctx.fillStyle = '#B42823';
      ctx.fillRect(sealX, 1035, sealW, 38);
      ctx.strokeStyle = '#EAC26E';
      ctx.lineWidth = 2;
      ctx.strokeRect(sealX, 1035, sealW, 38);
      ctx.fillStyle = '#FFF8E6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(chefSeal, sealX + sealW / 2, 1054);

      // 迷你青龙徽章
      var bx = sealX - 32, by = 1054;
      ctx.beginPath(); ctx.arc(bx, by, 21, 0, Math.PI * 2);
      ctx.fillStyle = '#185C3D'; ctx.fill();
      ctx.strokeStyle = '#EAC26E'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#F2D280'; ctx.fill();
      ctx.fillStyle = '#B42823'; ctx.font = '700 18px ' + fontStack;
      ctx.fillText('特', bx, by + 1);
      if (!imgLoaded) {
        ctx.fillStyle = '#DFD5C3';
        ctx.font = '600 22px ' + fontStack;
        ctx.fillText('私房菜牌', W / 2, 300);
      }
    }

    var img = new Image();
    img.onload = function () {
      var sx = 0, sy = 0, sw = img.width, sh = img.height;
      var targetRatio = (W - 96) / 480;
      var imgRatio = sw / Math.max(1, sh);
      if (imgRatio > targetRatio) { sw = sh * targetRatio; sx = (img.width - sw) / 2; }
      else { sh = sw / targetRatio; sy = (img.height - sh) / 2; }
      ctx.save();
      ctx.beginPath(); ctx.rect(48, 62, W - 96, 480); ctx.clip();
      ctx.drawImage(img, sx, sy, sw, sh, 48, 62, W - 96, 480);
      ctx.restore();
      ctx.strokeStyle = '#C9963A'; ctx.lineWidth = 2; ctx.strokeRect(48, 62, W - 96, 480);
      finishText(true);
    };
    img.onerror = function () {
      ctx.fillStyle = '#221B15';
      ctx.fillRect(48, 62, W - 96, 480);
      ctx.strokeStyle = '#C9963A'; ctx.lineWidth = 2; ctx.strokeRect(48, 62, W - 96, 480);
      finishText(false);
    };
    img.src = dish.heroImgPath || dish.imgPath;
  }
  function openShareCardDialog(sl, stampText, noteText) {
    var d = CMAP[sl];
    if (!d || !shareDlg) return;
    shareCurSlug = sl;
    var lg = latestLogFor(sl);
    drawShareCardPoster(d, stampText || (lg ? lg.stamp : '特级封神'), noteText != null ? noteText : (lg ? lg.note : ''));
    if (shareDlg.showModal) shareDlg.showModal(); else shareDlg.setAttribute('open', '');
  }
  if (shareClose && shareDlg) shareClose.addEventListener('click', function () { if (shareDlg.close) shareDlg.close(); else shareDlg.removeAttribute('open'); });
  if (shareDlg) shareDlg.addEventListener('click', function (e) { if (e.target === shareDlg && shareDlg.close) shareDlg.close(); });
  if (shareDownload && shareCanvas) {
    shareDownload.addEventListener('click', function () {
      try {
        var url = shareCanvas.toDataURL('image/png');
        var a = document.createElement('a');
        a.href = url;
        a.download = (shareCurSlug || 'recipe') + '-special-card.png';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        playStampSound();
        showToast('已下载特级食谱分享卡 PNG！');
      } catch (err) {
        showToast('当前环境不支持直接导出图片');
      }
    });
  }

  /* ── 6. 持久化跨页多路倒计时器（到时播铜铃 + AI 了喵提醒） ── */
  var timers = loadJson(KEYS.timers, []);
  if (!Array.isArray(timers)) timers = [];
  var nextTimerId = timers.reduce(function (mx, t) { return Math.max(mx, (t.id || 0) + 1); }, 1);
  var tickHandle = null;
  function saveTimers() { saveJson(KEYS.timers, timers); }
  function timerRem(t) { return t.done ? 0 : (t.running && t.endAt ? Math.max(0, (t.endAt - Date.now()) / 1000) : Math.max(0, Number(t.pausedRem) || 0)); }
  function formatClock(sec) {
    var s = Math.max(0, Math.ceil(sec));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    var pad = function (x) { return x < 10 ? '0' + x : String(x); };
    return h > 0 ? (h + ':' + pad(m) + ':' + pad(r)) : (pad(m) + ':' + pad(r));
  }
  function renderTimers() {
    var dock = document.getElementById('timer-dock');
    var fbar = document.getElementById('focus-timer-bar');
    var dfTbar = document.getElementById('df-timer-bar');
    if (dock) {
      dock.hidden = timers.length === 0;
      dock.innerHTML = '';
      timers.forEach(function (t) {
        var rem = timerRem(t);
        var card = document.createElement('div');
        card.className = 'timer-card' + (t.done ? ' is-done' : '');
        var pct = t.total > 0 ? Math.max(0, Math.min(100, (rem / t.total) * 100)) : 0;
        card.innerHTML = '<div class="timer-top"><span class="timer-title">' + escHtml(t.done ? (t.label + '（到时）') : t.label) +
          '</span><span class="timer-clock">' + formatClock(rem) + '</span></div>' +
          '<div class="timer-prog"><i style="width:' + pct + '%"></i></div>' +
          '<div class="timer-btns"><button type="button" data-t-act="toggle" data-tid="' + t.id + '">' + (t.done ? '重来' : (t.running ? '暂停' : '继续')) +
          '</button><button type="button" data-t-act="plus" data-tid="' + t.id + '">+1分</button>' +
          '<button type="button" class="t-del" data-t-act="del" data-tid="' + t.id + '">关闭</button></div>';
        dock.appendChild(card);
      });
    }
    if (fbar) {
      fbar.hidden = timers.length === 0;
      fbar.innerHTML = '';
      timers.forEach(function (t) {
        var rem = timerRem(t);
        var chip = document.createElement('div');
        chip.className = 'ft-chip' + (t.done ? ' is-done' : '');
        chip.innerHTML = '<span>' + escHtml(t.label) + '</span><span class="ft-clock">' + (t.done ? '已到时' : formatClock(rem)) + '</span>' +
          '<button type="button" data-t-act="toggle" data-tid="' + t.id + '">' + (t.done ? '重来' : (t.running ? '暂停' : '继续')) + '</button>' +
          '<button type="button" data-t-act="del" data-tid="' + t.id + '">×</button>';
        fbar.appendChild(chip);
      });
    }
    if (dfTbar) {
      dfTbar.hidden = timers.length === 0;
      dfTbar.innerHTML = '';
      timers.forEach(function (t) {
        var rem = timerRem(t);
        var chip = document.createElement('div');
        chip.className = 'ft-chip' + (t.done ? ' is-done' : '');
        chip.innerHTML = '<span>' + escHtml(t.label) + '</span><span class="ft-clock">' + (t.done ? '已到时' : formatClock(rem)) + '</span>' +
          '<button type="button" data-t-act="toggle" data-tid="' + t.id + '">' + (t.done ? '重来' : (t.running ? '暂停' : '继续')) + '</button>' +
          '<button type="button" data-t-act="del" data-tid="' + t.id + '">×</button>';
        dfTbar.appendChild(chip);
      });
    }
  }
  function ensureTick() {
    if (tickHandle) return;
    tickHandle = setInterval(function () {
      var anyRunning = false, changed = false;
      timers.forEach(function (t) {
        if (!t.running || t.done) return;
        anyRunning = true;
        var rem = timerRem(t);
        var si = Math.ceil(rem);
        if (si <= 3 && si >= 1 && t._lastBeep !== si) { t._lastBeep = si; playTone(si === 1 ? 880 : 660, 0, 0.08, 'sine', 0.22); }
        if (rem <= 0) {
          t.running = false; t.done = true; t.pausedRem = 0; t.endAt = null; changed = true;
          playChefBell();
          if (voiceOn) setTimeout(function () { playVoiceKey('_cue:timer_done', '时间到啦，快看看锅里的火候', null, true); }, 420);
          showToast(t.label + ' 时间到啦！');
        }
      });
      if (changed) saveTimers();
      if (!anyRunning) { clearInterval(tickHandle); tickHandle = null; }
      renderTimers();
    }, 300);
  }
  document.addEventListener('click', function (e) {
    var chip = e.target.closest('.timer-chip');
    if (chip) {
      var secs = parseInt(chip.getAttribute('data-seconds'), 10);
      var lbl = chip.getAttribute('data-label') || '倒计时';
      if (secs > 0) {
        var ex = timers.find(function (t) { return t.label === lbl && !t.done; });
        if (ex) { ex.total = secs; ex.endAt = Date.now() + secs * 1000; ex.pausedRem = secs; ex.running = true; ex._lastBeep = null; }
        else timers.push({ id: nextTimerId++, label: lbl, total: secs, endAt: Date.now() + secs * 1000, pausedRem: secs, running: true, done: false });
        saveTimers(); ensureTick(); renderTimers();
        showToast('已开始计时：' + lbl);
      }
      return;
    }
    var btn = e.target.closest('[data-t-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-t-act'), tid = Number(btn.getAttribute('data-tid'));
    var t = timers.find(function (x) { return x.id === tid; });
    if (!t) return;
    if (act === 'del') timers = timers.filter(function (x) { return x.id !== tid; });
    else if (act === 'plus') { var nr = timerRem(t) + 60; t.total += 60; t.done = false; t.running = true; t.endAt = Date.now() + nr * 1000; t.pausedRem = nr; t._lastBeep = null; }
    else if (act === 'toggle') {
      if (t.done) { t.done = false; t.running = true; t.endAt = Date.now() + t.total * 1000; t.pausedRem = t.total; t._lastBeep = null; }
      else if (t.running) { t.pausedRem = timerRem(t); t.running = false; t.endAt = null; }
      else { t.running = true; t.endAt = Date.now() + (t.pausedRem || 0) * 1000; }
    }
    saveTimers(); ensureTick(); renderTimers();
  });
  function controlTimersByVoice(action) {
    if (!timers.length) return null;
    var i, t;
    if (action === 'pause') {
      for (i = timers.length - 1; i >= 0; i--) {
        if (timers[i].running && !timers[i].done) {
          t = timers[i];
          t.pausedRem = timerRem(t); t.running = false; t.endAt = null;
          saveTimers(); renderTimers();
          return '已暂停「' + t.label + '」';
        }
      }
      return null;
    }
    if (action === 'resume') {
      for (i = timers.length - 1; i >= 0; i--) {
        if (!timers[i].running && !timers[i].done && (timers[i].pausedRem || 0) > 0) {
          t = timers[i];
          t.running = true; t.endAt = Date.now() + t.pausedRem * 1000;
          saveTimers(); ensureTick(); renderTimers();
          return '已继续「' + t.label + '」';
        }
      }
      return null;
    }
    if (action === 'plus1') {
      t = timers[timers.length - 1];
      var nr = timerRem(t) + 60;
      t.total += 60; t.done = false; t.running = true;
      t.endAt = Date.now() + nr * 1000; t.pausedRem = nr; t._lastBeep = null;
      saveTimers(); ensureTick(); renderTimers();
      return '已给「' + t.label + '」加 1 分钟';
    }
    if (action === 'clear') {
      var doneCnt = timers.filter(function (x) { return x.done; }).length;
      if (doneCnt) {
        timers = timers.filter(function (x) { return !x.done; });
        saveTimers(); renderTimers();
        return '已关闭 ' + doneCnt + ' 个到时计时';
      }
      var removed = timers.pop();
      saveTimers(); renderTimers();
      return removed ? ('已关闭「' + removed.label + '」') : null;
    }
    return null;
  }
  if (timers.some(function (t) { return t.running && !t.done; })) ensureTick();
  renderTimers();

  /* ── 7. 首页 5 页签 / 定制下拉筛选 / 点菜栏 / 冰箱找菜 / 三段揭盖抽签 ── */
  var TAB_ORDER = ['recipes', 'order', 'plan', 'journal', 'fridge'];
  var curTabName = 'recipes';
  var navIndicator = document.getElementById('nav-indicator');
  var mainNav = document.getElementById('main-nav');
  var viewBtns = Array.prototype.slice.call(document.querySelectorAll('[data-view-tab]'));
  var viewPanels = Array.prototype.slice.call(document.querySelectorAll('[data-view-panel]'));
  function moveNavIndicator(btn) {
    if (!navIndicator || !btn || !mainNav) return;
    navIndicator.style.width = btn.offsetWidth + 'px';
    navIndicator.style.transform = 'translateX(' + btn.offsetLeft + 'px)';
    if (mainNav.scrollWidth > mainNav.clientWidth && btn.scrollIntoView) {
      btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }
  }
  function switchView(name, scroll, isUserClick) {
    if (!viewPanels.length) return;
    var oldIdx = TAB_ORDER.indexOf(curTabName);
    var newIdx = TAB_ORDER.indexOf(name);
    var dirCls = newIdx >= oldIdx ? 'panel-enter-next' : 'panel-enter-prev';
    curTabName = name;
    viewPanels.forEach(function (sec) {
      var match = sec.getAttribute('data-view-panel') === name;
      sec.hidden = !match;
      sec.classList.remove('panel-enter-next', 'panel-enter-prev');
      if (match && isUserClick) { void sec.offsetWidth; sec.classList.add(dirCls); }
    });
    var activeBtn = null;
    viewBtns.forEach(function (b) {
      var on = b.getAttribute('data-view-tab') === name;
      b.classList.toggle('active', on);
      if (on) activeBtn = b;
    });
    if (activeBtn) moveNavIndicator(activeBtn);
    if (isUserClick) playScaleTick(1.12);
    if (name === 'plan') syncBasketUI();
    if (name === 'journal') renderJournal();
    if (name === 'fridge') renderFridgePage();
    if (name === 'order') renderOrderMenu();
    else syncOrderTray();
    if (name === 'recipes' && location.hash) history.replaceState(null, '', location.pathname + location.search);
    else if (name !== 'recipes' && location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
    if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  if (viewBtns.length) {
    viewBtns.forEach(function (b) {
      b.addEventListener('click', function () { switchView(b.getAttribute('data-view-tab'), true, true); });
    });
    var ih = (location.hash || '').replace('#', '');
    if (ih === 'fridge' || ih === 'plan' || ih === 'journal' || ih === 'order') switchView(ih, false, false);
    else requestAnimationFrame(function () { moveNavIndicator(document.querySelector('[data-view-tab].active')); });
    window.addEventListener('resize', function () { moveNavIndicator(document.querySelector('[data-view-tab].active')); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { moveNavIndicator(document.querySelector('[data-view-tab].active')); });
    }
  }

  // 定制宣纸/黑漆下拉菜单筛选 + 排序 + 卡片墙/名录表切换
  var qIn = document.getElementById('q');
  var qClear = document.getElementById('q-clear');
  var ddBackdrop = document.getElementById('dd-backdrop');
  var ddEls = Array.prototype.slice.call(document.querySelectorAll('.c-dd'));
  var activeFiltersEl = document.getElementById('active-filters');
  var filterState = { cat: 'all', stove: 'all', time: 'all' };
  var filterDefaults = { cat: '全部分类', stove: '全部厨具', time: '默认序 · 全耗时' };
  var filterLabels = { cat: '全部分类', stove: '全部厨具', time: '默认序 · 全耗时' };
  var openDdEl = null;

  function closeAllDd() {
    ddEls.forEach(function (dd) {
      var btn = dd.querySelector('.c-dd-btn');
      var pop = dd.querySelector('.c-dd-pop');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      if (pop) pop.hidden = true;
    });
    if (ddBackdrop) ddBackdrop.hidden = true;
    openDdEl = null;
  }
  function openDd(dd) {
    if (openDdEl === dd) { closeAllDd(); return; }
    closeAllDd();
    var btn = dd.querySelector('.c-dd-btn');
    var pop = dd.querySelector('.c-dd-pop');
    if (!btn || !pop) return;
    btn.setAttribute('aria-expanded', 'true');
    pop.hidden = false;
    openDdEl = dd;
    if (ddBackdrop && window.innerWidth <= 720) ddBackdrop.hidden = false;
    playScaleTick(1.1);
  }
  function setFilterVal(key, val, silent) {
    filterState[key] = val;
    var dd = document.querySelector('.c-dd[data-dd="' + key + '"]');
    if (dd) {
      var lblEl = dd.querySelector('.c-dd-lbl');
      var btn = dd.querySelector('.c-dd-btn');
      var pickedText = filterDefaults[key];
      Array.prototype.forEach.call(dd.querySelectorAll('.c-dd-opt'), function (opt) {
        var on = opt.getAttribute('data-val') === val;
        opt.classList.toggle('is-on', on);
        opt.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) pickedText = (opt.querySelector('span') || opt).textContent;
      });
      filterLabels[key] = pickedText;
      if (lblEl) lblEl.textContent = pickedText;
      if (btn) btn.classList.toggle('is-active', val !== 'all');
    }
    if (!silent) applyFilters();
  }
  ddEls.forEach(function (dd) {
    var key = dd.getAttribute('data-dd');
    var btn = dd.querySelector('.c-dd-btn');
    var pop = dd.querySelector('.c-dd-pop');
    var cls = dd.querySelector('.c-dd-close');
    if (btn) btn.addEventListener('click', function (e) { e.stopPropagation(); openDd(dd); });
    if (cls) cls.addEventListener('click', function (e) { e.stopPropagation(); closeAllDd(); });
    if (pop) {
      pop.addEventListener('click', function (e) {
        var opt = e.target.closest('.c-dd-opt');
        if (!opt) return;
        e.stopPropagation();
        setFilterVal(key, opt.getAttribute('data-val') || 'all', false);
        playScaleTick(1.25);
        closeAllDd();
      });
      pop.addEventListener('keydown', function (e) {
        var opts = Array.prototype.slice.call(pop.querySelectorAll('.c-dd-opt'));
        var idx = opts.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); opts[(idx + 1) % opts.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); opts[(idx - 1 + opts.length) % opts.length].focus(); }
        else if (e.key === 'Escape') { closeAllDd(); if (btn) btn.focus(); }
      });
    }
  });
  if (ddBackdrop) ddBackdrop.addEventListener('click', closeAllDd);
  document.addEventListener('click', function (e) {
    if (openDdEl && !openDdEl.contains(e.target)) closeAllDd();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openDdEl) closeAllDd();
  });

  var cardGrid = document.getElementById('card-grid');
  var listView = document.getElementById('list-view');
  var listBody = document.getElementById('list-body');
  var emptyBox = document.getElementById('empty');
  var emptyReset = document.getElementById('empty-reset');
  var modeBtns = Array.prototype.slice.call(document.querySelectorAll('[data-view-mode]'));
  var curViewMode = 'grid';
  try { curViewMode = localStorage.getItem(KEYS.view) === 'list' ? 'list' : 'grid'; } catch (e) {}

  function applyViewMode(m) {
    curViewMode = m === 'list' ? 'list' : 'grid';
    try { localStorage.setItem(KEYS.view, curViewMode); } catch (e) {}
    modeBtns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-view-mode') === curViewMode); });
    if (cardGrid) cardGrid.hidden = curViewMode !== 'grid';
    if (listView) listView.hidden = curViewMode !== 'list';
  }
  modeBtns.forEach(function (b) {
    b.addEventListener('click', function () { applyViewMode(b.getAttribute('data-view-mode')); playScaleTick(1); });
  });
  if (cardGrid) applyViewMode(curViewMode);

  function renderActiveFilterChips(term) {
    if (!activeFiltersEl) return;
    var chips = [];
    if (term) chips.push({ k: 'q', txt: '搜：' + term });
    if (filterState.cat !== 'all') chips.push({ k: 'cat', txt: filterLabels.cat });
    if (filterState.stove !== 'all') chips.push({ k: 'stove', txt: filterLabels.stove });
    if (filterState.time !== 'all') chips.push({ k: 'time', txt: filterLabels.time });
    if (!chips.length) { activeFiltersEl.hidden = true; activeFiltersEl.innerHTML = ''; return; }
    activeFiltersEl.hidden = false;
    activeFiltersEl.innerHTML = chips.map(function (ch) {
      return '<button type="button" class="af-chip" data-clear-filter="' + ch.k + '">' + escHtml(ch.txt) + ' ×</button>';
    }).join('') + '<button type="button" class="af-reset" data-clear-filter="__all">清空全部</button>';
  }
  if (activeFiltersEl) {
    activeFiltersEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-clear-filter]');
      if (!b) return;
      var k = b.getAttribute('data-clear-filter');
      if (k === '__all') {
        if (qIn) qIn.value = '';
        setFilterVal('cat', 'all', true); setFilterVal('stove', 'all', true); setFilterVal('time', 'all', true);
        applyFilters();
      } else if (k === 'q') {
        if (qIn) qIn.value = '';
        applyFilters();
      } else {
        setFilterVal(k, 'all', false);
      }
    });
  }

  var allCards = Array.prototype.slice.call(document.querySelectorAll('#card-grid .card[data-slug], #anth-strip-card'));
  function applyFilters() {
    if (!allCards.length) return;
    var term = qIn ? (qIn.value || '').trim().toLowerCase() : '';
    var cat = filterState.cat;
    var stove = filterState.stove;
    var timeMode = filterState.time;
    if (qClear) qClear.hidden = !term;
    renderActiveFilterChips(term);

    var shown = 0;
    var matchedSlugs = [];
    allCards.forEach(function (c) {
      var mins = Number(c.getAttribute('data-mins')) || 0;
      var okCat = cat === 'all' || c.getAttribute('data-cat') === cat;
      var okStove = stove === 'all' || c.getAttribute('data-stove') === stove;
      var okTime = true;
      if (timeMode === 'fast') okTime = mins <= 15;
      else if (timeMode === 'mid') okTime = mins > 15 && mins <= 45;
      else if (timeMode === 'long') okTime = mins > 45;
      var okTerm = !term || (c.getAttribute('data-kw') || '').indexOf(term) >= 0;
      var vis = okCat && okStove && okTime && okTerm;
      c.hidden = !vis;
      if (vis) { shown++; matchedSlugs.push(c.getAttribute('data-slug')); }
    });

    if (cardGrid && (timeMode === 'asc' || timeMode === 'desc' || timeMode === 'all')) {
      var gridCards = Array.prototype.slice.call(cardGrid.querySelectorAll('.card[data-slug]'));
      gridCards.sort(function (a, b) {
        if (timeMode === 'asc') return (Number(a.getAttribute('data-mins')) || 0) - (Number(b.getAttribute('data-mins')) || 0);
        if (timeMode === 'desc') return (Number(b.getAttribute('data-mins')) || 0) - (Number(a.getAttribute('data-mins')) || 0);
        return (Number(a.getAttribute('data-order')) || 0) - (Number(b.getAttribute('data-order')) || 0);
      });
      gridCards.forEach(function (el) { cardGrid.appendChild(el); });
    }
    if (listBody) {
      Array.prototype.forEach.call(listBody.querySelectorAll('tr[data-slug]'), function (tr) {
        tr.hidden = matchedSlugs.indexOf(tr.getAttribute('data-slug')) < 0;
      });
    }
    var hc = document.getElementById('hit-count');
    if (hc) hc.textContent = (shown === allCards.length) ? ('共 ' + allCards.length + ' 道') : ('显示 ' + shown + ' / ' + allCards.length + ' 道');
    if (emptyBox) emptyBox.hidden = shown > 0;
  }
  if (qIn) qIn.addEventListener('input', applyFilters);
  if (qClear) qClear.addEventListener('click', function () { qIn.value = ''; applyFilters(); qIn.focus(); });
  if (emptyReset) emptyReset.addEventListener('click', function () {
    if (qIn) qIn.value = '';
    setFilterVal('cat', 'all', true);
    setFilterVal('stove', 'all', true);
    setFilterVal('time', 'all', true);
    applyFilters();
  });

  // 独立栏目「点菜」：客人点餐 + 忌口备注 + 微信 ORD 导入码
  var orderState = loadJson(KEYS.order, { people: 4, prefs: [], items: {} });
  if (!orderState || typeof orderState !== 'object') orderState = { people: 4, prefs: [], items: {} };
  if (!Array.isArray(orderState.prefs)) orderState.prefs = [];
  if (!orderState.items || typeof orderState.items !== 'object') orderState.items = {};
  function saveOrder() { saveJson(KEYS.order, orderState); }

  var orderGridEl = document.getElementById('order-menu-grid');
  var orderTrayEl = document.getElementById('order-tray');
  var otSummary = document.getElementById('ot-summary');
  var otMeta = document.getElementById('ot-meta');
  var orderSlipDlg = document.getElementById('order-slip-dialog');
  var orderImportDlg = document.getElementById('order-import-dialog');

  function orderItemsArr() {
    return Object.keys(orderState.items).filter(function (sl) {
      return CMAP[sl] && orderState.items[sl] && Number(orderState.items[sl].qty) > 0;
    }).map(function (sl) {
      return { slug: sl, dish: CMAP[sl], qty: Number(orderState.items[sl].qty) || 1, note: String(orderState.items[sl].note || '') };
    });
  }
  function syncOrderTray() {
    var list = orderItemsArr();
    var totalCnt = list.reduce(function (s, x) { return s + x.qty; }, 0);
    Array.prototype.forEach.call(document.querySelectorAll('.nav-order-cnt'), function (el) {
      el.textContent = totalCnt ? String(totalCnt) : '';
      el.hidden = totalCnt === 0;
    });
    if (!orderTrayEl) return;
    var orderPanel = document.querySelector('[data-view-panel="order"]');
    var inOrderView = orderPanel && !orderPanel.hidden;
    orderTrayEl.hidden = !inOrderView || totalCnt === 0;
    if (!totalCnt) return;
    var meatCnt = list.filter(function (x) { return x.dish.role === 'meat'; }).reduce(function (s, x) { return s + x.qty; }, 0);
    var vegCnt = totalCnt - meatCnt;
    var estMax = Math.max.apply(null, list.map(function (x) { return x.dish.mins || 20; }));
    if (otSummary) otSummary.textContent = '已点 ' + totalCnt + ' 份（' + meatCnt + ' 荤 / ' + vegCnt + ' 素甜）';
    if (otMeta) otMeta.textContent = orderState.people + ' 人用餐 · 预计约 ' + estMax + ' 分钟出齐';
  }
  function syncOrderPrefsUI() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-order-people]'), function (b) {
      b.classList.toggle('on', Number(b.getAttribute('data-order-people')) === Number(orderState.people));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-order-pref]'), function (b) {
      b.classList.toggle('on', orderState.prefs.indexOf(b.getAttribute('data-order-pref')) >= 0);
    });
  }
  function renderOrderMenu() {
    syncOrderPrefsUI();
    syncOrderTray();
    if (!orderGridEl) return;
    var groups = [
      { title: '硬菜主菜', sub: '招牌下饭 · 压桌之选', list: CATALOG.filter(function (d) { return d.slug !== 'liuyang-zhengcai-heji' && d.role === 'meat' && d.cat !== 'sweet'; }) },
      { title: '清爽配菜', sub: '快手解腻 · 荤素搭配', list: CATALOG.filter(function (d) { return d.slug !== 'liuyang-zhengcai-heji' && d.role !== 'meat' && d.cat !== 'sweet' && d.cat !== 'breakfast'; }) },
      { title: '蒸菜拼碗', sub: '竹笼一锅出 · 自选小碗', list: CATALOG.filter(function (d) { return d.slug === 'liuyang-zhengcai-heji'; }) },
      { title: '甜品早餐', sub: '收尾甜口 · 晨间轻食', list: CATALOG.filter(function (d) { return d.cat === 'sweet' || d.cat === 'breakfast'; }) },
    ].filter(function (g) { return g.list.length > 0; });

    orderGridEl.innerHTML = groups.map(function (g) {
      var cards = g.list.map(function (d) {
        var qty = (orderState.items[d.slug] && Number(orderState.items[d.slug].qty)) || 0;
        var extraHtml = '';
        if (d.slug === 'liuyang-zhengcai-heji' && Array.isArray(d.bowls)) {
          var qids = ['b01', 'b04', 'b16', 'b08', 'b10', 'b03'];
          extraHtml = '<div class="order-bowl-box">' + d.bowls.filter(function (b) { return qids.indexOf(b.id) >= 0; }).map(function (b) {
            var on = selectedBowls.indexOf(b.id) >= 0;
            return '<label class="b-chip' + (on ? ' is-on' : '') + '"><input type="checkbox" data-bowl-id="' + escHtml(b.id) + '"' + (on ? ' checked' : '') + '>' + escHtml(b.name) + '</label>';
          }).join('') + '</div>';
        }
        var ctrl = qty > 0
          ? ('<div class="oc-stepper"><button type="button" data-ord-act="dec" data-ord-slug="' + d.slug + '" aria-label="减一份">−</button><span>' + qty + '</span><button type="button" class="plus" data-ord-act="inc" data-ord-slug="' + d.slug + '" aria-label="加一份">+</button></div>')
          : ('<button type="button" class="oc-add-btn" data-ord-act="inc" data-ord-slug="' + d.slug + '">+ 点一道</button>');
        return '<article class="order-card' + (qty > 0 ? ' is-picked' : '') + '">' +
          '<div class="oc-media"><img src="' + escHtml(d.imgPath) + '" alt="' + escHtml(d.name) + '" loading="lazy">' +
          '<span class="plaque-tag ' + escHtml(d.plaqueCls || '') + '">' + escHtml(d.plaque || '私房') + '</span></div>' +
          '<div class="oc-body"><div class="oc-title-row"><h3>' + escHtml(d.name) + '</h3>' +
          '<span class="oc-meta">' + d.mins + ' 分钟 · ' + escHtml(d.serve) + '</span></div>' +
          '<p class="oc-desc">' + escHtml(d.shortTip || '') + '</p>' + extraHtml +
          '<div class="oc-foot">' + ctrl + '</div></div></article>';
      }).join('');
      return '<div><div class="order-sec-hd"><h2>' + g.title + '</h2><small>' + g.sub + '</small></div><div class="order-grid">' + cards + '</div></div>';
    }).join('');
  }
  function encodeOrderCode() {
    var it = {};
    orderItemsArr().forEach(function (x) {
      it[x.slug] = x.note ? { q: x.qty, n: x.note } : { q: x.qty };
    });
    var payload = { p: orderState.people, pf: orderState.prefs, it: it };
    if (orderState.items['liuyang-zhengcai-heji'] && orderState.items['liuyang-zhengcai-heji'].qty > 0) payload.bw = selectedBowls;
    return 'ORD-' + btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  }
  function buildOrderText(withCode) {
    var list = orderItemsArr();
    if (!list.length) return '还没有点菜哦。';
    var lines = ['【今晚点菜单】', '日期：' + todayStr() + ' · 用餐：' + orderState.people + ' 人'];
    if (orderState.prefs.length) lines.push('口味/忌口：' + orderState.prefs.join('、'));
    lines.push('────────────────');
    list.forEach(function (x, i) {
      var bowlTxt = (x.slug === 'liuyang-zhengcai-heji' && selectedBowls.length)
        ? ('（' + selectedBowls.map(function (bid) { return (BOWL_MAP[bid] || {}).name || bid; }).join('、') + '）') : '';
      lines.push((i + 1) + '. ' + x.dish.name + ' ×' + x.qty + bowlTxt);
      if (x.note) lines.push('   备注：' + x.note);
    });
    lines.push('────────────────');
    if (withCode) lines.push('点单导入码：' + encodeOrderCode());
    return lines.join('\n');
  }
  function renderOrderSlip() {
    var notesEl = document.getElementById('order-slip-notes');
    var prevEl = document.getElementById('order-slip-preview');
    var list = orderItemsArr();
    if (notesEl) {
      notesEl.innerHTML = list.length ? list.map(function (x) {
        return '<div class="osn-row"><b>' + escHtml(x.dish.name) + ' ×' + x.qty + '</b>' +
          '<input type="text" data-ord-note="' + x.slug + '" value="' + escHtml(x.note) + '" placeholder="加句备注（如：多留汤拌饭）"></div>';
      }).join('') : '<p style="color:var(--dim);font-size:13px">还没点菜，先回去选几道吧。</p>';
    }
    if (prevEl) prevEl.textContent = buildOrderText(false);
    var syncBtn = document.getElementById('order-sync-chef');
    var copyBtn = document.getElementById('order-copy-guest');
    if (syncBtn) syncBtn.disabled = !list.length;
    if (copyBtn) copyBtn.disabled = !list.length;
  }
  function parseOrderCode(rawText) {
    var m = String(rawText || '').match(/ORD-([A-Za-z0-9+/=]+)/);
    if (!m) return null;
    try {
      var json = decodeURIComponent(escape(atob(m[1])));
      var obj = JSON.parse(json);
      if (!obj || typeof obj.it !== 'object') return null;
      return obj;
    } catch (e) { return null; }
  }

  document.addEventListener('click', function (e) {
    var pb = e.target.closest('[data-order-people]');
    if (pb) {
      orderState.people = Number(pb.getAttribute('data-order-people')) || 4;
      saveOrder(); syncOrderPrefsUI(); syncOrderTray(); playScaleTick(1.1); return;
    }
    var pfb = e.target.closest('[data-order-pref]');
    if (pfb) {
      var t = pfb.getAttribute('data-order-pref');
      var i = orderState.prefs.indexOf(t);
      if (i >= 0) orderState.prefs.splice(i, 1); else orderState.prefs.push(t);
      saveOrder(); syncOrderPrefsUI(); playScaleTick(1.1); return;
    }
    var actBtn = e.target.closest('[data-ord-act]');
    if (actBtn) {
      var sl = actBtn.getAttribute('data-ord-slug');
      var act = actBtn.getAttribute('data-ord-act');
      var cur = (orderState.items[sl] && Number(orderState.items[sl].qty)) || 0;
      var note = (orderState.items[sl] && orderState.items[sl].note) || '';
      if (act === 'inc') { orderState.items[sl] = { qty: Math.min(9, cur + 1), note: note }; playWoodCheck(cur, 9, true); }
      else if (cur <= 1) { delete orderState.items[sl]; playScaleTick(0.7); }
      else { orderState.items[sl] = { qty: cur - 1, note: note }; playScaleTick(0.85); }
      saveOrder(); renderOrderMenu(); return;
    }
  });
  document.addEventListener('input', function (e) {
    var ni = e.target.closest('[data-ord-note]');
    if (!ni) return;
    var sl = ni.getAttribute('data-ord-note');
    if (orderState.items[sl]) {
      orderState.items[sl].note = ni.value;
      saveOrder();
      var prevEl = document.getElementById('order-slip-preview');
      if (prevEl) prevEl.textContent = buildOrderText(false);
    }
  });

  var openSlipBtn = document.getElementById('open-order-slip');
  var closeSlipBtn = document.getElementById('order-slip-close');
  var clearOrdBtn = document.getElementById('order-clear');
  var copyGuestBtn = document.getElementById('order-copy-guest');
  var syncChefBtn = document.getElementById('order-sync-chef');
  var shareOrderBtn = document.getElementById('share-order-link');
  var exitGuestBtn = document.getElementById('exit-guest-mode');

  if (openSlipBtn && orderSlipDlg) openSlipBtn.addEventListener('click', function () {
    renderOrderSlip();
    if (orderSlipDlg.showModal) orderSlipDlg.showModal(); else orderSlipDlg.setAttribute('open', '');
  });
  if (closeSlipBtn && orderSlipDlg) closeSlipBtn.addEventListener('click', function () { if (orderSlipDlg.close) orderSlipDlg.close(); });
  if (orderSlipDlg) orderSlipDlg.addEventListener('click', function (e) { if (e.target === orderSlipDlg && orderSlipDlg.close) orderSlipDlg.close(); });
  if (clearOrdBtn) clearOrdBtn.addEventListener('click', function () {
    orderState.items = {}; saveOrder(); renderOrderMenu(); renderOrderSlip();
    if (orderSlipDlg && orderSlipDlg.close) orderSlipDlg.close();
    showToast('已清空本单');
  });
  if (copyGuestBtn) copyGuestBtn.addEventListener('click', function () {
    var txt = buildOrderText(true);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { playStampSound(); showToast('已复制点菜单（含导入码），去微信粘给大厨吧'); }).catch(function () { showToast('复制失败，请手动长按复制'); });
    }
  });
  if (syncChefBtn) syncChefBtn.addEventListener('click', function () {
    var list = orderItemsArr();
    if (!list.length) return;
    list.forEach(function (x) { basket[x.slug] = Math.max(basket[x.slug] || 0, x.qty); });
    saveJson(KEYS.basket, basket);
    syncBasketUI();
    playStampSound();
    if (orderSlipDlg && orderSlipDlg.close) orderSlipDlg.close();
    switchView('plan', true);
    showToast('已同步 ' + list.length + ' 道菜进买菜排期');
  });
  if (shareOrderBtn) shareOrderBtn.addEventListener('click', function () {
    var url = location.origin + location.pathname + '?mode=order';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { showToast('已复制客人专属点菜链接，发给微信即可'); }).catch(function () { showToast(url); });
    } else showToast(url);
  });
  if (exitGuestBtn) exitGuestBtn.addEventListener('click', function () {
    document.body.classList.remove('is-guest-order');
    var gb = document.getElementById('guest-mode-banner'); if (gb) gb.hidden = true;
    history.replaceState(null, '', location.pathname + '#order');
    showToast('已切回大厨视角');
  });

  // 微信 ORD- 导入码弹窗
  var openImportBtn = document.getElementById('open-order-import');
  var closeImportBtn = document.getElementById('order-import-close');
  var importInput = document.getElementById('order-import-input');
  var importPrev = document.getElementById('order-import-preview');
  var importConfirm = document.getElementById('order-import-confirm');
  var parsedImport = null;

  if (openImportBtn && orderImportDlg) openImportBtn.addEventListener('click', function () {
    parsedImport = null;
    if (importInput) importInput.value = '';
    if (importPrev) importPrev.textContent = '等待粘贴含 ORD- 的点菜单…';
    if (importConfirm) importConfirm.disabled = true;
    if (orderImportDlg.showModal) orderImportDlg.showModal(); else orderImportDlg.setAttribute('open', '');
  });
  if (closeImportBtn && orderImportDlg) closeImportBtn.addEventListener('click', function () { if (orderImportDlg.close) orderImportDlg.close(); });
  if (orderImportDlg) orderImportDlg.addEventListener('click', function (e) { if (e.target === orderImportDlg && orderImportDlg.close) orderImportDlg.close(); });
  if (importInput) importInput.addEventListener('input', function () {
    var obj = parseOrderCode(importInput.value);
    if (!obj) {
      parsedImport = null;
      if (importPrev) importPrev.textContent = '未检测到有效的 ORD- 导入码，请确认完整粘贴。';
      if (importConfirm) importConfirm.disabled = true;
      return;
    }
    var slugs = Object.keys(obj.it).filter(function (k) { return CMAP[k]; });
    if (!slugs.length) {
      parsedImport = null;
      if (importPrev) importPrev.textContent = '导入码里没有匹配的本机菜谱。';
      if (importConfirm) importConfirm.disabled = true;
      return;
    }
    parsedImport = obj;
    var lines = ['识别成功：' + (obj.p || 4) + ' 人用餐'];
    if (Array.isArray(obj.pf) && obj.pf.length) lines.push('忌口：' + obj.pf.join('、'));
    slugs.forEach(function (k) {
      var ent = obj.it[k] || {};
      lines.push('• ' + CMAP[k].name + ' ×' + (Number(ent.q) || 1) + (ent.n ? ('（' + ent.n + '）') : ''));
    });
    if (importPrev) importPrev.innerHTML = escHtml(lines.join('\n')).replace(/\n/g, '<br>');
    if (importConfirm) importConfirm.disabled = false;
  });
  if (importConfirm) importConfirm.addEventListener('click', function () {
    if (!parsedImport) return;
    orderState.people = Number(parsedImport.p) || 4;
    orderState.prefs = Array.isArray(parsedImport.pf) ? parsedImport.pf : [];
    orderState.items = {};
    var cnt = 0;
    Object.keys(parsedImport.it).forEach(function (k) {
      if (!CMAP[k]) return;
      var q = Math.max(1, Number((parsedImport.it[k] || {}).q) || 1);
      orderState.items[k] = { qty: q, note: String((parsedImport.it[k] || {}).n || '') };
      basket[k] = Math.max(basket[k] || 0, q);
      cnt++;
    });
    if (Array.isArray(parsedImport.bw) && parsedImport.bw.length) {
      selectedBowls = parsedImport.bw.filter(function (bid) { return !!BOWL_MAP[bid]; });
      saveJson(KEYS.bowls, selectedBowls); syncBowlUI();
    }
    saveOrder(); saveJson(KEYS.basket, basket);
    syncBasketUI(); renderOrderMenu(); playStampSound();
    if (orderImportDlg && orderImportDlg.close) orderImportDlg.close();
    switchView('plan', true);
    showToast('已导入客人点单（' + cnt + ' 道），买菜清单已更新');
  });

  // 客人点菜专属模式 (?mode=order)
  if (location.search.indexOf('mode=order') >= 0 && viewPanels.length) {
    document.body.classList.add('is-guest-order');
    var gbEl = document.getElementById('guest-mode-banner'); if (gbEl) gbEl.hidden = false;
    switchView('order', false);
  }

  // 3D 翻面避坑卡
  document.addEventListener('click', function (e) {
    var fb = e.target.closest('[data-flip-card]');
    if (!fb) return;
    e.preventDefault();
    e.stopPropagation();
    var card = fb.closest('.card');
    if (!card) return;
    playScaleTick(card.classList.toggle('is-flipped') ? 1.3 : 0.85);
  });

  // 独立页签：冰箱找菜
  var fridgeBox = document.getElementById('fridge-tiles');
  function renderFridgePage() {
    var out = document.getElementById('fridge-results');
    if (!fridgeBox || !out) return;
    var have = Array.prototype.slice.call(fridgeBox.querySelectorAll('.ft-btn.on')).map(function (b) { return b.getAttribute('data-ing'); });
    if (!have.length) {
      out.innerHTML = '<p style="color:var(--dim);font-size:13.5px">点选上方冰箱里现有的食材，立刻帮你配出能做的菜。</p>';
      return;
    }
    var ready = [], near = [];
    CATALOG.forEach(function (d) {
      var tags = d.fridgeTags || [];
      if (!tags.length) return;
      var hit = tags.filter(function (t) { return have.indexOf(t) >= 0; }).length;
      if (hit === tags.length) ready.push(d);
      else if (tags.length - hit === 1) near.push(d);
    });
    var cardFn = function (d) {
      return '<a class="fr-card" href="' + d.slug + '.html"><img src="' + d.imgPath + '" alt="' + escHtml(d.name) + '"><div><b>' + escHtml(d.name) + '</b><span>' + d.mins + ' 分钟 · ' + escHtml(d.serve) + '</span></div></a>';
    };
    var html = '';
    if (ready.length) html += '<div class="fr-group"><h3><span class="stamp" style="border-color:var(--jade);color:var(--jade);background:var(--jade-soft)">材料齐活</span> 马上开火（' + ready.length + ' 道）</h3><div class="fr-grid">' + ready.map(cardFn).join('') + '</div></div>';
    if (near.length) html += '<div class="fr-group"><h3><span class="stamp">只差 1 样</span> 顺手补货（' + near.length + ' 道）</h3><div class="fr-grid">' + near.map(cardFn).join('') + '</div></div>';
    if (!html) html = '<p style="color:var(--dim);font-size:13.5px">当前勾选食材暂未凑齐菜谱，再多勾几样试试。</p>';
    out.innerHTML = html;
  }
  if (fridgeBox) {
    fridgeBox.addEventListener('click', function (e) {
      var b = e.target.closest('.ft-btn');
      if (!b) return;
      b.classList.toggle('on');
      playScaleTick(b.classList.contains('on') ? 1.2 : 0.8);
      renderFridgePage();
    });
  }

  // 揭盖发光抽签三段动画（晃盖 → 掀盖爆金光 → 落印 + AI 了喵揭盖台词）
  var clocheBtn = document.getElementById('open-cloche');
  var clocheDlg = document.getElementById('cloche-dialog');
  var clocheClose = document.getElementById('cloche-close');
  var clocheReroll = document.getElementById('cloche-reroll');
  var clocheAddAll = document.getElementById('cloche-add-all');
  var clocheSlotsEl = document.getElementById('cloche-slots');
  var clocheStage = document.getElementById('cloche-stage');
  var clocheStatus = document.getElementById('cloche-status');
  var clocheMode = 'combo', clocheSlots = [], clocheLocks = [false, false];
  var clocheTimers = [], clocheShuffleTimer = null;
  var meatPool = CATALOG.filter(function (c) { return c.role === 'meat'; });
  var vegPool = CATALOG.filter(function (c) { return c.role === 'veg'; });
  function pickOne(arr, ex) {
    var p = arr.length > 1 && ex ? arr.filter(function (x) { return x.slug !== ex; }) : arr;
    return p[Math.floor(Math.random() * p.length)] || arr[0];
  }
  function clearClocheTimers() {
    clocheTimers.forEach(function (id) { clearTimeout(id); });
    clocheTimers = [];
    if (clocheShuffleTimer) { clearInterval(clocheShuffleTimer); clocheShuffleTimer = null; }
  }
  function renderClocheSlots(isShuffling) {
    if (!clocheSlotsEl) return;
    var n = clocheMode === 'single' ? 1 : 2;
    var html = '';
    for (var i = 0; i < n; i++) {
      var it = clocheSlots[i];
      if (!it) continue;
      var roleLbl = clocheMode === 'single' ? '今日抽中' : (i === 0 ? '今日主菜' : '搭档素菜');
      var rowCls = isShuffling && !clocheLocks[i] ? ' is-shuffling' : (!isShuffling ? ' is-landed' : '');
      var delay = !isShuffling ? (' style="animation-delay:' + (i * 90) + 'ms"') : '';
      html += '<div class="cloche-row' + rowCls + '"' + delay + '><div>' +
        '<span class="cr-role-badge">' + roleLbl + '</span>' +
        '<a href="' + it.slug + '.html">' + escHtml(it.name) + '</a>' +
        '<div class="cr-meta">' + it.mins + ' 分钟 · ' + escHtml(it.serve) + '</div></div>' +
        '<button type="button" class="cr-lock' + (clocheLocks[i] ? ' is-locked' : '') + '" data-clock="' + i + '">' + (clocheLocks[i] ? '已锁' : '锁住') + '</button></div>';
    }
    clocheSlotsEl.innerHTML = html;
  }
  function popCloche() {
    clearClocheTimers();
    var n = clocheMode === 'single' ? 1 : 2;
    var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) {
      for (var r = 0; r < n; r++) {
        if (clocheLocks[r] && clocheSlots[r]) continue;
        clocheSlots[r] = pickOne(clocheMode === 'single' ? CATALOG : (r === 0 ? meatPool : vegPool), clocheSlots[r] && clocheSlots[r].slug);
      }
      if (clocheStatus) clocheStatus.textContent = '揭盖发光！今晚菜单已定';
      renderClocheSlots(false);
      playGoldenReveal();
      return;
    }
    // 阶段 1（0–420ms）：蓄力晃盖 + 蒸汽微涌 + 快速洗牌
    if (clocheStage) { clocheStage.classList.remove('is-burst'); void clocheStage.offsetWidth; clocheStage.classList.add('is-shaking'); }
    if (clocheStatus) clocheStatus.textContent = '锅盖微颤，热气顶起中…';
    playLidWobble();
    var rollOnce = function () {
      for (var i = 0; i < n; i++) {
        if (clocheLocks[i] && clocheSlots[i]) continue;
        clocheSlots[i] = pickOne(clocheMode === 'single' ? CATALOG : (i === 0 ? meatPool : vegPool), clocheSlots[i] && clocheSlots[i].slug);
      }
      renderClocheSlots(true);
    };
    rollOnce();
    clocheShuffleTimer = setInterval(rollOnce, 78);

    // 阶段 2（420ms）：掀盖爆金光 + 铜铃与五声和弦 + 菜牌定格落位
    clocheTimers.push(setTimeout(function () {
      if (clocheShuffleTimer) { clearInterval(clocheShuffleTimer); clocheShuffleTimer = null; }
      for (var i = 0; i < n; i++) {
        if (clocheLocks[i] && clocheSlots[i]) continue;
        clocheSlots[i] = pickOne(clocheMode === 'single' ? CATALOG : (i === 0 ? meatPool : vegPool), clocheSlots[i] && clocheSlots[i].slug);
      }
      if (clocheStage) { clocheStage.classList.remove('is-shaking'); void clocheStage.offsetWidth; clocheStage.classList.add('is-burst'); }
      if (clocheStatus) clocheStatus.textContent = '揭盖发光！今晚菜单已定';
      renderClocheSlots(false);
      playGoldenReveal();
    }, 420));

    // 阶段 3（780ms）：落印闷响 + 随机播放 AI 了喵揭盖台词
    clocheTimers.push(setTimeout(function () {
      playStampSound();
      if (sfxOn && voiceOn) {
        var cues = ['_cue:cloche_01', '_cue:cloche_02', '_cue:cloche_03'].filter(function (k) { return !!AUDIO_MAP[k]; });
        if (cues.length) {
          var ck = cues[Math.floor(Math.random() * cues.length)];
          playVoiceKey(ck, '', null, true);
        }
      }
    }, 780));
  }
  if (clocheBtn && clocheDlg) {
    clocheBtn.addEventListener('click', function () {
      if (clocheDlg.showModal) clocheDlg.showModal(); else clocheDlg.setAttribute('open', '');
      popCloche();
    });
    if (clocheClose) clocheClose.addEventListener('click', function () { if (clocheDlg.close) clocheDlg.close(); else clocheDlg.removeAttribute('open'); });
    clocheDlg.addEventListener('click', function (e) { if (e.target === clocheDlg && clocheDlg.close) clocheDlg.close(); });
    clocheDlg.addEventListener('close', function () { clearClocheTimers(); if (clocheStage) clocheStage.classList.remove('is-shaking', 'is-burst'); stopVoice(); });
    if (clocheReroll) clocheReroll.addEventListener('click', popCloche);
    Array.prototype.forEach.call(clocheDlg.querySelectorAll('[data-cmode]'), function (b) {
      b.addEventListener('click', function () {
        clocheMode = b.getAttribute('data-cmode');
        Array.prototype.forEach.call(clocheDlg.querySelectorAll('[data-cmode]'), function (x) { x.classList.toggle('on', x === b); });
        popCloche();
      });
    });
    clocheDlg.addEventListener('click', function (e) {
      var lb = e.target.closest('[data-clock]');
      if (!lb) return;
      var i = Number(lb.getAttribute('data-clock'));
      clocheLocks[i] = !clocheLocks[i];
      renderClocheSlots(false);
    });
    if (clocheAddAll) clocheAddAll.addEventListener('click', function () {
      var n = clocheMode === 'single' ? 1 : 2;
      var names = [];
      for (var i = 0; i < n; i++) if (clocheSlots[i]) { basket[clocheSlots[i].slug] = basket[clocheSlots[i].slug] || 1; names.push(clocheSlots[i].name); }
      saveJson(KEYS.basket, basket);
      syncBasketUI();
      if (clocheDlg.close) clocheDlg.close();
      showToast('已把「' + names.join(' + ') + '」放进买菜篮');
    });
    if (location.search.indexOf('roulette=1') >= 0) setTimeout(function () { clocheBtn.click(); }, 180);
  }

  /* ── v7. 统一语音口令解析器与可复用免湿手控制器（防回声打断 + 去重 + 休眠恢复） ── */
  var ASR_SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function matchVoiceCmd(rawText, isMuted, isFinal) {
    var s = String(rawText || '').replace(/[，。！？、,.!?\s]+/g, '');
    if (!s) return null;

    // 高置信度打断口令：即使播报中（isMuted）也允许随时打断
    var bargeHit = null;
    if (/关闭语音|关掉语音|退出语音|退下/.test(s)) bargeHit = { cmd: 'close_asr', label: '关闭语音控制', bargeIn: true };
    else if (/暂停播报|停止播报|别念了|不要念了|别说了|闭嘴|停一下/.test(s)) bargeHit = { cmd: 'pause_voice', label: '暂停播报', bargeIn: true };
    else if (/下一道菜|切下一道|换下一道|下道菜|下个菜/.test(s)) bargeHit = { cmd: 'next_dish', label: '下一道菜', bargeIn: true };
    else if (/跳过这步|跳过这一步/.test(s)) bargeHit = { cmd: 'skip_step', label: '跳过这步', bargeIn: true };

    if (isMuted) {
      if (bargeHit && (isFinal || s.length <= 10)) return bargeHit;
      return null;
    }

    // 否定前缀护栏：防止「不要下一步」「别计时」等口语误触发
    if (/^(?:不要|别|不是|不用|还没|先不)/.test(s) && !/^(?:别念|不要念|别说)/.test(s)) return null;

    // 中间结果（interim）仅对短促明确的厨房口令快速响应，长句等 isFinal
    if (!isFinal && s.length > 8) return null;

    if (bargeHit) return bargeHit;
    if (/暂停计时|停计时|停止计时/.test(s)) return { cmd: 'timer_pause', label: '暂停计时' };
    if (/继续计时|恢复计时/.test(s)) return { cmd: 'timer_resume', label: '继续计时' };
    if (/加一分钟|加1分钟|加一分|加1分|延时一分钟/.test(s)) return { cmd: 'timer_plus1', label: '计时 +1 分钟' };
    if (/关闭计时|取消计时|删掉计时|清空计时/.test(s)) return { cmd: 'timer_clear', label: '关闭计时' };
    if (/开始计时|定个时|倒计时|计时/.test(s)) return { cmd: 'timer_start', label: '开始计时' };
    if (/一键盖章|全部盖章|盖章/.test(s)) return { cmd: 'stamp_all', label: '盖章记一笔' };
    if (/完成了|这一步好了|做完了|标为完成/.test(s)) return { cmd: 'done', label: '完成本步' };
    if (/上一道菜|回上一道|上道菜|上个菜/.test(s)) return { cmd: 'prev_dish', label: '上一道菜' };
    if (/下一阶段|跳过备菜|开始开火/.test(s)) return { cmd: 'next_phase', label: '下一阶段' };
    var jm = s.match(/(?:切到|换到|去做|跳到|做)([\u4e00-\u9fa5]{2,8})/);
    if (jm && !/菜$|步$|阶段$|一下$|完了$/.test(jm[1])) return { cmd: 'jump_dish', dishQuery: jm[1], label: '切到 ' + jm[1] };
    if (/下一步|下一个|下步|好了|继续/.test(s)) return { cmd: 'next', label: '下一步' };
    if (/上一步|上一个|上步|退回/.test(s)) return { cmd: 'prev', label: '上一步' };
    if (/再念|重播|再来一遍|听不清|重复/.test(s)) return { cmd: 'replay', label: '重播本步' };
    if (/暂停/.test(s)) return { cmd: 'pause_voice', label: '暂停播报' };
    if (/看进度|还剩几步|还有几步|看计时/.test(s)) return { cmd: 'status', label: '查看进度' };
    if (/关配料|收起配料/.test(s)) return { cmd: 'ing_close', label: '收起配料' };
    if (/看配料|打开配料|配料/.test(s)) return { cmd: 'ing_open', label: '展开配料' };
    return null;
  }

  document.addEventListener('click', function (e) {
    var hb = e.target.closest('[data-asr-help]');
    if (!hb) return;
    var panel = document.getElementById(hb.getAttribute('data-asr-help'));
    if (!panel) return;
    var open = panel.hidden;
    panel.hidden = !open;
    hb.setAttribute('aria-expanded', open ? 'true' : 'false');
    hb.textContent = open ? '收起口令 ▴' : '口令表 ▾';
  });

  function createAsrController(cfg) {
    var rec = null, wanted = false, isMuted = false, fatal = false, sleeping = false;
    var handledUntil = 0, lastCmdAt = 0, lastCmdKey = '';
    var unmuteTimer = null, ackTimer = null, restartTimer = null;
    var startedAt = 0, gotResultInRun = false, quickEndCount = 0;

    function clearTimers() {
      if (unmuteTimer) { clearTimeout(unmuteTimer); unmuteTimer = null; }
      if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
    }
    function syncUI(msg, cls) {
      if (cfg.toggleBtn) {
        cfg.toggleBtn.classList.toggle('is-on', wanted);
        cfg.toggleBtn.textContent = wanted ? '语音控制：开' : '语音控制：关';
      }
      if (cfg.barEl) {
        cfg.barEl.hidden = !wanted && !cls;
        cfg.barEl.classList.toggle('is-muted', cls === 'muted');
        cfg.barEl.classList.toggle('is-err', cls === 'err');
        cfg.barEl.classList.toggle('is-sleeping', cls === 'sleeping');
      }
      if (cfg.statusEl && msg) cfg.statusEl.textContent = msg;
    }
    function flashAck(text) {
      if (!cfg.ackEl) return;
      if (ackTimer) clearTimeout(ackTimer);
      cfg.ackEl.textContent = text;
      cfg.ackEl.hidden = false;
      ackTimer = setTimeout(function () { if (cfg.ackEl) cfg.ackEl.hidden = true; }, 2200);
    }
    function attachVoiceHooks() {
      voiceHooks.onStart = function () {
        if (!wanted) return;
        if (unmuteTimer) { clearTimeout(unmuteTimer); unmuteTimer = null; }
        isMuted = true;
        if (!sleeping) syncUI('播报中（喊「别念了」可随时打断）', 'muted');
      };
      voiceHooks.onEnd = function () {
        if (!wanted) return;
        if (unmuteTimer) clearTimeout(unmuteTimer);
        unmuteTimer = setTimeout(function () {
          unmuteTimer = null;
          if (!isVoicePlaying()) {
            isMuted = false;
            if (wanted && !sleeping) syncUI(cfg.listenLabel, '');
          }
        }, 300);
      };
    }
    function stopRecOnly() {
      if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
      if (rec) {
        try { rec.onend = null; rec.onresult = null; rec.onerror = null; rec.onstart = null; rec.stop(); } catch (e) {}
        rec = null;
      }
    }
    function stop() {
      wanted = false; isMuted = false; fatal = false; sleeping = false;
      quickEndCount = 0; handledUntil = 0; lastCmdKey = '';
      clearTimers();
      if (ackTimer) { clearTimeout(ackTimer); ackTimer = null; }
      if (cfg.ackEl) cfg.ackEl.hidden = true;
      stopRecOnly();
      syncUI('', '');
    }
    function start(fromUserClick) {
      if (!ASR_SR) {
        var isWx = /MicroMessenger/i.test(navigator.userAgent);
        showToast(isWx ? '微信内不支持网页语音识别，请用 Safari / Chrome 打开或直接左右滑动屏幕' : '当前浏览器不支持语音识别，可左右滑动屏幕切步');
        return;
      }
      stopRecOnly();
      wanted = true; fatal = false; sleeping = false;
      handledUntil = 0; gotResultInRun = false;
      attachVoiceHooks();
      isMuted = isVoicePlaying();
      try {
        rec = new ASR_SR();
        rec.lang = 'zh-CN';
        rec.continuous = true;
        rec.interimResults = true;
        rec.onstart = function () {
          startedAt = Date.now();
          gotResultInRun = false;
          syncUI(isMuted ? '播报中（喊「别念了」可随时打断）' : cfg.listenLabel, isMuted ? 'muted' : '');
        };
        rec.onresult = function (ev) {
          gotResultInRun = true;
          quickEndCount = 0;
          var startIdx = Math.max(ev.resultIndex || 0, handledUntil);
          if (startIdx >= ev.results.length) {
            if (ev.results.length < handledUntil) handledUntil = 0;
            startIdx = ev.resultIndex || 0;
          }
          var txt = '';
          var hasFinal = false;
          for (var i = startIdx; i < ev.results.length; i++) {
            txt += ev.results[i][0].transcript;
            if (ev.results[i].isFinal) hasFinal = true;
          }
          if (!isMuted && txt) syncUI('听到：' + txt.slice(-14), '');
          var hit = matchVoiceCmd(txt, isMuted, hasFinal);
          if (!hit) {
            if (hasFinal && ev.results.length > handledUntil) handledUntil = ev.results.length;
            return;
          }
          var now = Date.now();
          var cmdKey = hit.cmd + ':' + (hit.dishQuery || '');
          var cooldown = cmdKey === lastCmdKey ? 1100 : 600;
          if (now - lastCmdAt < cooldown) return;
          lastCmdAt = now;
          lastCmdKey = cmdKey;
          handledUntil = ev.results.length;
          if (hit.bargeIn && isMuted) {
            stopVoice(true);
            isMuted = false;
          }
          playCmdAck();
          flashAck('✓ ' + hit.label);
          if (hit.cmd === 'close_asr') {
            stop();
            showToast('语音控制已关闭');
            return;
          }
          if (typeof cfg.onCommand === 'function') cfg.onCommand(hit, txt, flashAck);
        };
        rec.onerror = function (ev) {
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed' || ev.error === 'audio-capture') {
            fatal = true; wanted = false; clearTimers(); stopRecOnly();
            syncUI('未获麦克风权限，可左右滑动切步', 'err');
            showToast('未获得麦克风权限，请允许或直接左右滑屏');
          }
        };
        rec.onend = function () {
          rec = null;
          if (!wanted || fatal || !cfg.dlg || !cfg.dlg.open || document.hidden) return;
          var lived = startedAt ? (Date.now() - startedAt) : 0;
          if (lived > 0 && lived < 1500 && !gotResultInRun) {
            quickEndCount++;
            if (quickEndCount >= 3) {
              sleeping = true;
              syncUI('麦克风已休眠，轻点此处恢复聆听', 'sleeping');
              return;
            }
          } else {
            quickEndCount = 0;
          }
          restartTimer = setTimeout(function () {
            if (wanted && !fatal && !sleeping && cfg.dlg && cfg.dlg.open && !document.hidden) start(false);
          }, 260);
        };
        rec.start();
        syncUI(isMuted ? '播报中（喊「别念了」可随时打断）' : cfg.listenLabel, isMuted ? 'muted' : '');
        if (fromUserClick && !isVoicePlaying()) {
          playCue('_cue:asr_on', '');
        }
      } catch (e) {
        stop();
        showToast('语音控制启动失败，请左右滑屏切步');
      }
    }

    if (cfg.barEl) {
      cfg.barEl.addEventListener('click', function (e) {
        if (!sleeping) return;
        if (e.target.closest('.asr-help-btn, .asr-help-panel')) return;
        quickEndCount = 0; sleeping = false;
        start(false);
      });
    }
    if (cfg.toggleBtn) {
      cfg.toggleBtn.addEventListener('click', function () {
        if (wanted) stop(); else start(true);
      });
    }
    document.addEventListener('visibilitychange', function () {
      if (!wanted || fatal || !cfg.dlg || !cfg.dlg.open) return;
      if (document.hidden) {
        stopRecOnly();
      } else if (!sleeping) {
        restartTimer = setTimeout(function () {
          if (wanted && !fatal && !sleeping && cfg.dlg && cfg.dlg.open && !document.hidden) start(false);
        }, 320);
      }
    });

    return {
      start: start,
      stop: stop,
      attachVoiceHooks: attachVoiceHooks,
      flashAck: flashAck,
      isWanted: function () { return wanted; },
    };
  }

  /* ── v6/v7. 整桌统筹单页专注烹饪控制台（全程不断麦语音跨菜控制） ── */
  var dfDlg = document.getElementById('dinner-focus-dialog');
  var dfPlan = { steps: [], phases: [], dishes: [] };
  var dfIdx = 0, dfDone = {}, dfWakeLock = null;

  function dfSyncVoiceBtn() {
    var vb = document.getElementById('df-voice-toggle');
    if (vb) { vb.classList.toggle('is-on', voiceOn); vb.textContent = voiceOn ? '语音播报：开' : '语音播报：关'; }
  }
  function dfRender(shouldSpeak) {
    if (!dfDlg || !dfPlan.steps.length) return;
    dfIdx = Math.max(0, Math.min(dfPlan.steps.length - 1, dfIdx));
    var cur = dfPlan.steps[dfIdx];
    var prog = document.getElementById('df-progress');
    var pBadge = document.getElementById('df-phase-badge');
    var rail = document.getElementById('df-phase-rail');
    var banner = document.getElementById('df-dish-banner');
    var titleEl = document.getElementById('df-step-title');
    var textEl = document.getElementById('df-step-text');
    var ingEl = document.getElementById('df-ing-list');
    var prevBtn = document.getElementById('df-prev');
    var nextBtn = document.getElementById('df-next');
    var nextDishBtn = document.getElementById('df-next-dish');
    var doneBtn = document.getElementById('df-done');
    var finPanel = document.getElementById('df-finish-panel');

    if (prog) prog.textContent = '整桌统筹 · 第 ' + (dfIdx + 1) + ' / ' + dfPlan.steps.length + ' 步';
    if (pBadge) pBadge.textContent = cur.phaseLabel || '进行中';
    if (rail) {
      rail.innerHTML = dfPlan.phases.map(function (p) {
        var isCur = p.key === cur.phase;
        var allDone = true;
        for (var k = p.startIdx; k < p.startIdx + p.count; k++) { if (!dfDone[k]) { allDone = false; break; } }
        return '<button type="button" class="df-phase-chip' + (isCur ? ' is-cur' : (allDone ? ' is-done' : '')) + '" data-df-jump="' + p.startIdx + '">' +
          (allDone && !isCur ? '✓ ' : '') + escHtml(p.label) + ' (' + p.count + ')</button>';
      }).join('');
    }
    if (banner) {
      banner.innerHTML = (cur.isVirtual ? '<span class="df-virt-tag">智能合备</span>' : ('<b>【' + escHtml(cur.dishName) + '】</b>')) +
        '<span>' + escHtml(cur.reason || '') + '</span>';
    }
    if (titleEl) titleEl.textContent = cur.title;
    if (textEl) textEl.innerHTML = cur.html;
    if (ingEl) {
      var dObj = CMAP[cur.dishSlug];
      var ings = dObj ? getDishIngs(dObj.slug) : [];
      ingEl.innerHTML = ings.map(function (p) {
        return '<li><span>' + escHtml(p[0]) + '</span><span>' + escHtml(p[1]) + '</span></li>';
      }).join('');
    }
    if (prevBtn) prevBtn.disabled = dfIdx === 0;
    if (nextBtn) nextBtn.disabled = dfIdx >= dfPlan.steps.length - 1;
    var hasNextDish = false;
    for (var i = dfIdx + 1; i < dfPlan.steps.length; i++) {
      if (dfPlan.steps[i].dishSlug !== cur.dishSlug) { hasNextDish = true; break; }
    }
    if (nextDishBtn) nextDishBtn.disabled = !hasNextDish;
    if (doneBtn) doneBtn.textContent = dfDone[dfIdx] ? '已完成 ✓' : '完成这一步';
    if (finPanel) finPanel.hidden = !(dfIdx === dfPlan.steps.length - 1 && dfDone[dfIdx]);

    if (shouldSpeak && voiceOn) {
      var fb = (cur.isVirtual ? '' : (cur.dishName + '，')) + cur.title + '。' + cur.plain;
      playVoiceKey(cur.voiceKey || '', fb, null, true);
    }
  }
  function dfJumpNextDish() {
    var cur = dfPlan.steps[dfIdx];
    if (!cur) return false;
    for (var i = dfIdx + 1; i < dfPlan.steps.length; i++) {
      if (dfPlan.steps[i].dishSlug !== cur.dishSlug) {
        dfIdx = i; dfRender(true); showToast('切到：【' + dfPlan.steps[i].dishName + '】'); return true;
      }
    }
    showToast('已经是最后一道菜啦');
    playCue('_cue:last_step', '');
    return false;
  }
  function dfJumpPrevDish() {
    var cur = dfPlan.steps[dfIdx];
    if (!cur) return false;
    for (var i = dfIdx - 1; i >= 0; i--) {
      if (dfPlan.steps[i].dishSlug !== cur.dishSlug) {
        dfIdx = i; dfRender(true); showToast('回到：【' + dfPlan.steps[i].dishName + '】'); return true;
      }
    }
    showToast('已经是第一道菜啦');
    playCue('_cue:first_step', '');
    return false;
  }
  function dfJumpNextPhase() {
    var cur = dfPlan.steps[dfIdx];
    if (!cur) return false;
    for (var i = 0; i < dfPlan.phases.length; i++) {
      if (dfPlan.phases[i].key === cur.phase && i + 1 < dfPlan.phases.length) {
        dfIdx = dfPlan.phases[i + 1].startIdx; dfRender(true); showToast('进入：' + dfPlan.phases[i + 1].label); return true;
      }
    }
    showToast('已经是最后一个阶段啦');
    playCue('_cue:last_step', '');
    return false;
  }
  function dfJumpDishByQuery(q) {
    var kw = String(q || '').replace(/\s+/g, '');
    if (!kw) return false;
    var target = dfPlan.dishes.find(function (d) {
      return d.name.indexOf(kw) >= 0 || kw.indexOf(d.name.replace(/^(老派|快手|招牌|家常)/, '')) >= 0;
    });
    if (!target) {
      showToast('本桌没有找到「' + kw + '」');
      return false;
    }
    var firstIdx = -1, pendingIdx = -1;
    for (var i = 0; i < dfPlan.steps.length; i++) {
      if (dfPlan.steps[i].dishSlug === target.slug) {
        if (firstIdx < 0) firstIdx = i;
        if (!dfDone[i] && pendingIdx < 0) { pendingIdx = i; break; }
      }
    }
    var dest = pendingIdx >= 0 ? pendingIdx : firstIdx;
    if (dest >= 0) {
      dfIdx = dest; dfRender(true);
      showToast('语音：已切到【' + target.name + '】');
      return true;
    }
    return false;
  }
  var dfAsr = dfDlg ? createAsrController({
    dlg: dfDlg,
    toggleBtn: document.getElementById('df-asr-toggle'),
    barEl: document.getElementById('df-asr-bar'),
    statusEl: document.getElementById('df-asr-status'),
    ackEl: document.getElementById('df-asr-ack'),
    listenLabel: '整桌聆听中（跨菜不断麦）…',
    onCommand: function (hit, rawTxt, flashAck) {
      var ingDrawer = dfDlg.querySelector('.focus-ing-drawer');
      var res;
      switch (hit.cmd) {
        case 'done': {
          var db = document.getElementById('df-done');
          if (db) db.click();
          break;
        }
        case 'skip_step':
        case 'next':
          if (dfIdx + 1 < dfPlan.steps.length) { dfIdx++; dfRender(true); showToast('语音：' + hit.label); }
          else { dfDone[dfIdx] = true; dfRender(false); playCue('_cue:all_done', ''); showToast('整桌菜全部完成啦！'); }
          break;
        case 'prev':
          if (dfIdx > 0) { dfIdx--; dfRender(true); showToast('语音：上一步'); }
          else { playCue('_cue:first_step', ''); showToast('已经在第一步啦'); }
          break;
        case 'next_dish': dfJumpNextDish(); break;
        case 'prev_dish': dfJumpPrevDish(); break;
        case 'next_phase': dfJumpNextPhase(); break;
        case 'jump_dish':
          if (!dfJumpDishByQuery(hit.dishQuery)) flashAck('? 未找到：' + hit.dishQuery);
          break;
        case 'replay': dfRender(true); showToast('语音：重播本步'); break;
        case 'pause_voice': stopVoice(true); showToast('语音：已暂停播报'); break;
        case 'timer_start': {
          var te = document.getElementById('df-step-text');
          var chip = te ? te.querySelector('.timer-chip') : null;
          if (chip) { chip.click(); playCue('_cue:timer_started', ''); }
          else { showToast('本步没有需要倒计时的时长'); playCue('_cue:no_timer', ''); }
          break;
        }
        case 'timer_pause':
          res = controlTimersByVoice('pause');
          showToast(res || '当前没有正在跑的计时');
          flashAck(res ? ('✓ ' + res) : '· 无运行中计时');
          break;
        case 'timer_resume':
          res = controlTimersByVoice('resume');
          showToast(res || '当前没有暂停中的计时');
          flashAck(res ? ('✓ ' + res) : '· 无暂停中计时');
          break;
        case 'timer_plus1':
          res = controlTimersByVoice('plus1');
          showToast(res || '当前没有可延时的计时');
          flashAck(res ? ('✓ ' + res) : '· 无计时');
          break;
        case 'timer_clear':
          res = controlTimersByVoice('clear');
          showToast(res || '当前没有计时');
          flashAck(res ? ('✓ ' + res) : '· 无计时');
          break;
        case 'status': {
          var cur = dfPlan.steps[dfIdx];
          var runCnt = timers.filter(function (t) { return t.running && !t.done; }).length;
          var shortMsg = '第 ' + (dfIdx + 1) + '/' + dfPlan.steps.length + ' 步' + (runCnt ? (' · ' + runCnt + ' 个计时') : '');
          flashAck('✓ ' + shortMsg);
          showToast('目前第 ' + (dfIdx + 1) + ' 步，共 ' + dfPlan.steps.length + ' 步，正在做【' + (cur ? cur.dishName : '') + '】' + (runCnt ? ('，后台有 ' + runCnt + ' 个计时正在跑') : ''));
          playCue('_cue:status_ok', '');
          break;
        }
        case 'stamp_all': {
          var sb = document.getElementById('df-stamp-all');
          if (sb && dfIdx === dfPlan.steps.length - 1) sb.click();
          else showToast('全部步骤完成后可一键盖章');
          break;
        }
        case 'ing_close': if (ingDrawer) ingDrawer.open = false; break;
        case 'ing_open': if (ingDrawer) ingDrawer.open = true; break;
      }
    },
  }) : null;
  async function dfToggleWake(forceOff) {
    var wb = document.getElementById('df-wake-toggle');
    if (!wb) return;
    if (!('wakeLock' in navigator)) {
      wb.textContent = '常亮提示';
      if (!forceOff) showToast('当前浏览器不支持自动常亮，建议把手机息屏调至 5 分钟');
      return;
    }
    if (dfWakeLock || forceOff) {
      if (dfWakeLock) { try { await dfWakeLock.release(); } catch (e) {} dfWakeLock = null; }
      wb.classList.remove('is-on'); wb.textContent = '屏幕常亮：关';
      if (!forceOff) try { localStorage.setItem(KEYS.wakePref, '0'); } catch (e) {}
      return;
    }
    try {
      dfWakeLock = await navigator.wakeLock.request('screen');
      wb.classList.add('is-on'); wb.textContent = '屏幕常亮：开';
      try { localStorage.setItem(KEYS.wakePref, '1'); } catch (e) {}
    } catch (e) {
      wb.textContent = '常亮未授权';
    }
  }
  function openDinnerFocus(slugs) {
    if (!dfDlg) return;
    dfPlan = compileDinnerTimeline(slugs);
    if (!dfPlan.steps.length) { showToast('买菜篮还是空的'); return; }
    dfIdx = 0; dfDone = {};
    dfSyncVoiceBtn();
    if (dfAsr) dfAsr.attachVoiceHooks();
    if (dfDlg.showModal) dfDlg.showModal(); else dfDlg.setAttribute('open', '');
    try { if (localStorage.getItem(KEYS.wakePref) === '1' && 'wakeLock' in navigator) dfToggleWake(false); } catch (e) {}
    renderTimers();
    dfRender(true);
  }
  if (dfDlg) {
    var dfCloseBtn = document.getElementById('df-close');
    var dfPrevBtn = document.getElementById('df-prev');
    var dfNextBtn = document.getElementById('df-next');
    var dfNextDishBtn = document.getElementById('df-next-dish');
    var dfDoneBtn = document.getElementById('df-done');
    var dfVoiceBtn = document.getElementById('df-voice-toggle');
    var dfWakeBtn = document.getElementById('df-wake-toggle');
    var dfStampAll = document.getElementById('df-stamp-all');
    var dfFinClose = document.getElementById('df-finish-close');
    var dfBody = document.getElementById('df-body');

    if (dfCloseBtn) dfCloseBtn.addEventListener('click', function () { if (dfDlg.close) dfDlg.close(); });
    if (dfFinClose) dfFinClose.addEventListener('click', function () { if (dfDlg.close) dfDlg.close(); });
    dfDlg.addEventListener('click', function (e) {
      if (e.target === dfDlg && dfDlg.close) dfDlg.close();
      var jp = e.target.closest('[data-df-jump]');
      if (jp) { dfIdx = Number(jp.getAttribute('data-df-jump')) || 0; dfRender(true); }
    });
    dfDlg.addEventListener('close', function () { if (dfAsr) dfAsr.stop(); dfToggleWake(true); stopVoice(true); });
    if (dfPrevBtn) dfPrevBtn.addEventListener('click', function () { if (dfIdx > 0) { dfIdx--; dfRender(true); } });
    if (dfNextBtn) dfNextBtn.addEventListener('click', function () { if (dfIdx + 1 < dfPlan.steps.length) { dfIdx++; dfRender(true); } });
    if (dfNextDishBtn) dfNextDishBtn.addEventListener('click', dfJumpNextDish);
    if (dfDoneBtn) dfDoneBtn.addEventListener('click', function () {
      dfDone[dfIdx] = true;
      playWoodCheck(dfIdx, dfPlan.steps.length, true);
      if (dfIdx + 1 < dfPlan.steps.length) { dfIdx++; dfRender(true); }
      else { dfRender(false); playCue('_cue:all_done', ''); showToast('整桌菜品已全部出锅！'); }
    });
    if (dfVoiceBtn) dfVoiceBtn.addEventListener('click', function () {
      voiceOn = !voiceOn; try { localStorage.setItem(KEYS.voice, voiceOn ? 'on' : 'off'); } catch (e) {}
      dfSyncVoiceBtn(); if (voiceOn) dfRender(true); else stopVoice(false);
    });
    if (dfWakeBtn) dfWakeBtn.addEventListener('click', function () { dfToggleWake(false); });
    if (dfStampAll) dfStampAll.addEventListener('click', function () {
      var names = [];
      dfPlan.dishes.forEach(function (d) {
        cookLogs.unshift({ id: String(Date.now() + Math.random()), slug: d.slug, name: d.name, date: todayStr(), stamp: '特级封神', note: '整桌统筹一气呵成！' });
        names.push(d.name);
      });
      saveJson(KEYS.logs, cookLogs);
      playMasterStampSound(); syncMasterBadgesAndNotes(); renderJournal();
      if (dfDlg.close) dfDlg.close();
      var titleLbl = names.length > 1 ? (names[0] + ' 等 ' + names.length + ' 道') : (names[0] || '今晚菜单');
      playStampCeremony('特级封神', titleLbl, '整桌统筹一气呵成！');
    });
    if (dfBody) {
      var dswX = 0, dswY = 0, dswOn = false;
      dfBody.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { dswX = e.touches[0].clientX; dswY = e.touches[0].clientY; dswOn = true; } }, { passive: true });
      dfBody.addEventListener('touchend', function (e) {
        if (!dswOn || !e.changedTouches.length) return;
        dswOn = false;
        var dx = e.changedTouches[0].clientX - dswX, dy = e.changedTouches[0].clientY - dswY;
        if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0 && dfIdx + 1 < dfPlan.steps.length) { dfIdx++; dfRender(true); showToast('滑动：下一步'); }
          else if (dx > 0 && dfIdx > 0) { dfIdx--; dfRender(true); showToast('滑动：上一步'); }
        }
      }, { passive: true });
    }
  }

  syncBowlUI();
  syncMasterBadgesAndNotes();
  syncBasketUI();
  renderJournal();
  renderFridgePage();
  renderOrderMenu();
  applyFilters();

  /* ── 8. 详情页：备菜勾选 / 倍率与主料反推 / 专注烹饪真声播报 / 料理发光 / 分享长图 ── */
  var dishRoot = document.querySelector('[data-dish-slug]');
  if (!dishRoot) return;
  var slug = dishRoot.getAttribute('data-dish-slug');
  var dishMeta = CMAP[slug] || {};

  // 彩蛋1a：主图料理发光触发器
  var auraFx = document.getElementById('dish-aura-fx');
  var dishGlowBtn = document.getElementById('dish-glow-btn');
  function triggerDishGlow(silent) {
    if (!auraFx) return;
    auraFx.classList.remove('is-glowing');
    void auraFx.offsetWidth;
    auraFx.classList.add('is-glowing');
    if (!silent) {
      playGoldenReveal();
      showToast('✦ 料理发光！特级美味准备开动！');
    }
  }
  if (dishGlowBtn) dishGlowBtn.addEventListener('click', function () { triggerDishGlow(false); });

  var openShareBtn = document.getElementById('open-share-card');
  if (openShareBtn) openShareBtn.addEventListener('click', function () {
    openShareCardDialog(slug, null, null);
  });

  // 显示详情页导览音频时长
  var vbDur = document.getElementById('vb-cur-time');
  var introEntry = AUDIO_MAP[slug + ':intro'];
  if (vbDur && introEntry && introEntry.durSec) vbDur.textContent = '0:00 / ' + fmtDur(introEntry.durSec);

  var prepStat = document.getElementById('prep-stat');
  var resetChecksBtn = document.getElementById('reset-checks');
  var serveValEl = document.getElementById('serve-val');
  var scaleBtns = Array.prototype.slice.call(document.querySelectorAll('[data-scale]'));
  var mainInput = document.getElementById('main-ing-input');
  var mainMinus = document.getElementById('main-ing-minus');
  var mainPlus = document.getElementById('main-ing-plus');
  var amtEls = Array.prototype.slice.call(document.querySelectorAll('.ing-amt[data-orig]'));
  var stepEls = Array.prototype.slice.call(document.querySelectorAll('ol.steps > li'));

  function updatePrepUI(changedIdx, wasChecked) {
    var curChecks = Array.prototype.slice.call(document.querySelectorAll('.ing-input'));
    var done = 0, active = [];
    curChecks.forEach(function (inp, idx) {
      var row = inp.closest('.ing-row');
      if (row) row.classList.toggle('is-checked', inp.checked);
      if (inp.checked) { done++; active.push(idx); }
    });
    if (prepStat) prepStat.textContent = '已备 ' + done + '/' + curChecks.length;
    var ring = document.getElementById('prep-ring-fg');
    if (ring) ring.style.strokeDashoffset = (50.26 * (1 - (curChecks.length ? done / curChecks.length : 0))).toFixed(2);
    if (resetChecksBtn) resetChecksBtn.hidden = done === 0;
    saveJson(KEYS.checks + slug, active);
    syncFocusIngredients();
    if (typeof changedIdx === 'number') {
      playWoodCheck(done > 0 ? done - 1 : 0, curChecks.length, wasChecked);
      if (wasChecked && done === curChecks.length && curChecks.length > 0) {
        showToast('备菜齐活！可以开火啦');
        if (voiceOn) setTimeout(function () { playVoiceKey('_cue:prep_done', '备菜齐活啦，可以开火下锅喽', null, true); }, 200);
      }
    }
  }
  var savedChecks = loadJson(KEYS.checks + slug, []);
  Array.prototype.slice.call(document.querySelectorAll('.ing-input')).forEach(function (inp, idx) {
    if (Array.isArray(savedChecks) && savedChecks.indexOf(idx) >= 0) inp.checked = true;
  });
  document.addEventListener('change', function (e) {
    var inp = e.target.closest('.ing-input');
    if (!inp) return;
    var all = Array.prototype.slice.call(document.querySelectorAll('.ing-input'));
    updatePrepUI(all.indexOf(inp), inp.checked);
  });
  if (resetChecksBtn) resetChecksBtn.addEventListener('click', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.ing-input'), function (inp) { inp.checked = false; });
    playScaleTick(0.5); updatePrepUI();
  });

  function applyScale(mult, fromMain) {
    var m = Math.max(0.2, Math.min(4, mult));
    scaleBtns.forEach(function (b) { b.classList.toggle('on', Math.abs(parseFloat(b.getAttribute('data-scale')) - m) < 0.01); });
    if (mainInput && !fromMain && dishMeta.mainIng) mainInput.value = fmtQty(dishMeta.mainIng.base * m);
    amtEls.forEach(function (el) {
      var orig = el.getAttribute('data-orig') || el.textContent;
      var next = scaleAmtSimple(orig, m);
      el.textContent = next;
      el.classList.toggle('is-scaled', Math.abs(m - 1) > 0.01 && next !== orig);
    });
    if (serveValEl) {
      var sOrig = serveValEl.getAttribute('data-orig') || serveValEl.textContent;
      var out = sOrig.replace(/(\d+(?:\.\d+)?)(?:\s*([–\-])\s*(\d+(?:\.\d+)?))?\s*(人份)/, function (_, n1, sep, n2, u) {
        var v1 = fmtQty(parseFloat(n1) * m);
        return n2 ? (v1 + sep + fmtQty(parseFloat(n2) * m) + ' ' + u) : (v1 + ' ' + u);
      });
      serveValEl.textContent = Math.abs(m - 1) > 0.01 ? (out + '（' + fmtQty(m) + '×）') : sOrig;
      serveValEl.classList.toggle('is-scaled', Math.abs(m - 1) > 0.01);
    }
    syncFocusIngredients();
  }
  scaleBtns.forEach(function (b) {
    b.addEventListener('click', function () { applyScale(parseFloat(b.getAttribute('data-scale')) || 1, false); playScaleTick(1.1); });
  });
  if (mainInput && dishMeta.mainIng) {
    var applyMain = function () { var v = parseFloat(mainInput.value); if (v > 0) applyScale(v / dishMeta.mainIng.base, true); };
    mainInput.addEventListener('input', applyMain);
    if (mainMinus) mainMinus.addEventListener('click', function () {
      mainInput.value = fmtQty(Math.max(dishMeta.mainIng.min, (parseFloat(mainInput.value) || dishMeta.mainIng.base) - dishMeta.mainIng.step));
      applyMain(); playScaleTick(0.8);
    });
    if (mainPlus) mainPlus.addEventListener('click', function () {
      mainInput.value = fmtQty(Math.min(dishMeta.mainIng.max, (parseFloat(mainInput.value) || dishMeta.mainIng.base) + dishMeta.mainIng.step));
      applyMain(); playScaleTick(1.2);
    });
  }

  var activeStepIdx = 0;
  function visibleSteps() { var vis = stepEls.filter(function (li) { return !li.hidden; }); return vis.length ? vis : stepEls; }
  function setActiveStep(idx) {
    var list = visibleSteps(); if (!list.length) return;
    activeStepIdx = Math.max(0, Math.min(list.length - 1, idx));
    stepEls.forEach(function (li) { li.classList.remove('is-active'); });
    list[activeStepIdx].classList.add('is-active');
  }
  stepEls.forEach(function (li) {
    var tb = li.querySelector('.step-toggle');
    li.addEventListener('click', function (e) {
      if (e.target.closest('.timer-chip, .step-toggle, .voice-pill')) return;
      var i = visibleSteps().indexOf(li); if (i >= 0) setActiveStep(i);
    });
    if (tb) tb.addEventListener('click', function (e) {
      e.stopPropagation();
      var done = li.classList.toggle('is-done');
      tb.textContent = done ? '已完成' : '标为完成';
      var list = visibleSteps(), i = list.indexOf(li);
      if (done && list.length > 0 && list.every(function (x) { return x.classList.contains('is-done'); })) {
        triggerDishGlow();
      } else if (done && i >= 0 && i + 1 < list.length) {
        setActiveStep(i + 1);
      }
    });
  });
  setActiveStep(0);

  // 专注烹饪模式 + 自动播 AI 了喵 Fish Audio MP3
  var focusDlg = document.getElementById('focus-dialog');
  var openFocusBtn = document.getElementById('open-focus');
  var closeFocusBtn = document.getElementById('close-focus');
  var focusProgress = document.getElementById('focus-progress');
  var focusTitle = document.getElementById('focus-step-title');
  var focusText = document.getElementById('focus-step-text');
  var focusIngList = document.getElementById('focus-ing-list');
  var focusPrev = document.getElementById('focus-prev');
  var focusDone = document.getElementById('focus-done');
  var focusNext = document.getElementById('focus-next');
  var wakeBtn = document.getElementById('wake-toggle');
  var voiceBtn = document.getElementById('voice-toggle');
  var wakeLock = null;

  function syncVoiceBtn() {
    if (!voiceBtn) return;
    voiceBtn.classList.toggle('is-on', voiceOn);
    voiceBtn.textContent = voiceOn ? '语音播报：开' : '语音播报：关';
  }
  syncVoiceBtn();
  if (voiceBtn) voiceBtn.addEventListener('click', function () {
    voiceOn = !voiceOn;
    try { localStorage.setItem(KEYS.voice, voiceOn ? 'on' : 'off'); } catch (e) {}
    syncVoiceBtn();
    if (voiceOn) renderFocusStep(true); else stopVoice();
  });

  function syncFocusIngredients() {
    if (!focusIngList) return;
    focusIngList.innerHTML = Array.prototype.slice.call(document.querySelectorAll('.ing-row')).map(function (row) {
      return '<li class="' + (row.classList.contains('is-checked') ? 'is-checked' : '') + '"><span>' +
        escHtml((row.querySelector('.ing-name') || {}).textContent || '') + '</span><span>' +
        escHtml((row.querySelector('.ing-amt') || {}).textContent || '') + '</span></li>';
    }).join('');
  }
  function renderFocusStep(shouldSpeak) {
    var list = visibleSteps(); if (!list.length || !focusTitle || !focusText) return;
    var cur = list[activeStepIdx] || list[0];
    var tEl = cur.querySelector('.st'), pEl = cur.querySelector('p');
    if (focusProgress) focusProgress.textContent = '第 ' + (activeStepIdx + 1) + ' / ' + list.length + ' 步';
    focusTitle.textContent = tEl ? tEl.textContent : '';
    focusText.innerHTML = pEl ? pEl.innerHTML : '';
    if (focusPrev) focusPrev.disabled = activeStepIdx === 0;
    if (focusNext) focusNext.disabled = activeStepIdx >= list.length - 1;
    if (focusDone) {
      focusDone.textContent = (activeStepIdx === list.length - 1 && cur.classList.contains('is-done'))
        ? '出锅盖章！' : (cur.classList.contains('is-done') ? '取消完成' : '完成这一步');
    }
    if (shouldSpeak && voiceOn) {
      var vKey = cur.getAttribute('data-voice-key') || (slug + ':s' + String(activeStepIdx + 1).padStart(2, '0'));
      playVoiceKey(vKey, focusTitle.textContent + '。' + (pEl ? pEl.textContent : ''), null, true);
    }
  }
  async function toggleWakeLock(forceOff) {
    if (!wakeBtn) return;
    if (!('wakeLock' in navigator)) {
      wakeBtn.textContent = '常亮提示';
      if (!forceOff) showToast('当前浏览器不支持自动常亮，建议把手机息屏调至 5 分钟');
      return;
    }
    if (wakeLock || forceOff) {
      if (wakeLock) { try { await wakeLock.release(); } catch (e) {} wakeLock = null; }
      wakeBtn.classList.remove('is-on'); wakeBtn.textContent = '屏幕常亮：关';
      if (!forceOff) try { localStorage.setItem(KEYS.wakePref, '0'); } catch (e) {}
      return;
    }
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeBtn.classList.add('is-on'); wakeBtn.textContent = '屏幕常亮：开';
      try { localStorage.setItem(KEYS.wakePref, '1'); } catch (e) {}
    } catch (e) {
      wakeBtn.textContent = '常亮未授权';
    }
  }
  if (focusDlg && openFocusBtn) {
    // 队列总控与跨菜接力条
    var queueBarEl = document.getElementById('focus-queue-bar');
    var handoffEl = document.getElementById('focus-handoff-bar');
    var cookQueue = loadJson(KEYS.queue, null);
    function getNextQueueSlug() {
      if (!cookQueue || !Array.isArray(cookQueue.slugs)) return null;
      var doneSet = Array.isArray(cookQueue.done) ? cookQueue.done : [];
      var curIdx = cookQueue.slugs.indexOf(slug);
      if (curIdx < 0) return null;
      for (var k = 1; k <= cookQueue.slugs.length; k++) {
        var cand = cookQueue.slugs[(curIdx + k) % cookQueue.slugs.length];
        if (cand !== slug && doneSet.indexOf(cand) < 0 && CMAP[cand]) return cand;
      }
      return null;
    }
    function renderFocusQueueBar() {
      if (!queueBarEl || !cookQueue || !Array.isArray(cookQueue.slugs) || cookQueue.slugs.indexOf(slug) < 0) return;
      var doneSet = Array.isArray(cookQueue.done) ? cookQueue.done : [];
      queueBarEl.hidden = false;
      queueBarEl.innerHTML = '<span class="fq-lbl">今晚队列 ' + (cookQueue.slugs.indexOf(slug) + 1) + '/' + cookQueue.slugs.length + '</span>' +
        cookQueue.slugs.map(function (s) {
          var cls = s === slug ? ' is-cur' : (doneSet.indexOf(s) >= 0 ? ' is-done' : '');
          var nm = (CMAP[s] || {}).name || s;
          return '<button type="button" class="fq-pill' + cls + '" data-fq-jump="' + escHtml(s) + '">' + (doneSet.indexOf(s) >= 0 ? '✓ ' : '') + escHtml(nm) + '</button>';
        }).join('');
    }
    function showHandoffBar(msg, nextSlug, showStamp) {
      if (!handoffEl) return;
      handoffEl.hidden = false;
      var nextNm = nextSlug && CMAP[nextSlug] ? CMAP[nextSlug].name : '';
      handoffEl.innerHTML = '<span>' + escHtml(msg) + '</span><div class="fhb-acts">' +
        (showStamp ? '<button type="button" class="btn-outline" data-fh-stamp="1" style="min-height:32px;font-size:12px;color:#F6DC99;border-color:#EAC26E;background:transparent">顺手盖章</button>' : '') +
        (nextSlug ? ('<button type="button" class="btn-gold" data-fq-jump="' + escHtml(nextSlug) + '" style="min-height:32px;font-size:12px">切去《' + escHtml(nextNm) + '》→</button>') : '') +
        '</div>';
    }
    document.addEventListener('click', function (e) {
      var jb = e.target.closest('[data-fq-jump]');
      if (jb) {
        var dest = jb.getAttribute('data-fq-jump');
        if (dest && dest !== slug) location.href = dest + '.html?focus=1&queue=1';
        return;
      }
      if (e.target.closest('[data-fh-stamp]')) {
        if (focusDlg.close) focusDlg.close();
        openStampDialog(slug);
        return;
      }
      var chip = e.target.closest('.timer-chip');
      if (chip && focusDlg.open) {
        var secs = parseInt(chip.getAttribute('data-seconds'), 10) || 0;
        var nxt = getNextQueueSlug();
        if (secs >= 600 && nxt) {
          showHandoffBar('已开始长计时，趁空可先开下一道（计时会在后台继续跑）：', nxt, false);
        }
      }
    });
    renderFocusQueueBar();

    // 详情页免湿手语音控制（复用统一 createAsrController）
    var focusAsr = createAsrController({
      dlg: focusDlg,
      toggleBtn: document.getElementById('asr-toggle'),
      barEl: document.getElementById('asr-bar'),
      statusEl: document.getElementById('asr-status'),
      ackEl: document.getElementById('asr-ack'),
      listenLabel: '正在聆听口令…',
      onCommand: function (hit, rawTxt, flashAck) {
        var list = visibleSteps();
        var ingDrawer = focusDlg.querySelector('.focus-ing-drawer');
        var res;
        switch (hit.cmd) {
          case 'done':
            if (focusDone) focusDone.click();
            showToast('语音：已完成并切下一步');
            break;
          case 'skip_step':
          case 'next':
            if (activeStepIdx + 1 < list.length) { setActiveStep(activeStepIdx + 1); renderFocusStep(true); showToast('语音：' + hit.label); }
            else { showToast('已经是最后一步啦'); playCue('_cue:last_step', ''); }
            break;
          case 'prev':
            if (activeStepIdx > 0) { setActiveStep(activeStepIdx - 1); renderFocusStep(true); showToast('语音：上一步'); }
            else { showToast('已经在第一步啦'); playCue('_cue:first_step', ''); }
            break;
          case 'next_dish': {
            var nq = getNextQueueSlug();
            if (nq) { showToast('语音：切去《' + CMAP[nq].name + '》'); location.href = nq + '.html?focus=1&queue=1'; }
            else { showToast('当前没有排队的下一道菜（回排期页点整桌统筹可不断麦跨菜）'); }
            break;
          }
          case 'replay': renderFocusStep(true); showToast('语音：重播本步'); break;
          case 'pause_voice': stopVoice(true); showToast('语音：已暂停播报'); break;
          case 'timer_start': {
            var chip = focusText ? focusText.querySelector('.timer-chip') : null;
            if (chip) { chip.click(); playCue('_cue:timer_started', ''); }
            else { showToast('本步没有需要倒计时的时长'); playCue('_cue:no_timer', ''); }
            break;
          }
          case 'timer_pause':
            res = controlTimersByVoice('pause');
            showToast(res || '当前没有正在跑的计时');
            flashAck(res ? ('✓ ' + res) : '· 无运行中计时');
            break;
          case 'timer_resume':
            res = controlTimersByVoice('resume');
            showToast(res || '当前没有暂停中的计时');
            flashAck(res ? ('✓ ' + res) : '· 无暂停中计时');
            break;
          case 'timer_plus1':
            res = controlTimersByVoice('plus1');
            showToast(res || '当前没有可延时的计时');
            flashAck(res ? ('✓ ' + res) : '· 无计时');
            break;
          case 'timer_clear':
            res = controlTimersByVoice('clear');
            showToast(res || '当前没有计时');
            flashAck(res ? ('✓ ' + res) : '· 无计时');
            break;
          case 'status': {
            var runCnt = timers.filter(function (t) { return t.running && !t.done; }).length;
            var msg = '第 ' + (activeStepIdx + 1) + '/' + list.length + ' 步' + (runCnt ? (' · ' + runCnt + ' 个计时') : '');
            flashAck('✓ ' + msg);
            showToast('目前' + msg);
            playCue('_cue:status_ok', '');
            break;
          }
          case 'stamp_all':
            if (focusDlg.close) focusDlg.close();
            openStampDialog(slug);
            break;
          case 'ing_close': if (ingDrawer) ingDrawer.open = false; break;
          case 'ing_open': if (ingDrawer) ingDrawer.open = true; break;
        }
      },
    });
    openFocusBtn.addEventListener('click', function () {
      activeStepIdx = 0; setActiveStep(0); syncFocusIngredients(); renderFocusQueueBar();
      if (handoffEl) handoffEl.hidden = true;
      focusAsr.attachVoiceHooks();
      if (focusDlg.showModal) focusDlg.showModal(); else focusDlg.setAttribute('open', '');
      try { if (localStorage.getItem(KEYS.wakePref) === '1' && 'wakeLock' in navigator) toggleWakeLock(false); } catch (e) {}
      renderFocusStep(true);
    });
    if (location.search.indexOf('focus=1') >= 0) {
      setTimeout(function () {
        activeStepIdx = 0; setActiveStep(0); syncFocusIngredients(); renderFocusQueueBar();
        focusAsr.attachVoiceHooks();
        if (focusDlg.showModal && !focusDlg.open) focusDlg.showModal();
        renderFocusStep(false);
      }, 140);
    }
    if (closeFocusBtn) closeFocusBtn.addEventListener('click', function () { if (focusDlg.close) focusDlg.close(); else focusDlg.removeAttribute('open'); });
    focusDlg.addEventListener('click', function (e) { if (e.target === focusDlg && focusDlg.close) focusDlg.close(); });
    focusDlg.addEventListener('close', function () { toggleWakeLock(true); focusAsr.stop(); stopVoice(true); });
    if (focusPrev) focusPrev.addEventListener('click', function () { setActiveStep(activeStepIdx - 1); renderFocusStep(true); });
    if (focusNext) focusNext.addEventListener('click', function () { setActiveStep(activeStepIdx + 1); renderFocusStep(true); });
    if (focusDone) focusDone.addEventListener('click', function () {
      var list = visibleSteps(), cur = list[activeStepIdx]; if (!cur) return;
      if (activeStepIdx === list.length - 1 && cur.classList.contains('is-done')) {
        if (focusDlg.close) focusDlg.close(); openStampDialog(slug); return;
      }
      var done = cur.classList.toggle('is-done');
      var bt = cur.querySelector('.step-toggle'); if (bt) bt.textContent = done ? '已完成' : '标为完成';
      if (done && activeStepIdx + 1 < list.length) { setActiveStep(activeStepIdx + 1); renderFocusStep(true); }
      else {
        if (done && activeStepIdx === list.length - 1) {
          if (cookQueue && Array.isArray(cookQueue.slugs) && cookQueue.slugs.indexOf(slug) >= 0) {
            cookQueue.done = Array.isArray(cookQueue.done) ? cookQueue.done : [];
            if (cookQueue.done.indexOf(slug) < 0) cookQueue.done.push(slug);
            saveJson(KEYS.queue, cookQueue);
            renderFocusQueueBar();
          }
          var nxtDone = getNextQueueSlug();
          showHandoffBar(nxtDone ? '这道菜已完成出锅！' : '今晚整桌队列全部完成啦！', nxtDone, true);
        }
        renderFocusStep(false);
      }
    });
    if (wakeBtn) wakeBtn.addEventListener('click', function () { toggleWakeLock(false); });

    // 全屏左右滑动手势兜底（沾水沾油手背也能划）
    var focusBodyEl = focusDlg.querySelector('.focus-body');
    var swX = 0, swY = 0, swActive = false;
    if (focusBodyEl) {
      focusBodyEl.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) return;
        swX = e.touches[0].clientX; swY = e.touches[0].clientY; swActive = true;
      }, { passive: true });
      focusBodyEl.addEventListener('touchend', function (e) {
        if (!swActive || !e.changedTouches.length) return;
        swActive = false;
        var dx = e.changedTouches[0].clientX - swX;
        var dy = e.changedTouches[0].clientY - swY;
        if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          var list = visibleSteps();
          if (dx < 0 && activeStepIdx + 1 < list.length) { setActiveStep(activeStepIdx + 1); renderFocusStep(true); showToast('滑动：下一步'); }
          else if (dx > 0 && activeStepIdx > 0) { setActiveStep(activeStepIdx - 1); renderFocusStep(true); showToast('滑动：上一步'); }
        }
      }, { passive: true });
    }
  }

  var printBtn = document.getElementById('print-recipe');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  updatePrepUI();
})();

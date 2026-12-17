/*!
 * Rob@ ASCII motion module, v1.0. Vanilla JS, no dependencies.
 *
 *   <link rel="stylesheet" href="assets/css/ascii.css">
 *   <script src="assets/js/ascii.js" defer></script>
 *
 * Modes (attributes on any element):
 *   data-ascii="image"    wraps one <img> (or <video> with a poster). Glyphs resolve into the
 *                         picture on enter-view; a short re-scramble on hover.
 *                         data-ascii-color="ink|red", data-ascii-density="<cell px>" (default 10)
 *   data-ascii="text"     scrambles in on enter-view and on hover; screen readers get a clean copy.
 *   data-ascii="field"    ambient glyph field that answers the pointer.
 *                         data-ascii-mode="repel|ripple", data-ascii-density, data-ascii-color
 *   data-ascii="counter"  slot-machine roll from data-from to data-to, data-pad zero padding.
 *   data-ascii-trigger="manual" on any of them: skip the enter-view trigger, wait for play(el).
 *
 * API: window.RobaASCII = { init(root), play(el), preloader(el, { onDone }) }
 * With no script or with prefers-reduced-motion: reduce, everything shows as written.
 */
(function (win, doc) {
  'use strict';
  if (!win || !doc || win.RobaASCII) return;

  var INK = '#141414', RED = '#6A2FD4', GROUND = '#EFF0EE';
  var RAMP = ' .,:;-=+*cox?%#&8@';                 // light to dense: '@' is the densest
  var NOISE = '@#%&$*+=/\\<>[]{}?!0123456789';
  var UPPER_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#%&*+=<>/?', LOWER_POOL = 'abcdefghijklmnopqrstuvwxyz0123456789#*+=<>/?';
  var GLYPHS = RAMP;
  for (var gi = 0; gi < NOISE.length; gi++) if (GLYPHS.indexOf(NOISE[gi]) < 0) GLYPHS += NOISE[gi];
  var NR = RAMP.length;
  var NOISE_IDX = NOISE.split('').map(function (c) { return GLYPHS.indexOf(c); });
  var KEY = 'roba:preloaded';

  var root = doc.documentElement;
  var cfg = { speed: 1, maxCanvases: 6 };       // speed: test hook (0 freezes, 0.25 slows)
  var spd = function () { return Math.max(cfg.speed, 1e-4); };
  var mm = function (q) { return win.matchMedia ? win.matchMedia(q) : null; };
  var mqReduce = mm('(prefers-reduced-motion: reduce)');
  var mqHover = mm('(hover: hover) and (pointer: fine)');
  var reduced = function () { return !!(mqReduce && mqReduce.matches); };
  var canHover = function () { return !!(mqHover && mqHover.matches); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var easeInOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var nowMs = function () { return win.performance ? performance.now() : Date.now(); };
  var STATIC = { static: true };
  function hash(a, b) {
    var h = Math.imul(a + 0x9e3779b9 | 0, 374761393) ^ Math.imul(b, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function num(el, name, def) { var v = parseFloat(el.getAttribute(name)); return isFinite(v) ? v : def; }
  function cssVar(el, name, def) {
    try { return getComputedStyle(el).getPropertyValue(name).trim() || def; } catch (e) { return def; }
  }
  function report(e) { if (win.console) console.error('[RobaASCII]', e); }
  function deferred() { var d = {}; d.p = new Promise(function (r) { d.r = r; }); return d; }
  function storage(get) {
    try { if (get) return win.sessionStorage.getItem(KEY) === '1'; win.sessionStorage.setItem(KEY, '1'); }
    catch (e) { /* private mode or blocked storage: treat as a first visit */ }
    return false;
  }

  /* ---------- one shared requestAnimationFrame loop ---------- */
  var tasks = new Set(), raf = 0, cost = { frames: 0, ms: 0, max: 0 };
  function frame(now) {
    raf = 0;
    var t = nowMs();
    tasks.forEach(function (fn) {
      var keep = false;
      try { keep = fn(now); } catch (e) { report(e); }
      if (!keep) tasks.delete(fn);
    });
    t = nowMs() - t; cost.frames++; cost.ms += t; if (t > cost.max) cost.max = t;
    if (tasks.size) raf = requestAnimationFrame(frame);
  }
  function run(fn) { tasks.add(fn); if (!raf) raf = requestAnimationFrame(frame); }

  /* ---------- canvas slots: at most cfg.maxCanvases animate at once ---------- */
  var slots = new Set(), queue = [];
  function acquire(inst, wait) {
    if (slots.has(inst)) return true;
    if (slots.size < cfg.maxCanvases) { slots.add(inst); return true; }
    if (wait && queue.indexOf(inst) < 0) queue.push(inst);
    return false;
  }
  function release(inst) {
    var qi = queue.indexOf(inst);
    if (qi >= 0) queue.splice(qi, 1);
    if (!slots.delete(inst)) return;
    while (queue.length && slots.size < cfg.maxCanvases) {
      var next = queue.shift();
      if (next.el.isConnected) { slots.add(next); next.resume(); }
    }
  }

  /* ---------- observers (shared) ---------- */
  var registry = new Map();
  var gate = { open: true };                 // closed while the preloader covers the page
  var hasIO = 'IntersectionObserver' in win;
  var viewIO = hasIO ? new IntersectionObserver(function (es) {
    var vh = win.innerHeight || 1;
    es.forEach(function (e) {
      var i = registry.get(e.target);
      if (!i) return;
      i.seen = e.isIntersecting;
      i.entered = e.isIntersecting && (e.intersectionRatio >= 0.15 || e.intersectionRect.height >= vh * 0.3);
      i.check();
    });
  }, { threshold: [0, 0.15, 0.3, 0.6] }) : null;
  var nearIO = hasIO ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { var i = registry.get(e.target); if (i && i.onNear) i.onNear(e.isIntersecting); });
  }, { rootMargin: '50% 0px 50% 0px' }) : null;
  var resizeSet = new Set();
  function flushResize() { resizeSet.forEach(function (i) { try { i.onResize(); } catch (e) { report(e); } }); resizeSet.clear(); return false; }
  function schedResize(i) { if (i.onResize) { resizeSet.add(i); run(flushResize); } }
  var ro = 'ResizeObserver' in win ? new ResizeObserver(function (es) {
    es.forEach(function (e) { var i = registry.get(e.target); if (i) schedResize(i); });
  }) : null;
  win.addEventListener('resize', function () { registry.forEach(schedResize); }, { passive: true });
  function watch(inst) {
    registry.set(inst.el, inst);
    if (viewIO) { viewIO.observe(inst.el); nearIO.observe(inst.el); }
    else { inst.seen = inst.entered = true; if (inst.onNear) inst.onNear(true); inst.check(); }
    if (ro && inst.onResize) ro.observe(inst.el);
  }
  function openGate() { gate.open = true; registry.forEach(function (i) { i.check(); }); }

  /* ---------- glyph atlas: each glyph drawn once, then blitted ---------- */
  var fontGen = 0, monoCache = null, atlases = new Map();
  function mono() {
    if (!monoCache) {
      monoCache = cssVar(root, '--ra-mono', '') || cssVar(root, '--font-mono', '') ||
        'ui-monospace, "SFMono-Regular", "JetBrains Mono", Menlo, Consolas, "Liberation Mono", monospace';
    }
    return monoCache;
  }
  function getAtlas(color, cw, ch, dpr) {
    var pw = Math.max(1, Math.round(cw * dpr)), ph = Math.max(1, Math.round(ch * dpr));
    var key = color + '|' + pw + '|' + ph + '|' + fontGen, a = atlases.get(key);
    if (a) return a;
    var c = doc.createElement('canvas');
    c.width = pw * GLYPHS.length; c.height = ph;
    var x = c.getContext('2d');
    x.font = '500 ' + Math.min(ph * 0.92, pw / 0.62).toFixed(2) + 'px ' + mono();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color;
    for (var i = 1; i < GLYPHS.length; i++) x.fillText(GLYPHS[i], i * pw + pw / 2, ph * 0.53);
    a = { c: c, pw: pw, ph: ph };
    atlases.set(key, a);
    if (atlases.size > 32) atlases.delete(atlases.keys().next().value);
    return a;
  }
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () {
    fontGen++; monoCache = null; atlases.clear(); widths.clear(); pools.clear();
    registry.forEach(function (i) { if (i.repaint) i.repaint(); });
  });

  /* ---------- cell grid ---------- */
  function makeGrid(W, H, cell, dpr, maxCells) {
    var ch = cell, cw = cell * 0.6;
    while (Math.ceil(W / cw) * Math.ceil(H / ch) > maxCells) { ch *= 1.15; cw = ch * 0.6; }
    var cols = Math.ceil(W / cw), rows = Math.ceil(H / ch);
    var w = Math.round(W * dpr), h = Math.round(H * dpr);
    var xs = new Int32Array(cols + 1), ys = new Int32Array(rows + 1), i;
    for (i = 0; i <= cols; i++) xs[i] = Math.min(w, Math.round(i * cw * dpr));
    for (i = 0; i <= rows; i++) ys[i] = Math.min(h, Math.round(i * ch * dpr));
    return { W: W, H: H, cw: cw, ch: ch, cols: cols, rows: rows, n: cols * rows, w: w, h: h, xs: xs, ys: ys, dpr: dpr };
  }
  // code < 0: clear the cell (the picture shows); 0: ground only; > 0: ground + glyph.
  function drawCell(ctx, g, i, code, a, ground) {
    var c = i % g.cols, r = (i / g.cols) | 0;
    var x0 = g.xs[c], y0 = g.ys[r], w = g.xs[c + 1] - x0, h = g.ys[r + 1] - y0;
    if (code < 0 || !ground) ctx.clearRect(x0, y0, w, h); else ctx.fillRect(x0, y0, w, h);
    if (code > 0) ctx.drawImage(a.c, code * a.pw, 0, a.pw, a.ph, x0 + ((w - a.pw) >> 1), y0 + ((h - a.ph) >> 1), a.pw, a.ph);
  }
  function dprNow() { return Math.min(win.devicePixelRatio || 1, 2); }
  function noiseGlyph(i, bucket) { return NOISE_IDX[hash(i, bucket) % NOISE_IDX.length]; }

  function sameOrigin(url) {
    try { var u = new URL(url, location.href); return u.protocol === 'data:' || u.protocol === 'blob:' || u.origin === location.origin; }
    catch (e) { return false; }
  }
  function posOf(tok, free) {
    if (!tok || tok === 'center') return free / 2;
    if (tok === 'left' || tok === 'top') return 0;
    if (tok === 'right' || tok === 'bottom') return free;
    var v = parseFloat(tok);
    return /%$/.test(tok) ? free * v / 100 : (isFinite(v) ? v : free / 2);
  }
  function fitRect(iw, ih, W, H, fit, pos) {
    var w = W, h = H, s;
    if (fit !== 'fill') {
      s = fit === 'cover' ? Math.max(W / iw, H / ih) : fit === 'none' ? 1 : Math.min(W / iw, H / ih);
      if (fit === 'scale-down') s = Math.min(1, s);
      w = iw * s; h = ih * s;
    }
    var p = (pos || '50% 50%').split(/\s+/);
    return { x: posOf(p[0], W - w), y: posOf(p[1] || '50%', H - h), w: w, h: h };
  }
  var sampler = null;
  function samplerCtx(w, h) {
    if (!sampler) sampler = doc.createElement('canvas');
    sampler.width = w; sampler.height = h;
    return sampler.getContext('2d', { willReadFrequently: true });
  }

  /* =====================================================================
   * IMAGE: glyphs over the picture, resolving cell by cell
   * ===================================================================== */
  function ImageFX(el) {
    var m = el.querySelector('img, video');
    if (!m) return null;
    var self = this;
    this.el = el; this.media = m; this.kind = 'image';
    var accent = cssVar(el, '--ra-red', RED), ink = cssVar(el, '--ra-ink', INK);
    this.color = el.getAttribute('data-ascii-color') === 'red' ? accent : ink;
    this.cell = clamp(num(el, 'data-ascii-density', 10), 4, 48);
    this.dur = clamp(num(el, 'data-ascii-duration', 1000), 300, 3000);
    this.manual = el.getAttribute('data-ascii-trigger') === 'manual';
    this.state = 'ascii'; this.played = false; this.near = !hasIO; this.src = null; this.waiters = [];
    var cv = this.cv = doc.createElement('canvas');
    cv.className = 'ra-canvas ra-idle';
    cv.setAttribute('aria-hidden', 'true');
    el.classList.add('ra-image', 'ra-wait');
    if (getComputedStyle(el).position === 'static') el.classList.add('ra-rel');
    el.appendChild(cv);
    this.tick = this.tick.bind(this);
    this.srcAttr = m.getAttribute('src');
    if (m.tagName === 'IMG') {
      m.addEventListener('load', function () { self.onLoad(); });
      m.addEventListener('error', function () { if (!self.src) self.finish(); });
      if (m.complete && m.naturalWidth) this.setSource(m, m.naturalWidth, m.naturalHeight, m.currentSrc || m.src);
    } else if (m.poster) {
      var p = new Image();
      p.onload = function () { self.setSource(p, p.naturalWidth, p.naturalHeight, p.src); };
      p.onerror = function () { self.finish(); };
      p.src = m.poster;
    } else {
      m.addEventListener('loadeddata', function () { self.setSource(m, m.videoWidth, m.videoHeight, m.currentSrc); }, { once: true });
    }
    el.addEventListener('pointerenter', function () { self.hover(); });
  }
  ImageFX.prototype.onLoad = function () {
    var m = this.media, attr = m.getAttribute('src');
    this.setSource(m, m.naturalWidth, m.naturalHeight, m.currentSrc || m.src);
    if (attr !== this.srcAttr) { this.srcAttr = attr; if (this.played) this.play(); }
  };
  ImageFX.prototype.setSource = function (src, iw, ih, url) {
    if (!iw || !ih) return;
    this.src = src; this.iw = iw; this.ih = ih; this.trust = sameOrigin(url) || this.media.crossOrigin != null;
    this.grid = null;
    if (this.state === 'ascii' && this.near) this.prepare(true);
    this.check();
  };
  ImageFX.prototype.layout = function (alloc) {
    var m = this.media, el = this.el, W = m.offsetWidth, H = m.offsetHeight, x = 0, y = 0, n = m;
    if (W < 2 || H < 2) return false;
    while (n && n !== el) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; if (n && n !== el && !el.contains(n)) { x = y = 0; break; } }
    var dpr = dprNow(), g = this.grid;
    if (!g || g.W !== W || g.H !== H || g.dpr !== dpr) {
      g = this.grid = makeGrid(W, H, this.cell, dpr, 16000);
      this.base = null; this.alloc = false;
    }
    this.cv.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + W + 'px;height:' + H + 'px';
    if (alloc && !this.alloc) {
      this.cv.width = g.w; this.cv.height = g.h; this.alloc = true;
      this.shown = new Int16Array(g.n).fill(-1);
      this.ctx = this.cv.getContext('2d');
    }
    if (!this.base) this.sample();
    return true;
  };
  ImageFX.prototype.sample = function () {
    var g = this.grid, n = g.n, lum = new Float32Array(n), ok = false, i, c, r;
    this.ground = cssVar(this.el, '--ra-ground', GROUND);
    if (this.src && this.trust) {
      try {
        var x = samplerCtx(g.cols, g.rows), cs = getComputedStyle(this.media);
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.fillStyle = this.ground; x.fillRect(0, 0, g.cols, g.rows);
        x.setTransform(1 / g.cw, 0, 0, 1 / g.ch, 0, 0);
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
        var fr = fitRect(this.iw, this.ih, g.W, g.H, this.media.tagName === 'VIDEO' && !cs.objectFit ? 'contain' : cs.objectFit, cs.objectPosition);
        x.drawImage(this.src, fr.x, fr.y, fr.w, fr.h);
        var d = x.getImageData(0, 0, g.cols, g.rows).data;
        for (i = 0; i < n; i++) lum[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
        ok = true;
      } catch (e) { ok = false; /* tainted (cross-origin or file://): fall back to a noise map */ }
    }
    if (!ok) for (r = 0; r < g.rows; r++) for (c = 0; c < g.cols; c++)
      lum[r * g.cols + c] = 0.55 + 0.25 * Math.sin(c * 0.23 + r * 0.11) * Math.cos(r * 0.19 - c * 0.05) + 0.2 * Math.random();
    // contrast stretch between the 3rd and 97th percentile
    var hist = new Uint32Array(64), lo = 0, hi = 1, acc = 0;
    for (i = 0; i < n; i++) hist[Math.min(63, (lum[i] * 64) | 0)]++;
    for (i = 0; i < 64; i++) { acc += hist[i]; if (acc >= n * 0.03) { lo = i / 64; break; } }
    for (acc = 0, i = 63; i >= 0; i--) { acc += hist[i]; if (acc >= n * 0.03) { hi = (i + 1) / 64; break; } }
    var span = Math.max(0.08, hi - lo), base = this.base = new Uint8Array(n), thr = this.thr = new Float32Array(n);
    var sweep = this.sweep = new Float32Array(n), band = 0.14;
    for (i = 0; i < n; i++) {
      c = i % g.cols; r = (i / g.cols) | 0;
      var dense = Math.pow(1 - clamp((lum[i] - lo) / span, 0, 1), 1.1);
      base[i] = Math.round(dense * (NR - 1));
      thr[i] = band + (1 - band) * (0.35 * (c / g.cols * 0.6 + r / g.rows * 0.4) + 0.65 * Math.random());
      sweep[i] = c / g.cols * 0.85 + Math.random() * 0.15;
    }
  };
  ImageFX.prototype.prepare = function (paint) {
    if (!this.src) return;
    if (!this.layout(true)) return;
    this.cv.classList.remove('ra-idle');
    if (paint) this.paint(function (i, base) { return base[i]; });
  };
  ImageFX.prototype.paint = function (fn) {
    var g = this.grid, ctx = this.ctx, a = getAtlas(this.color, g.cw, g.ch, g.dpr), shown = this.shown, base = this.base;
    ctx.fillStyle = this.ground;
    for (var i = 0; i < g.n; i++) {
      var code = fn(i, base);
      if (code !== shown[i]) { drawCell(ctx, g, i, code, a, true); shown[i] = code; }
    }
  };
  ImageFX.prototype.repaint = function () {
    if (!this.alloc) return;
    this.shown.fill(-2);
    if (this.state === 'ascii') this.prepare(true);
  };
  ImageFX.prototype.free = function () {
    this.cv.width = this.cv.height = 0; this.alloc = false; this.ctx = null;
    this.cv.classList.add('ra-idle');
  };
  ImageFX.prototype.onNear = function (near) {
    this.near = near;
    if (near && this.state === 'ascii' && !this.alloc) this.prepare(true);
  };
  ImageFX.prototype.onResize = function () {
    if (this.state === 'ascii' && this.near && this.src) { this.grid = null; this.prepare(true); }
    else if (this.state === 'resolving' || this.state === 'hover') { this.grid = null; this.layout(true); }
    else this.grid = null;                     // done: measured again on the next hover
  };
  ImageFX.prototype.check = function () {
    if (this.state === 'resolving' && !this.seen) return this.finishRun();
    if (this.state === 'ascii' && !this.played && gate.open && this.src && ((this.entered && !this.manual) || this.pending)) this.start();
  };
  ImageFX.prototype.start = function () {
    if (!acquire(this, true)) return;
    if (!this.alloc || !this.base) this.prepare(true);
    if (!this.alloc) { release(this); return; }
    this.played = true; this.pending = false; this.state = 'resolving'; this.t0 = 0;
    this.el.classList.remove('ra-wait');
    run(this.tick);
  };
  ImageFX.prototype.resume = function () { if (this.state === 'ascii') this.start(); else release(this); };
  ImageFX.prototype.tick = function (now) {
    if (this.state !== 'resolving' && this.state !== 'hover') return false;
    if (!this.el.isConnected || !this.alloc) { this.finishRun(); return false; }
    if (!this.t0) this.t0 = now;
    var hov = this.state === 'hover', t = clamp((now - this.t0) * spd() / (hov ? 650 : this.dur), 0, 1);
    var p = easeInOut(t), bucket = (now / 70) | 0, thr = this.thr, sweep = this.sweep;
    if (hov) {
      var q = -0.12 + 1.3 * p;
      this.paint(function (i, base) {
        var d = q - sweep[i];
        return d > -0.08 && d < 0.04 ? noiseGlyph(i, bucket + (i & 7)) : d >= 0.04 && d < 0.12 ? base[i] : -1;
      });
    } else {
      this.paint(function (i, base) {
        var th = thr[i];
        return p >= th ? -1 : p >= th - 0.14 ? noiseGlyph(i, bucket + (i & 7)) : base[i];
      });
    }
    if (t >= 1) { this.finishRun(); return false; }
    return true;
  };
  ImageFX.prototype.finishRun = function () {
    this.state = 'done';
    this.el.classList.remove('ra-wait');
    this.free(); release(this);
    var w = this.waiters; this.waiters = [];
    w.forEach(function (d) { d.r(true); });
  };
  ImageFX.prototype.hover = function () {
    if (this.state !== 'done' || !canHover() || reduced() || !this.src) return;
    if (!acquire(this, false)) return;
    if (!this.layout(true)) { release(this); return; }
    this.cv.classList.remove('ra-idle');
    this.state = 'hover'; this.t0 = 0;
    run(this.tick);
  };
  ImageFX.prototype.play = function () {
    var d = deferred();
    if (this.state === 'hover') this.finishRun();
    this.waiters.push(d);
    if (this.state === 'resolving') return d.p;
    this.state = 'ascii'; this.played = false; this.base = null; this.pending = true;
    this.el.classList.add('ra-wait');
    if (this.src) { this.prepare(true); this.start(); }
    return d.p;
  };
  ImageFX.prototype.finish = function () {
    if (this.state === 'resolving' || this.state === 'hover') return this.finishRun();
    this.state = 'done'; this.played = true;
    this.el.classList.remove('ra-wait'); this.free(); release(this);
  };

  /* =====================================================================
   * TEXT: scramble in, keep a clean copy for screen readers
   * ===================================================================== */
  function readable(node) {
    var out = '';
    node.childNodes.forEach(function (n) {
      if (n.nodeType === 3) out += n.data;
      else if (n.nodeType === 1) {
        if (n.getAttribute('aria-hidden') === 'true' || /^(SCRIPT|STYLE|TEMPLATE)$/.test(n.tagName)) return;
        if (n.tagName === 'BR') out += ' ';
        else if (n.tagName === 'IMG') out += n.alt || '';
        else out += readable(n);
      }
    });
    return out;
  }
  // Noise glyphs of about the same advance width as the real one, so proportional type does not rewrap.
  var mctx = null, widths = new Map(), pools = new Map();
  function charW(font, ch) {
    var k = font + '\u0000' + ch, w = widths.get(k);
    if (w == null) { if (!mctx) mctx = doc.createElement('canvas').getContext('2d'); mctx.font = font; w = mctx.measureText(ch).width; widths.set(k, w); }
    return w;
  }
  function poolFor(font, ch, upper) {
    var key = font + '\u0001' + ch + (upper ? 'U' : ''), out = pools.get(key);
    if (out) return out;
    var src = upper || ch === ch.toUpperCase() ? UPPER_POOL : LOWER_POOL, w0 = charW(font, upper ? ch.toUpperCase() : ch);
    var tol = Math.max(6, w0 * 0.12), list = src.split('').filter(function (g) { return g !== ch; });
    out = list.filter(function (g) { return Math.abs(charW(font, g) - w0) <= tol; }).join('');
    if (out.length < 3) out = list.sort(function (a, b) { return Math.abs(charW(font, a) - w0) - Math.abs(charW(font, b) - w0); }).slice(0, 5).join('');
    pools.set(key, out);
    return out;
  }
  function TextFX(el) {
    var text = readable(el).replace(/\s+/g, ' ').trim();
    if (!text) return null;
    var self = this;
    this.el = el; this.kind = 'text'; this.state = 'idle'; this.played = false; this.waiters = [];
    this.manual = el.getAttribute('data-ascii-trigger') === 'manual';
    var vis = doc.createElement('span'), sr = doc.createElement('span');
    vis.className = 'ra-txt'; vis.setAttribute('aria-hidden', 'true');
    sr.className = 'ra-sr'; sr.textContent = text;
    while (el.firstChild) vis.appendChild(el.firstChild);
    el.appendChild(vis); el.appendChild(sr);
    this.nodes = [];
    var tw = doc.createTreeWalker(vis, 4), n, count = 0;
    while ((n = tw.nextNode())) {
      if (!n.data.trim()) continue;
      var sp = [];
      for (var j = 0; j < n.data.length; j++) { var s = /\s/.test(n.data[j]); sp.push(s); if (!s) count++; }
      this.nodes.push({ n: n, orig: n.data, sp: sp });
    }
    this.count = count;
    el.classList.add('ra-text', 'ra-wait');
    this.tick = this.tick.bind(this);
    el.addEventListener('pointerenter', function () { if (canHover()) self.scramble(true); });
  }
  TextFX.prototype.check = function () {
    if (this.entered && !this.played && !this.manual && gate.open) this.scramble(false);
  };
  TextFX.prototype.scramble = function (hov) {
    if (reduced() || this.state === 'run' || (hov && !this.played)) return;
    var n = this.count, rev = this.rev = new Float32Array(n), off = this.off = new Uint8Array(n), pool = this.pool = [];
    var cs = getComputedStyle(this.el), font = cs.fontStyle + ' ' + cs.fontWeight + ' 100px ' + cs.fontFamily, up = cs.textTransform === 'uppercase';
    for (var k = 0; k < n; k++) { rev[k] = 0.7 * k / Math.max(1, n - 1) + 0.3 * Math.random(); off[k] = (Math.random() * 9) | 0; }
    this.nodes.forEach(function (nd) { for (var j = 0; j < nd.orig.length; j++) if (!nd.sp[j]) pool.push(poolFor(font, nd.orig[j], up)); });
    this.minH = this.el.style.minHeight;
    if (cs.display !== 'inline') this.el.style.minHeight = this.el.offsetHeight + 'px';   // no vertical jump while glyphs change
    this.dur = hov ? clamp(260 + n * 14, 320, 620) : clamp(380 + n * 30, 520, 1100);
    this.played = true; this.state = 'run'; this.t0 = 0;
    run(this.tick);
  };
  TextFX.prototype.tick = function (now) {
    if (this.state !== 'run') return false;
    if (!this.t0) { this.t0 = now; this.el.classList.remove('ra-wait'); }
    var p = clamp((now - this.t0) * spd() / this.dur, 0, 1), bucket = (now / 55) | 0, k = 0, rev = this.rev, off = this.off, pool = this.pool;
    if (!this.el.isConnected) p = 1;
    for (var a = 0; a < this.nodes.length; a++) {
      var nd = this.nodes[a], o = nd.orig, out = '';
      for (var j = 0; j < o.length; j++) {
        if (nd.sp[j]) { out += o[j]; continue; }
        if (p >= rev[k]) out += o[j];
        else out += pool[k][hash(k, bucket + off[k]) % pool[k].length];
        k++;
      }
      if (nd.n.data !== out) nd.n.data = out;
    }
    if (p >= 1) { this.finish(); return false; }
    return true;
  };
  TextFX.prototype.finish = function () {
    this.nodes.forEach(function (nd) { if (nd.n.data !== nd.orig) nd.n.data = nd.orig; });
    this.el.classList.remove('ra-wait');
    if (this.minH != null) { this.el.style.minHeight = this.minH; this.minH = null; }
    this.state = 'idle'; this.played = true;
    var w = this.waiters; this.waiters = [];
    w.forEach(function (d) { d.r(true); });
  };
  TextFX.prototype.play = function () {
    var d = deferred(); this.waiters.push(d);
    if (this.state !== 'run') { this.played = false; this.scramble(false); }
    return d.p;
  };

  /* =====================================================================
   * FIELD: ambient glyphs that answer the pointer
   * ===================================================================== */
  var pointer = { x: -1e4, y: -1e4, down: 0 };
  win.addEventListener('pointermove', function (e) { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  win.addEventListener('pointerdown', function (e) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.down = nowMs(); }, { passive: true });
  doc.addEventListener('pointerleave', function () { pointer.x = pointer.y = -1e4; });

  function FieldFX(el, o) {
    o = o || {};
    this.el = el; this.kind = 'field'; this.o = o;
    this.cell = clamp(num(el, 'data-ascii-density', o.cell || 14), 6, 48);
    var accent = cssVar(el, '--ra-red', RED), ink = cssVar(el, '--ra-ink', INK);
    this.color = (o.color || el.getAttribute('data-ascii-color')) === 'red' ? accent : ink;
    this.accent = this.color === accent ? ink : accent;
    this.mode = (el.getAttribute('data-ascii-mode') || o.mode) === 'ripple' ? 'ripple' : 'repel';
    this.fps = o.fps || 30; this.last = 0; this.running = false;
    this.px = this.py = -1e4; this.pres = 0; this.ripples = []; this.lastSpawn = { x: -1e4, y: -1e4, t: 0 }; this.seenDown = 0;
    var cv = this.cv = doc.createElement('canvas');
    cv.className = 'ra-canvas'; cv.setAttribute('aria-hidden', 'true');
    el.classList.add('ra-field');
    if (getComputedStyle(el).position === 'static') el.classList.add('ra-rel');
    el.insertBefore(cv, el.firstChild);
    this.tick = this.tick.bind(this);
  }
  FieldFX.prototype.layout = function () {
    var W = this.el.clientWidth, H = this.el.clientHeight, dpr = dprNow(), g = this.grid;
    if (W < 2 || H < 2) return false;
    if (!g || g.W !== W || g.H !== H || g.dpr !== dpr) {
      g = this.grid = makeGrid(W, H, this.cell, dpr, 12000);
      this.cv.width = g.w; this.cv.height = g.h;
      this.ctx = this.cv.getContext('2d');
      this.shown = new Int16Array(g.n);          // a fresh canvas is all blank cells (code 0)
      this.sinC = new Float32Array(g.cols * 3); this.sinR = new Float32Array(g.rows * 3);
      if (this.o.onLayout) this.o.onLayout(g);
    }
    return true;
  };
  FieldFX.prototype.onResize = function () { if (this.running) this.layout(); };
  FieldFX.prototype.repaint = function () { if (this.shown) this.shown.fill(-2); };
  FieldFX.prototype.check = function () {
    var want = this.seen && (gate.open || this.o.force);
    if (want && !this.running) this.start(); else if (!want && this.running) this.stop();
  };
  FieldFX.prototype.start = function () {
    if (!this.o.force && !acquire(this, true)) return;
    if (!this.layout()) { release(this); return; }
    this.running = true; run(this.tick);
  };
  FieldFX.prototype.resume = function () { if (this.seen && !this.running) this.start(); else release(this); };
  FieldFX.prototype.stop = function () { this.running = false; release(this); };
  FieldFX.prototype.finish = function () { this.stop(); if (this.ctx) this.ctx.clearRect(0, 0, this.cv.width, this.cv.height); };
  FieldFX.prototype.play = function () { this.ripples.push({ x: this.grid ? this.grid.W / 2 : 0, y: this.grid ? this.grid.H / 2 : 0, t: nowMs() }); return Promise.resolve(true); };
  FieldFX.prototype.tick = function (now) {
    if (!this.running) return false;
    if (!this.el.isConnected) { this.stop(); return false; }
    if (now - this.last < 1000 / this.fps - 3) return true;
    this.last = now;
    var g = this.grid, i, c, r;
    if (!g) return true;
    var rect = this.el.getBoundingClientRect();
    var sx = g.W / (rect.width || 1), sy = g.H / (rect.height || 1);
    var tx = (pointer.x - rect.left) * sx, ty = (pointer.y - rect.top) * sy;
    var Rr = Math.max(90, Math.min(200, g.W * 0.12));
    var inside = tx > -Rr && ty > -Rr && tx < g.W + Rr && ty < g.H + Rr && pointer.x > -1e3;
    if (inside) {
      if (this.px < -1e3) { this.px = tx; this.py = ty; }
      this.px += (tx - this.px) * 0.3; this.py += (ty - this.py) * 0.3;
    }
    this.pres += ((inside ? 1 : 0) - this.pres) * 0.15;
    var rip = this.ripples;
    if (inside && this.mode === 'ripple') {
      var ls = this.lastSpawn, dd = Math.hypot(tx - ls.x, ty - ls.y);
      if (dd > 60 && now - ls.t > 90) { rip.push({ x: tx, y: ty, t: now }); this.lastSpawn = { x: tx, y: ty, t: now }; }
    }
    if (inside && pointer.down > this.seenDown) { this.seenDown = pointer.down; rip.push({ x: tx, y: ty, t: now, big: 1 }); }
    while (rip.length && now - rip[0].t > 1600) rip.shift();
    if (rip.length > 10) rip.splice(0, rip.length - 10);

    var t = now * 0.001 * spd(), C = this.sinC, Rw = this.sinR, cols = g.cols, rows = g.rows;
    for (c = 0; c < cols; c++) {
      C[c * 3] = Math.sin(c * 0.19 + t * 0.8);
      C[c * 3 + 1] = Math.sin(c * 0.07 + t * 0.35);
      C[c * 3 + 2] = Math.cos(c * 0.07 + t * 0.35);
    }
    for (r = 0; r < rows; r++) {
      Rw[r * 3] = Math.cos(r * 0.29 - t * 0.6);
      Rw[r * 3 + 1] = Math.cos(r * 0.13);
      Rw[r * 3 + 2] = Math.sin(r * 0.13);
    }
    var ctx = this.ctx, a = getAtlas(this.color, g.cw, g.ch, g.dpr), b = getAtlas(this.accent, g.cw, g.ch, g.dpr);
    var shown = this.shown, mask = this.mask, edge = this.edge, pres = this.pres, px = this.px, py = this.py;
    var amb = this.o.ambient != null ? this.o.ambient : 1, nrip = rip.length;
    for (r = 0; r < rows; r++) {
      var cy = (r + 0.5) * g.ch, rowCut = edge != null && cy > edge;
      var band = edge != null && !rowCut && cy > edge - g.ch * 4;
      for (c = 0; c < cols; c++) {
        i = r * cols + c;
        var code = 0, acc = false;
        if (!rowCut) {
          var v = 0.5 + 0.3 * C[c * 3] * Rw[r * 3] + 0.2 * (C[c * 3 + 1] * Rw[r * 3 + 1] + C[c * 3 + 2] * Rw[r * 3 + 2]);
          v = clamp((v - 0.5) * 2.1, 0, 1) * amb;
          var cx = (c + 0.5) * g.cw;
          if (pres > 0.02) {
            var dx = (cx - px) / Rr, dy = (cy - py) / Rr, d2 = dx * dx + dy * dy;
            if (d2 < 1.44) {
              var d = Math.sqrt(d2), ring = Math.exp(-((d - 0.8) * (d - 0.8)) / 0.012) * pres;
              if (this.mode === 'repel') v = v * (1 - pres * (1 - clamp((d - 0.25) / 0.6, 0, 1))) + ring * 0.9;
              else v += ring * 0.25;
              if (ring > 0.55) acc = true;
            }
          }
          for (var k = 0; k < nrip; k++) {
            var rp = rip[k], age = now - rp.t, rad = age * (rp.big ? 0.6 : 0.42);
            var dist = Math.hypot(cx - rp.x, cy - rp.y) - rad, amp = Math.exp(-age / (rp.big ? 700 : 520));
            if (dist > -28 && dist < 28) { var w = Math.exp(-(dist * dist) / 160) * amp; v += w * 0.9; if (w > 0.6) acc = true; }
          }
          if (mask) { var mk = mask[i]; if (mk > 0.04) { v = Math.max(v * 0.3, 0.28 + 0.72 * mk); acc = false; } }
          if (band) { v = Math.max(v, 0.75 + Math.random() * 0.25); acc = Math.random() < 0.5; }
          if (v > 0.05) code = Math.min(NR - 1, 1 + ((v * (NR - 1)) | 0)) + (acc ? 1024 : 0);
        }
        if (code !== shown[i]) {
          shown[i] = code;
          drawCell(ctx, g, i, code & 1023, code & 1024 ? b : a, false);
        }
      }
    }
    return true;
  };

  /* =====================================================================
   * COUNTER: slot-machine digits (transform only)
   * ===================================================================== */
  function padNum(v, pad) { var s = String(Math.max(0, Math.round(v))); while (s.length < pad) s = '0' + s; return s; }
  function counterVals(el) {
    var txt = (el.textContent || '').replace(/\D/g, '');
    var to = num(el, 'data-to', txt ? parseInt(txt, 10) : 0), from = num(el, 'data-from', 0);
    var pad = num(el, 'data-pad', Math.max(String(Math.round(from)).length, String(Math.round(to)).length));
    return { from: from, to: to, pad: pad };
  }
  function staticCounter(el) {
    var v = counterVals(el);
    if (/^\s*\d*\s*$/.test(el.textContent)) el.textContent = padNum(v.to, v.pad);
  }
  function CounterFX(el) {
    var self = this, v = counterVals(el);
    this.el = el; this.kind = 'counter'; this.from = v.from; this.to = v.to; this.pad = v.pad;
    this.manual = el.getAttribute('data-ascii-trigger') === 'manual';
    this.played = false; this.waiters = [];
    el.classList.add('ra-counter');
    el.textContent = '';
    this.vis = doc.createElement('span'); this.vis.setAttribute('aria-hidden', 'true'); this.vis.className = 'ra-digits';
    this.sr = doc.createElement('span'); this.sr.className = 'ra-sr'; this.sr.textContent = padNum(this.to, this.pad);
    el.appendChild(this.vis); el.appendChild(this.sr);
    this.cols = [];
    this.build(padNum(this.from, this.pad), padNum(this.to, this.pad));
    this.timer = 0;
    this.onEnd = function () { self.done(); };
  }
  CounterFX.prototype.build = function (shownStr, finalStr) {
    var len = Math.max(shownStr.length, finalStr.length);
    while (shownStr.length < len) shownStr = '0' + shownStr;
    while (finalStr.length < len) finalStr = '0' + finalStr;
    if (this.cols.length !== len) {
      this.vis.textContent = ''; this.cols = [];
      for (var i = 0; i < len; i++) {
        var col = doc.createElement('span'), ph = doc.createElement('span'), strip = doc.createElement('span');
        col.className = 'ra-col'; ph.className = 'ra-ph'; strip.className = 'ra-strip';
        col.appendChild(ph); col.appendChild(strip); this.vis.appendChild(col);
        this.cols.push({ col: col, ph: ph, strip: strip, seq: '' });
      }
    }
    for (var j = 0; j < len; j++) {
      var c = this.cols[j];
      c.ph.textContent = finalStr[j];
      this.setStrip(c, shownStr[j], 0, 0);
    }
  };
  CounterFX.prototype.setStrip = function (c, seq, target, ms, delay) {
    if (c.seq !== seq) {
      c.strip.textContent = '';
      for (var k = 0; k < seq.length; k++) { var s = doc.createElement('span'); s.textContent = seq[k]; c.strip.appendChild(s); }
      c.seq = seq;
    }
    c.strip.style.transition = 'none';
    c.strip.style.transform = 'translateY(0)';
    if (ms) {
      void c.strip.offsetHeight;   // commit the start position before the transition
      c.strip.style.transition = 'transform ' + ms + 'ms cubic-bezier(.22,1,.36,1) ' + (delay || 0) + 'ms';
    }
    c.strip.style.transform = 'translateY(' + (-100 * target / seq.length) + '%)';
  };
  CounterFX.prototype.check = function () { if (this.entered && !this.played && !this.manual && gate.open) this.roll(); };
  CounterFX.prototype.roll = function () {
    this.played = true;
    var a = padNum(this.from, this.pad), b = padNum(this.to, this.pad), len = Math.max(a.length, b.length), longest = 0;
    while (a.length < len) a = '0' + a;
    while (b.length < len) b = '0' + b;
    this.build(a, b);
    for (var i = 0; i < len; i++) {
      var spins = 6 + i * 3, seq = a[i], prev = a[i];
      for (var s = 0; s < spins; s++) { var d; do { d = String((Math.random() * 10) | 0); } while (d === prev); seq += d; prev = d; }
      if (prev === b[i]) seq = seq.slice(0, -1) + String((+b[i] + 5) % 10);
      seq += b[i];
      var ms = Math.round((900 + i * 200) / spd()), delay = Math.round(i * 40 / spd());
      this.setStrip(this.cols[i], seq, seq.length - 1, ms, delay);
      longest = Math.max(longest, ms + delay);
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(this.onEnd, longest + 30);
  };
  // Odometer mode, used by the preloader: show a value, each digit rolls to its place.
  CounterFX.prototype.set = function (v) {
    var s = padNum(v, this.pad);
    if (this.cols.length !== s.length) this.build(s, s);
    for (var i = 0; i < s.length; i++) {
      var c = this.cols[i]; c.ph.textContent = s[i];
      if (c.seq !== '0123456789') this.setStrip(c, '0123456789', +s[i], 0);
      c.strip.style.transition = 'transform 160ms cubic-bezier(.22,1,.36,1)';
      c.strip.style.transform = 'translateY(' + (-10 * +s[i]) + '%)';
    }
    this.sr.textContent = s;
  };
  CounterFX.prototype.done = function () { var w = this.waiters; this.waiters = []; w.forEach(function (d) { d.r(true); }); };
  CounterFX.prototype.play = function () { var d = deferred(); this.waiters.push(d); this.roll(); return d.p; };
  CounterFX.prototype.finish = function () {
    clearTimeout(this.timer); this.played = true;
    var b = padNum(this.to, this.pad);
    this.build(b, b); this.done();
  };

  /* =====================================================================
   * setup, init, play
   * ===================================================================== */
  function setup(el) {
    if (el.__ra) return el.__ra;
    var kind = (el.getAttribute('data-ascii') || '').trim().toLowerCase(), inst = null;
    if (reduced()) { if (kind === 'counter') staticCounter(el); el.__ra = STATIC; return STATIC; }
    try {
      if (kind === 'image') inst = new ImageFX(el);
      else if (kind === 'text') inst = new TextFX(el);
      else if (kind === 'field') inst = new FieldFX(el);
      else if (kind === 'counter') inst = new CounterFX(el);
    } catch (e) { report(e); inst = null; }
    if (!inst || !inst.el) { el.__ra = STATIC; return STATIC; }
    el.__ra = inst;
    watch(inst);
    return inst;
  }
  function init(scope) {
    scope = scope || doc;
    var list = [];
    if (scope.nodeType === 1 && scope.hasAttribute('data-ascii')) list.push(scope);
    if (scope.querySelectorAll) list.push.apply(list, scope.querySelectorAll('[data-ascii]'));
    list.forEach(setup);
    return list.length;
  }
  function play(el) {
    if (!el || el.nodeType !== 1) return Promise.resolve(false);
    var inst = setup(el);
    if (inst === STATIC) { if (el.getAttribute('data-ascii') === 'counter') staticCounter(el); return Promise.resolve(false); }
    return inst.play();
  }

  /* =====================================================================
   * PRELOADER: 00 → 100 in glyphs, then a wipe. First visit only, ≤ ~2.5 s.
   * ===================================================================== */
  function preloader(el, opts) {
    opts = opts || {};
    var onDone = typeof opts.onDone === 'function' ? opts.onDone : function () {};
    var finished = false, field = null, counter = null, failsafe = 0, t0 = nowMs();
    var HARD = 2500, WIPE = 520, MIN = 1100;
    var countEnd = Math.max(t0, HARD - WIPE - 80);           // performance.now() counts from navigation start
    function finish(skipped) {
      if (finished) return;
      finished = true; clearTimeout(failsafe);
      if (field) field.stop();
      if (el) { el.hidden = true; el.classList.remove('ra-on'); el.style.clipPath = ''; el.removeAttribute('aria-busy'); }
      root.classList.remove('ra-preloading'); root.classList.add('ra-loaded');
      storage(false);
      openGate();
      try { onDone({ skipped: !!skipped }); } catch (e) { report(e); }
    }
    var skip = !el || reduced() || (storage(true) && !opts.force) || (countEnd - t0 < 600 && !opts.force);
    if (skip) { gate.open = true; Promise.resolve().then(function () { finish(true); }); return { skipped: true }; }
    if (opts.force) countEnd = t0 + 1850;

    gate.open = false;
    el.hidden = false;
    root.classList.remove('ra-seen');
    el.classList.add('ra-preloader', 'ra-on');
    el.setAttribute('aria-busy', 'true');
    if (!el.getAttribute('role')) { el.setAttribute('role', 'progressbar'); el.setAttribute('aria-label', 'Loading'); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100'); }
    root.classList.add('ra-preloading');
    if (!el.children.length) {
      el.innerHTML = '<div class="ra-pre-top"><span>ROB<span class="ra-pre-at">@</span></span><span>LOADING</span></div>' +
        '<div class="ra-pre-bottom"><span>CONTENT · EDITS · CAMPAIGNS</span><span><span data-ascii="counter" data-from="0" data-to="100" data-pad="3" data-ascii-trigger="manual">000</span>/100</span></div>';
    }
    var cel = el.querySelector('[data-ascii="counter"]');
    if (cel) { cel.setAttribute('data-ascii-trigger', 'manual'); counter = setup(cel); if (counter === STATIC) counter = null; }

    Array.prototype.forEach.call(el.querySelectorAll('.ra-canvas'), function (c) { if (c.parentNode === el) el.removeChild(c); });
    var mc = null, maskText = '', g = null;
    field = new FieldFX(el, { force: true, fps: 60, cell: (win.innerWidth || 1024) < 640 ? 10 : 14, ambient: 0.45, onLayout: function (ng) { g = ng; maskText = ''; } });
    var fam = getComputedStyle(el).fontFamily || 'sans-serif';
    function drawNumber(txt) {
      if (!g || txt === maskText) return;
      maskText = txt;
      if (!mc) mc = doc.createElement('canvas');
      mc.width = g.cols; mc.height = g.rows;
      var x = mc.getContext('2d', { willReadFrequently: true }), W = g.W, H = g.H, pad = Math.max(16, W * 0.03);
      x.clearRect(0, 0, g.cols, g.rows);
      x.setTransform(1 / g.cw, 0, 0, 1 / g.ch, 0, 0);
      var fs = H * 0.62;
      x.font = '500 ' + fs + 'px ' + fam;
      var w100 = x.measureText('100').width;
      if (w100 > W - pad * 2) { fs *= (W - pad * 2) / w100; x.font = '500 ' + fs + 'px ' + fam; }
      x.fillStyle = '#000'; x.textBaseline = 'alphabetic';
      x.fillText(txt, pad - fs * 0.04, H - pad - (W < 640 ? H * 0.18 : H * 0.08));
      var d = x.getImageData(0, 0, g.cols, g.rows).data, m = field.mask || new Float32Array(g.n);
      if (m.length !== g.n) m = new Float32Array(g.n);
      for (var i = 0; i < g.n; i++) m[i] = d[i * 4 + 3] / 255;
      field.mask = m;
    }
    field.seen = true;
    field.start();
    if (!field.running) { finish(true); return { skipped: true }; }

    var loaded = doc.readyState === 'complete', loadAt = loaded ? t0 : 0, shown = 0, phase = 'count', holdAt = 0, wipeAt = 0, lastV = -1;
    if (!loaded) win.addEventListener('load', function () { loaded = true; loadAt = nowMs(); }, { once: true });
    var imgs = Array.prototype.slice.call(doc.images || []);
    failsafe = setTimeout(function () { finish(false); }, Math.max(900, countEnd + WIPE + 500 - t0));

    var onResize = function () { if (!finished) field.layout(); else win.removeEventListener('resize', onResize); };
    win.addEventListener('resize', onResize, { passive: true });
    run(function () {
      if (finished) return false;
      var tn = nowMs();
      if (lastV >= 0) drawNumber(padNum(lastV, 2));   // no-op unless the grid changed
      if (phase === 'count') {
        var lin = clamp((tn - t0) / (countEnd - t0), 0, 1);
        var real = imgs.length ? imgs.filter(function (im) { return im.complete; }).length / imgs.length : 1;
        real = loaded ? 1 : real * 0.92;
        var paced = Math.min(real, clamp((tn - t0) / MIN, 0, 1));
        var target = Math.max(lin, paced);
        shown = Math.max(shown, shown + (target - shown) * 0.22);
        if (target >= 1 && shown > 0.995) shown = 1;
        var v = Math.floor(shown * 100);
        if (v !== lastV) {
          lastV = v;
          drawNumber(padNum(v, 2));
          if (counter) counter.set(v);
          if (v % 10 === 0) el.setAttribute('aria-valuenow', v);
        }
        if (shown >= 1) { phase = 'hold'; holdAt = tn; }
      } else if (phase === 'hold') {
        if (tn - holdAt > 140) { phase = 'wipe'; wipeAt = tn; }
      } else {
        var p = clamp((tn - wipeAt) / WIPE, 0, 1), e = easeInOut(p);
        if (g) field.edge = g.H * (1 - e);
        el.style.clipPath = 'inset(0 0 ' + (e * 100).toFixed(2) + '% 0)';
        if (p >= 1) { finish(false); return false; }
      }
      return true;
    });
    return { skipped: false };
  }

  /* ---------- boot ---------- */
  function finishAll() {
    registry.forEach(function (i) { if (i.finish) i.finish(); });
    if (doc.querySelector('.ra-preloader.ra-on')) openGate();
  }
  if (mqReduce && mqReduce.addEventListener) mqReduce.addEventListener('change', function () { if (reduced()) finishAll(); });
  if (!reduced()) root.classList.add('ra-js');
  if (storage(true)) root.classList.add('ra-seen');

  win.RobaASCII = {
    version: '1.0.0',
    init: init,
    play: play,
    preloader: preloader,
    config: cfg,
    stats: function (reset) {
      var s = { tasks: tasks.size, canvases: slots.size, queued: queue.length, instances: registry.size,
        frames: cost.frames, scriptMsAvg: cost.frames ? +(cost.ms / cost.frames).toFixed(2) : 0, scriptMsMax: +cost.max.toFixed(2) };
      if (reset) cost = { frames: 0, ms: 0, max: 0 };
      return s;
    }
  };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { init(doc); });
  else init(doc);
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);

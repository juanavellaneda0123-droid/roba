/* Rob@ site behaviour, shared by every page. Vanilla, no dependencies. Every block checks that its
   elements exist, so one file serves index, work and contact. The ASCII effects come only from
   assets/js/ascii.js through data-ascii attributes; this file calls RobaASCII.preloader on the first
   visit and RobaASCII.init on the project overlay, and does nothing else with it. */
(function () {
  'use strict';
  var d = document, w = window, html = d.documentElement;
  var R = w.ROBA || {};
  var reduce = w.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = w.matchMedia('(hover: hover) and (pointer: fine)');
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  html.classList.remove('no-js');

  /* ---------- preloader: the ASCII module's, first visit of the session only ---------- */
  var pre = $('[data-ascii-preloader]');
  function afterPreload() { html.classList.add('is-loaded'); }
  if (pre && w.RobaASCII && w.RobaASCII.preloader) {
    try { w.RobaASCII.preloader(pre, { onDone: afterPreload }); } catch (e) { afterPreload(); }
  } else afterPreload();

  /* ---------- clock in the visitor's own time ---------- */
  var clocks = $$('[data-clock]');
  function tick() {
    var now = new Date(), o = { hour: '2-digit', minute: '2-digit', hour12: false };
    if (R.PLACE && R.PLACE.timeZone) o.timeZone = R.PLACE.timeZone;
    var t = now.toLocaleTimeString('en-GB', o);
    clocks.forEach(function (c) { c.textContent = t; c.setAttribute('datetime', t); });
  }
  if (clocks.length) { tick(); setInterval(tick, 10000); }
  $$('[data-year=""]').forEach(function (n) { n.textContent = new Date().getFullYear(); });

  /* ---------- fixed bar: transparent at the top, dark ground once the page moves ---------- */
  var bar = $('.bar'), hero = $('.hero'), hdr = $('.hdr');
  function barState() {
    if (!bar) return;
    var y = w.scrollY, edge = hero ? hero.offsetHeight - bar.offsetHeight : 40;
    bar.classList.toggle('is-solid', y > Math.max(40, edge));
    bar.classList.toggle('on-dark', !!hero && y <= edge);
  }

  /* ---------- custom cursor: a pair of eyes that follows the pointer, looks where it moves, blinks ---------- */
  var cur = null;
  if (fine.matches && !reduce.matches) {
    html.classList.add('has-cur');
    cur = d.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<svg class="cur__svg" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<g class="cur__eyes">' +
        '<ellipse cx="13.5" cy="24" rx="10" ry="14.5" fill="#fff" stroke="#141414" stroke-width="2.5"/>' +
        '<ellipse cx="34.5" cy="24" rx="10" ry="14.5" fill="#fff" stroke="#141414" stroke-width="2.5"/>' +
      '</g>' +
      '<g class="pupils">' +
        '<circle cx="13.5" cy="24" r="4.2" fill="#141414"/>' +
        '<circle cx="34.5" cy="24" r="4.2" fill="#141414"/>' +
      '</g>' +
      '</svg>';
    d.body.appendChild(cur);
    var pupils = cur.querySelector('.pupils');
    var cx = -100, cy = -100, tx = -100, ty = -100, lx = -100, ly = -100, raf = 0, blinkT = 0, lookT = 0, idleT = 0;
    var move = function () {
      cx += (tx - cx) * .35; cy += (ty - cy) * .35;
      cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
      raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > .3) ? requestAnimationFrame(move) : 0;
    };
    var look = function (dx, dy) {
      var x = clamp(dx * .28, -4, 4), y = clamp(dy * .28, -4, 4);
      pupils.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    };
    var blink = function () {
      cur.classList.remove('is-blink'); void cur.offsetWidth; cur.classList.add('is-blink');
    };
    var blinkLoop = function () {
      clearTimeout(blinkT);
      blinkT = setTimeout(function () {
        blink();
        if (Math.random() < .1) setTimeout(blink, 190);
        blinkLoop();
      }, 1000 + Math.random() * 3000);
    };
    blinkLoop();
    d.addEventListener('animationend', function (e) { if (e.animationName === 'cur-blink') cur.classList.remove('is-blink'); });
    d.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (lx > -50) look(tx - lx, ty - ly);
      lx = tx; ly = ty;
      cur.classList.add('is-on');
      if (!raf) raf = requestAnimationFrame(move);
      clearTimeout(idleT);
      idleT = setTimeout(function () { pupils.style.transform = 'translate(0px,0px)'; }, 130);
      var t = e.target.closest ? e.target.closest('[data-cursor]') : null;
      cur.classList.toggle('is-big', !!t);
    }, { passive: true });
    d.addEventListener('pointerdown', function (e) { if (e.button === 0 && (!e.pointerType || e.pointerType === 'mouse')) blink(); });
    d.addEventListener('pointerleave', function () { cur.classList.remove('is-on'); });
  }

  /* ---------- page transition: a full-screen red wipe between pages ---------- */
  var wipe = $('.wipe');
  if (wipe) {
    if (html.classList.contains('wipe-in')) {
      wipe.classList.add('is-hold');
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        html.classList.remove('wipe-in'); wipe.classList.remove('is-hold'); wipe.classList.add('is-out');
        setTimeout(function () { wipe.classList.remove('is-out'); }, 800);
      }); });
    }
    try { sessionStorage.removeItem('roba:wipe'); } catch (e) {}
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self') return;
      if (a.hasAttribute('download') || reduce.matches) return;
      var u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !/\.html$|\/$/.test(u.pathname)) return;
      if (u.pathname === location.pathname) return; // same page (hash links stay in-page)
      e.preventDefault();
      var name = $('.wipe__name', wipe); if (name) name.textContent = a.getAttribute('data-wipe') || ({ work: 'Trabajo', contact: 'Contacto', index: 'Rob@' }[u.pathname.split('/').pop().replace('.html', '') || 'index'] || 'Rob@');
      wipe.classList.remove('is-out'); wipe.classList.add('is-in');
      try { sessionStorage.setItem('roba:wipe', '1'); } catch (e2) {}
      setTimeout(function () { location.href = u.href; }, 560);
    });
    w.addEventListener('pageshow', function (e) { if (e.persisted) { wipe.classList.remove('is-in', 'is-hold'); html.classList.remove('wipe-in'); } });
  }

  /* ---------- dialogs: focus trap, Esc, focus returned ---------- */
  function trap(box, onClose) {
    var last = d.activeElement;
    function keys(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = $$('a[href], button:not([disabled]), input, textarea, video[controls], [tabindex]:not([tabindex="-1"])', box).filter(function (n) { return n.offsetParent !== null || n === d.activeElement; });
      if (!f.length) return;
      var first = f[0], end = f[f.length - 1];
      if (e.shiftKey && d.activeElement === first) { e.preventDefault(); end.focus(); }
      else if (!e.shiftKey && d.activeElement === end) { e.preventDefault(); first.focus(); }
    }
    function close() {
      box.removeEventListener('keydown', keys);
      html.classList.remove('is-locked'); box.hidden = true;
      if (onClose) onClose();
      if (last && last.focus) last.focus();
    }
    box.addEventListener('keydown', keys);
    html.classList.add('is-locked'); box.hidden = false;
    var start = $('[data-autofocus]', box) || $('button, a[href]', box);
    if (start) start.focus();
    return close;
  }

  /* ---------- reel overlay: the poster and "reel coming soon" until the film exists ---------- */
  var reelbox = $('#reelbox');
  if (reelbox) {
    var closeReel = null;
    $$('[data-reel]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var media = $('.reelbox__media', reelbox), v = $('video', media);
        closeReel = trap(reelbox, function () { if (v) v.pause(); });
        if (v && v.dataset.ok === '1') { v.play().catch(function () {}); }
      });
    });
    $$('[data-close]', reelbox).forEach(function (b) { b.addEventListener('click', function () { if (closeReel) closeReel(); }); });
    reelbox.addEventListener('click', function (e) { if (e.target === reelbox && closeReel) closeReel(); });
  }

  /* ---------- index hero: the reel video, else a slow crossfade over the three stills ---------- */
  var slides = hero ? $$('.hero__slides img', hero) : [], si = 0, stimer = 0;
  function show(i) {
    if (!slides.length) return;
    si = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle('is-on', k === si); });
  }
  function cycle() { clearInterval(stimer); if (!reduce.matches && slides.length > 1) stimer = setInterval(function () { show(si + 1); }, 6500); }
  if (hero) {
    var vid = $('.hero__video', hero);
    var src = vid && vid.getAttribute('data-src');
    if (vid && src && !reduce.matches && R.REEL_READY) {
      vid.src = src;
      vid.addEventListener('loadeddata', function () { hero.classList.add('has-video'); clearInterval(stimer); }, { once: true });
      vid.addEventListener('error', function () { vid.remove(); }, { once: true });
      vid.play && vid.play().catch(function () {});
    } else if (vid) vid.remove();
    show(0); cycle();
    var redo = $('[data-redo]', hero), h1 = $('h1', hero), hi = 0;
    if (redo) redo.addEventListener('click', function () {
      hi++;
      hero.classList.remove('has-video');
      var v = $('.hero__video', hero); if (v) v.pause();
      show(hi); cycle();
      var H = R.HEADLINES || [];
      if (H.length && h1) {
        var l = H[hi % H.length];
        $('.l1', h1).textContent = l[0];
        $('.l2 .t', h1).textContent = l[1];
      }
      redo.classList.remove('spin'); void redo.offsetWidth; redo.classList.add('spin');
      var n = $('[data-redo-n]', redo); if (n) n.textContent = 'Versión ' + String(hi + 1).padStart(2, '0');
    });
  }

  /* ---------- statement: the words light up in reading order as it scrolls through ---------- */
  var st = $('[data-reveal-words]');
  var words = [];
  if (st) {
    (function split(node) {
      $$(':scope > *', node).length; // keep elements (pills) in place
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = d.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(d.createTextNode(t)); return; }
            var s = d.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1 && !c.classList.contains('pill')) split(c);
      });
    })(st);
    words = $$('.w, .pill', st);
  }
  function reveal() {
    if (!words.length) return;
    if (reduce.matches) { words.forEach(function (n) { n.classList.add('lit'); }); return; }
    var r = st.getBoundingClientRect(), vh = w.innerHeight;
    var p = clamp((vh * .85 - r.top) / (r.height + vh * .35), 0, 1);
    var n = Math.round(p * words.length);
    words.forEach(function (el, i) { el.classList.toggle('lit', i < n); });
  }

  /* ---------- collages: each piece drifts a little with scroll, by its own depth ---------- */
  function parallax() {
    if (reduce.matches) return;
    var vh = w.innerHeight;
    $$('[data-collage]').forEach(function (c) {
      var r = c.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var off = (r.top + r.height / 2 - vh / 2) / vh; // -1 .. 1 around the centre of the screen
      $$('[data-depth]', c).forEach(function (p) {
        var k = parseFloat(p.getAttribute('data-depth')) || 0;
        p.style.translate = '0 ' + (off * k * 90).toFixed(1) + 'px';
      });
    });
  }

  /* ---------- the side index of dots: shows while the featured work is on screen ---------- */
  var idx = $('.dots-idx'), feat = $('#work');
  function dots() {
    if (!idx || !feat) return;
    var r = feat.getBoundingClientRect(), vh = w.innerHeight;
    idx.classList.toggle('is-on', r.top < vh * .5 && r.bottom > vh * .5);
    var on = null;
    $$('.proj').forEach(function (p) { var b = p.getBoundingClientRect(); if (b.top < vh * .55) on = p.id; });
    $$('a', idx).forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + on ? 'true' : 'false'); });
  }

  /* ---------- marquees speed up with scroll speed ---------- */
  var lastY = w.scrollY, vel = 0, mqs = $$('.mq__track');
  function speed() {
    var y = w.scrollY; vel = vel * .85 + Math.abs(y - lastY) * .15; lastY = y;
    var rate = 1 + clamp(vel / 18, 0, 3);
    mqs.forEach(function (t) { (t.getAnimations ? t.getAnimations() : []).forEach(function (a) { a.playbackRate = rate; }); });
  }

  /* ---------- revisions: a playhead runs across the timeline as the section scrolls ---------- */
  var rev = $('.rev'), tc = $('.timeline__tc');
  function playhead() {
    if (!rev) return;
    var r = rev.getBoundingClientRect(), vh = w.innerHeight;
    var p = clamp((vh - r.top) / (r.height + vh * .2), 0, 1);
    rev.style.setProperty('--p', p.toFixed(4));
    if (tc) { var s = Math.round(p * 1800), f = Math.round(p * 2400) % 24; tc.textContent = '00:' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') + ':' + String(f).padStart(2, '0'); }
  }

  /* ---------- one scroll loop for everything that follows the page ---------- */
  var ticking = false;
  function frame() { ticking = false; barState(); reveal(); parallax(); dots(); speed(); playhead(); }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  w.addEventListener('scroll', onScroll, { passive: true });
  w.addEventListener('resize', onScroll);
  frame();
  setInterval(function () { if (vel > .2) onScroll(); }, 120); // let the marquee settle back after a fling

  /* ---------- LET'S TALK leans a little towards the pointer ---------- */
  var talk = $('.talk');
  if (talk && fine.matches && !reduce.matches) {
    var big = $('.talk__big', talk);
    talk.addEventListener('pointermove', function (e) {
      var r = talk.getBoundingClientRect();
      big.style.transform = 'translate(' + ((e.clientX - r.left) / r.width - .5) * 30 + 'px,' + ((e.clientY - r.top) / r.height - .5) * 20 + 'px)';
    });
    talk.addEventListener('pointerleave', function () { big.style.transform = ''; });
  }

  /* ---------- services marquee: each line shows its own picture under the pointer ---------- */
  // (pure CSS: .mq:hover .mq__bg). Lines are focusable so keyboard users get the same picture.

  /* ---------- copy the email address ---------- */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy'), out = $(b.getAttribute('data-copy-out') || '.copied');
      function done(ok) { if (out) { out.textContent = ok ? 'Copiado ✓' : 'Pulsa Ctrl+C'; clearTimeout(b._t); b._t = setTimeout(function () { out.textContent = ''; }, 2400); } }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      else {
        var t = d.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'absolute'; t.style.left = '-9999px';
        d.body.appendChild(t); t.select(); var ok = false; try { ok = d.execCommand('copy'); } catch (e) {} t.remove(); done(ok);
      }
    });
  });

  /* ======================================================================== portfolio cards (Büro-style) */
  function swapHTML(p) {
    var E = R.esc;
    function words(txt, start) {
      return String(txt).trim().split(/\s+/).map(function (w, k) {
        return '<span style="--i:' + (start + k) + '">' + E(w) + '</span>';
      }).join(' ');
    }
    var tag = p.tagline || p.service || p.tag || '';
    return '<span class="bcard__swap">' +
      '<span class="bcard__name">' + words(p.title, 0) + '</span>' +
      '<span class="bcard__tag" aria-hidden="true">' + words('↳ ' + tag, 0) + '</span>' +
      '</span>';
  }
  function bcardHTML(p, i, size, ratio, hrefBase, eager) {
    var E = R.esc;
    var sub = p.service || (p.deliverables && p.deliverables[0]) || '';
    return '<a class="bcard" data-size="' + size + '" data-year="' + p.year + '" data-tag="' + E(p.tag) + '" href="' + hrefBase + '#' + p.slug + '"' +
      ' style="--card-ratio:' + ratio + '" data-cursor="Ver">' +
      '<div class="bcard__media"><img src="' + R.imgSrc(p, 'cover') + '" alt="' + E(p.alt.cover) + '" width="2400" height="1350"' +
        ' loading="' + (eager ? 'eager' : 'lazy') + '" decoding="async"></div>' +
      '<div class="bcard__meta">' +
        '<span class="bcard__title">' + swapHTML(p) + '</span>' +
        '<span class="bcard__subtitle">' + E(sub) + '</span>' +
        '<span class="bcard__industry">' + E(p.tag) + '</span>' +
      '</div></a>';
  }
  var RATIOS = ['41 / 26', '1', '41 / 26', '1'];

  /* ======================================================================== work page */
  var projGrid = $('#work-projects'), featGrid = $('#work-featured');
  var ov = $('#project'), closeOv = null;
  function projects() { return R.PROJECTS || []; }
  function find(slug) { var P = projects(); for (var i = 0; i < P.length; i++) if (P[i].slug === slug) return i; return -1; }
  if (projGrid) {
    var state = { tag: 'all', year: 'all' };
    function cards() { return $$('.bcard', projGrid); }
    function apply() {
      var shown = 0;
      cards().forEach(function (c) {
        var ok = (state.tag === 'all' || c.getAttribute('data-tag') === state.tag) && (state.year === 'all' || String(c.getAttribute('data-year')) === state.year);
        c.hidden = !ok; if (ok) shown++;
      });
      var empty = $('.work-empty'); if (empty) empty.hidden = shown > 0;
      var c = $('[data-count]', $('.plist') || d); if (c) c.textContent = String(shown).padStart(2, '0');
    }
    var selTag = $('#filter-tag'), selYear = $('#filter-year');
    function fillSelects(P) {
      if (selTag) {
        var tags = []; P.forEach(function (p) { if (p.tag && tags.indexOf(p.tag) < 0) tags.push(p.tag); });
        selTag.innerHTML = '<option value="all">Todas las categorías (' + P.length + ')</option>' + tags.map(function (t) {
          return '<option value="' + R.esc(t) + '">' + R.esc(t) + ' (' + P.filter(function (p) { return p.tag === t; }).length + ')</option>';
        }).join('');
        selTag.value = state.tag;
      }
      if (selYear) {
        var years = []; P.forEach(function (p) { var y = String(p.year); if (years.indexOf(y) < 0) years.push(y); });
        years.sort(function (a, b) { return b - a; });
        selYear.innerHTML = '<option value="all">Todos los años</option>' + years.map(function (y) {
          return '<option value="' + y + '">' + y + ' (' + P.filter(function (p) { return String(p.year) === y; }).length + ')</option>';
        }).join('');
        selYear.value = state.year;
      }
    }
    if (selTag) selTag.addEventListener('change', function () { state.tag = selTag.value; apply(); });
    if (selYear) selYear.addEventListener('change', function () { state.year = selYear.value; apply(); });
    $$('[data-filter-reset]').forEach(function (b) {
      b.addEventListener('click', function () { state.tag = 'all'; state.year = 'all'; if (selTag) selTag.value = 'all'; if (selYear) selYear.value = 'all'; apply(); });
    });

    function renderWork(P) {
      if (!P.length) return;
      if (featGrid) {
        var hero = P.filter(function (p) { return p.featured !== false; }).slice(0, 2);
        featGrid.innerHTML = hero.map(function (p, i) { return bcardHTML(p, i, 'medium', i === 0 ? '41 / 26' : '1', '', true); }).join('');
      }
      projGrid.innerHTML = P.map(function (p, i) { return bcardHTML(p, i, 'medium', RATIOS[i % RATIOS.length], '', i < 2); }).join('');
      state.tag = 'all'; state.year = 'all';
      fillSelects(P);
      apply();
      var ftLink = $('.ftr__cols a[href="work.html"]'); if (ftLink) ftLink.textContent = 'Trabajo (' + P.length + ')';
      var sup = $('.work-h sup'); if (sup) sup.setAttribute('aria-label', 'Mostrando ' + P.length + ' casos');
    }

    /* project overlay at work.html#<slug> */
    function render(i) {
      var P = projects(), p = P[i], n = P[(i + 1) % P.length], E = R.esc;
      $('.ov__body', ov).innerHTML =
        '<div class="ov__cover"><div class="pc__img" data-ascii="image"><img src="' + R.imgSrc(p, 'cover') + '" alt="' + E(p.alt.cover) + '" width="2400" height="1350"></div>' +
          '<button class="play" type="button" data-reel data-cursor="Play"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 0l11 6-11 6z" fill="currentColor"/></svg>Ver video</button></div>' +
        '<div class="ov__head"><p class="meta muted">' + E(p.code) + ' · ' + p.year + '</p>' +
          '<h2 class="ov__title" id="project-title" tabindex="-1">' + E(p.title) + '</h2>' +
          '<p class="ov__facts"><span>' + E(p.client) + '</span><span>' + E(p.service) + '</span><span data-assumed>Primera entrega en ' + E(R.TURNAROUND || '48h') + '</span><span data-assumed>' + p.revisions + ' rondas de cambios incluidas</span></p>' +
          '<p class="ov__lede">' + E(p.lede) + '</p><p class="ov__svc">' + p.deliverables.map(E).join(' + ') + '</p></div>' +
        '<div class="ov__stage"><div class="stage">' + R.collageHTML(p, i) + '</div></div>' +
        '<a class="ov__next" href="#' + n.slug + '" data-cursor="Ver"><small>Siguiente caso →</small><b>' + E(n.title) + '</b></a>';
      ov.setAttribute('aria-labelledby', 'project-title');
      $('[data-ov-count]', ov).textContent = '(N°' + (i + 1) + ' / ' + P.length + ')';
      ov.scrollTop = 0;
      if (w.RobaASCII && w.RobaASCII.init) w.RobaASCII.init(ov);
      $$('[data-reel]', ov).forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); if (reelbox) { reelbox.hidden = false; var c = $('[data-close]', reelbox); if (c) c.focus(); } }); });
    }
    function openFromHash() {
      var slug = decodeURIComponent(location.hash.slice(1)), i = find(slug);
      if (i < 0) { if (closeOv) { var c = closeOv; closeOv = null; c(); } return; }
      render(i);
      if (!closeOv) closeOv = trap(ov, function () { closeOv = null; if (location.hash) history.pushState('', d.title, location.pathname + location.search); });
      var t = $('#project-title', ov); if (t) t.focus();
      ov.onscroll = function () { var vh = w.innerHeight; $$('[data-collage]', ov).forEach(function (c) { var r = c.getBoundingClientRect(); var off = (r.top + r.height / 2 - vh / 2) / vh; if (reduce.matches) return; $$('[data-depth]', c).forEach(function (p) { p.style.translate = '0 ' + (off * (parseFloat(p.getAttribute('data-depth')) || 0) * 90).toFixed(1) + 'px'; }); }); };
      ov.onscroll();
    }
    if (ov) {
      w.addEventListener('hashchange', openFromHash);
      $$('[data-close]', ov).forEach(function (b) { b.addEventListener('click', function () { if (closeOv) { var c = closeOv; closeOv = null; c(); } }); });
    }
    function repaint(P) {
      renderWork(P);
      if (ov && location.hash) openFromHash();
    }
    renderWork(projects());
    if (ov && location.hash) openFromHash();
    w.addEventListener('roba:projects', function (e) {
      var P = (e.detail && e.detail.projects) || [];
      if (P.length) repaint(P);
    });
  }

  /* ======================================================================== home page: live projects */
  var featSec = $('#work'), homeGrid = $('#home-projects');
  if (featSec && homeGrid) {
    function renderHome(P) {
      var all = P.filter(function (p) { return p.featured !== false; });
      if (!all.length) all = P;
      if (!all.length) return;
      var E = R.esc, h2 = $('#feat-h');
      if (h2) h2.textContent = '02 / Trabajos recientes (' + String(all.length).padStart(2, '0') + ')';
      homeGrid.innerHTML = all.map(function (p, i) { return bcardHTML(p, i, 'medium', RATIOS[i % RATIOS.length], 'work.html', i < 2); }).join('');
      $$('.btn', featSec).forEach(function (b) { if (/Ver (los|\d+) casos|Ver el portafolio/.test(b.textContent)) b.textContent = 'Ver los ' + all.length + ' casos →'; });
      var ftLink = $('.ftr__cols a[href="work.html"]'); if (ftLink) ftLink.textContent = 'Trabajo (' + P.length + ')';
      onScroll();
    }
    renderHome(projects());
    w.addEventListener('roba:projects', function (e) {
      var P = (e.detail && e.detail.projects) || [];
      if (P.length) renderHome(P);
    });
  }

  /* ======================================================================== contact form */
  var form = $('#brief');
  if (form) {
    var sent = $('#sent'), status = $('.form-status', form);
    function err(field, msg) {
      var box = field.closest('.fld'), e = box && $('.fld__err', box);
      field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (e) e.textContent = msg || '';
    }
    function check(noFocus) {
      var ok = true, first = null;
      var n = form.elements.name, m = form.elements.email, msg = form.elements.message;
      if (!n.value.trim()) { err(n, 'Déjanos tu nombre para saber con quién hablamos.'); ok = false; first = first || n; } else err(n);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.value.trim())) { err(m, 'Ese correo parece incompleto. Revísalo un segundo.'); ok = false; first = first || m; } else err(m);
      if (msg.value.trim().length < 10) { err(msg, 'Cuéntanos aunque sea en dos líneas qué necesitas hacer.'); ok = false; first = first || msg; } else err(msg);
      if (first && !noFocus) first.focus();
      return ok;
    }
    ['name', 'email', 'message'].forEach(function (k) { var f = form.elements[k]; f.addEventListener('input', function () { if (f.getAttribute('aria-invalid') === 'true') check(true); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!check(false)) { if (status) status.textContent = 'Falta completar los campos marcados.'; return; }
      var btn = $('.send', form); btn.classList.add('is-sending'); btn.disabled = true;
      var data = new FormData(form);
      var done = function () {
        var services = data.getAll('service').join(', ');
        var mail = $('[data-mailto]', sent);
        if (mail) mail.href = 'mailto:' + R.EMAIL + '?subject=' + encodeURIComponent('Proyecto de video — ' + data.get('name')) + '&body=' + encodeURIComponent(
          'Nombre: ' + data.get('name') + '\nCorreo: ' + data.get('email') + '\nMarca o empresa: ' + (data.get('company') || '') + '\nPara cuándo: ' + (data.get('deadline') || '') + '\nQué necesitan: ' + services + '\n\n' + data.get('message'));
        form.hidden = true; sent.hidden = false;
        var h = $('h2', sent); h.setAttribute('tabindex', '-1'); h.focus();
        var t0 = Date.now(), out = $('.sent__timer', sent);
        (function run() { var s = Math.floor((Date.now() - t0) / 1000); out.textContent = String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); setTimeout(run, 1000 - ((Date.now() - t0) % 1000)); })();
      };
      if (R.FORM_ENDPOINT) {
        fetch(R.FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
          .then(function (r) { if (!r.ok) throw 0; done(); })
          .catch(function () { btn.classList.remove('is-sending'); btn.disabled = false; if (status) status.textContent = 'No salió el mensaje. Escríbenos directo a ' + R.EMAIL; });
      } else setTimeout(done, reduce.matches ? 0 : 900);
    });
  }
})();

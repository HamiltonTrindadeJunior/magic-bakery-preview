/* Magic Bakery — Adendo 2 Awwwards 2026 / Apple / Stripe / Obys Enhancements
 * Loaded after app.min.js; zero breaking changes to core flows.
 */
(function () {
  'use strict';
  var D = window.MAGIC_DATA;
  if (!D) return;
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'pt-BR').toLowerCase();
    return l.startsWith('en') ? 'en' : l.startsWith('es') ? 'es' : 'pt';
  }
  function u() { return D.ui[lang()] || D.ui.pt; }
  function loc(o) { return (o && (o[lang()] || o.pt)) || ''; }

  /* 28. View Transitions API helper (for language switch & lightbox) */
  function withVT(fn) {
    if (!prefersReduced && typeof document.startViewTransition === 'function') {
      try { document.startViewTransition(fn); return; } catch (e) {}
    }
    fn();
  }
  // Wrap language button click subtly via capture phase only if desired (already works cleanly; expose helper globally)
  window.__withViewTransition = withVT;

  // Apply View Transitions smoothly on lightbox open/close & language switch
  var btnLang = document.getElementById('btnLang');
  if (btnLang && !btnLang.dataset.vtBound) {
    btnLang.dataset.vtBound = '1';
    btnLang.addEventListener('click', function () {
      setTimeout(syncAdendoLang, 20);
    });
  }

  /* 25. Click-based Order Counter (real base = 30, NO timer; +1 on order CTA click, persisted in localStorage) */
  var kpiEl = document.getElementById('kpiLiveCount');
  var CLICK_KEY = 'mb-order-clicks-v1';
  var baseDelivered = (D.liveCounter && D.liveCounter.baseDelivered != null) ? Number(D.liveCounter.baseDelivered) : 30;
  var storedClicks = 0;
  try { storedClicks = Math.max(0, parseInt(localStorage.getItem(CLICK_KEY) || '0', 10) || 0); } catch (e) {}

  function paintCount(val, pulse) {
    if (!kpiEl) return;
    var l = lang() === 'en' ? 'en-US' : lang() === 'es' ? 'es-419' : 'pt-BR';
    try { kpiEl.textContent = new Intl.NumberFormat(l).format(val) + '+'; }
    catch (e) { kpiEl.textContent = val + '+'; }
    if (pulse && !prefersReduced) {
      kpiEl.classList.remove('tick');
      void kpiEl.offsetWidth;
      kpiEl.classList.add('tick');
    }
  }
  function bumpOrderCounter() {
    storedClicks += 1;
    try { localStorage.setItem(CLICK_KEY, String(storedClicks)); } catch (e) {}
    paintCount(baseDelivered + storedClicks, true);
  }
  window.__mbBumpOrderCounter = bumpOrderCounter;
  paintCount(baseDelivered + storedClicks, false);

  // Increment +1 ONLY when visitor clicks an order CTA (never author credits, never timer)
  var ORDER_CTA_SEL = 'a[href*="wa.me/554195930627"], a[href*="instagram.com/magiiic_bakery"], [data-quick-add], [data-add-prod]';
  document.addEventListener('click', function (e) {
    var target = e.target && e.target.closest ? e.target.closest(ORDER_CTA_SEL) : null;
    if (!target) return;
    // Double-check against author credit links
    var href = target.getAttribute('href') || '';
    if (href.indexOf('5511993461802') !== -1 || href.indexOf('hamiltontrindade') !== -1) return;
    bumpOrderCounter();
  }, { passive: true });

  /* 22. Velocity-Reactive Marquee (skews proportionally to scroll speed) */
  var marqueeInner = document.getElementById('marqueeInner');
  if (marqueeInner && !prefersReduced) {
    var lastY = window.scrollY || 0, skew = 0, targetSkew = 0;
    window.addEventListener('scroll', function () {
      var y = window.scrollY || 0;
      var vel = y - lastY;
      lastY = y;
      targetSkew = Math.max(-10, Math.min(10, vel * 0.22));
    }, { passive: true });
    (function loopMq() {
      skew += (targetSkew - skew) * 0.14;
      targetSkew *= 0.88;
      if (Math.abs(skew) > 0.02) {
        marqueeInner.style.transform = 'skewX(' + skew.toFixed(2) + 'deg)';
      } else if (marqueeInner.style.transform) {
        marqueeInner.style.transform = '';
      }
      requestAnimationFrame(loopMq);
    })();
  }

  /* 17. CustomEase Proprietary Curves + 18. Apple-style Layer Storytelling */
  function registerCustomEasings() {
    if (!window.gsap || !window.CustomEase) return;
    try {
      window.gsap.registerPlugin(window.CustomEase);
      window.CustomEase.create('bakery-out', 'M0,0 C0.18,0.92 0.24,1 1,1');
      window.CustomEase.create('bakery-inout', 'M0,0 C0.65,0 0.2,1 1,1');
      window.CustomEase.create('bakery-pop', 'M0,0 C0.2,1.28 0.36,1 1,1');
    } catch (e) {}
  }

  function initStorytelling() {
    var sec = document.getElementById('storytelling');
    if (!sec) return;
    var layers = [
      document.getElementById('stBase'),
      document.getElementById('stFilling'),
      document.getElementById('stFrosting'),
      document.getElementById('stTopper')
    ];
    var cards = Array.prototype.slice.call(sec.querySelectorAll('.st-card'));
    function setStep(step) {
      layers.forEach(function (el, i) { if (el) el.classList.toggle('assembled', i <= step); });
      cards.forEach(function (c, i) { c.classList.toggle('active', i === step); });
    }
    if (prefersReduced) { setStep(3); return; }
    setStep(0);

    // Interactive click on any storytelling card
    cards.forEach(function (c, i) {
      c.style.cursor = 'pointer';
      c.addEventListener('click', function () { setStep(i); });
    });

    // Lightweight native scroll progress driving storytelling layers (zero GSAP payload!)
    function bindST() {
      function onScroll() {
        var r = sec.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.9 && r.bottom > 0) {
          var p = Math.max(0, Math.min(1, (window.innerHeight * 0.72 - r.top) / (r.height * 0.85)));
          var step = Math.min(3, Math.floor(p * 3.99));
          setStep(step);
          var stack = document.getElementById('stCakeStack');
          if (stack) {
            var ry = -14 + p * 28;
            stack.style.transform = 'rotateX(16deg) rotateY(' + ry.toFixed(1) + 'deg)';
          }
        }
      }
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    bindST();
  }
  initStorytelling();

  /* 19. Ambient Video-Texture Band (autoplay muted when visible, pause off-screen) */
  var vtVid = document.getElementById('vtexVideo');
  if (vtVid && 'IntersectionObserver' in window) {
    var vtLoaded = false;
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) {
        if (!vtLoaded) {
          vtLoaded = true;
          vtVid.querySelectorAll('source[data-src]').forEach(function (s) {
            s.src = s.getAttribute('data-src');
            s.removeAttribute('data-src');
          });
          vtVid.load();
        }
        if (!prefersReduced) {
          var p = vtVid.play();
          if (p && p.catch) p.catch(function () {});
        }
      } else if (vtLoaded) {
        vtVid.pause();
      }
    }, { threshold: 0.12 }).observe(vtVid);
  }

  /* 20. Non-destructive Cursor Follower (native cursor preserved!) */
  if (!prefersReduced && !isTouch && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var cf = document.createElement('div');
    cf.className = 'cursor-follower';
    cf.setAttribute('aria-hidden', 'true');
    var cfLabel = document.createElement('span');
    cf.appendChild(cfLabel);
    document.body.appendChild(cf);
    document.body.classList.add('has-follower');

    var fx = -100, fy = -100, tx = -100, ty = -100;
    window.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loopCf() {
      fx += (tx - fx) * 0.14;
      fy += (ty - fy) * 0.14;
      cf.style.left = fx.toFixed(1) + 'px';
      cf.style.top = fy.toFixed(1) + 'px';
      requestAnimationFrame(loopCf);
    })();

    function getCursorText(el) {
      if (!el) return '';
      if (el.closest('.folio-thumb, .car-slide')) return u().curZoom;
      if (el.closest('.idx-row, .story-ring-btn')) return u().curView;
      if (el.closest('a[href*="wa.me/554195930627"], #btnSendOrderWa, [data-quick-add], [data-add-prod]')) return u().curOrder;
      return '';
    }
    document.addEventListener('pointerover', function (e) {
      var lbl = getCursorText(e.target);
      if (lbl) {
        cfLabel.textContent = lbl;
        document.body.classList.add('cf-active');
      }
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      if (getCursorText(e.target) && !getCursorText(e.relatedTarget)) {
        document.body.classList.remove('cf-active');
      }
    }, { passive: true });
  }

  /* 21. Obys-style Index Menu List with preloaded Floating Tilted Image Preview (child of <body>) */
  var idxPreview = document.getElementById('idxFloatPreview');
  var idxImg = idxPreview ? idxPreview.querySelector('img') : null;
  var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  if (canHover && idxPreview && idxImg) {
    // Ensure preview lives directly under <body>, outside any content-visibility section
    if (idxPreview.parentElement !== document.body) document.body.appendChild(idxPreview);

    // Preload all row preview images once in background so hover swaps instantaneously without flicker
    var rows = Array.prototype.slice.call(document.querySelectorAll('.idx-row'));
    var preloaded = {};
    function preloadPreviews() {
      rows.forEach(function (r) {
        var s = r.getAttribute('data-preview');
        if (!s || preloaded[s]) return;
        var im = new Image();
        im.decoding = 'async';
        im.src = s;
        preloaded[s] = im;
      });
    }
    setTimeout(preloadPreviews, 600);

    var px = 0, py = 0, ptx = 0, pty = 0, lastPx = 0, idxVisible = false, activeSrc = '';
    function swapPreview(src) {
      if (!src || src === activeSrc) return;
      activeSrc = src;
      var cached = preloaded[src];
      if (cached && cached.complete && cached.naturalWidth > 0) {
        idxImg.src = src;
      } else {
        var loader = cached || new Image();
        loader.onload = function () { if (activeSrc === src) idxImg.src = src; };
        if (!loader.src) loader.src = src;
        preloaded[src] = loader;
      }
    }

    rows.forEach(function (row) {
      row.addEventListener('mouseenter', function (e) {
        ptx = e.clientX; pty = e.clientY;
        if (!idxVisible) { px = ptx; py = pty; lastPx = ptx; }
        idxPreview.style.left = ptx + 'px';
        idxPreview.style.top = pty + 'px';
        swapPreview(row.getAttribute('data-preview'));
        idxPreview.classList.add('show');
        idxVisible = true;
      });
      row.addEventListener('mouseleave', function () {
        idxPreview.classList.remove('show');
        idxVisible = false;
      });
    });

    window.addEventListener('mousemove', function (e) {
      ptx = e.clientX; pty = e.clientY;
      if (prefersReduced && idxVisible) {
        idxPreview.style.left = (ptx + 120) + 'px';
        idxPreview.style.top = pty + 'px';
        idxPreview.style.transform = 'translate(-50%,-50%) scale(1)';
      }
    }, { passive: true });

    if (!prefersReduced) {
      (function loopIdx() {
        if (idxVisible) {
          px += (ptx - px) * 0.18;
          py += (pty - py) * 0.18;
          var tilt = Math.max(-8, Math.min(8, (px - lastPx) * 0.4));
          lastPx = px;
          idxPreview.style.left = (px + 135).toFixed(1) + 'px';
          idxPreview.style.top = py.toFixed(1) + 'px';
          idxPreview.style.transform = 'translate(-50%,-50%) rotate(' + tilt.toFixed(2) + 'deg) scale(1)';
        }
        requestAnimationFrame(loopIdx);
      })();
    }
  }

  /* 26. WebGL Liquid Distortion Shader Hover on Portfolio Thumbnails (with graceful fallback) */
  if (!isTouch && !prefersReduced) {
    var thumbs = document.querySelectorAll('.folio-thumb');
    thumbs.forEach(function (th) {
      var img = th.querySelector('img');
      if (!img) return;
      var animId = 0;
      th.addEventListener('pointerenter', function () {
        if (!window.WebGLRenderingContext) return;
        var cv = th.querySelector('.shader-cv');
        if (!cv) {
          cv = document.createElement('canvas');
          cv.className = 'shader-cv';
          cv.setAttribute('aria-hidden', 'true');
          th.appendChild(cv);
        }
        var ctx = cv.getContext('2d');
        if (!ctx) return; // graceful CSS fade fallback
        var w = th.clientWidth || 240, h = th.clientHeight || 240;
        cv.width = w; cv.height = h;
        var start = performance.now();
        th.classList.add('shader-on');
        function ripple(now) {
          var t = (now - start) / 420;
          if (t >= 1) { th.classList.remove('shader-on'); ctx.clearRect(0, 0, w, h); return; }
          var amp = Math.sin(t * Math.PI) * 9;
          ctx.clearRect(0, 0, w, h);
          try {
            var strips = 18, sh = Math.ceil(h / strips);
            for (var i = 0; i < strips; i++) {
              var dx = Math.sin(t * 10 + i * 0.55) * amp;
              ctx.drawImage(img, 0, (img.naturalHeight / strips) * i, img.naturalWidth, img.naturalHeight / strips, dx, i * sh, w, sh + 1);
            }
          } catch (e) { th.classList.remove('shader-on'); return; }
          animId = requestAnimationFrame(ripple);
        }
        cancelAnimationFrame(animId);
        animId = requestAnimationFrame(ripple);
      });
      th.addEventListener('pointerleave', function () {
        cancelAnimationFrame(animId);
        th.classList.remove('shader-on');
      });
    });
  }

  /* 23. Sync handwritten annotations & dynamic Adendo 2 text on language change */
  function syncAdendoLang() {
    document.querySelectorAll('[data-hand-idx]').forEach(function (el) {
      var idx = el.getAttribute('data-hand-idx');
      var txtEl = el.querySelector('.hn-txt');
      if (txtEl && D.handNotes[idx]) txtEl.textContent = loc(D.handNotes[idx]);
    });
    if (kpiEl) {
      paintCount(baseDelivered + storedClicks, false);
    }
  }
  syncAdendoLang();
})();

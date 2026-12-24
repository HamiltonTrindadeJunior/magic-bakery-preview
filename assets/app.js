/* Magic Bakery — Premium Interactive Engine
 * All features run cleanly without backend or external AI.
 * Editable business data lives in assets/data.js (window.MAGIC_DATA).
 */
(function () {
  'use strict';

  var D = window.MAGIC_DATA;
  if (!D) return;

  var root = document.documentElement;
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var currentLang = 'pt';

  function ui() { return D.ui[currentLang] || D.ui.pt; }
  function loc(obj) { return (obj && (obj[currentLang] || obj.pt)) || ''; }
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function waUrl(msg) {
    return 'https://wa.me/' + D.whatsapp + '?text=' + encodeURIComponent(msg);
  }
  function fmtMoney(brl) {
    var c = D.currency[currentLang] || D.currency.pt;
    var val = brl * c.rate;
    try {
      return new Intl.NumberFormat(c.locale, { style: 'currency', currency: c.code, minimumFractionDigits: c.code === 'BRL' ? 2 : 0, maximumFractionDigits: c.code === 'BRL' ? 2 : 0 }).format(val);
    } catch (e) {
      return c.symbol + ' ' + val.toFixed(2);
    }
  }
  function fmtDateISO(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    if (p.length !== 3) return iso;
    return currentLang === 'en' ? (p[1] + '/' + p[2] + '/' + p[0]) : (p[2] + '/' + p[1] + '/' + p[0]);
  }
  function toISO(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function isPastOrSunday(iso) {
    if (!iso) return true;
    var parts = iso.split('-').map(Number);
    var dt = new Date(parts[0], parts[1] - 1, parts[2]);
    if (isNaN(dt.getTime())) return true;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var minDate = new Date(today.getTime());
    minDate.setDate(minDate.getDate() + (D.calendar.leadDays || 0));
    if (dt < minDate) return true;
    if (dt.getDay() === 0) return true;
    return false;
  }

  /* ---------- Toast ---------- */
  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3000);
  }

  /* ---------- Theme toggle ---------- */
  var btnLight = document.getElementById('btnLight');
  var btnDark = document.getElementById('btnDark');
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    if (btnLight) btnLight.setAttribute('aria-pressed', String(t === 'light'));
    if (btnDark) btnDark.setAttribute('aria-pressed', String(t === 'dark'));
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', t === 'dark' ? '#1D1108' : '#5C3317');
    try { localStorage.setItem('mb-theme', t); } catch (e) {}
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem('mb-theme'); } catch (e) {}
  if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme);
  else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) setTheme('dark');
  if (btnLight) btnLight.addEventListener('click', function () { setTheme('light'); });
  if (btnDark) btnDark.addEventListener('click', function () { setTheme('dark'); });

  /* ---------- Background music (lazy: only fetches on user play) ---------- */
  (function () {
    var audio = document.getElementById('bgMusic');
    var box = document.getElementById('musicBox');
    var btn = document.getElementById('btnMusic');
    var btnMute = document.getElementById('btnMute');
    var btnDown = document.getElementById('btnVolDown');
    var btnUp = document.getElementById('btnVolUp');
    var label = document.getElementById('volLabel');
    var panel = document.getElementById('musicPanel');
    var btnSticky = document.getElementById('btnMusicSticky');
    if (!audio || !box || !btn) return;
    audio.volume = 0.1;
    var loaded = false, fadeTimer = null;
    function ensureLoaded() {
      if (loaded) return;
      loaded = true;
      audio.querySelectorAll('source[data-src]').forEach(function (s) {
        s.src = s.getAttribute('data-src');
        s.removeAttribute('data-src');
      });
      audio.load();
    }
    function sync() {
      var playing = !audio.paused;
      box.classList.toggle('playing', playing);
      box.classList.toggle('open', playing);
      box.classList.toggle('muted', audio.muted || audio.volume === 0);
      btn.setAttribute('aria-pressed', String(playing));
      btn.setAttribute('aria-expanded', String(playing));
      if (btnSticky) {
        btnSticky.classList.toggle('playing', playing);
        btnSticky.setAttribute('aria-pressed', String(playing));
      }
      if (btnMute) btnMute.setAttribute('aria-pressed', String(audio.muted));
      if (label) label.textContent = Math.round(audio.volume * 100) + '%';
    }
    function armFade() {
      clearTimeout(fadeTimer);
      box.classList.remove('faded');
      if (audio.paused) return;
      fadeTimer = setTimeout(function () { box.classList.add('faded'); }, 1800);
    }
    function toggle() {
      if (audio.paused) {
        ensureLoaded();
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        audio.pause();
      }
    }
    btn.addEventListener('click', toggle);
    if (btnSticky) btnSticky.addEventListener('click', toggle);
    if (btnMute) btnMute.addEventListener('click', function () { audio.muted = !audio.muted; sync(); armFade(); });
    function step(d) {
      audio.volume = Math.min(1, Math.max(0, Math.round((audio.volume + d) * 10) / 10));
      if (audio.volume > 0) audio.muted = false;
      sync(); armFade();
    }
    if (btnDown) btnDown.addEventListener('click', function () { step(-0.1); });
    if (btnUp) btnUp.addEventListener('click', function () { step(0.1); });
    if (panel) ['pointerenter', 'pointerdown', 'focusin'].forEach(function (ev) { panel.addEventListener(ev, armFade, { passive: true }); });
    audio.addEventListener('play', function () { sync(); armFade(); });
    audio.addEventListener('pause', function () { clearTimeout(fadeTimer); box.classList.remove('faded'); sync(); });
    audio.addEventListener('volumechange', sync);
    sync();
  })();

  /* ---------- Progressive Blur-Up Images (guaranteed sharp even for cached <picture>) ---------- */
  function revealImg(img) { img.classList.add('is-loaded'); }
  document.querySelectorAll('img.blur-up').forEach(function (img) {
    if (img.complete) revealImg(img);
    else {
      img.addEventListener('load', function () { revealImg(img); }, { once: true });
      img.addEventListener('error', function () { revealImg(img); }, { once: true });
    }
  });
  // Safety sweep: ensure no visible image ever remains blurred
  if ('IntersectionObserver' in window) {
    var blurIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          var im = e.target;
          if (im.complete) revealImg(im);
          else im.addEventListener('load', function () { revealImg(im); }, { once: true });
          blurIo.unobserve(im);
        }
      });
    }, { rootMargin: '200px 0px' });
    document.querySelectorAll('img.blur-up:not(.is-loaded)').forEach(function (im) { blurIo.observe(im); });
  }
  setTimeout(function () {
    document.querySelectorAll('img.blur-up:not(.is-loaded)').forEach(function (im) {
      if (im.complete) revealImg(im);
    });
  }, 1500);

  /* ---------- Lazy Video in About section (saves 3.4MB on initial load) ---------- */
  var aboutVideo = document.getElementById('aboutVideo');
  if (aboutVideo && 'IntersectionObserver' in window) {
    var vidLoaded = false;
    new IntersectionObserver(function (entries, obs) {
      if (entries[0].isIntersecting) {
        if (!vidLoaded) {
          vidLoaded = true;
          aboutVideo.querySelectorAll('source[data-src]').forEach(function (s) {
            s.src = s.getAttribute('data-src');
            s.removeAttribute('data-src');
          });
          aboutVideo.load();
        }
        if (!prefersReduced) {
          var p = aboutVideo.play();
          if (p && p.catch) p.catch(function () {});
        }
      } else if (vidLoaded) {
        aboutVideo.pause();
      }
    }, { threshold: 0.15 }).observe(aboutVideo);
  }

  /* ---------- Christmas Lights, Gentle Snow & Footer Fireworks ---------- */
  (function () {
    var lights = document.getElementById('lights');
    if (lights) {
      var palette = ['#E63946', '#FFB703', '#3ECF6E', '#FFE3A3'];
      function buildLights() {
        var w = lights.clientWidth || window.innerWidth;
        var n = Math.max(10, Math.min(40, Math.floor(w / 46)));
        lights.textContent = '';
        for (var i = 0; i < n; i++) {
          var b = document.createElement('span');
          b.className = 'bulb';
          b.style.setProperty('--c', palette[i % 4]);
          b.style.setProperty('--d', '-' + (((i * 37) % 16) / 10).toFixed(1) + 's');
          b.appendChild(document.createElement('i'));
          lights.appendChild(b);
        }
      }
      buildLights();
      var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(buildLights, 220); }, { passive: true });
    }

    if (prefersReduced) return;

    // Gentle snow canvas (lightweight, pauses when tab hidden)
    var snow = document.getElementById('snowCanvas');
    if (snow) {
      var sctx = snow.getContext('2d');
      var sw = 0, sh = 0, flakes = [];
      function sizeSnow() {
        sw = snow.width = window.innerWidth;
        sh = snow.height = window.innerHeight;
      }
      sizeSnow();
      window.addEventListener('resize', sizeSnow, { passive: true });
      var fCount = window.innerWidth < 700 ? 18 : 34;
      for (var fi = 0; fi < fCount; fi++) {
        flakes.push({
          x: Math.random() * sw, y: Math.random() * sh,
          r: 1.4 + Math.random() * 2.3, vy: 0.35 + Math.random() * 0.75,
          vx: (Math.random() - 0.5) * 0.28, gold: Math.random() > 0.62
        });
      }
      function startSnow() {
        function drawSnow() {
          if (!document.hidden) {
            sctx.clearRect(0, 0, sw, sh);
            var dark = root.getAttribute('data-theme') === 'dark';
            for (var i = 0; i < flakes.length; i++) {
              var f = flakes[i];
              f.y += f.vy; f.x += f.vx;
              if (f.y > sh + 6) { f.y = -6; f.x = Math.random() * sw; }
              if (f.x > sw + 6) f.x = -6; if (f.x < -6) f.x = sw + 6;
              sctx.beginPath();
              sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
              sctx.fillStyle = f.gold ? (dark ? 'rgba(232,184,90,.62)' : 'rgba(196,145,60,.4)') : (dark ? 'rgba(255,243,220,.45)' : 'rgba(255,255,255,.78)');
              sctx.fill();
            }
          }
          requestAnimationFrame(drawSnow);
        }
        requestAnimationFrame(drawSnow);
      }
      // Start snow gently after initial paint
      setTimeout(startSnow, 1200);
    }

    // Footer fireworks (only animates while footer is visible)
    var fw = document.getElementById('fw');
    if (fw && 'IntersectionObserver' in window) {
      var ctx = fw.getContext('2d');
      var W = 0, H = 0, parts = [], running = false, nextBurst = 0;
      var colors = ['#FFD60A', '#FFB703', '#FF4757', '#2ED573', '#FFA502', '#FFF3B0'];
      function sizeFw() {
        var d = Math.min(window.devicePixelRatio || 1, 1.5);
        W = fw.clientWidth; H = fw.clientHeight;
        fw.width = Math.max(1, Math.round(W * d)); fw.height = Math.max(1, Math.round(H * d));
        ctx.setTransform(d, 0, 0, d, 0, 0);
      }
      sizeFw();
      window.addEventListener('resize', sizeFw, { passive: true });
      function burst() {
        var cx = W * (0.12 + Math.random() * 0.76), cy = H * (0.2 + Math.random() * 0.35);
        var col = colors[Math.floor(Math.random() * colors.length)];
        var n = 28 + Math.floor(Math.random() * 10);
        for (var i = 0; i < n; i++) {
          var a = Math.random() * Math.PI * 2, sp = 0.9 + Math.random() * 2.1;
          parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.35, life: 1, decay: 0.01 + Math.random() * 0.01, r: 1.8 + Math.random() * 1.5, c: col });
        }
      }
      function tickFw(t) {
        if (!running) return;
        requestAnimationFrame(tickFw);
        if (document.hidden) return;
        ctx.clearRect(0, 0, W, H);
        if (t >= nextBurst) { burst(); nextBurst = t + 1200 + Math.random() * 1400; }
        for (var i = parts.length - 1; i >= 0; i--) {
          var p = parts[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.016; p.vx *= 0.985; p.vy *= 0.99; p.life -= p.decay;
          if (p.life <= 0) { parts.splice(i, 1); continue; }
          ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && !running) { running = true; nextBurst = performance.now() + 300; requestAnimationFrame(tickFw); }
        else if (!es[0].isIntersecting) { running = false; parts.length = 0; ctx.clearRect(0, 0, W, H); }
      }, { threshold: 0.12 }).observe(fw);
    }
  })();

  /* ---------- Reading Progress Bar ---------- */
  var prog = document.getElementById('prog');
  if (prog) {
    window.addEventListener('scroll', function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var p = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      prog.style.width = p.toFixed(2) + '%';
    }, { passive: true });
  }

  /* ---------- Smooth Scroll (Lenis) & Motion (GSAP + ScrollTrigger + SplitText) ---------- */
  var lenis = null;
  function initMotion() {
    if (prefersReduced) {
      document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
      return;
    }
    if (window.Lenis) {
      try {
        lenis = new window.Lenis({ duration: 1.05, smoothWheel: true, touchMultiplier: 1.5 });
        function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
        requestAnimationFrame(raf);
      } catch (e) {}
    }
    // Smooth anchor links
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (!id || id === '#') return;
        var target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(target, { offset: -70 });
        else target.scrollIntoView({ behavior: 'smooth' });
      });
    });

    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      if (lenis) lenis.on('scroll', window.ScrollTrigger.update);

      // Staggered category/card rise reveal with proprietary CustomEase ("bakery-out")
      var bEase = (window.CustomEase && window.CustomEase.get('bakery-out')) ? 'bakery-out' : 'power3.out';
      var staggerGroups = document.querySelectorAll('.cards, .steps, .reviews, .gal, .folio-thumbs, .stories-row, .idx-list, .kpi-grid');
      var groupedEls = new Set();
      staggerGroups.forEach(function (grp) {
        var items = Array.prototype.slice.call(grp.children).filter(function (c) {
          return c.classList.contains('reveal') || c.matches('.card,.step,.review,.folio-thumb,.idx-row,.kpi-item,.story-ring-btn,a');
        });
        if (!items.length) return;
        items.forEach(function (it) { groupedEls.add(it); });
        window.gsap.fromTo(items,
          { y: 42, opacity: 0 },
          {
            y: 0, opacity: 1, duration: 0.72, stagger: 0.11, ease: bEase,
            clearProps: 'transform',
            scrollTrigger: { trigger: grp, start: 'top 86%', once: true },
            onComplete: function () { items.forEach(function (it) { it.classList.add('in'); it.style.opacity = ''; }); }
          }
        );
      });
      // Remaining standalone .reveal blocks
      document.querySelectorAll('.reveal').forEach(function (el) {
        if (groupedEls.has(el)) return;
        window.gsap.fromTo(el,
          { y: 34, opacity: 0 },
          {
            y: 0, opacity: 1, duration: 0.7, ease: bEase,
            clearProps: 'transform',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
            onComplete: function () { el.classList.add('in'); el.style.opacity = ''; }
          }
        );
      });

      // Light parallax on hero and gifting imagery
      var heroImg = document.querySelector('.hero-photo-wrap img');
      if (heroImg) {
        window.gsap.to(heroImg, {
          yPercent: 8, ease: 'none',
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
        });
      }
      var giftImg = document.querySelector('#presentear .gift img');
      if (giftImg) {
        window.gsap.fromTo(giftImg, { yPercent: -5 }, {
          yPercent: 5, ease: 'none',
          scrollTrigger: { trigger: '#presentear', start: 'top bottom', end: 'bottom top', scrub: true }
        });
      }

      // SplitText headline reveal (safe: keeps original HTML intact for screen readers)
      if (window.SplitText) {
        document.querySelectorAll('[data-split="true"]').forEach(function (heading) {
          try {
            var split = new window.SplitText(heading, { type: 'words' });
            window.gsap.from(split.words, {
              y: 22, opacity: 0, duration: 0.65, stagger: 0.04, ease: 'power3.out',
              scrollTrigger: { trigger: heading, start: 'top 90%', once: true }
            });
          } catch (e) {}
        });
      }
    } else if ('IntersectionObserver' in window) {
      document.body.classList.add('anim-ready');
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.12 });
      document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
    }
    // Safety fallback so nothing stays invisible
    setTimeout(function () {
      document.querySelectorAll('.reveal').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 1.1) { el.classList.add('in'); el.style.opacity = ''; el.style.transform = ''; }
      });
    }, 1600);
  }

  /* ---------- Custom Desktop Cursor (mouse only) ---------- */
  if (!prefersReduced && !isTouch && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var dot = document.createElement('div'); dot.className = 'custom-cursor-dot'; dot.setAttribute('aria-hidden', 'true');
    var ring = document.createElement('div'); ring.className = 'custom-cursor-ring'; ring.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dot); document.body.appendChild(ring);
    document.body.classList.add('has-cursor');
    var cx = -100, cy = -100, rx = -100, ry = -100;
    window.addEventListener('pointermove', function (e) { cx = e.clientX; cy = e.clientY; dot.style.left = cx + 'px'; dot.style.top = cy + 'px'; }, { passive: true });
    (function loopCursor() {
      rx += (cx - rx) * 0.18; ry += (cy - ry) * 0.18;
      ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
      requestAnimationFrame(loopCursor);
    })();
    document.addEventListener('pointerover', function (e) {
      if (e.target.closest('a,button,summary,input,select,textarea,.car-slide,.folio-thumb')) document.body.classList.add('cursor-hover');
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      if (e.target.closest('a,button,summary,input,select,textarea,.car-slide,.folio-thumb')) document.body.classList.remove('cursor-hover');
    }, { passive: true });
  }

  /* ---------- Cart & Order State ---------- */
  var cart = [];
  var selectedDate = '';
  var deliveryInfo = { status: 'none', feeBRL: 0, label: '', cep: '' };
  var pickupMode = false;

  try {
    var rawCart = localStorage.getItem('mb-cart-v1');
    if (rawCart) {
      var parsed = JSON.parse(rawCart);
      if (Array.isArray(parsed)) cart = parsed;
    }
  } catch (e) {}

  function saveCart() {
    try { localStorage.setItem('mb-cart-v1', JSON.stringify(cart)); } catch (e) {}
  }

  function addToCart(item) {
    var existing = cart.find(function (c) { return c.key === item.key; });
    if (existing) existing.qty += (item.qty || 1);
    else cart.push({
      key: item.key,
      name: item.name, // string or {pt,en,es}
      meta: item.meta || '',
      priceBRL: item.priceBRL,
      qty: item.qty || 1
    });
    saveCart();
    renderCart();
  }

  function getItemName(it) {
    return typeof it.name === 'object' ? loc(it.name) : it.name;
  }

  function getSubtotalBRL() {
    return cart.reduce(function (sum, it) { return sum + it.priceBRL * it.qty; }, 0);
  }

  function getDeliveryBRL() {
    if (pickupMode) return 0;
    return deliveryInfo.status === 'ok' ? deliveryInfo.feeBRL : 0;
  }

  function renderCatalog() {
    var box = document.getElementById('miniCatalog');
    if (!box) return;
    box.textContent = '';
    D.products.forEach(function (p) {
      var row = document.createElement('div');
      row.className = 'cat-item';
      row.innerHTML =
        '<img src="' + escapeHtml(p.imgBase + '-480.webp') + '" alt="' + escapeHtml(loc(p.name)) + '" width="72" height="72" loading="lazy" decoding="async"/>' +
        '<div>' +
          '<b>' + escapeHtml(loc(p.name)) + '</b>' +
          '<small>' + escapeHtml(loc(p.desc)) + '</small>' +
          '<span class="cat-price">' + escapeHtml(loc(p.unit)) + ' ' + escapeHtml(fmtMoney(p.priceBRL)) + '</span>' +
        '</div>' +
        '<button type="button" class="btn btn-cta btn-sm add-btn" data-add-prod="' + escapeHtml(p.id) + '">+ ' + escapeHtml(ui().addToOrder) + '</button>';
      box.appendChild(row);
    });
    box.querySelectorAll('[data-add-prod]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pid = btn.getAttribute('data-add-prod');
        var prod = D.products.find(function (x) { return x.id === pid; });
        if (!prod) return;
        addToCart({ key: 'prod:' + prod.id, name: prod.name, meta: prod.unit, priceBRL: prod.priceBRL, qty: 1 });
        showToast('✓ ' + loc(prod.name));
      });
    });
  }

  function renderCart() {
    var list = document.getElementById('cartList');
    var countEl = document.getElementById('headerCartCount');
    var stickyCountEl = document.getElementById('stickyCartCount');
    var totalQty = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    if (countEl) countEl.textContent = String(totalQty);
    if (stickyCountEl) stickyCountEl.textContent = String(totalQty);
    document.querySelectorAll('.cart-pill, #stickyCartLink').forEach(function (el) {
      el.setAttribute('aria-label', totalQty + ' — ' + ui().cartBadgeAria);
    });

    if (list) {
      list.textContent = '';
      if (!cart.length) {
        var em = document.createElement('div');
        em.className = 'cart-empty';
        em.textContent = ui().ordEmpty;
        list.appendChild(em);
      } else {
        cart.forEach(function (it, idx) {
          var row = document.createElement('div');
          row.className = 'cart-row';
          var metaTxt = typeof it.meta === 'object' ? loc(it.meta) : it.meta;
          row.innerHTML =
            '<div class="cart-row-info">' +
              '<b>' + escapeHtml(getItemName(it)) + '</b>' +
              '<small>' + (metaTxt ? escapeHtml(metaTxt) + ' · ' : '') + escapeHtml(fmtMoney(it.priceBRL * it.qty)) + '</small>' +
            '</div>' +
            '<div class="qty-ctrl">' +
              '<button type="button" class="qty-btn" data-qty="-1" data-idx="' + idx + '" aria-label="−">−</button>' +
              '<span class="qty-val">' + it.qty + '</span>' +
              '<button type="button" class="qty-btn" data-qty="1" data-idx="' + idx + '" aria-label="+">+</button>' +
              '<button type="button" class="del-btn" data-del="' + idx + '" aria-label="Remover">✕</button>' +
            '</div>';
          list.appendChild(row);
        });
        list.querySelectorAll('[data-qty]').forEach(function (b) {
          b.addEventListener('click', function () {
            var i = Number(b.getAttribute('data-idx'));
            var d = Number(b.getAttribute('data-qty'));
            if (!cart[i]) return;
            cart[i].qty += d;
            if (cart[i].qty <= 0) cart.splice(i, 1);
            saveCart(); renderCart();
          });
        });
        list.querySelectorAll('[data-del]').forEach(function (b) {
          b.addEventListener('click', function () {
            cart.splice(Number(b.getAttribute('data-del')), 1);
            saveCart(); renderCart();
          });
        });
      }
    }

    var sub = getSubtotalBRL();
    var del = getDeliveryBRL();
    var grand = sub + del;
    var elSub = document.getElementById('totSubtotal');
    var elDel = document.getElementById('totDelivery');
    var elGrand = document.getElementById('totGrand');
    var elNote = document.getElementById('currNote');
    if (elSub) elSub.textContent = fmtMoney(sub);
    if (elDel) elDel.textContent = pickupMode ? ui().ordPickup + ' (' + fmtMoney(0) + ')' : (deliveryInfo.status === 'ok' ? fmtMoney(del) : '—');
    if (elGrand) elGrand.textContent = fmtMoney(grand);
    if (elNote) {
      var n = (D.currency[currentLang] || D.currency.pt).note;
      elNote.textContent = n;
      elNote.style.display = n ? 'block' : 'none';
    }
  }

  // Bind product-card "Add to order" buttons
  document.querySelectorAll('[data-quick-add]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var pid = btn.getAttribute('data-quick-add');
      var prod = D.products.find(function (x) { return x.id === pid; });
      if (!prod) return;
      addToCart({ key: 'prod:' + prod.id, name: prod.name, meta: prod.unit, priceBRL: prod.priceBRL, qty: 1 });
      showToast('✓ ' + loc(prod.name));
    });
  });

  function buildOrderMessage() {
    var nameInput = document.getElementById('ordName');
    var notesInput = document.getElementById('ordNotes');
    var cname = nameInput ? nameInput.value.trim() : '';
    var notes = notesInput ? notesInput.value.trim() : '';
    var lines = [];
    if (currentLang === 'en') {
      lines.push('Hi, Nicky! I would like to place an order at Magic Bakery 🧁');
      if (cname) lines.push('Name: ' + cname);
      lines.push('');
      lines.push('Items:');
    } else if (currentLang === 'es') {
      lines.push('¡Hola, Nicky! Quiero hacer un encargo en Magic Bakery 🧁');
      if (cname) lines.push('Nombre: ' + cname);
      lines.push('');
      lines.push('Productos:');
    } else {
      lines.push('Olá, Nicky! Quero fazer uma encomenda na Magic Bakery 🧁');
      if (cname) lines.push('Nome: ' + cname);
      lines.push('');
      lines.push('Itens:');
    }
    cart.forEach(function (it) {
      var m = typeof it.meta === 'object' ? loc(it.meta) : it.meta;
      lines.push('• ' + it.qty + 'x ' + getItemName(it) + (m ? ' (' + m + ')' : '') + ' — ' + fmtMoney(it.priceBRL * it.qty));
    });
    if (selectedDate) lines.push((currentLang === 'en' ? 'Date: ' : currentLang === 'es' ? 'Fecha: ' : 'Data: ') + fmtDateISO(selectedDate));
    if (pickupMode) lines.push(currentLang === 'en' ? 'Option: Pickup (free)' : currentLang === 'es' ? 'Opción: Retiro (gratis)' : 'Opção: Retirada (grátis)');
    else if (deliveryInfo.status === 'ok') lines.push((currentLang === 'en' ? 'Delivery: ' : currentLang === 'es' ? 'Entrega: ' : 'Entrega: ') + deliveryInfo.label + ' — ' + fmtMoney(deliveryInfo.feeBRL));
    lines.push((currentLang === 'en' ? 'Estimated total: ' : currentLang === 'es' ? 'Total estimado: ' : 'Total estimado: ') + fmtMoney(getSubtotalBRL() + getDeliveryBRL()));
    if (notes) lines.push((currentLang === 'en' ? 'Notes: ' : currentLang === 'es' ? 'Notas: ' : 'Obs: ') + notes);
    return lines.join('\n');
  }

  var btnSendWa = document.getElementById('btnSendOrderWa');
  if (btnSendWa) btnSendWa.addEventListener('click', function () {
    if (!cart.length) { showToast(ui().ordEmpty); return; }
    if (!selectedDate) { showToast(ui().ordNeedDate); return; }
    window.open(waUrl(buildOrderMessage()), '_blank', 'noopener,noreferrer');
  });

  var btnCopy = document.getElementById('btnCopyOrder');
  if (btnCopy) btnCopy.addEventListener('click', function () {
    if (!cart.length) { showToast(ui().ordEmpty); return; }
    var txt = buildOrderMessage();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { showToast(ui().ordCopied); }).catch(function () { showToast(txt.slice(0, 80)); });
    } else {
      showToast(ui().ordCopied);
    }
  });

  var btnClear = document.getElementById('btnClearOrder');
  if (btnClear) btnClear.addEventListener('click', function () {
    cart = []; saveCart(); renderCart();
  });

  /* ---------- CEP Delivery Lookup (ViaCEP public API) ---------- */
  var cepInput = document.getElementById('cepInput');
  var cepBtn = document.getElementById('cepBtn');
  var cepRes = document.getElementById('cepResult');
  var pickupCheck = document.getElementById('pickupCheck');

  if (pickupCheck) {
    pickupCheck.addEventListener('change', function () {
      pickupMode = pickupCheck.checked;
      renderCart();
    });
  }

  function showCepMsg(msg, ok) {
    if (!cepRes) return;
    cepRes.textContent = msg;
    cepRes.className = 'cep-result show ' + (ok ? 'ok' : 'err');
  }

  function normalizeStr(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }

  function lookupCep() {
    if (!cepInput) return;
    var digits = cepInput.value.replace(/\D/g, '');
    if (digits.length !== 8) { showCepMsg(ui().ordCepInvalid, false); return; }
    showCepMsg(ui().ordCepSearching, true);
    fetch('https://viacep.com.br/ws/' + digits + '/json/')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || data.erro) {
          deliveryInfo = { status: 'err', feeBRL: 0, label: '', cep: digits };
          showCepMsg(ui().ordCepNotFound, false);
          renderCart();
          return;
        }
        var cityNorm = normalizeStr(data.localidade);
        var bairroNorm = normalizeStr(data.bairro);
        var uf = (data.uf || '').toUpperCase();
        var z = D.deliveryZones;
        if (uf === 'PR' && cityNorm === 'curitiba') {
          var fee = z.neighborhoodFees[bairroNorm] || z.defaultCuritibaFeeBRL;
          deliveryInfo = { status: 'ok', feeBRL: fee, label: (data.bairro || 'Curitiba') + ' - Curitiba/PR (' + data.cep + ')', cep: digits };
          showCepMsg('✓ ' + ui().ordCepOkCuritiba + ' ' + deliveryInfo.label + ' · ' + fmtMoney(fee), true);
        } else if (uf === 'PR' && z.rmcCities.some(function (c) { return normalizeStr(c) === cityNorm; })) {
          deliveryInfo = { status: 'ok', feeBRL: z.defaultRmcFeeBRL, label: (data.bairro ? data.bairro + ', ' : '') + data.localidade + '/PR (' + data.cep + ')', cep: digits };
          showCepMsg('✓ ' + ui().ordCepOkRmc + ' ' + deliveryInfo.label + ' · ' + fmtMoney(z.defaultRmcFeeBRL), true);
        } else {
          deliveryInfo = { status: 'out', feeBRL: 0, label: data.localidade + '/' + uf, cep: digits };
          showCepMsg(ui().ordCepOut + ' (' + data.localidade + '/' + uf + ')', false);
        }
        if (pickupCheck && pickupCheck.checked) { pickupCheck.checked = false; pickupMode = false; }
        renderCart();
      })
      .catch(function () {
        deliveryInfo = { status: 'err', feeBRL: 0, label: '', cep: digits };
        showCepMsg(ui().ordCepError, false);
        renderCart();
      });
  }

  if (cepInput) {
    cepInput.addEventListener('input', function () {
      var v = cepInput.value.replace(/\D/g, '').slice(0, 8);
      if (v.length > 5) v = v.slice(0, 5) + '-' + v.slice(5);
      cepInput.value = v;
    });
    cepInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); lookupCep(); } });
  }
  if (cepBtn) cepBtn.addEventListener('click', lookupCep);

  /* ---------- Availability Calendar ---------- */
  var calState = { year: 2026, month: 11 }; // Dec 2026 default
  (function initCalMonth() {
    var now = new Date();
    if (now.getFullYear() > 2026 || (now.getFullYear() === 2026 && now.getMonth() >= 11)) {
      calState.year = now.getFullYear();
      calState.month = now.getMonth();
    }
  })();

  function renderCalendar() {
    var grid = document.getElementById('calGrid');
    var title = document.getElementById('calMonthTitle');
    var selLabel = document.getElementById('calSelectedLabel');
    if (!grid || !title) return;

    var locale = (D.currency[currentLang] || D.currency.pt).locale;
    var first = new Date(calState.year, calState.month, 1);
    try {
      title.textContent = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(first);
    } catch (e) {
      title.textContent = (calState.month + 1) + '/' + calState.year;
    }

    grid.textContent = '';
    ui().calWeekdays.forEach(function (wd) {
      var h = document.createElement('div');
      h.className = 'cal-wd';
      h.textContent = wd;
      grid.appendChild(h);
    });

    var startDay = first.getDay();
    for (var b = 0; b < startDay; b++) {
      var empty = document.createElement('div');
      grid.appendChild(empty);
    }

    var daysInMonth = new Date(calState.year, calState.month + 1, 0).getDate();
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var minDate = new Date(today.getTime());
    minDate.setDate(minDate.getDate() + (D.calendar.leadDays || 0));

    for (var day = 1; day <= daysInMonth; day++) {
      var dt = new Date(calState.year, calState.month, day);
      var iso = toISO(dt);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = String(day);
      var isSun = dt.getDay() === 0;
      var isPast = dt < minDate;
      var isFull = D.calendar.fullDates.indexOf(iso) >= 0;
      var isFew = D.calendar.fewSlotsDates.indexOf(iso) >= 0;
      var cls = 'cal-day ';
      var disabled = false;
      var ariaState = ui().calAvail;
      if (isSun) { cls += 'closed'; disabled = true; ariaState = ui().calClosed; }
      else if (isPast) { cls += 'past'; disabled = true; ariaState = 'indisponível'; }
      else if (isFull) { cls += 'full'; disabled = true; ariaState = ui().calFull; }
      else if (isFew) { cls += 'few'; ariaState = ui().calFew; }
      else { cls += 'avail'; }
      if (iso === selectedDate) cls += ' selected';
      btn.className = cls;
      btn.disabled = disabled;
      btn.setAttribute('aria-disabled', String(disabled));
      btn.setAttribute('aria-label', day + ' — ' + fmtDateISO(iso) + ' (' + ariaState + ')');
      if (!disabled) {
        (function (chosen) {
          btn.addEventListener('click', function () {
            selectedDate = chosen;
            renderCalendar();
          });
        })(iso);
      }
      grid.appendChild(btn);
    }

    if (selLabel) {
      selLabel.textContent = ui().ordDateSelected + ' ' + (selectedDate ? fmtDateISO(selectedDate) : ui().ordDateNone);
    }
  }

  var calPrev = document.getElementById('calPrev');
  var calNext = document.getElementById('calNext');
  if (calPrev) calPrev.addEventListener('click', function () {
    calState.month -= 1;
    if (calState.month < 0) { calState.month = 11; calState.year -= 1; }
    renderCalendar();
  });
  if (calNext) calNext.addEventListener('click', function () {
    calState.month += 1;
    if (calState.month > 11) { calState.month = 0; calState.year += 1; }
    renderCalendar();
  });

  /* ---------- Interactive 3D Cake Configurator + Live Pricing ---------- */
  var cfg = {
    coating: 'chocolate',
    tiers: 2,
    size: 'm',
    batter: 'chocolate',
    filling: 'brigadeiro',
    topper: 'cerejas-ouro'
  };
  var cake3D = null;

  function calcCakePriceBRL() {
    var cc = D.cakeConfig;
    var s = cc.sizes.find(function (x) { return x.id === cfg.size; }) || cc.sizes[0];
    var t = cc.tiers.find(function (x) { return x.count === cfg.tiers; }) || cc.tiers[0];
    var co = cc.coatings.find(function (x) { return x.id === cfg.coating; }) || cc.coatings[0];
    var ba = cc.batters.find(function (x) { return x.id === cfg.batter; }) || cc.batters[0];
    var fi = cc.fillings.find(function (x) { return x.id === cfg.filling; }) || cc.fillings[0];
    var tp = cc.toppers.find(function (x) { return x.id === cfg.topper; }) || cc.toppers[0];
    return cc.basePriceBRL + s.addBRL + t.addBRL + co.addBRL + ba.addBRL + fi.addBRL + tp.addBRL;
  }

  function getCakeSummaryText() {
    var cc = D.cakeConfig;
    var s = cc.sizes.find(function (x) { return x.id === cfg.size; });
    var t = cc.tiers.find(function (x) { return x.count === cfg.tiers; });
    var co = cc.coatings.find(function (x) { return x.id === cfg.coating; });
    var ba = cc.batters.find(function (x) { return x.id === cfg.batter; });
    var fi = cc.fillings.find(function (x) { return x.id === cfg.filling; });
    var tp = cc.toppers.find(function (x) { return x.id === cfg.topper; });
    return [loc(t.label), loc(s.label), loc(co.label), loc(ba.label), loc(fi.label), loc(tp.label)].join(' · ');
  }

  function renderConfiguratorUI() {
    var cc = D.cakeConfig;
    function fillChips(id, items, currentVal, onPick, getKey, showSwatch) {
      var box = document.getElementById(id);
      if (!box) return;
      box.textContent = '';
      items.forEach(function (it) {
        var val = getKey(it);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'opt-chip';
        btn.setAttribute('aria-pressed', String(val === currentVal));
        if (showSwatch) {
          var sw = document.createElement('span');
          sw.className = 'opt-dot';
          sw.style.background = it.swatch || it.color;
          btn.appendChild(sw);
        }
        var lbl = document.createElement('span');
        lbl.textContent = loc(it.label);
        btn.appendChild(lbl);
        btn.addEventListener('click', function () { onPick(val); renderConfiguratorUI(); if (cake3D) cake3D.update(cfg); });
        box.appendChild(btn);
      });
    }
    fillChips('cfgCoatingChips', cc.coatings, cfg.coating, function (v) { cfg.coating = v; }, function (x) { return x.id; }, true);
    fillChips('cfgTierChips', cc.tiers, cfg.tiers, function (v) { cfg.tiers = v; }, function (x) { return x.count; }, false);
    fillChips('cfgSizeChips', cc.sizes, cfg.size, function (v) { cfg.size = v; }, function (x) { return x.id; }, false);
    fillChips('cfgBatterChips', cc.batters, cfg.batter, function (v) { cfg.batter = v; }, function (x) { return x.id; }, false);
    fillChips('cfgFillingChips', cc.fillings, cfg.filling, function (v) { cfg.filling = v; }, function (x) { return x.id; }, false);
    fillChips('cfgTopperChips', cc.toppers, cfg.topper, function (v) { cfg.topper = v; }, function (x) { return x.id; }, false);

    var priceEl = document.getElementById('cfgLivePrice');
    if (priceEl) priceEl.textContent = fmtMoney(calcCakePriceBRL());
  }

  var btnOrderCake = document.getElementById('cfgOrderBtn');
  var btnAddCake = document.getElementById('cfgAddCartBtn');
  function pushConfiguredCake(scrollToOrder) {
    var price = calcCakePriceBRL();
    var summary = getCakeSummaryText();
    var key = 'custom:' + [cfg.size, cfg.tiers, cfg.coating, cfg.batter, cfg.filling, cfg.topper].join('-');
    addToCart({
      key: key,
      name: { pt: 'Bolo Personalizado 3D', en: 'Custom 3D Cake', es: 'Pastel Personalizado 3D' },
      meta: summary,
      priceBRL: price,
      qty: 1
    });
    showToast(ui().cfgAddedToast);
    if (scrollToOrder) {
      var ord = document.getElementById('pedido');
      if (ord) { if (lenis) lenis.scrollTo(ord, { offset: -70 }); else ord.scrollIntoView({ behavior: 'smooth' }); }
    }
  }
  if (btnAddCake) btnAddCake.addEventListener('click', function () { pushConfiguredCake(false); });
  if (btnOrderCake) btnOrderCake.addEventListener('click', function () { pushConfiguredCake(true); });

  /* Lazy-load Three.js when configurator nears viewport (keeps Hero LCP lightning fast) */
  function showCfgFallback() {
    var mount = document.getElementById('cfgCanvasMount');
    if (!mount) return;
    mount.innerHTML =
      '<div style="text-align:center;padding:12px">' +
      '<img src="assets/webp/bolo-chocolate-pro-800.webp" alt="Bolo artesanal da Magic Bakery" style="max-height:260px;margin:0 auto;border-radius:20px;box-shadow:var(--shadow)"/>' +
      '<p style="font-size:.82rem;color:var(--muted);margin:10px 0 0;font-weight:800">' + escapeHtml(ui().fallbackMsg) + '</p>' +
      '</div>';
  }

  function initThreeCake() {
    var cv = document.getElementById('cfgCanvas');
    if (!cv || !window.THREE) { showCfgFallback(); return; }
    var THREE = window.THREE;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch (e) { showCfgFallback(); return; }

    var mobile = window.innerWidth < 760;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.shadowMap.enabled = !mobile;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 2.1, 7.2);

    // Studio 3-point lighting
    scene.add(new THREE.AmbientLight(0xfff1d6, 0.95));
    var key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(4.5, 6.5, 5.5);
    scene.add(key);
    var fill = new THREE.DirectionalLight(0xffb6c1, 0.6);
    fill.position.set(-5, 2.5, 3);
    scene.add(fill);
    var rim = new THREE.DirectionalLight(0xffd27d, 0.75);
    rim.position.set(-2, 4, -5);
    scene.add(rim);

    var rootCake = new THREE.Group();
    scene.add(rootCake);

    // Gold pedestal stand (always present)
    var standMat = new THREE.MeshStandardMaterial({ color: 0xe8b85a, metalness: 0.55, roughness: 0.22 });
    var pedestalMat = new THREE.MeshStandardMaterial({ color: 0xc4913c, metalness: 0.6, roughness: 0.28 });
    var plate = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.9, 0.14, 52), standMat);
    plate.position.y = -0.07;
    rootCake.add(plate);
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 0.56, 36), pedestalMat);
    stem.position.y = -0.42;
    rootCake.add(stem);

    var dynamicGroup = new THREE.Group();
    rootCake.add(dynamicGroup);

    // Orbiting magic sparkles
    var spGeo = new THREE.BufferGeometry();
    var spN = mobile ? 30 : 56;
    var spPos = new Float32Array(spN * 3);
    for (var si = 0; si < spN; si++) {
      var a = (si / spN) * Math.PI * 2;
      var rad = 2.1 + (si % 5) * 0.26;
      spPos[si * 3] = Math.cos(a) * rad;
      spPos[si * 3 + 1] = 0.2 + (si % 7) * 0.42;
      spPos[si * 3 + 2] = Math.sin(a) * rad;
    }
    spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
    var sparkles = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: 0xf2ce84, size: 0.085, transparent: true, opacity: 0.85 }));
    scene.add(sparkles);

    var flameMesh = null;

    function clearGroup(grp) {
      while (grp.children.length) {
        var child = grp.children[0];
        if (child.geometry) child.geometry.dispose();
        if (child.material && child.material.dispose) child.material.dispose();
        grp.remove(child);
      }
    }

    function buildCake(state) {
      clearGroup(dynamicGroup);
      flameMesh = null;
      var co = D.cakeConfig.coatings.find(function (x) { return x.id === state.coating; }) || D.cakeConfig.coatings[0];
      var ba = D.cakeConfig.batters.find(function (x) { return x.id === state.batter; }) || D.cakeConfig.batters[0];
      var coatMat = new THREE.MeshStandardMaterial({ color: co.color, roughness: 0.48, metalness: 0.04 });
      var glazeMat = new THREE.MeshStandardMaterial({ color: co.glaze, roughness: 0.18, metalness: 0.12 });
      var creamMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.42 });
      var innerBandMat = new THREE.MeshStandardMaterial({ color: ba.color, roughness: 0.72 });
      var goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c96c, metalness: 0.75, roughness: 0.18 });
      var berryMat = new THREE.MeshStandardMaterial({ color: 0xc1121f, roughness: 0.22 });
      var leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.55 });
      var brigMat = new THREE.MeshStandardMaterial({ color: 0x3b1d0e, roughness: 0.35 });

      var tierDefs = [
        { r: 1.56, h: 0.86 },
        { r: 1.15, h: 0.76 },
        { r: 0.78, h: 0.66 }
      ];
      var y = 0;
      for (var t = 0; t < state.tiers; t++) {
        var def = tierDefs[t];
        var mesh = new THREE.Mesh(new THREE.CylinderGeometry(def.r * 0.985, def.r, def.h, 52), t === 0 ? coatMat : (t % 2 === 1 ? creamMat : coatMat));
        mesh.position.y = y + def.h / 2;
        dynamicGroup.add(mesh);

        // Subtle batter ribbon peek
        var ribbon = new THREE.Mesh(new THREE.CylinderGeometry(def.r + 0.008, def.r + 0.008, 0.08, 52), innerBandMat);
        ribbon.position.y = y + def.h * 0.48;
        dynamicGroup.add(ribbon);

        // Piped cream collar at base of each tier
        var pipingCount = Math.max(14, Math.round(def.r * 16));
        for (var pi = 0; pi < pipingCount; pi++) {
          var pa = (pi / pipingCount) * Math.PI * 2;
          var puff = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), creamMat);
          puff.position.set(Math.cos(pa) * (def.r * 0.99), y + 0.05, Math.sin(pa) * (def.r * 0.99));
          dynamicGroup.add(puff);
        }

        // Glaze cap + realistic drips
        var cap = new THREE.Mesh(new THREE.CylinderGeometry(def.r + 0.025, def.r + 0.02, 0.12, 52), glazeMat);
        cap.position.y = y + def.h - 0.02;
        dynamicGroup.add(cap);

        if (co.drip) {
          var dCount = Math.max(10, Math.round(def.r * 10));
          for (var di = 0; di < dCount; di++) {
            var da = (di / dCount) * Math.PI * 2 + 0.12;
            var len = 0.16 + ((di * 7 + t * 3) % 4) * 0.09;
            var drip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, len, 10), glazeMat);
            drip.position.set(Math.cos(da) * (def.r + 0.015), y + def.h - 0.07 - len / 2, Math.sin(da) * (def.r + 0.015));
            dynamicGroup.add(drip);
            var dropTip = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), glazeMat);
            dropTip.position.set(Math.cos(da) * (def.r + 0.015), y + def.h - 0.07 - len, Math.sin(da) * (def.r + 0.015));
            dynamicGroup.add(dropTip);
          }
        }
        y += def.h;
      }

      // Top decoration based on chosen topper
      var topR = tierDefs[state.tiers - 1].r * 0.62;
      var topY = y + 0.08;
      if (state.topper === 'morangos') {
        for (var mi = 0; mi < 6; mi++) {
          var ma = (mi / 6) * Math.PI * 2;
          var sb = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 12), berryMat);
          sb.rotation.x = Math.PI;
          sb.position.set(Math.cos(ma) * topR, topY + 0.08, Math.sin(ma) * topR);
          dynamicGroup.add(sb);
          var lf = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.02, 0.05, 6), leafMat);
          lf.position.set(Math.cos(ma) * topR, topY + 0.22, Math.sin(ma) * topR);
          dynamicGroup.add(lf);
        }
      } else if (state.topper === 'brigadeiros') {
        for (var bi = 0; bi < 7; bi++) {
          var ba2 = (bi / 7) * Math.PI * 2;
          var ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), brigMat);
          ball.position.set(bi === 6 ? 0 : Math.cos(ba2) * topR, topY + 0.07, bi === 6 ? 0 : Math.sin(ba2) * topR);
          dynamicGroup.add(ball);
        }
      } else if (state.topper === 'vela-magica') {
        var candle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.56, 14), creamMat);
        candle.position.y = topY + 0.26;
        dynamicGroup.add(candle);
        flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 12), new THREE.MeshBasicMaterial({ color: 0xffc34d }));
        flameMesh.position.y = topY + 0.64;
        dynamicGroup.add(flameMesh);
        var flLight = new THREE.PointLight(0xffaa2e, 1.3, 6);
        flLight.position.set(0, topY + 0.72, 0);
        dynamicGroup.add(flLight);
      } else {
        // Default: fresh cherries ring + center cherry
        for (var ci = 0; ci < 7; ci++) {
          var cang = (ci / 7) * Math.PI * 2;
          var chMesh = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), berryMat);
          chMesh.position.set(Math.cos(cang) * topR, topY + 0.06, Math.sin(cang) * topR);
          dynamicGroup.add(chMesh);
        }
        var centerCherry = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), berryMat);
        centerCherry.position.set(0, topY + 0.1, 0);
        dynamicGroup.add(centerCherry);
      }

      // Smooth center height target
      targetY = (y * 0.45);
    }

    var rotY = 0.4, velY = 0, rotX = 0.18, zoomZ = 7.2, targetZoomZ = 7.2, targetY = 0.7;
    var dragging = false, lastX = 0, lastY = 0, lastInteract = 0, visible = true;

    function resize() {
      var w = cv.clientWidth || 420;
      var h = cv.clientHeight || 330;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    cv.addEventListener('pointerdown', function (e) {
      dragging = true; lastX = e.clientX; lastY = e.clientY; lastInteract = performance.now();
      cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointerup', function () { dragging = false; });
    cv.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      rotY += dx * 0.011;
      velY = dx * 0.011;
      rotX = Math.max(-0.22, Math.min(0.65, rotX + dy * 0.006));
      lastInteract = performance.now();
    });
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      targetZoomZ = Math.max(4.6, Math.min(10.5, targetZoomZ + e.deltaY * 0.004));
      lastInteract = performance.now();
    }, { passive: false });

    var btnZi = document.getElementById('cfgZoomIn');
    var btnZo = document.getElementById('cfgZoomOut');
    var btnZr = document.getElementById('cfgResetView');
    if (btnZi) btnZi.addEventListener('click', function () { targetZoomZ = Math.max(4.6, targetZoomZ - 0.8); lastInteract = performance.now(); });
    if (btnZo) btnZo.addEventListener('click', function () { targetZoomZ = Math.min(10.5, targetZoomZ + 0.8); lastInteract = performance.now(); });
    if (btnZr) btnZr.addEventListener('click', function () { rotY = 0.4; rotX = 0.18; targetZoomZ = 7.2; lastInteract = 0; });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.05 }).observe(cv);
    }

    buildCake(cfg);

    function animate(t) {
      requestAnimationFrame(animate);
      if (!visible || document.hidden) return;
      var s = t * 0.001;
      if (!dragging) {
        if (Math.abs(velY) > 0.0005) { rotY += velY; velY *= 0.92; }
        else if (performance.now() - lastInteract > 2200) rotY += 0.0055;
      }
      zoomZ += (targetZoomZ - zoomZ) * 0.1;
      rootCake.rotation.y = rotY;
      rootCake.rotation.x = rotX;
      rootCake.position.y = Math.sin(s * 1.6) * 0.05;
      camera.position.set(0, targetY + 1.15, zoomZ);
      camera.lookAt(0, targetY * 0.85, 0);
      sparkles.rotation.y = -s * 0.22;
      if (flameMesh) flameMesh.scale.set(1, 0.92 + Math.sin(s * 14) * 0.14, 1);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);

    cake3D = { update: buildCake };
  }

  // Defer loading Three.js until configurator section is close (huge mobile perf win!)
  var cfgSection = document.getElementById('configurador');
  var threeLoading = false;
  function loadThreeNow() {
    if (threeLoading) return;
    threeLoading = true;
    if (window.THREE) { initThreeCake(); return; }
    var sc = document.createElement('script');
    sc.src = 'assets/three.min.js';
    sc.defer = true;
    sc.onload = initThreeCake;
    sc.onerror = showCfgFallback;
    document.head.appendChild(sc);
  }
  if (cfgSection && 'IntersectionObserver' in window) {
    var obs3d = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { obs3d.disconnect(); loadThreeNow(); }
    }, { rootMargin: '80px 0px' });
    obs3d.observe(cfgSection);
    var heroCfgLink = document.querySelector('a[href="#configurador"]');
    if (heroCfgLink) heroCfgLink.addEventListener('click', loadThreeNow, { once: true });
  } else {
    setTimeout(loadThreeNow, 2500);
  }

  /* ---------- Vertical Stories Highlights ---------- */
  var storyModal = document.getElementById('storyModal');
  var storyMedia = document.getElementById('storyMedia');
  var storyBars = document.getElementById('storyBars');
  var storyTitle = document.getElementById('storyTitle');
  var storyCap = document.getElementById('storyCapText');
  var activeStory = null, activeSlide = 0, storyTimer = null;

  function renderStoryRings() {
    var row = document.getElementById('storiesRow');
    if (!row) return;
    row.textContent = '';
    D.stories.forEach(function (st, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'story-ring-btn';
      b.innerHTML = '<div class="story-ring"><img src="' + escapeHtml(st.cover) + '" alt="" width="76" height="76" loading="lazy" decoding="async"/></div><span>' + escapeHtml(loc(st.title)) + '</span>';
      b.addEventListener('click', function () { openStory(i, 0); });
      row.appendChild(b);
    });
  }

  function closeStory() {
    clearTimeout(storyTimer);
    if (storyModal) storyModal.classList.remove('open');
    if (storyMedia) storyMedia.textContent = '';
    document.body.style.overflow = '';
  }

  function openStory(storyIdx, slideIdx) {
    activeStory = D.stories[storyIdx];
    if (!activeStory || !storyModal) return;
    activeSlide = slideIdx;
    storyModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    storyTitle.textContent = loc(activeStory.title);

    storyBars.textContent = '';
    activeStory.slides.forEach(function (_, idx) {
      var bar = document.createElement('div');
      bar.className = 'story-bar';
      var fill = document.createElement('i');
      fill.style.width = idx < activeSlide ? '100%' : '0%';
      bar.appendChild(fill);
      storyBars.appendChild(bar);
    });

    var sl = activeStory.slides[activeSlide];
    storyMedia.textContent = '';
    if (sl.type === 'video') {
      var v = document.createElement('video');
      v.src = sl.src; v.poster = sl.poster || ''; v.autoplay = true; v.muted = true; v.playsInline = true; v.controls = false;
      storyMedia.appendChild(v);
    } else {
      var img = document.createElement('img');
      img.src = sl.img; img.alt = loc(sl.caption);
      storyMedia.appendChild(img);
    }
    storyCap.textContent = loc(sl.caption);

    var curBar = storyBars.children[activeSlide] && storyBars.children[activeSlide].querySelector('i');
    var duration = sl.type === 'video' ? 7500 : 4800;
    if (curBar) {
      requestAnimationFrame(function () {
        curBar.style.transition = 'width ' + duration + 'ms linear';
        curBar.style.width = '100%';
      });
    }
    clearTimeout(storyTimer);
    storyTimer = setTimeout(function () {
      if (activeSlide + 1 < activeStory.slides.length) openStory(storyIdx, activeSlide + 1);
      else if (storyIdx + 1 < D.stories.length) openStory(storyIdx + 1, 0);
      else closeStory();
    }, duration);
  }

  var storyClose = document.getElementById('storyClose');
  var storyPrev = document.getElementById('storyPrevBtn');
  var storyNext = document.getElementById('storyNextBtn');
  if (storyClose) storyClose.addEventListener('click', closeStory);
  if (storyPrev) storyPrev.addEventListener('click', function () {
    if (!activeStory) return;
    var sIdx = D.stories.indexOf(activeStory);
    if (activeSlide > 0) openStory(sIdx, activeSlide - 1);
    else if (sIdx > 0) openStory(sIdx - 1, D.stories[sIdx - 1].slides.length - 1);
  });
  if (storyNext) storyNext.addEventListener('click', function () {
    if (!activeStory) return;
    var sIdx = D.stories.indexOf(activeStory);
    if (activeSlide + 1 < activeStory.slides.length) openStory(sIdx, activeSlide + 1);
    else if (sIdx + 1 < D.stories.length) openStory(sIdx + 1, 0);
    else closeStory();
  });
  if (storyModal) storyModal.addEventListener('click', function (e) { if (e.target === storyModal) closeStory(); });

  /* ---------- Portfolio Carousel + Fullscreen Lightbox ---------- */
  var carTrack = document.querySelector('#folioCar .car-track');
  var carView = document.querySelector('#folioCar .car-view');
  var dotsBox = document.getElementById('folioDots');
  var slides = carTrack ? Array.prototype.slice.call(carTrack.children) : [];
  var carIdx = 0, dots = [];

  function goSlide(n) {
    if (!slides.length) return;
    carIdx = ((n % slides.length) + slides.length) % slides.length;
    carTrack.style.transform = 'translateX(' + (-carIdx * 100) + '%)';
    dots.forEach(function (d, i) {
      d.classList.toggle('on', i === carIdx);
      if (i === carIdx) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
    });
  }
  if (dotsBox && slides.length) {
    slides.forEach(function (_, i) {
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'car-dot';
      d.setAttribute('aria-label', 'Ir para a foto ' + (i + 1));
      d.setAttribute('data-i18n-aria', 'folioGo' + (i + 1));
      d.addEventListener('click', function () { goSlide(i); });
      dotsBox.appendChild(d); dots.push(d);
    });
  }
  var folioPrev = document.getElementById('folioPrev');
  var folioNext = document.getElementById('folioNext');
  if (folioPrev) folioPrev.addEventListener('click', function () { goSlide(carIdx - 1); });
  if (folioNext) folioNext.addEventListener('click', function () { goSlide(carIdx + 1); });
  if (carView) {
    var csx = null;
    carView.addEventListener('pointerdown', function (e) { csx = e.clientX; });
    carView.addEventListener('pointerup', function (e) {
      if (csx === null) return;
      var dx = e.clientX - csx; csx = null;
      if (Math.abs(dx) >= 35) goSlide(carIdx + (dx < 0 ? 1 : -1));
    });
    carView.addEventListener('pointercancel', function () { csx = null; });
  }
  goSlide(0);

  // Fullscreen Lightbox
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var lbCount = document.getElementById('lbCounter');
  var lbIdx = 0;

  function openLb(i) {
    if (!lb || !slides.length) return;
    var doOpen = function () {
      lbIdx = ((i % slides.length) + slides.length) % slides.length;
      var sImg = slides[lbIdx].querySelector('img');
      var sCap = slides[lbIdx].querySelector('.cap-text') || slides[lbIdx].querySelector('figcaption');
      lbImg.src = sImg.currentSrc || sImg.src;
      lbImg.alt = sImg.alt;
      lbCap.textContent = sCap ? sCap.textContent : '';
      lbCount.textContent = (lbIdx + 1) + ' / ' + slides.length;
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
      var closeBtn = document.getElementById('lbClose');
      if (closeBtn) closeBtn.focus();
    };
    if (window.__withViewTransition) window.__withViewTransition(doOpen);
    else doOpen();
  }
  function closeLb() {
    if (!lb) return;
    var doClose = function () {
      lb.classList.remove('open');
      document.body.style.overflow = '';
    };
    if (window.__withViewTransition) window.__withViewTransition(doClose);
    else doClose();
  }
  slides.forEach(function (sl, i) {
    sl.addEventListener('click', function () { openLb(i); });
    sl.setAttribute('tabindex', '0');
    sl.setAttribute('role', 'button');
    sl.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(i); } });
  });
  document.querySelectorAll('.folio-thumb').forEach(function (th, i) {
    th.addEventListener('click', function () { goSlide(i); openLb(i); });
  });
  var lbCloseBtn = document.getElementById('lbClose');
  var lbPrevBtn = document.getElementById('lbPrev');
  var lbNextBtn = document.getElementById('lbNext');
  if (lbCloseBtn) lbCloseBtn.addEventListener('click', closeLb);
  if (lbPrevBtn) lbPrevBtn.addEventListener('click', function () { openLb(lbIdx - 1); });
  if (lbNextBtn) lbNextBtn.addEventListener('click', function () { openLb(lbIdx + 1); });
  if (lb) {
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    var lsx = null;
    lb.addEventListener('pointerdown', function (e) { lsx = e.clientX; });
    lb.addEventListener('pointerup', function (e) {
      if (lsx === null) return;
      var dx = e.clientX - lsx; lsx = null;
      if (Math.abs(dx) >= 40) openLb(lbIdx + (dx < 0 ? 1 : -1));
    });
  }
  window.addEventListener('keydown', function (e) {
    if (lb && lb.classList.contains('open')) {
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') openLb(lbIdx - 1);
      if (e.key === 'ArrowRight') openLb(lbIdx + 1);
    } else if (storyModal && storyModal.classList.contains('open')) {
      if (e.key === 'Escape') closeStory();
      if (e.key === 'ArrowLeft' && storyPrev) storyPrev.click();
      if (e.key === 'ArrowRight' && storyNext) storyNext.click();
    }
  });

  /* ---------- Event Quote Form (No Backend -> WhatsApp) ---------- */
  var budForm = document.getElementById('budgetForm');
  function fillBudgetTypes() {
    var sel = document.getElementById('budType');
    if (!sel) return;
    var cur = sel.selectedIndex;
    sel.textContent = '';
    ui().budTypes.forEach(function (t) {
      var o = document.createElement('option');
      o.value = t; o.textContent = t;
      sel.appendChild(o);
    });
    if (cur >= 0 && cur < sel.options.length) sel.selectedIndex = cur;
  }
  if (budForm) {
    var budDateEl = document.getElementById('budDate');
    if (budDateEl) {
      var minD = new Date(); minD.setDate(minD.getDate() + (D.calendar.leadDays || 1));
      budDateEl.min = toISO(minD);
    }
    budForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var nm = document.getElementById('budName');
      var dt = document.getElementById('budDate');
      var tp = document.getElementById('budType');
      var gs = document.getElementById('budGuests');
      var ms = document.getElementById('budMessage');
      var st = document.getElementById('budStatus');
      var ok = true;
      function setErr(el, errId, msg) {
        var er = document.getElementById(errId);
        if (msg) { ok = false; el.setAttribute('aria-invalid', 'true'); if (er) er.textContent = msg; }
        else { el.removeAttribute('aria-invalid'); if (er) er.textContent = ''; }
      }
      setErr(nm, 'errBudName', nm.value.trim().length >= 2 ? '' : ui().budErrName);
      setErr(dt, 'errBudDate', (dt.value && !isPastOrSunday(dt.value)) ? '' : ui().budErrDate);
      setErr(gs, 'errBudGuests', (Number(gs.value) >= 1) ? '' : ui().budErrGuests);
      if (!ok) return;
      var msgLines = currentLang === 'en'
        ? ['Hi, Nicky! I would like a quote for an event 🎂', 'Name: ' + nm.value.trim(), 'Event date: ' + fmtDateISO(dt.value), 'Sweet type: ' + tp.value, 'Guests: ' + gs.value, ms.value.trim() ? 'Details: ' + ms.value.trim() : '']
        : currentLang === 'es'
        ? ['¡Hola, Nicky! Quisiera un presupuesto para un evento 🎂', 'Nombre: ' + nm.value.trim(), 'Fecha del evento: ' + fmtDateISO(dt.value), 'Tipo de dulce: ' + tp.value, 'Invitados: ' + gs.value, ms.value.trim() ? 'Detalles: ' + ms.value.trim() : '']
        : ['Olá, Nicky! Gostaria de um orçamento para evento 🎂', 'Nome: ' + nm.value.trim(), 'Data do evento: ' + fmtDateISO(dt.value), 'Tipo de doce: ' + tp.value, 'Nº de convidados: ' + gs.value, ms.value.trim() ? 'Detalhes: ' + ms.value.trim() : ''];
      if (st) st.textContent = ui().budSent;
      window.open(waUrl(msgLines.filter(Boolean).join('\n')), '_blank', 'noopener,noreferrer');
    });
  }

  /* ---------- Conversational Order Guide Widget (100% JS, no AI) ---------- */
  var chatFab = document.getElementById('chatFab');
  var chatPanel = document.getElementById('chatPanel');
  var chatClose = document.getElementById('chatClose');
  var chatBody = document.getElementById('chatBody');
  var chatInput = document.getElementById('chatInput');
  var chatSend = document.getElementById('chatSend');
  var chatState = { step: 0, answers: {} };

  function chatSteps() {
    if (currentLang === 'en') return [
      { key: 'occasion', q: 'Hi! What occasion are we sweetening? ✨', opts: ['Birthday', 'Christmas / Holidays', 'Wedding', 'Gift', 'Just craving!'] },
      { key: 'date', q: 'When do you need it? (e.g. 2026-12-28)', opts: ['This week', 'Next weekend', 'Dec 30', 'I will pick later'] },
      { key: 'size', q: 'What size / portion fits best?', opts: ['Gift / Small', '~10 slices', '~20 slices', '35+ / Party table'] },
      { key: 'flavor', q: 'Favorite flavor(s)?', opts: ['Chocolate', 'Strawberry', 'Pistachio', 'Dulce de leche', 'Red Velvet'] },
      { key: 'name', q: 'Almost done! What is your name?', opts: [] }
    ];
    if (currentLang === 'es') return [
      { key: 'occasion', q: '¡Hola! ¿Qué ocasión vamos a endulzar? ✨', opts: ['Cumpleaños', 'Navidad / Fin de año', 'Boda', 'Regalo', '¡Solo antojo!'] },
      { key: 'date', q: '¿Para qué fecha lo necesitas?', opts: ['Esta semana', 'Próximo fin de semana', '30/12', 'Decido después'] },
      { key: 'size', q: '¿Qué tamaño o cantidad?', opts: ['Regalo / Pequeño', '~10 porciones', '~20 porciones', '35+ / Mesa de fiesta'] },
      { key: 'flavor', q: '¿Qué sabores prefieres?', opts: ['Chocolate', 'Fresa', 'Pistacho', 'Dulce de leche', 'Red Velvet'] },
      { key: 'name', q: '¡Casi listo! ¿Cómo te llamas?', opts: [] }
    ];
    return [
      { key: 'occasion', q: 'Oi! Qual ocasião vamos adoçar? ✨', opts: ['Aniversário', 'Natal / Fim de ano', 'Casamento', 'Presente', 'Só vontade de doce!'] },
      { key: 'date', q: 'Para qual data você precisa?', opts: ['Esta semana', 'Próximo fim de semana', '30/12', 'Combino depois'] },
      { key: 'size', q: 'Qual tamanho combina melhor?', opts: ['Presente / Individual', '~10 fatias', '~20 fatias', '35+ / Mesa de festa'] },
      { key: 'flavor', q: 'Qual sabor favorito?', opts: ['Chocolate', 'Morango', 'Pistache', 'Doce de leite', 'Red Velvet'] },
      { key: 'name', q: 'Quase pronto! Qual o seu nome?', opts: [] }
    ];
  }

  function addBubble(text, who) {
    var b = document.createElement('div');
    b.className = 'bubble ' + who;
    b.textContent = text;
    chatBody.appendChild(b);
    chatBody.scrollTop = chatBody.scrollHeight;
  }

  function renderChatStep() {
    var steps = chatSteps();
    if (chatState.step >= steps.length) {
      var a = chatState.answers;
      var msg = (currentLang === 'en'
        ? 'Hi, Nicky! I used the Magic Order Guide 🧁\nName: ' + (a.name || '-') + '\nOccasion: ' + a.occasion + '\nDate: ' + a.date + '\nSize: ' + a.size + '\nFlavor: ' + a.flavor
        : currentLang === 'es'
        ? '¡Hola, Nicky! Usé la Guía Mágica de Encargo 🧁\nNombre: ' + (a.name || '-') + '\nOcasión: ' + a.occasion + '\nFecha: ' + a.date + '\nTamaño: ' + a.size + '\nSabor: ' + a.flavor
        : 'Olá, Nicky! Usei o Guia Mágico de Encomenda 🧁\nNome: ' + (a.name || '-') + '\nOcasião: ' + a.occasion + '\nData: ' + a.date + '\nTamanho: ' + a.size + '\nSabor: ' + a.flavor);
      addBubble(currentLang === 'en' ? 'Perfect! Your summary is ready 🎉' : currentLang === 'es' ? '¡Perfecto! Tu resumen está listo 🎉' : 'Perfeito! Seu pedido está prontinho 🎉', 'bot');
      var wrap = document.createElement('div');
      wrap.className = 'chat-quick';
      var waB = document.createElement('a');
      waB.className = 'btn btn-wa btn-sm';
      waB.href = waUrl(msg); waB.target = '_blank'; waB.rel = 'noopener noreferrer';
      waB.textContent = '💬 ' + ui().ordSendWa;
      var rst = document.createElement('button');
      rst.type = 'button'; rst.className = 'chat-chip';
      rst.textContent = '↻ ' + ui().chatRestart;
      rst.addEventListener('click', resetChat);
      wrap.appendChild(waB); wrap.appendChild(rst);
      chatBody.appendChild(wrap);
      chatBody.scrollTop = chatBody.scrollHeight;
      return;
    }
    var st = steps[chatState.step];
    addBubble(st.q, 'bot');
    if (st.opts.length) {
      var qrow = document.createElement('div');
      qrow.className = 'chat-quick';
      st.opts.forEach(function (op) {
        var c = document.createElement('button');
        c.type = 'button'; c.className = 'chat-chip'; c.textContent = op;
        c.addEventListener('click', function () {
          qrow.remove();
          answerChat(op);
        });
        qrow.appendChild(c);
      });
      chatBody.appendChild(qrow);
      chatBody.scrollTop = chatBody.scrollHeight;
    }
  }

  function answerChat(val) {
    var clean = String(val || '').trim();
    if (!clean) return;
    var steps = chatSteps();
    if (chatState.step >= steps.length) return;
    addBubble(clean, 'user');
    chatState.answers[steps[chatState.step].key] = clean;
    chatState.step += 1;
    setTimeout(renderChatStep, 220);
  }

  function resetChat() {
    chatState = { step: 0, answers: {} };
    if (chatBody) chatBody.textContent = '';
    renderChatStep();
  }

  if (chatFab && chatPanel) {
    chatFab.addEventListener('click', function () {
      var open = chatPanel.classList.toggle('open');
      chatFab.setAttribute('aria-expanded', String(open));
      if (open && chatBody && !chatBody.children.length) resetChat();
    });
  }
  if (chatClose && chatPanel) chatClose.addEventListener('click', function () { chatPanel.classList.remove('open'); if (chatFab) chatFab.setAttribute('aria-expanded', 'false'); });
  if (chatSend && chatInput) {
    chatSend.addEventListener('click', function () { answerChat(chatInput.value); chatInput.value = ''; });
    chatInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); answerChat(chatInput.value); chatInput.value = ''; } });
  }

  /* ---------- Complete Trilingual i18n (PT-BR / EN / ES) ---------- */
  var EN = window.MAGIC_I18N_EN || {};
  var ES = window.MAGIC_I18N_ES || {};
  var KINDS = [['data-i18n', 'html'], ['data-i18n-aria', 'aria-label'], ['data-i18n-title', 'title'], ['data-i18n-alt', 'alt'], ['data-i18n-href', 'href'], ['data-i18n-content', 'content'], ['data-i18n-placeholder', 'placeholder']];
  var HTML_KEYS = { heroH1: 1, aboutP2: 1, faq1P: 1, footCol1: 1, creditsBy: 1 };
  var entries = [];

  KINDS.forEach(function (k) {
    document.querySelectorAll('[' + k[0] + ']').forEach(function (el) {
      var key = el.getAttribute(k[0]);
      entries.push({
        el: el, kind: k[1], key: key,
        pt: k[1] === 'html' ? ((el.tagName === 'TITLE' || !HTML_KEYS[key]) ? el.textContent : el.innerHTML) : el.getAttribute(k[1])
      });
    });
  });

  var ORDER = ['pt', 'en', 'es'];
  var HTML_LANG = { pt: 'pt-BR', en: 'en', es: 'es' };
  var CODE = { pt: 'PT-BR', en: 'EN', es: 'ES' };
  var NEXT = {
    pt: { title: 'Traduzir para o inglês', aria: 'Traduzir a página para o inglês' },
    en: { title: 'Translate to Spanish', aria: 'Translate the page to Spanish' },
    es: { title: 'Volver al portugués', aria: 'Cambiar la página a portugués' }
  };

  function getUiVal(lang, key) {
    if (D.ui[lang] && D.ui[lang][key] != null && typeof D.ui[lang][key] === 'string') return D.ui[lang][key];
    return null;
  }

  function applyLang(lang) {
    currentLang = lang;
    var dict = lang === 'en' ? EN : lang === 'es' ? ES : null;
    entries.forEach(function (e) {
      var v = lang === 'pt' ? (getUiVal('pt', e.key) || e.pt) : (getUiVal(lang, e.key) || (dict && dict[e.key]));
      if (v == null) return;
      if (e.kind === 'html') {
        if (e.el.tagName === 'TITLE' || !HTML_KEYS[e.key]) e.el.textContent = v;
        else e.el.innerHTML = v;
      } else {
        e.el.setAttribute(e.kind, v);
      }
    });
    root.setAttribute('lang', HTML_LANG[lang]);
    var codeEl = document.getElementById('langCode');
    if (codeEl) codeEl.textContent = CODE[lang];
    var btnLang = document.getElementById('btnLang');
    if (btnLang) {
      btnLang.setAttribute('title', NEXT[lang].title);
      btnLang.setAttribute('aria-label', CODE[lang] + ' — ' + NEXT[lang].aria);
    }
    renderCatalog();
    renderCart();
    renderCalendar();
    renderConfiguratorUI();
    renderStoryRings();
    fillBudgetTypes();
    if (chatPanel && chatPanel.classList.contains('open')) resetChat();
    // Update dynamic OG / Twitter tags too
    var ogT = document.querySelector('meta[property="og:title"]');
    var ogD = document.querySelector('meta[property="og:description"]');
    var twT = document.querySelector('meta[name="twitter:title"]');
    var twD = document.querySelector('meta[name="twitter:description"]');
    if (ogT) ogT.setAttribute('content', document.title);
    if (twT) twT.setAttribute('content', document.title);
    var md = document.querySelector('meta[name="description"]');
    if (md && ogD) ogD.setAttribute('content', md.getAttribute('content'));
    if (md && twD) twD.setAttribute('content', md.getAttribute('content'));
  }

  var btnLang = document.getElementById('btnLang');
  if (btnLang) btnLang.addEventListener('click', function () {
    var next = ORDER[(ORDER.indexOf(currentLang) + 1) % ORDER.length];
    if (window.__withViewTransition) window.__withViewTransition(function () { applyLang(next); });
    else applyLang(next);
  });

  /* ---------- PWA Registration + Safe Update + Install Prompt ---------- */
  var deferredPrompt = null;
  var pwaInstallBtn = document.getElementById('pwaInstallBtn');
  var pwaBanner = document.getElementById('pwaBanner');
  var pwaReloadBtn = document.getElementById('pwaReloadBtn');

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (pwaInstallBtn) pwaInstallBtn.style.display = 'inline-flex';
  });
  if (pwaInstallBtn) pwaInstallBtn.addEventListener('click', function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.finally(function () {
      deferredPrompt = null;
      pwaInstallBtn.style.display = 'none';
    });
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        if (reg.waiting && pwaBanner) pwaBanner.classList.add('show');
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller && pwaBanner) {
              pwaBanner.classList.add('show');
            }
          });
        });
      }).catch(function () {});
      if (pwaReloadBtn) pwaReloadBtn.addEventListener('click', function () {
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (reg && reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        });
        window.location.reload();
      });
    });
  }

  /* ---------- Initial Hydration (chunked micro-tasks so main thread never blocks!) ---------- */
  var hydrateTasks = [renderCart, renderConfiguratorUI, renderStoryRings, renderCatalog, renderCalendar, fillBudgetTypes];
  function runHydrateQueue(i) {
    if (i >= hydrateTasks.length) return;
    setTimeout(function () {
      try { hydrateTasks[i](); } catch (e) {}
      runHydrateQueue(i + 1);
    }, i === 0 ? 40 : 50);
  }
  runHydrateQueue(0);
  var motionStarted = false;
  window.__initMotionNow = function () {
    if (motionStarted) return;
    motionStarted = true;
    initMotion();
  };
  if (prefersReduced) {
    window.__initMotionNow();
  } else if (window.gsap && window.ScrollTrigger) {
    window.__initMotionNow();
  }
})();

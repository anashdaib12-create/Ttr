/* =========================================================
   مطعم الذوق التقليدي – TTR
   script.js  (JavaScript فقط – بدون مكتبات)
   ========================================================= */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }

  /* ---------- 1) Scroll Reveal ---------- */
  function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;

    // لو المستخدم يفضّل تقليل الحركة أو المتصفح قديم: أظهر كل شيء فوراً
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.remove('reveal'); });
      return;
    }

    var STEP = 80;      // الفرق بين كل عنصر في المجموعة (Stagger)
    var MAX_STEPS = 6;  // حتى لا يطول الانتظار

    function finish(el) {
      // بعد انتهاء الحركة نزيل كلاسات الأنيميشن حتى تعمل تأثيرات hover بشكل طبيعي
      el.classList.remove('reveal', 'is-visible');
      el.style.removeProperty('--rv-delay');
    }

    var io = new IntersectionObserver(function (entries) {
      var visible = entries.filter(function (e) { return e.isIntersecting; });
      if (!visible.length) return;

      // ترتيب العناصر حسب مكانها على الشاشة (من فوق لتحت، ومن اليمين لليسار)
      visible.sort(function (a, b) {
        var ra = a.boundingClientRect, rb = b.boundingClientRect;
        if (Math.abs(ra.top - rb.top) > 8) return ra.top - rb.top;
        return rb.left - ra.left;
      });

      visible.forEach(function (entry, i) {
        var el = entry.target;
        var delay = Math.min(i, MAX_STEPS) * STEP;
        el.style.setProperty('--rv-delay', delay + 'ms');
        el.classList.add('is-visible');
        io.unobserve(el); // الحركة تعمل مرة واحدة فقط

        var done = false;
        var end = function (ev) {
          if (done || (ev && ev.target !== el)) return;
          done = true;
          el.removeEventListener('transitionend', end);
          finish(el);
        };
        el.addEventListener('transitionend', end);
        setTimeout(end, 700 + delay + 200); // احتياط
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 2) الهيدر عند التمرير ---------- */
  function initHeader() {
    var header = $('#header');
    var toggle = $('#navToggle');
    var ticking = false;
    function update() {
      header.classList.toggle('is-scrolled', window.scrollY > 20);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();

    // إغلاق قائمة الجوال عند الضغط على أي رابط
    $$('.nav a').forEach(function (a) {
      a.addEventListener('click', function () { if (toggle) toggle.checked = false; });
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle) toggle.checked = false;
    });

    // تمييز الرابط النشط في القائمة
    if (!('IntersectionObserver' in window)) return;
    var links = {};
    $$('.nav a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && links[en.target.id]) {
          $$('.nav a.is-active').forEach(function (x) { x.classList.remove('is-active'); });
          links[en.target.id].classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* ---------- 3) تبويبات المنيو + البحث ---------- */
  function initMenu() {
    var tabsWrap = $('#menuTabs');
    if (!tabsWrap) return;
    var tabs = $$('.tab', tabsWrap);
    var cats = $$('.cat');
    var clickLock = false;

    function setActive(id) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-tab') === id;
        t.classList.toggle('is-active', on);
        if (on) {
          // حرّك شريط التبويبات ليظهر التبويب النشط
          var wrapRect = tabsWrap.getBoundingClientRect();
          var tRect = t.getBoundingClientRect();
          var offset = (tRect.left + tRect.width / 2) - (wrapRect.left + wrapRect.width / 2);
          tabsWrap.scrollBy({ left: offset, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      });
    }

    function barOffset() {
      var bar = $('#menuBar');
      var h = parseInt(getComputedStyle(root).getPropertyValue('--header-h'), 10) || 70;
      return h + (bar ? bar.offsetHeight : 0) + 8;
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function (e) {
        var target = doc.getElementById(t.getAttribute('data-tab'));
        if (!target) return;
        e.preventDefault();
        clickLock = true;
        setActive(target.id);
        var y = target.getBoundingClientRect().top + window.scrollY - barOffset();
        window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
        setTimeout(function () { clickLock = false; }, 900);
      });
    });

    // scroll-spy للأقسام
    var current = null;
    function onScroll() {
      if (clickLock) return;
      var line = barOffset() + 40;
      var found = null;
      for (var i = 0; i < cats.length; i++) {
        if (cats[i].hidden) continue;
        if (cats[i].getBoundingClientRect().top <= line) found = cats[i].id;
      }
      if (!found) { var first = cats.filter(function (c) { return !c.hidden; })[0]; found = first && first.id; }
      if (found && found !== current) { current = found; setActive(found); }
    }
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { onScroll(); ticking = false; }); }
    }, { passive: true });
    onScroll();

    // البحث (يتجاهل الهمزات والتشكيل)
    var input = $('#menuSearch');
    var empty = $('#menuEmpty');
    function norm(s) {
      return (s || '').toLowerCase()
        .replace(/[ً-ْـ]/g, '')
        .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    }
    var dishes = $$('.dish').map(function (d) { return { el: d, key: norm(d.getAttribute('data-search')) }; });

    if (input) input.addEventListener('input', function () {
      var q = norm(input.value.trim());
      var any = false;
      dishes.forEach(function (d) {
        var show = !q || d.key.indexOf(q) !== -1;
        d.el.hidden = !show;
        if (show) d.el.classList.remove('reveal'); // لا تخفي نتائج البحث
      });
      cats.forEach(function (c) {
        var has = $$('.dish', c).some(function (d) { return !d.hidden; });
        c.hidden = !has;
        if (has) any = true;
        var head = $('.cat__head', c); if (head && has) head.classList.remove('reveal');
      });
      tabs.forEach(function (t) {
        var c = doc.getElementById(t.getAttribute('data-tab'));
        t.hidden = c ? c.hidden : false;
      });
      if (empty) empty.hidden = any;
      current = null; onScroll();
    });
  }

  /* ---------- 4) روابط تطبيقات التوصيل حسب الجهاز ---------- */
  function initAppLinks() {
    var ua = navigator.userAgent || '';
    var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isAndroid = /Android/i.test(ua);
    $$('.app-link').forEach(function (a) {
      if (isIOS && a.dataset.ios) a.href = a.dataset.ios;
      else if (isAndroid && a.dataset.android) a.href = a.dataset.android;
    });
  }

  /* ---------- 5) نافذة "اطلب أونلاين" (مثل قوقل ماب) ---------- */
  function initOrderSheet() {
    var sheet = $('#orderSheet');
    if (!sheet) return;
    var lastFocus = null;

    function open(e) {
      if (e) e.preventDefault();
      var toggle = $('#navToggle'); if (toggle) toggle.checked = false;
      lastFocus = doc.activeElement;
      sheet.hidden = false;
      doc.body.classList.add('no-scroll');
      var closeBtn = $('.sheet__close', sheet); if (closeBtn) closeBtn.focus();
    }
    function close() {
      sheet.hidden = true;
      doc.body.classList.remove('no-scroll');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    $$('[data-open-order]').forEach(function (b) { b.addEventListener('click', open); });
    $$('[data-close-order]', sheet).forEach(function (b) { b.addEventListener('click', close); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) close(); });

    // استلام / توصيل
    var modes = $$('.sheet__toggle button', sheet);
    modes.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-mode');
        modes.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
          b.textContent = (on ? '✓ ' : '') + (b.getAttribute('data-mode') === 'pickup' ? 'استلام' : 'توصيل');
        });
        $$('small[data-eta]', sheet).forEach(function (s) {
          s.textContent = mode === 'pickup' ? s.getAttribute('data-eta') : 'توصيل لباب البيت';
        });
      });
    });
  }

  /* ---------- 6) سلايدر صور العملاء + عارض الصور ---------- */
  function initGallery() {
    var marquee = $('.marquee');
    if (marquee) {
      // إيقاف مؤقت عند اللمس على الجوال
      marquee.addEventListener('touchstart', function () { marquee.classList.add('is-paused'); }, { passive: true });
      marquee.addEventListener('touchend', function () {
        setTimeout(function () { marquee.classList.remove('is-paused'); }, 1500);
      }, { passive: true });
      // إيقاف الحركة عندما يكون القسم خارج الشاشة (توفير بطارية)
      if ('IntersectionObserver' in window) {
        var track = $('.marquee__track', marquee);
        new IntersectionObserver(function (en) {
          track.style.animationPlayState = en[0].isIntersecting ? '' : 'paused';
        }).observe(marquee);
      }
    }

    var lb = $('#lightbox');
    if (!lb) return;
    var img = $('#lightboxImg'), cap = $('#lightboxCap');
    var lastFocus = null;
    function open(src, text) {
      lastFocus = doc.activeElement;
      img.src = src; img.alt = text || ''; cap.textContent = text || '';
      lb.hidden = false; doc.body.classList.add('no-scroll');
      $('.lightbox__close', lb).focus();
    }
    function close() {
      lb.hidden = true; img.src = ''; doc.body.classList.remove('no-scroll');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    $$('.shot__btn').forEach(function (b) {
      b.addEventListener('click', function () { open(b.getAttribute('data-full'), b.getAttribute('data-cap')); });
    });
    // تكبير صور المنيو
    $$('.dish__media').forEach(function (m) {
      m.addEventListener('click', function () {
        var i = $('img', m); var name = $('.dish__name', m.parentNode);
        open(i.currentSrc || i.src, name ? name.textContent : i.alt);
      });
    });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('.lightbox__close')) close(); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) close(); });
  }

  /* ---------- 7) مفتوح الآن / مغلق (بتوقيت الرياض) ---------- */
  function initOpenStatus() {
    var badges = $$('[data-open-badge]');
    if (!badges.length) return;
    function riyadhMinutes() {
      try {
        var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
        var h = 0, m = 0;
        parts.forEach(function (p) { if (p.type === 'hour') h = +p.value; if (p.type === 'minute') m = +p.value; });
        return (h % 24) * 60 + m;
      } catch (e) {
        var d = new Date(); return ((d.getUTCHours() + 3) % 24) * 60 + d.getUTCMinutes();
      }
    }
    function update() {
      var t = riyadhMinutes();
      // يفتح 12:00 ظهراً (720) ويغلق 12:30 بعد منتصف الليل (30)
      var open = t >= 720 || t < 30;
      badges.forEach(function (b) {
        b.hidden = false;
        b.textContent = open ? 'مفتوح الآن' : 'مغلق حالياً';
        b.classList.toggle('is-closed', !open);
      });
    }
    update();
    setInterval(update, 60000);
  }

  function init() {
    var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
    initHeader();
    initMenu();
    initAppLinks();
    initOrderSheet();
    initGallery();
    initOpenStatus();
    initReveal();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();

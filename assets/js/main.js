(function () {
  var html = document.documentElement;
  var titles = { ar: document.title, en: html.getAttribute('data-title-en') || document.title };

  function setLang(lang, save) {
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = titles[lang];
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.textContent = lang === 'ar' ? 'EN' : 'عربي';
      b.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    });
    document.querySelectorAll('[data-ph-ar]').forEach(function (el) {
      el.placeholder = el.getAttribute('data-ph-' + lang);
    });
    if (save) { try { localStorage.setItem('mz-lang', lang); } catch (e) {} }
  }

  // Bilingual toggle only on pages that carry both languages; one-language pages link to their counterpart.
  if (html.hasAttribute('data-title-en')) {
    var saved = null;
    try { saved = localStorage.getItem('mz-lang'); } catch (e) {}
    if (saved === 'en' || /[?&]lang=en\b/.test(location.search)) setLang('en', false); else setLang('ar', false);
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.addEventListener('click', function () { setLang(html.lang === 'ar' ? 'en' : 'ar', true); });
    });
  }

  var mb = document.querySelector('.menu-btn'), menu = document.getElementById('menu');
  if (mb && menu) {
    mb.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // contact form -> WhatsApp
  var form = document.getElementById('wa-form');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = form.elements, ar = html.lang === 'ar';
      var lines = [
        (ar ? 'الاسم: ' : 'Name: ') + f.name.value.trim(),
        (ar ? 'الجوال: ' : 'Phone: ') + f.phone.value.trim(),
        f.area.value.trim() ? (ar ? 'المنطقة: ' : 'Area: ') + f.area.value.trim() : '',
        (ar ? 'الرسالة: ' : 'Message: ') + f.message.value.trim()
      ].filter(Boolean).join('\n');
      window.open('https://wa.me/971541541544?text=' + encodeURIComponent(lines), '_blank', 'noopener');
    });
  }
})();

/* GA4: contact & form click events */
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || typeof gtag !== 'function') return;
    var h = a.getAttribute('href') || '', ev = null, p = {link_url: h};
    if (/wa\.me|whatsapp/i.test(h)) ev = 'whatsapp_click';
    else if (/^tel:/i.test(h)) ev = 'phone_click';
    else if (/^mailto:/i.test(h)) ev = 'email_click';
    else if (/script\.google\.com/.test(h)) {
      ev = /p=order/.test(h) ? 'order_form_open' : /p=reg/.test(h) ? 'register_form_open' : 'staff_login_click';
    } else if (/maps\.app\.goo\.gl|google\.[a-z.]+\/maps/.test(h)) ev = 'map_click';
    if (ev) { p.page = location.pathname; gtag('event', ev, p); }
  });
})();

/* 3D tilt for product images (mouse hover or touch) */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.tilt, .tilt-soft').forEach(function (el) {
    var soft = el.classList.contains('tilt-soft'), max = soft ? 6 : 14, raf = 0;
    function move(e) {
      if (soft && e.pointerType === 'touch') return;
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        el.classList.add('is-tilting');
        el.style.setProperty('--gx', (x * 100) + '%'); el.style.setProperty('--gy', (y * 100) + '%');
        el.style.transform = 'perspective(900px) rotateX(' + ((0.5 - y) * max).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * max).toFixed(2) + 'deg)' + (soft ? '' : ' scale(1.04)');
      });
    }
    function reset() { cancelAnimationFrame(raf); el.classList.remove('is-tilting'); el.style.transform = ''; }
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerdown', move);
    el.addEventListener('pointerleave', reset);
    el.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') setTimeout(reset, 350); });
    el.addEventListener('pointercancel', reset);
  });
})();

/* Flip book on the coupons page */
(function () {
  document.querySelectorAll('[data-fbook]').forEach(function (bk) {
    var pages = [].slice.call(bk.querySelectorAll('.fb-page')), n = pages.length, idx = 0;
    var ar = (document.documentElement.lang || '').indexOf('ar') === 0;
    var cap = bk.querySelector('.fb-cap'), cnt = bk.querySelector('.fb-count');
    var prevB = bk.querySelector('[data-fb-prev]'), nextB = bk.querySelector('[data-fb-next]');
    pages.forEach(function (p, i) { p.style.zIndex = String(n - i); });
    function ui() {
      var p = pages[Math.min(idx, n - 1)];
      cap.textContent = p.getAttribute(ar ? 'data-cap-ar' : 'data-cap-en');
      cnt.textContent = (idx + 1) + ' / ' + n;
      prevB.disabled = idx === 0; nextB.disabled = idx >= n - 1;
      bk.classList.toggle('is-open', idx > 0);
    }
    function next() { if (idx < n - 1) { pages[idx].classList.add('flipped'); idx++; ui(); } }
    function prev() { if (idx > 0) { idx--; pages[idx].classList.remove('flipped'); ui(); } }
    nextB.addEventListener('click', next); prevB.addEventListener('click', prev);
    var stage = bk.querySelector('.fb-stage'), sx = null, sy = null;
    stage.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); return; }
      var r = stage.getBoundingClientRect();
      ((e.clientX - r.left) / r.width < 0.3) ? prev() : next();
    });
    bk.tabIndex = 0;
    bk.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { ar ? prev() : next(); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { ar ? next() : prev(); e.preventDefault(); }
    });
    ui();
  });
})();

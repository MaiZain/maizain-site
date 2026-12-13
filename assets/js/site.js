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

;
/* MaiZain app pages: system frames, balance (/b), order tracking (/track). Needs config.js. */
(function () {
  var M = window.MZ || {};
  /* The page's <meta name="mz-exec"> is the source of truth for the system link; config.js is the fallback. */
  (function () {
    var m = document.querySelector('meta[name="mz-exec"]');
    var v = m && (m.getAttribute('content') || '').trim();
    if (v && /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(v)) M.EXEC = v;
  })();
  var AR = (document.documentElement.lang || '').indexOf('ar') === 0;
  function T(a, e) { return AR ? a : e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function ga(name, params) { try { if (typeof gtag === 'function') gtag('event', name, params || {}); } catch (e) {} }
  function waLink(num, text) { return 'https://wa.me/' + (num || M.WA) + (text ? '?text=' + encodeURIComponent(text) : ''); }
  var WA_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>';

  /* Language switch keeps the query string (codes, refs) and remembers the choice. */
  document.querySelectorAll('a.lang-btn').forEach(function (a) {
    if (location.search) a.setAttribute('href', a.getAttribute('href').split('?')[0] + location.search);
    a.addEventListener('click', function () {
      try { localStorage.setItem('mz-lang', /^ar\//.test(a.getAttribute('href')) ? 'ar' : 'en'); } catch (e) {}
    });
  });

  /* JSONP call to the system (works across origins, no CORS needed). */
  function api(params, cb) {
    var name = 'mzcb' + Date.now() + Math.floor(Math.random() * 1e4), done = false, s = document.createElement('script');
    var q = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    var timer = setTimeout(function () { finish({ok: false, error: 'timeout', slow: true}); }, M.SLOW_MS || 15000);
    function finish(d) { if (done) return; done = true; clearTimeout(timer); try { delete window[name]; } catch (e) { window[name] = undefined; } if (s.parentNode) s.parentNode.removeChild(s); cb(d || {ok: false}); }
    window[name] = function (d) { finish(d); };
    s.onerror = function () { finish({ok: false, error: 'network'}); };
    s.src = M.EXEC + '?' + q + '&callback=' + name;
    document.head.appendChild(s);
  }

  function isSystemOrigin(o) { return /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com$/i.test(o || ''); }

  /* ---------- System frames ---------- */
  function mountFrame(box, query) {
    var full = box.hasAttribute('data-full');
    var q = query != null ? query : location.search;
    if (!q || q === '?') q = box.getAttribute('data-default') || '';
    var f = document.createElement('iframe');
    f.src = M.EXEC + q;
    f.title = box.getAttribute('data-title') || 'MaiZain';
    f.setAttribute('allow', 'geolocation; camera; microphone; clipboard-read; clipboard-write; fullscreen');
    f.className = 'mz-iframe';
    if (!full) f.style.height = (box.getAttribute('data-h') || '900') + 'px';
    var ready = false;
    function setReady() { if (ready) return; ready = true; box.classList.add('is-ready'); box.classList.remove('is-slow'); }
    f.addEventListener('load', function () { setTimeout(setReady, 4000); });
    setTimeout(function () { if (!ready) box.classList.add('is-slow'); }, M.SLOW_MS || 15000);
    box.appendChild(f);
    window.addEventListener('message', function (e) {
      if (!isSystemOrigin(e.origin)) return;
      var d = e.data;
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
      if (!d || typeof d.type !== 'string') return;
      if (d.type === 'mz:height') {
        setReady();
        var h = parseInt(d.h, 10);
        if (!full && h > 0) f.style.height = (h + 60) + 'px';
      } else if (d.type === 'mz:done') {
        var act = d.action === 'reg' ? 'reg' : 'order';
        ga(act === 'order' ? 'order_submitted' : 'registration_submitted', {ref: d.ref || ''});
        ga('generate_lead', {form: act, ref: d.ref || ''});
        var note = document.querySelector('[data-mz-done]');
        if (note) {
          note.innerHTML = act === 'order'
            ? '<strong>' + T('تم استلام طلبك', 'Order received') + (d.ref ? ' · ' + esc(d.ref) : '') + '</strong> <a class="btn btn-sm btn-blue" href="track.html' + (d.ref ? '?ref=' + encodeURIComponent(d.ref) : '') + '">' + T('تتبّع طلبك', 'Track your order') + '</a>'
            : '<strong>' + T('وصلنا تسجيلك، وبنتواصل معك بعد الاعتماد', 'Registration received. We will contact you once approved') + '</strong>';
          note.hidden = false;
        }
      }
    });
  }
  document.querySelectorAll('[data-mz-frame]').forEach(function (box) {
    if (!box.hasAttribute('data-lazy')) mountFrame(box);
  });

  /* ---------- Balance page (/b?x=CODE) ---------- */
  var bal = document.getElementById('mz-balance');
  if (bal) {
    var sp = new URLSearchParams(location.search);
    var code = (sp.get('x') || sp.get('b') || '').trim();
    var fmtDate = function (iso) {
      if (!iso) return '';
      var d = new Date(iso.length <= 10 ? iso + 'T00:00:00' : iso);
      if (isNaN(d)) return esc(iso);
      return d.toLocaleDateString(AR ? 'ar-AE-u-nu-latn' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
    };
    var daysLeft = function (iso) { if (!iso) return null; var d = new Date(iso + 'T23:59:59'); return Math.ceil((d - new Date()) / 864e5); };
    var showFallback = function (msg, slow) {
      bal.innerHTML = '<div class="bal-msg card"><h2>' + msg + '</h2>' +
        '<p>' + T('تقدر تعرض رصيدك من صفحة النظام مباشرة، أو تراسلنا على واتساب.', 'You can open your balance from our system page, or message us on WhatsApp.') + '</p>' +
        '<div class="bal-actions">' + (slow ? '<button class="btn btn-blue" type="button" id="bal-retry">' + T('حاول مرة ثانية', 'Try again') + '</button>' : '') +
        (code ? '<button class="btn btn-outline" type="button" id="bal-sys">' + T('اعرض صفحة النظام', 'Open system page') + '</button>' : '') +
        '<a class="btn btn-green" href="' + waLink(M.WA, T('أبغى أعرف رصيد كوبوناتي', 'I would like to check my coupon balance')) + '" target="_blank" rel="noopener">' + WA_ICON + T('واتساب', 'WhatsApp') + '</a></div>' +
        '<div class="mz-frame" id="bal-frame" data-mz-frame data-lazy data-title="MaiZain balance" hidden><div class="mz-loader"><img src="' + (AR ? '../' : '') + 'assets/img/logo.svg" alt="" width="120" height="54"><span class="spin"></span></div></div></div>';
      var r = document.getElementById('bal-retry'); if (r) r.onclick = load;
      var b2 = document.getElementById('bal-sys');
      if (b2) b2.onclick = function () { var fb = document.getElementById('bal-frame'); fb.hidden = false; b2.disabled = true; mountFrame(fb, '?x=' + encodeURIComponent(code)); };
    };
    var render = function (d) {
      var dl = daysLeft(d.expires), warn = dl != null && dl <= 30;
      var pk = (d.packages || []).map(function (p) {
        var pct = p.total ? Math.max(0, Math.min(100, Math.round(p.left / p.total * 100))) : 0;
        return '<li class="pk"><div class="pk-top"><strong>' + T('دفتر', 'Book') + ' <span class="ltr">' + esc(p.plan || '') + '</span></strong><span class="tag ' + (p.type === 'paper' ? 'paper' : 'digital') + '">' + (p.type === 'paper' ? T('ورقي', 'Paper') : T('رقمي', 'Digital')) + '</span></div>' +
          '<div class="bar"><span style="width:' + pct + '%"></span></div>' +
          '<div class="pk-meta"><span>' + T('متبقي', 'Left') + ' <b>' + esc(p.left) + '</b> / ' + esc(p.total) + '</span>' + (p.book ? '<span class="ltr">' + esc(p.book) + '</span>' : '') + (p.expires ? '<span>' + T('ينتهي', 'Expires') + ' ' + fmtDate(p.expires) + '</span>' : '') + '</div></li>';
      }).join('');
      var rec = (d.recent || []).map(function (r) {
        return '<li><span>' + fmtDate(r.date) + '</span><span>' + esc(r.qty) + ' ' + T('عبوة', r.qty == 1 ? 'bottle' : 'bottles') + '</span></li>';
      }).join('');
      bal.innerHTML =
        '<div class="bal-card card">' +
        '<div class="bal-head"><div><p class="hi">' + T('هلا', 'Hello') + ' ' + esc(d.name || '') + ' 👋</p>' + (d.code ? '<span class="chip ltr">' + esc(d.code) + '</span>' : '') + '</div>' +
        (d.demo ? '<span class="chip demo">' + T('بيانات تجريبية', 'Demo data') + '</span>' : '') + '</div>' +
        '<div class="bal-big"><span class="num">' + esc(d.balance) + '</span><span class="lbl">' + T('عبوة متبقية', 'bottles left') + '<br><small>' + esc(d.unit || '18.9L') + '</small></span></div>' +
        '<div class="bal-split"><span>' + T('رقمي', 'Digital') + ' <b>' + esc(d.digital || 0) + '</b></span><span>' + T('ورقي', 'Paper') + ' <b>' + esc(d.paper || 0) + '</b></span></div>' +
        (d.expires ? '<p class="bal-exp' + (warn ? ' warn' : '') + '">' + T('صالح لين', 'Valid until') + ' <b>' + fmtDate(d.expires) + '</b>' + (dl != null && dl >= 0 ? ' · ' + T('باقي ' + dl + ' يوم', dl + ' days left') : '') + '</p>' : '') +
        '<div class="bal-actions"><a class="btn btn-blue" href="order.html">' + T('اطلب الحين', 'Order now') + '</a>' +
        '<a class="btn btn-green" href="' + waLink(d.whatsapp, T('أبغى أطلب من رصيد الكوبونات', 'I would like to order from my coupon balance') + (d.code ? ' (' + d.code + ')' : '')) + '" target="_blank" rel="noopener">' + WA_ICON + T('اطلب عبر واتساب', 'Order on WhatsApp') + '</a></div>' +
        '</div>' +
        (pk ? '<div class="card mt"><h2>' + T('دفاترك', 'Your books') + '</h2><ul class="pk-list">' + pk + '</ul></div>' : '') +
        '<div class="card mt"><h2>' + T('آخر التوصيلات', 'Recent deliveries') + '</h2>' + (rec ? '<ul class="rec-list">' + rec + '</ul>' : '<p class="muted">' + T('ما في توصيلات لحد الحين.', 'No deliveries yet.') + '</p>') + '</div>' +
        '<p class="bal-note">' + T('هذي الصفحة خاصة فيك. لا تشارك رابطها مع أحد.', 'This page is private to you. Please don’t share its link.') + '</p>';
    };
    var load = function () {
      bal.innerHTML = '<div class="mz-loader inline"><img src="' + (AR ? '../' : '') + 'assets/img/logo.svg" alt="" width="120" height="54"><span class="spin"></span><p>' + T('لحظة، نجيب رصيدك…', 'Loading your balance…') + '</p></div>';
      if (code.toUpperCase() === String(M.DEMO_CODE).toUpperCase()) {
        setTimeout(function () {
          render({ok: true, demo: true, name: T('عميل تجريبي', 'Demo customer'), code: 'C-0000', balance: 8, digital: 8, paper: 0, unit: '18.9L', expires: new Date(Date.now() + 120 * 864e5).toISOString().slice(0, 10),
            packages: [{type: 'digital', plan: '10+1', total: 11, left: 8, expires: new Date(Date.now() + 120 * 864e5).toISOString().slice(0, 10), book: 'MZ-D26-0000'}],
            recent: [{date: new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10), qty: 2, type: 'delivery'}, {date: new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10), qty: 1, type: 'delivery'}], whatsapp: M.WA});
        }, 400);
        return;
      }
      api({api: 'balance', x: code}, function (d) {
        if (d && d.ok) { render(d); ga('balance_view'); }
        else if (d && d.slow) showFallback(T('الخدمة بطيئة الحين', 'The service is slow right now'), true);
        else if (d && d.error === 'network') showFallback(T('ما قدرنا نوصل للنظام', 'We couldn’t reach our system'), true);
        else showFallback(T('ما لقينا هذي البطاقة', 'We couldn’t find this card'), false);
      });
    };
    if (!code) {
      bal.innerHTML = '<div class="bal-msg card"><h2>' + T('افتح رصيدك من رمز QR', 'Open your balance from the QR code') + '</h2><p>' + T('رصيدك له رابط خاص فيك. امسح رمز QR اللي على فاتورتك أو بطاقتك، ويفتح لك رصيدك هنا مباشرة.', 'Your balance has a private link. Scan the QR code on your invoice or card and it opens here directly.') + '</p><div class="bal-actions"><a class="btn btn-outline" href="balance.html">' + T('كيف أعرف رصيدي؟', 'How do I check my balance?') + '</a><a class="btn btn-green" href="' + waLink(M.WA, T('أبغى أعرف رصيد كوبوناتي', 'I would like to check my coupon balance')) + '" target="_blank" rel="noopener">' + WA_ICON + T('واتساب', 'WhatsApp') + '</a></div></div>';
    } else load();
  }

  /* ---------- Quote request (/quote) -> WhatsApp ---------- */
  var qf = document.getElementById('mz-quote');
  if (qf) {
    var qs = new URLSearchParams(location.search);
    var tm = new Date(Date.now() + 864e5), iso = tm.getFullYear() + '-' + String(tm.getMonth() + 1).padStart(2, '0') + '-' + String(tm.getDate()).padStart(2, '0');
    qf.date.min = iso; if (!qf.date.value) qf.date.value = iso;
    var tk = qs.get('type');
    if (tk) [].forEach.call(qf.type.options, function (o) { if (o.getAttribute('data-k') === tk) qf.type.value = o.value; });
    var br = qs.get('brand'), fs = br && document.getElementById('q-' + br);
    if (fs) { fs.classList.add('is-focus'); setTimeout(function () { fs.scrollIntoView({behavior: 'smooth', block: 'center'}); }, 300); }
    var err = document.getElementById('q-err');
    qf.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = qf.name.value.trim(), phone = qf.phone.value.trim(), area = qf.area.value.trim();
      var items = [].slice.call(qf.querySelectorAll('[data-q-item]')).filter(function (i) { return parseInt(i.value, 10) > 0; })
        .map(function (i) { return '• ' + i.getAttribute('data-q-item') + ': ' + parseInt(i.value, 10) + ' ' + T('كرتون', 'cartons'); });
      var notes = qf.notes.value.trim(), miss = [];
      if (!name) miss.push(T('الاسم', 'name')); if (phone.replace(/\D/g, '').length < 9) miss.push(T('رقم التيلفون', 'mobile number')); if (!area) miss.push(T('المنطقة', 'area'));
      if (miss.length) { err.textContent = T('كمّل: ', 'Please fill in: ') + miss.join(T('، ', ', ')); err.hidden = false; return; }
      if (!items.length && !notes) { err.textContent = T('اكتب كمية منتج واحد على الأقل، أو اكتب طلبك في الملاحظات.', 'Enter a quantity for at least one product, or describe your request in the notes.'); err.hidden = false; return; }
      err.hidden = true;
      var L = [T('طلب عرض سعر — موقع ماي زين', 'Quote request — MaiZain website'), '',
        T('الاسم: ', 'Name: ') + name];
      if (qf.company.value.trim()) L.push(T('الشركة: ', 'Company: ') + qf.company.value.trim());
      L.push(T('التيلفون: ', 'Mobile: ') + phone, T('المنطقة: ', 'Area: ') + area, T('نوع الطلب: ', 'Order type: ') + qf.type.value);
      if (qf.date.value) L.push(T('تاريخ التسليم: ', 'Delivery date: ') + qf.date.value);
      if (items.length) { L.push(''); L.push(T('المنتجات:', 'Products:')); items.forEach(function (x) { L.push(x); }); }
      if (notes) { L.push(''); L.push(T('ملاحظات: ', 'Notes: ') + notes); }
      ga('quote_request', {type: qf.type.options[qf.type.selectedIndex].getAttribute('data-k'), lines: items.length});
      var url = waLink(M.WA, L.join('\n'));
      var w = window.open(url, '_blank', 'noopener'); if (!w) location.href = url;
    });
  }

  /* ---------- Order tracking (/track) ---------- */
  var tf = document.getElementById('mz-track');
  if (tf) {
    var out = document.getElementById('mz-track-out');
    var sp2 = new URLSearchParams(location.search);
    if (sp2.get('ref')) tf.ref.value = sp2.get('ref');
    tf.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var ref = tf.ref.value.trim(), ph = tf.ph.value.replace(/\D/g, '');
      if (!ref || ph.length !== 4) { out.innerHTML = '<p class="t-err">' + T('اكتب رقم الطلب وآخر 4 أرقام من تيلفونك.', 'Enter the order number and the last 4 digits of your mobile.') + '</p>'; return; }
      var btn = tf.querySelector('button'); btn.disabled = true;
      out.innerHTML = '<div class="mz-loader inline"><span class="spin"></span><p>' + T('لحظة، ندوّر طلبك…', 'Looking up your order…') + '</p></div>';
      api({api: 'status', ref: ref, ph: ph}, function (d) {
        btn.disabled = false;
        if (d && d.ok) {
          var k = d.k === 'ok' ? 'ok' : d.k === 'no' ? 'no' : 'new';
          var txt = AR ? (d.st || d.ste) : (d.ste || d.st);
          out.innerHTML = '<div class="t-res t-' + k + '"><span class="t-dot"></span><div><p class="t-ref">' + T('طلب رقم', 'Order') + ' <b class="ltr">' + esc(d.ref || ref) + '</b></p><p class="t-st">' + esc(txt || '') + '</p></div></div>';
          ga('order_track', {status: k});
        } else if (d && (d.slow || d.error === 'network')) {
          out.innerHTML = '<p class="t-err">' + T('الخدمة بطيئة الحين. حاول بعد شوي أو راسلنا على واتساب.', 'The service is slow right now. Try again shortly or message us on WhatsApp.') + ' <a href="' + waLink(M.WA, T('أبغى أعرف حالة طلبي رقم ', 'Status of my order no. ') + ref) + '" target="_blank" rel="noopener">' + T('واتساب', 'WhatsApp') + '</a></p>';
        } else {
          out.innerHTML = '<p class="t-err">' + T('ما لقينا طلب بهالبيانات. تأكد من رقم الطلب وآخر 4 أرقام من التيلفون.', 'We couldn’t find an order with these details. Check the order number and the last 4 digits.') + '</p>';
        }
      });
    });
    if (sp2.get('ref') && /^\d{4}$/.test(sp2.get('ph') || '')) { tf.ph.value = sp2.get('ph'); tf.requestSubmit ? tf.requestSubmit() : tf.dispatchEvent(new Event('submit')); }
  }
})();

;
/* MaiZain 360° bottle viewer: the label band is re-projected on a cylinder from a panorama, so the bottle turns under fixed light. */
(function () {
  var root = (document.documentElement.lang || '').indexOf('ar') === 0 ? '../' : '';
  var AR = root === '../';
  var META = {"hh1500":{"w":340,"h":1120,"y0":460,"bh":450,"x0":35,"cx":170.0,"R":135.0,"wp":848,"mw":271},"hh500":{"w":356,"h":1120,"y0":510,"bh":430,"x0":35,"cx":178.5,"R":143.5,"wp":902,"mw":288},"hh250":{"w":414,"h":1120,"y0":450,"bh":450,"x0":36,"cx":206.5,"R":170.5,"wp":1071,"mw":342},"hh200":{"w":504,"h":1120,"y0":450,"bh":430,"x0":40,"cx":243.5,"R":203.5,"wp":1279,"mw":408},"lifeblue":{"w":480,"h":600,"y0":300,"bh":220,"x0":118,"cx":241.5,"R":123.5,"wp":776,"mw":248},"lifepink":{"w":480,"h":600,"y0":300,"bh":220,"x0":118,"cx":242.0,"R":124.0,"wp":779,"mw":249},"lifegolden":{"w":480,"h":600,"y0":300,"bh":220,"x0":121,"cx":242.5,"R":121.5,"wp":763,"mw":244},"gallon":{"w":686,"h":1280,"y0":440,"bh":360,"x0":28,"cx":342.5,"R":314.5,"wp":1976,"mw":630}};
  function meta() { return Promise.resolve(META); }
  function img(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }

  function Viewer(canvas, key) {
    this.c = canvas; this.k = key; this.phi = 0; this.vel = 0.55; this.auto = true; this.drag = null; this.ready = false;
  }
  Viewer.prototype.load = function () {
    var self = this, k = this.k, b = root + 'assets/360/' + k;
    return meta().then(function (m) {
      self.m = m[k];
      return img(b + '.webp');
    }).then(function (atlas) {
      var m = self.m; self.atlas = atlas; self.py = m.h; self.my = m.h + m.bh;
      self.c.width = m.w; self.c.height = m.h;
      self.ctx = self.c.getContext('2d');
      self.tmp = document.createElement('canvas'); self.tmp.width = m.mw; self.tmp.height = m.bh; self.tctx = self.tmp.getContext('2d');
      // fixed lighting: darker edges, soft highlight on the left
      var sh = document.createElement('canvas'); sh.width = self.tmp.width; sh.height = 1; var sc = sh.getContext('2d');
      var g = sc.createLinearGradient(0, 0, sh.width, 0);
      g.addColorStop(0, 'rgb(205,212,222)'); g.addColorStop(0.12, 'rgb(246,248,251)'); g.addColorStop(0.5, '#fff'); g.addColorStop(0.88, 'rgb(246,248,251)'); g.addColorStop(1, 'rgb(205,212,222)');
      sc.fillStyle = g; sc.fillRect(0, 0, sh.width, 1); self.shade = sh;
      var hl = document.createElement('canvas'); hl.width = self.tmp.width; hl.height = 1; var hc = hl.getContext('2d');
      var g2 = hc.createLinearGradient(0, 0, hl.width, 0);
      g2.addColorStop(0.22, 'rgba(255,255,255,0)'); g2.addColorStop(0.3, 'rgba(255,255,255,.22)'); g2.addColorStop(0.36, 'rgba(255,255,255,0)');
      hc.fillStyle = g2; hc.fillRect(0, 0, hl.width, 1); self.hl = hl;
      self.ready = true; self.draw();
    });
  };
  Viewer.prototype.draw = function () {
    if (!this.ready) return;
    var m = this.m, t = this.tctx, w = this.tmp.width, R = m.R, cx = m.cx - m.x0, wp = m.wp, bh = m.bh;
    this.ctx.drawImage(this.atlas, 0, 0, m.w, m.h, 0, 0, m.w, m.h);
    t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, w, bh);
    for (var x = 0; x < w; x++) {
      var s = (x + 0.5 - cx) / R; if (s <= -1 || s >= 1) continue;
      var th = Math.PI / 2 + Math.asin(s) + this.phi;
      var u = ((th / (2 * Math.PI)) % 1 + 1) % 1 * wp;
      var ui = Math.min(wp - 1, Math.floor(u));
      t.drawImage(this.atlas, ui, this.py, 1, bh, x, 0, 1, bh);
    }
    t.globalCompositeOperation = 'multiply'; t.drawImage(this.shade, 0, 0, w, bh);
    t.globalCompositeOperation = 'screen'; t.drawImage(this.hl, 0, 0, w, bh);
    t.globalCompositeOperation = 'destination-in'; t.drawImage(this.atlas, 0, this.my, m.mw, bh, 0, 0, m.mw, bh);
    this.ctx.drawImage(this.tmp, m.x0, m.y0);
  };
  Viewer.prototype.start = function () {
    var self = this, last = performance.now(); this.run = true;
    function tick(now) {
      if (!self.run) return;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!self.drag) {
        if (self.auto) self.phi += 0.55 * dt; else { self.phi += self.vel * dt; self.vel *= Math.pow(0.12, dt); if (Math.abs(self.vel) < 0.02) { self.vel = 0; } }
      }
      self.draw(); requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    var c = this.c;
    c.addEventListener('pointerdown', function (e) { self.auto = false; self.drag = {x: e.clientX, t: performance.now(), phi: self.phi}; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', function (e) {
      if (!self.drag) return;
      var r = c.getBoundingClientRect(), k = (self.m.R / self.m.w) * r.width;
      var nphi = self.drag.phi - (e.clientX - self.drag.x) / k;
      var now = performance.now(), dt = Math.max(0.001, (now - self.drag.t) / 1000);
      self.vel = (nphi - self.phi) / dt * 0.6; self.phi = nphi; self.drag.t = now; self.drag.phi = nphi; self.drag.x = e.clientX;
    });
    function up() { self.drag = null; }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  };
  Viewer.prototype.stop = function () { this.run = false; };
  window.MZ360 = {Viewer: Viewer};

  /* Modal opened by any [data-360] button */
  var modal = null, cur = null;
  function open(key, title) {
    if (!modal) {
      modal = document.createElement('div'); modal.className = 'v360-modal'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
      modal.innerHTML = '<div class="v360-box"><button type="button" class="v360-x" aria-label="' + (AR ? 'إغلاق' : 'Close') + '">×</button><h3 class="v360-t"></h3><div class="v360-stage"><canvas></canvas><span class="v360-load"></span></div><p class="v360-hint">' + (AR ? 'اسحب يمين ويسار عشان تدوّر العبوة' : 'Drag left or right to turn the bottle') + '</p></div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal || e.target.classList.contains('v360-x')) close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) close(); });
    }
    modal.querySelector('.v360-t').textContent = title || '';
    var old = modal.querySelector('canvas'), cv = document.createElement('canvas'); old.parentNode.replaceChild(cv, old);
    modal.classList.add('open', 'loading'); document.body.style.overflow = 'hidden';
    if (cur) cur.stop();
    cur = new Viewer(cv, key);
    cur.load().then(function () { modal.classList.remove('loading'); cur.start(); }).catch(function () { modal.classList.remove('loading'); });
    try { if (typeof gtag === 'function') gtag('event', 'view_360', {product: key}); } catch (e) {}
  }
  function close() { modal.classList.remove('open'); document.body.style.overflow = ''; if (cur) cur.stop(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-360]');
    if (!b) return; e.preventDefault(); open(b.getAttribute('data-360'), b.getAttribute('data-360-title'));
  });
})();

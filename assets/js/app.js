/* MaiZain app pages: system frames, balance (/b), order tracking (/track). Needs config.js. */
(function () {
  var M = window.MZ || {};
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

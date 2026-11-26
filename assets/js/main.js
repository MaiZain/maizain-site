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

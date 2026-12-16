/* UNIWAY public site — small, no framework, no network calls except release.json */
(function () {
  'use strict';

  var LANG_KEY = 'uniway_site_lang';
  var originals = new WeakMap();

  /* ---------- Language ---------- */
  function collect() {
    document.querySelectorAll('[data-en]').forEach(function (el) {
      originals.set(el, el.textContent);
    });
  }

  function applyLang(lang) {
    var english = lang === 'en';
    var html = document.documentElement;
    html.lang = english ? 'en' : 'ar';
    html.dir = english ? 'ltr' : 'rtl';

    document.querySelectorAll('[data-en]').forEach(function (el) {
      var ar = originals.get(el) || el.textContent;
      el.textContent = english ? el.getAttribute('data-en') : ar;
    });

    var toggle = document.getElementById('langToggle');
    if (toggle) toggle.textContent = english ? 'ع' : 'EN';

    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
  }

  function initLang() {
    var fromUrl = new URLSearchParams(location.search).get('lang');
    if (fromUrl === 'en' || fromUrl === 'ar') { applyLang(fromUrl); return; }
    var saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch (e) {}
    if (saved === 'en') applyLang('en');
  }

  /* ---------- Release data ---------- */
  function mb(bytes) {
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function setButtonLabel(button, ar, en) {
    var span = button && button.querySelector('span');
    if (!span) return;
    span.textContent = ar;
    span.setAttribute('data-en', en);
    originals.set(span, ar);
  }

  function loadRelease() {
    var button = document.getElementById('downloadBtn');
    var state = document.getElementById('releaseState');
    var note = document.getElementById('releaseNote');
    var badge = document.getElementById('buildBadge');

    fetch('download/release.json', { cache: 'no-store' })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        var channel = data.channels && data.channels.test;
        var official = data.channels && data.channels.official;

        if (data.versionName) {
          setText('versionLine', 'الإصدار ' + data.versionName + ' · أندرويد 8.0+');
          var v = document.getElementById('versionLine');
          if (v) v.setAttribute('data-en', 'Version ' + data.versionName + ' · Android 8.0+');
        }

        if (data.releaseDate) {
          setText('releaseDate', 'تاريخ الإصدار: ' + data.releaseDate);
          var d = document.getElementById('releaseDate');
          if (d) d.setAttribute('data-en', 'Release date: ' + data.releaseDate);
        }

        if (button) {
          if (official && official.available && official.file) {
            button.href = 'download/' + official.file;
            button.setAttribute('download', official.file);
            setButtonLabel(button, 'تحميل APK', 'Download APK');
            if (state) {
              state.setAttribute('data-tone', 'ok');
              if (badge) badge.textContent = 'الإصدار الرسمي';
              if (badge) badge.setAttribute('data-en', 'Official release');
              if (note) note.textContent = 'هذه نسخة موقّعة ومتاحة للطلاب.';
              if (note) note.setAttribute('data-en', 'This is a signed build released for students.');
            }
          } else if (channel && channel.available && channel.file) {
            button.href = 'download/' + channel.file;
            button.setAttribute('download', channel.file);
            setButtonLabel(button, 'تحميل APK', 'Download APK');
            if (state) {
              state.setAttribute('data-tone', 'ok');
              if (badge) { badge.textContent = 'نسخة اختبار (Debug)'; badge.setAttribute('data-en', 'Test build (Debug)'); }
              if (note) { note.textContent = 'هذه نسخة اختبار (Debug) للتجربة — ليست نسخة موقّعة رسمية.'; note.setAttribute('data-en', 'This is a debug test build — not an official signed release.'); }
            }
          } else {
            button.href = '#download';
            button.removeAttribute('download');
          }
        }

        var meta = document.getElementById('fileMeta');
        var checksumBlock = document.getElementById('checksumBlock');
        if (meta) {
          if (channel && channel.available && channel.sizeBytes) {
            meta.hidden = false;
            meta.textContent = 'APK · ' + mb(channel.sizeBytes) + ' · الإصدار ' + data.versionName + ' (كود ' + data.versionCode + ')';
            meta.setAttribute('data-en', 'APK · ' + mb(channel.sizeBytes) + ' · version ' + data.versionName + ' (code ' + data.versionCode + ')');
          } else {
            meta.hidden = true;
          }
        }
        if (checksumBlock) {
          if (channel && channel.available && channel.sha256) {
            checksumBlock.hidden = false;
            setText('shaText', channel.sha256);
          } else {
            checksumBlock.hidden = true;
          }
        }

        showQr(data);
      })
      .catch(function () {
        if (note) note.setAttribute('data-state', 'error');
      });
  }

  function showQr(data) {
    var box = document.getElementById('qrBox');
    var img = document.getElementById('qrImage');
    var pending = document.getElementById('qrPending');
    var url = document.getElementById('qrUrl');
    if (!box || !img) return;

    if (data.canonicalUrl && data.qrImage) {
      img.src = data.qrImage;
      img.hidden = false;
      if (pending) pending.hidden = true;
      box.setAttribute('data-state', 'ready');
      if (url) {
        url.textContent = data.canonicalUrl;
        url.hidden = false;
      }
      var hint = document.getElementById('qrHint');
      if (hint) {
        var english = document.documentElement.lang === 'en';
        hint.textContent = english
          ? 'Point your phone camera at the code to open this page.'
          : 'وجّه كاميرا هاتفك إلى الكود للوصول إلى هذه الصفحة.';
      }
    }
  }

  /* ---------- Copy checksum ---------- */
  function initCopy() {
    var btn = document.getElementById('copySha');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var text = (document.getElementById('shaText') || {}).textContent || '';
      var done = function () {
        var old = btn.textContent;
        btn.textContent = '✓';
        setTimeout(function () { btn.textContent = old; }, 1200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    collect();
    initLang();
    var toggle = document.getElementById('langToggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        applyLang(document.documentElement.lang === 'en' ? 'ar' : 'en');
      });
    }
    loadRelease();
    initCopy();
  });
})();

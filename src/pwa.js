/* Install-as-app support. Runs only on http(s) (e.g. GitHub Pages); the downloaded single file opened from disk (file://) is unchanged. */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  var KEY = 'cev-install-dismissed';
  var bar = document.getElementById('installBar'), txt = document.getElementById('installTxt');
  var btn = document.getElementById('installBtn'), x = document.getElementById('installX');
  var deferred = null;
  function dismissed() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function hide(remember) { if (bar) bar.classList.remove('on'); if (remember) { try { localStorage.setItem(KEY, '1'); } catch (e) {} } }
  function show(msg, withBtn) { if (!bar || dismissed()) return; txt.textContent = msg; btn.style.display = withBtn ? '' : 'none'; bar.classList.add('on'); }
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { /* offline install is optional */ });
    });
  }
  if (standalone) return;

  window.addEventListener('beforeinstallprompt', function (e) { // Android Chrome, desktop Chrome / Edge
    e.preventDefault(); deferred = e;
    show('Install Chat Export Viewer as an app. It then works offline.', true);
  });
  window.addEventListener('appinstalled', function () { deferred = null; hide(false); });
  if (btn) btn.addEventListener('click', function () {
    if (!deferred) return;
    var p = deferred; deferred = null; hide(false);
    p.prompt(); if (p.userChoice) p.userChoice.then(function (c) { if (c && c.outcome === 'dismissed') hide(true); });
  });
  if (x) x.addEventListener('click', function () { hide(true); });

  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)) {
    show('To install: tap the Share button, then “Add to Home Screen”.', false);
  }
})();

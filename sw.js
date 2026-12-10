/* Chat Export Viewer - service worker (offline app shell).
 * Only caches the app's own static files from this site. It never touches your chats:
 * chat files are read in the page from file pickers / blob: URLs, which never reach this worker. */
'use strict';
var VERSION = '1.2.0';
var CACHE = 'cev-shell-v' + VERSION;
var SCOPE = self.registration.scope; // e.g. https://me-rk.github.io/chat-export-viewer/
var SHELL = ['./', './index.html', './chat-export-viewer.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];
var SHELL_URLS = SHELL.map(function (p) { return new URL(p, SCOPE).href; });
var INDEX = new URL('./index.html', SCOPE).href;
var NAV_TIMEOUT_MS = 4000;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL.map(function (p) { return new Request(p, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('cev-shell-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function cacheKey(url) { // same page with or without ?query / #hash is one cache entry
  var u = new URL(url); u.search = ''; u.hash = '';
  var p = u.href;
  return p === new URL('./', SCOPE).href ? INDEX : p;
}

function networkFirst(req) {
  var key = cacheKey(req.url);
  var net = fetch(req).then(function (res) {
    if (res && res.ok && res.type === 'basic') { var copy = res.clone(); caches.open(CACHE).then(function (c) { return c.put(key, copy); }); }
    return res;
  });
  var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, NAV_TIMEOUT_MS); });
  return Promise.race([net, timeout]).then(function (res) {
    return res || caches.match(key).then(function (hit) { return hit || net; });
  }).catch(function () {
    return caches.match(key).then(function (hit) { return hit || caches.match(INDEX); });
  });
}

function cacheFirst(req) {
  return caches.match(cacheKey(req.url)).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res && res.ok && res.type === 'basic') { var copy = res.clone(); caches.open(CACHE).then(function (c) { return c.put(cacheKey(req.url), copy); }); }
      return res;
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                       // never touch uploads / posts
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;        // not our site (this also skips blob: and data:)
  var key = cacheKey(req.url);
  if (req.mode === 'navigate') {
    if (SHELL_URLS.indexOf(key) === -1 && SHELL_URLS.indexOf(key + '/') === -1) return; // only our own pages
    e.respondWith(networkFirst(req));
    return;
  }
  if (SHELL_URLS.indexOf(key) !== -1) e.respondWith(cacheFirst(req)); // our own static files only
});

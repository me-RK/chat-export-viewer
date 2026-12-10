(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var narrowMQ = window.matchMedia('(max-width: 719px)');
function isNarrow() { return narrowMQ.matches; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
var PAL = ['#e542a3', '#1f7aec', '#ff7a00', '#35cd96', '#a62c71', '#d3396d', '#02a698', '#7f66ff', '#fa6533', '#c8a400', '#5f66cd', '#e67e22', '#0eaad1', '#ad8a00', '#9b59b6', '#00b386'];
function colorOf(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return PAL[Math.abs(h) % PAL.length]; }
function initial(s) { var m = String(s || '?').replace(/^[~\s\u202f]+/, '').match(/[\p{L}\p{N}]/u); return m ? m[0].toUpperCase() : '#'; }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function fmtTime(t) { var d = new Date(t), h = d.getHours(), ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return h + ':' + pad(d.getMinutes()) + '\u202f' + ap; }
function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function dObj(k) { var p = k.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function dLabel(k) {
  var now = new Date(), today = dkey(now), y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (k === today) return 'Today'; if (k === dkey(y)) return 'Yesterday';
  var d = dObj(k); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}
function dShort(k) { var p = k.split('-'); return p[2] + '/' + p[1] + '/' + p[0].slice(2); }
function listDate(t) { var d = new Date(t); return dkey(d) === dkey(new Date()) ? fmtTime(t) : dShort(dkey(d)); }
function fmtBytes(n) { if (!n && n !== 0) return ''; var u = ['B', 'KB', 'MB', 'GB']; var i = 0; while (n >= 1024 && i < 3) { n /= 1024; i++; } return (i ? n.toFixed(1) : n) + ' ' + u[i]; }
var MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', heic: 'image/heic', mp4: 'video/mp4', m4v: 'video/mp4', '3gp': 'video/3gpp', mov: 'video/quicktime', webm: 'video/webm', mkv: 'video/x-matroska', opus: 'audio/ogg', ogg: 'audio/ogg', oga: 'audio/ogg', m4a: 'audio/mp4', mp3: 'audio/mpeg', aac: 'audio/aac', amr: 'audio/amr', wav: 'audio/wav', pdf: 'application/pdf', vcf: 'text/vcard', txt: 'text/plain' };
function mimeOf(f) { return MIME[(String(f).split('.').pop() || '').toLowerCase()] || 'application/octet-stream'; }
var KIND_LABEL = { image: '📷 Photo', sticker: '🏷️ Sticker', video: '🎥 Video', audio: '🎤 Voice/Audio', doc: '📄 Document', omitted: '📎 Media omitted', deleted: '🚫 Deleted', text: 'Text' };
var KIND_ICON = { image: '🖼️', sticker: '🏷️', video: '🎥', audio: '🎤', doc: '📄' };

/* ---------- toast ---------- */
var toastT;
function toast(msg, ms) { var t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); if (ms !== 0) toastT = setTimeout(function () { t.classList.remove('on'); }, ms || 3200); }

/* ---------- storage: IndexedDB with in-memory fallback ---------- */
var DB = {
  mode: 'memory', db: null, mem: { chats: new Map(), msgs: new Map(), media: new Map() }, why: '',
  open: function () {
    var self = this;
    return new Promise(function (res) {
      var done = false;
      function fallback(why) { if (done) return; done = true; self.mode = 'memory'; self.why = why; res(); }
      setTimeout(function () { fallback('IndexedDB did not respond'); }, 4000);
      try {
        if (!window.indexedDB) return fallback('IndexedDB not available');
        var rq = indexedDB.open('chat-export-viewer', 1);
        rq.onupgradeneeded = function () { var d = rq.result; d.createObjectStore('chats', { keyPath: 'id' }); d.createObjectStore('msgs', { keyPath: 'id' }); d.createObjectStore('media'); };
        rq.onsuccess = function () {
          if (done) return; var d = rq.result;
          try { var tx = d.transaction('chats', 'readonly'); tx.objectStore('chats').count().onsuccess = function () { done = true; self.db = d; self.mode = 'idb'; res(); }; tx.onerror = function () { fallback('IndexedDB read failed'); }; }
          catch (e) { fallback(String(e && e.message || e)); }
        };
        rq.onerror = function () { fallback(String(rq.error && rq.error.message || 'IndexedDB blocked')); };
      } catch (e) { fallback(String(e && e.message || e)); }
    });
  },
  _tx: function (store, mode, fn) {
    var db = this.db;
    return new Promise(function (res, rej) {
      var tx = db.transaction(store, mode), st = tx.objectStore(store), out;
      var r = fn(st); if (r) r.onsuccess = function () { out = r.result; };
      tx.oncomplete = function () { res(out); }; tx.onerror = function () { rej(tx.error); }; tx.onabort = function () { rej(tx.error || new Error('aborted')); };
    });
  },
  allChats: function () { if (this.mode !== 'idb') return Promise.resolve(Array.from(this.mem.chats.values())); return this._tx('chats', 'readonly', function (s) { return s.getAll(); }); },
  getMsgs: function (id) { if (this.mode !== 'idb') return Promise.resolve(this.mem.msgs.get(id)); return this._tx('msgs', 'readonly', function (s) { return s.get(id); }).then(function (r) { return r && r.m; }); },
  getMedia: function (id, f) {
    var k = id + '\u0001' + f;
    if (this.mode !== 'idb') return Promise.resolve(this.mem.media.get(k));
    return this._tx('media', 'readonly', function (s) { return s.get(k); }).then(function (v) { if (v && v.buf) return new Blob([v.buf], { type: v.type }); return v; });
  },
  putMedia: async function (id, f, blob) {
    var k = id + '\u0001' + f;
    if (this.mode !== 'idb') { this.mem.media.set(k, blob); return; }
    try { await this._tx('media', 'readwrite', function (s) { return s.put(blob, k); }); }
    catch (e) { var buf = await blob.arrayBuffer(); await this._tx('media', 'readwrite', function (s) { return s.put({ buf: buf, type: blob.type }, k); }); }
  },
  putChat: async function (meta, msgs) {
    if (this.mode !== 'idb') { this.mem.msgs.set(meta.id, msgs); this.mem.chats.set(meta.id, meta); return; }
    await this._tx('msgs', 'readwrite', function (s) { return s.put({ id: meta.id, m: msgs }); });
    await this._tx('chats', 'readwrite', function (s) { return s.put(meta); });
  },
  remove: async function (id) {
    var lo = id + '\u0001', hi = id + '\u0001\uffff';
    if (this.mode !== 'idb') { this.mem.chats.delete(id); this.mem.msgs.delete(id); Array.from(this.mem.media.keys()).forEach(function (k) { if (k >= lo && k <= hi) this.mem.media.delete(k); }, this); return; }
    await this._tx('chats', 'readwrite', function (s) { return s.delete(id); });
    await this._tx('msgs', 'readwrite', function (s) { return s.delete(id); });
    await this._tx('media', 'readwrite', function (s) { return s.delete(IDBKeyRange.bound(lo, hi)); });
  }
};

/* ---------- parser worker (falls back to main thread) ---------- */
var worker = null, workerFailed = false, wSeq = 0, wPend = {};
function getWorker() {
  if (worker || workerFailed) return worker;
  try {
    var src = $('cev-formats').textContent + '\nself.onmessage=function(e){var r;try{r={id:e.data.id,res:CEVFormats.get(e.data.fmt).parse(e.data.text)}}catch(x){r={id:e.data.id,err:String(x)}}self.postMessage(r)};';
    var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = function (e) { var p = wPend[e.data.id]; delete wPend[e.data.id]; if (!p) return; e.data.err ? p.rej(new Error(e.data.err)) : p.res(e.data.res); };
    worker.onerror = function (e) { e.preventDefault && e.preventDefault(); workerFailed = true; worker = null; Object.keys(wPend).forEach(function (k) { var p = wPend[k]; delete wPend[k]; try { p.res(CEVFormats.get(p.fmt).parse(p.text)); } catch (x) { p.rej(x); } }); };
  } catch (e) { workerFailed = true; worker = null; }
  return worker;
}
function parseAsync(text, fmt) {
  var w = getWorker();
  if (!w) return Promise.resolve(CEVFormats.get(fmt).parse(text));
  return new Promise(function (res, rej) { var id = ++wSeq; wPend[id] = { res: res, rej: rej, text: text, fmt: fmt }; w.postMessage({ id: id, text: text, fmt: fmt }); });
}

/* ---------- state ---------- */
var S = { chats: [], cur: null, msgs: null, view: [], start: 0, end: 0, filter: { from: '', to: '', senders: new Set(), kinds: new Set() }, q: '', hits: [], hitPos: -1, urls: new Map(), cache: new Map(), have: new Set() };
function loadMe() { try { return new Set(JSON.parse(localStorage.getItem('cev-me') || '[]')); } catch (e) { return new Set(); } }
function saveMe() { try { localStorage.setItem('cev-me', JSON.stringify(Array.from(S.me))); } catch (e) {} }
S.me = loadMe();

/* ---------- ingest ---------- */
function dirOf(p) { p = p || ''; var i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i); }
async function ingest(items) {
  if (!items.length) return;
  var zips = [], txts = [], byDir = new Map(), all = new Map();
  items.forEach(function (it) {
    var n = it.file.name.toLowerCase();
    if (/\.zip$/.test(n)) zips.push(it);
    else if (/\.txt$/.test(n)) txts.push(it);
    else { var d = dirOf(it.path); if (!byDir.has(d)) byDir.set(d, new Map()); byDir.get(d).set(it.file.name, it.file); all.set(it.file.name, it.file); }
  });
  var tasks = zips.length + txts.length, done = 0, added = 0, errs = [], noPaths = items.every(function (it) { return !it.path || it.path.indexOf('/') < 0; });
  if (!tasks) { toast('No supported chat export (.zip or .txt) found in what you picked. v1 reads WhatsApp chat exports.', 6000); return; }
  if (DB.mode === 'idb' && navigator.storage && navigator.storage.persist) { try { navigator.storage.persist(); } catch (e) {} }
  for (var i = 0; i < zips.length; i++) {
    toast('Reading ' + (++done) + '/' + tasks + ': ' + zips[i].file.name, 0);
    try { added += await ingestZip(zips[i].file); } catch (e) { errs.push(zips[i].file.name + ': ' + (e.message || e)); }
  }
  for (var j = 0; j < txts.length; j++) {
    toast('Reading ' + (++done) + '/' + tasks + ': ' + txts[j].file.name, 0);
    try {
      var media = byDir.get(dirOf(txts[j].path)) || new Map();
      if (noPaths) media = all;
      added += await ingestTxt(txts[j].file, media);
    } catch (e) { errs.push(txts[j].file.name + ': ' + (e.message || e)); }
  }
  await refreshChats();
  toast('Added ' + added + ' chat' + (added === 1 ? '' : 's') + (errs.length ? ' · ' + errs.length + ' problem(s): ' + errs[0] : '') + (DB.mode === 'memory' ? ' (not saved: this browser only keeps them until you close the page)' : ''), errs.length ? 9000 : 4000);
}
function pickChatTxt(entries) {
  var t = entries.filter(function (e) { return /\.txt$/i.test(e.base); });
  var pref = t.filter(function (e) { return CEVFormats.isChatFileName(e.base); });
  return pref.length ? pref : t;
}
async function ingestZip(file) {
  var entries = await WAZip.index(file), map = new Map();
  entries.forEach(function (e) { map.set(e.base, e); });
  var cands = pickChatTxt(entries), n = 0;
  for (var i = 0; i < cands.length; i++) {
    var text = await (await WAZip.entryBlob(file, cands[i])).text();
    var fmt = CEVFormats.detect(text, cands[i].base); if (!fmt) continue;
    var fileName = /^_chat\.txt$/i.test(cands[i].base) ? file.name : cands[i].base;
    await saveChat(await parseAsync(text, fmt.id), fmt, [fileName, file.name], 'zip: ' + file.name, function (f) { var e = map.get(f); return e ? WAZip.entryBlob(file, e, mimeOf(f)) : null; });
    n++;
  }
  if (!n) throw new Error('no supported chat export .txt inside (v1: WhatsApp)');
  return n;
}
async function ingestTxt(file, media) {
  var text = await file.text();
  var fmt = CEVFormats.detect(text, file.name); if (!fmt) return 0;
  await saveChat(await parseAsync(text, fmt.id), fmt, [file.name], 'txt: ' + file.name, function (f) { var x = media.get(f); return x ? (x.type ? x : new Blob([x], { type: mimeOf(f) })) : null; });
  return 1;
}
async function saveChat(p, fmt, fileNames, src, getBlob) {
  var msgs = p.messages; if (!msgs.length) throw new Error('chat is empty');
  var name = '';
  for (var i = 0; i < fileNames.length && !name; i++) { var c = fmt.nameFromFile(fileNames[i]); if (!fmt.isMangled(c) && !/^whatsapp chat$/i.test(c)) name = c; }
  if (!name || (p.subject && fmt.isMangled(fmt.nameFromFile(fileNames[0])))) name = p.subject || name || fmt.label + ' chat';
  if (fmt.isMangled(name) && p.subject) name = p.subject;
  var firstUser = msgs.find(function (m) { return m.s !== null; }) || msgs[0];
  var id = 'c' + hash(name + '|' + firstUser.t);
  var old = S.chats.find(function (c) { return c.id === id; });
  if (old) { await DB.remove(id); S.cache.delete(id); }
  var refs = Array.from(new Set(msgs.filter(function (m) { return m.m; }).map(function (m) { return m.m; })));
  var have = [], size = 0;
  for (var j = 0; j < refs.length; j++) {
    try { var b = await getBlob(refs[j]); if (b) { await DB.putMedia(id, refs[j], b); have.push(refs[j]); size += b.size || 0; } } catch (e) { console.warn('media', refs[j], e); }
  }
  var last = msgs[msgs.length - 1], lastU = msgs.slice().reverse().find(function (m) { return m.s !== null; }) || last;
  var meta = { id: id, name: name, src: src, count: msgs.length, users: p.counts.user, first: msgs[0].t, last: last.t, firstD: msgs.reduce(function (a, m) { return m.d < a ? m.d : a; }, msgs[0].d), lastD: msgs.reduce(function (a, m) { return m.d > a ? m.d : a; }, msgs[0].d), prev: { s: lastU.s, b: (lastU.b || '').slice(0, 120), k: lastU.k, m: lastU.m || '' }, senders: p.senders, have: have, refs: refs.length, size: size, added: Date.now(), app: fmt.id, fmt: p.format };
  await DB.putChat(meta, msgs);
  S.cache.set(id, msgs);
}

/* ---------- pickers ---------- */
function filesFromInput(input) { return Array.from(input.files || []).map(function (f) { return { file: f, path: f.webkitRelativePath || f.name }; }); }
['fFiles', 'fAny', 'fDir'].forEach(function (id) { $(id).addEventListener('change', function () { var it = filesFromInput(this); this.value = ''; closeSheet(true); ingest(it); }); });
async function walkHandle(dir, path, depth, out) {
  for await (var entry of dir.values()) {
    if (entry.kind === 'file') { if (/\.(zip|txt|jpe?g|png|gif|webp|mp4|3gp|mov|opus|ogg|m4a|mp3|aac|amr|pdf|docx?|xlsx?|pptx?|vcf|heic)$/i.test(entry.name)) out.push({ file: await entry.getFile(), path: path + entry.name }); }
    else if (depth < 4) await walkHandle(entry, path + entry.name + '/', depth + 1, out);
  }
  return out;
}
async function pickDirectory() {
  try { var h = await window.showDirectoryPicker({ id: 'chat-exports', mode: 'read' }); closeSheet(true); toast('Scanning folder…', 0); ingest(await walkHandle(h, h.name + '/', 0, [])); }
  catch (e) { if (e && e.name !== 'AbortError') toast('Folder picker failed: ' + e.message, 6000); }
}
var supportsDirInput = 'webkitdirectory' in document.createElement('input') && !/iPhone|iPad|iPod/.test(navigator.userAgent);
function addSheet() {
  openSheet('Add chat exports', '<div class="empty" style="padding:4px 0">' + addButtons() + '</div>', bindAdd);
}
function addButtons() {
  return '<button class="btn" data-a="files">📦 Choose .zip / .txt files</button>' +
    (supportsDirInput ? '<button class="btn alt" data-a="dir">📁 Choose a folder</button>' : '') +
    (window.showDirectoryPicker ? '<button class="btn alt" data-a="pick">🗂️ Open export folder (Chrome/Edge computer)</button>' : '') +
    '<div class="note">Pick one or many exported WhatsApp chats: <b>.zip</b> files (one per group, with media), unzipped export folders, or <b>.txt</b> exports. Photos, stickers, videos, voice notes and PDFs inside show up in the chat. You can add more groups any time.</div>' +
    '<button class="linkbtn" data-a="any">.zip files greyed out? Choose any file instead</button>';
}
function bindAdd(root) {
  root.querySelectorAll('[data-a]').forEach(function (b) {
    b.addEventListener('click', function () { var a = b.dataset.a; if (a === 'files') $('fFiles').click(); else if (a === 'any') $('fAny').click(); else if (a === 'dir') $('fDir').click(); else if (a === 'pick') pickDirectory(); });
  });
}
/* drag & drop (desktop) */
var dragN = 0;
document.addEventListener('dragenter', function (e) { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0) { dragN++; $('drop').classList.add('on'); } });
document.addEventListener('dragleave', function () { if (--dragN <= 0) { dragN = 0; $('drop').classList.remove('on'); } });
document.addEventListener('dragover', function (e) { e.preventDefault(); });
document.addEventListener('drop', function (e) {
  e.preventDefault(); dragN = 0; $('drop').classList.remove('on');
  var items = Array.from(e.dataTransfer.items || []), entries = items.map(function (i) { return i.webkitGetAsEntry && i.webkitGetAsEntry(); }).filter(Boolean);
  if (!entries.length) { ingest(Array.from(e.dataTransfer.files).map(function (f) { return { file: f, path: f.name }; })); return; }
  var out = [];
  function walk(en, path, depth) {
    return new Promise(function (res) {
      if (en.isFile) en.file(function (f) { out.push({ file: f, path: path + f.name }); res(); }, function () { res(); });
      else if (depth < 5) { var r = en.createReader(), all = []; (function rd() { r.readEntries(function (b) { if (!b.length) Promise.all(all.map(function (x) { return walk(x, path + en.name + '/', depth + 1); })).then(res); else { all = all.concat(Array.from(b)); rd(); } }, function () { res(); }); })(); }
      else res();
    });
  }
  Promise.all(entries.map(function (en) { return walk(en, '', 0); })).then(function () { ingest(out); });
});

/* ---------- chat list ---------- */
async function refreshChats() {
  S.chats = (await DB.allChats()).sort(function (a, b) { return b.last - a.last; });
  renderList();
}
function previewText(p) {
  if (!p) return '';
  var who = p.s ? (S.me.has(p.s) ? 'You' : p.s) + ': ' : '';
  var body = p.k === 'deleted' ? '🚫 ' + p.b : p.k === 'text' || p.k === 'system' || !p.k ? p.b : (KIND_LABEL[p.k] || '') + (p.b ? ' ' + p.b : '');
  return who + String(body).split('\n')[0];
}
function renderList() {
  var q = $('gs').value.trim().toLowerCase(), g = $('groups');
  $('gsWrap').classList.toggle('hidden', !S.chats.length);
  if (!S.chats.length) {
    g.innerHTML = '<div class="empty"><div class="logo"><svg viewBox="0 0 24 24"><path d="M21 6h-2v9H6v2c0 .55.45 1 1 1h11l4 4V7c0-.55-.45-1-1-1zm-4 6V3c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v14l4-4h10c.55 0 1-.45 1-1z"/></svg></div>' +
      '<h2>Chat Export Viewer</h2><div class="note" style="font-size:15px">View your exported WhatsApp group chats on this device, like in the app: browse chats, see photos, stickers, videos, voice notes and PDFs, search every message, filter by date or person, and see chat stats.</div>' + addButtons() +
      '<div class="priv">🔒 <span>Everything stays in this browser on this device. Nothing is uploaded, and your export files are never changed.</span></div><div class="note">v1: WhatsApp chat exports (.zip / .txt)</div>' +
      (DB.mode === 'idb' ? '<div class="note">Chats you add are kept in this browser so you don\'t have to pick them again. Phones (especially iPhone) may clear this if storage runs low — your original export files are untouched.</div>' : '<div class="note">This browser won\'t let this page save data here, so chats are kept only until you close the page.</div>') + '</div>';
    bindAdd(g); return;
  }
  var list = S.chats.filter(function (c) { return !q || c.name.toLowerCase().indexOf(q) >= 0; });
  var h = list.map(function (c) {
    return '<button class="g' + (S.cur && S.cur.id === c.id ? ' on' : '') + '" data-id="' + c.id + '"><div class="av" style="background:' + colorOf(c.name) + '">' + esc(initial(c.name)) + '</div><div class="gm"><div class="gt"><span class="gn">' + esc(c.name) + '</span><span class="gd">' + listDate(c.last) + '</span></div><div class="gp"><span>' + esc(previewText(c.prev)) + '</span><span class="cnt">' + c.users + '</span></div></div></button>';
  }).join('');
  if (q && !list.length) h = '<div class="note" style="padding:16px">No group names match.</div>';
  if (q.length >= 2) h = (list.length ? '<div class="sec">Groups</div>' : '') + h + '<div id="ghits"><div class="sec">Messages</div><div class="note" style="padding:0 16px">Searching…</div></div>';
  g.innerHTML = h;
  if (q.length >= 2) searchAll(q);
}
var searchSeq = 0;
async function loadMsgs(id) { if (S.cache.has(id)) return S.cache.get(id); var m = await DB.getMsgs(id); if (m) S.cache.set(id, m); return m || []; }
async function searchAll(q) {
  var my = ++searchSeq, out = [], total = 0;
  for (var i = 0; i < S.chats.length; i++) {
    var c = S.chats[i], ms = await loadMsgs(c.id); if (my !== searchSeq) return;
    for (var j = ms.length - 1; j >= 0; j--) { var m = ms[j]; if (m.s !== null && (m.b.toLowerCase().indexOf(q) >= 0 || (m.m && m.m.toLowerCase().indexOf(q) >= 0))) { total++; if (out.length < 300) out.push([c, m, j]); } }
  }
  var el = $('ghits'); if (!el) return;
  el.innerHTML = '<div class="sec">Messages (' + total + (total > out.length ? ', showing ' + out.length : '') + ')</div>' + (out.length ? out.map(function (x) {
    return '<button class="hitrow" data-id="' + x[0].id + '" data-j="' + x[2] + '"><small>' + esc(x[0].name) + ' · ' + dShort(x[1].d) + ' ' + fmtTime(x[1].t) + '</small><div><b>' + esc(x[1].s) + ':</b> ' + snippet(x[1].b || x[1].m, q) + '</div></button>';
  }).join('') : '<div class="note" style="padding:0 16px 16px">No messages match.</div>');
}
function snippet(b, q) { b = String(b).replace(/\s+/g, ' '); var i = b.toLowerCase().indexOf(q), s = Math.max(0, i - 30); return (s ? '…' : '') + hl(b.slice(s, s + 140), q); }
function hl(text, q) {
  if (!q) return esc(text); var lo = text.toLowerCase(), out = '', p = 0, i;
  while ((i = lo.indexOf(q, p)) >= 0) { out += esc(text.slice(p, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>'; p = i + q.length; }
  return out + esc(text.slice(p));
}
var gsT;
$('gs').addEventListener('input', function () { clearTimeout(gsT); gsT = setTimeout(renderList, 220); });
$('groups').addEventListener('click', function (e) {
  var b = e.target.closest('.g,.hitrow'); if (!b) return;
  if (b.classList.contains('hitrow')) openChat(b.dataset.id, { j: +b.dataset.j, q: $('gs').value.trim() });
  else openChat(b.dataset.id);
});

/* ---------- overlays + history (Android back button) ---------- */
var stack = [];
function pushOverlay(name, close) { stack.push({ name: name, close: close }); try { history.pushState({ o: name, n: stack.length }, ''); } catch (e) {} }
function popOverlay(name) { if (stack.length && stack[stack.length - 1].name === name) { try { history.back(); } catch (e) { var o = stack.pop(); o.close(); } } }
window.addEventListener('popstate', function () { var o = stack.pop(); if (o) o.close(); });

/* ---------- open chat ---------- */
function revokeUrls() { S.urls.forEach(function (u) { URL.revokeObjectURL(u); }); S.urls.clear(); }
async function openChat(id, opt) {
  opt = opt || {};
  var meta = S.chats.find(function (c) { return c.id === id; }); if (!meta) return;
  var same = S.cur && S.cur.id === id;
  if (!same) {
    revokeUrls(); S.cur = meta; S.msgs = await loadMsgs(id); S.have = new Set(meta.have || []);
    S.filter = { from: '', to: '', senders: new Set(), kinds: new Set() }; S.q = ''; $('cs').value = ''; closeSearch(true);
  }
  $('chat').classList.add('has');
  $('chAv').textContent = initial(meta.name); $('chAv').style.background = colorOf(meta.name);
  $('chName').querySelector('b').textContent = meta.name;
  $('chName').querySelector('small').textContent = meta.users + ' messages · ' + meta.senders.length + ' people · ' + dShort(meta.firstD) + ' – ' + dShort(meta.lastD);
  document.querySelectorAll('.g.on').forEach(function (x) { x.classList.remove('on'); });
  var gb = document.querySelector('.g[data-id="' + id + '"]'); if (gb) gb.classList.add('on');
  if (isNarrow() && !$('app').classList.contains('show-chat')) { $('app').classList.add('show-chat'); pushOverlay('chat', closeChatView); }
  computeView(); updateFbar(); showSuggest();
  if (opt.q) { openSearch(); $('cs').value = opt.q; runSearch(true); }
  if (opt.j != null) { var pos = S.view.indexOf(opt.j); if (pos >= 0) { jumpTo(pos); if (opt.q) { var hp = S.hits.indexOf(pos); if (hp >= 0) { S.hitPos = hp; updateCount(); markHit(); } } return; } }
  if (!same || !opt.keep) renderAt(S.view.length);
}
function closeChatView() { $('app').classList.remove('show-chat'); }
$('back').addEventListener('click', function () { if (stack.length && stack[stack.length - 1].name === 'chat') popOverlay('chat'); else closeChatView(); });
narrowMQ.addEventListener && narrowMQ.addEventListener('change', function () { if (!isNarrow()) $('app').classList.remove('show-chat'); });

function kindKey(m) { return m.k === 'deleted' ? 'text' : m.k; }
function computeView() {
  var f = S.filter, ms = S.msgs, v = [], active = f.from || f.to || f.senders.size || f.kinds.size;
  for (var i = 0; i < ms.length; i++) {
    var m = ms[i];
    if (active) {
      if (f.from && m.d < f.from) continue; if (f.to && m.d > f.to) continue;
      if ((f.senders.size || f.kinds.size) && m.s === null) continue;
      if (f.senders.size && !f.senders.has(m.s)) continue;
      if (f.kinds.size && !f.kinds.has(kindKey(m))) continue;
    }
    v.push(i);
  }
  S.view = v;
  if (S.q) runSearch(false);
}
function filterActive() { var f = S.filter; return !!(f.from || f.to || f.senders.size || f.kinds.size); }
function updateFbar() {
  var on = filterActive(); $('fbar').classList.toggle('on', on);
  if (on) { var f = S.filter, parts = []; if (f.from || f.to) parts.push((f.from ? dShort(f.from) : '…') + '–' + (f.to ? dShort(f.to) : '…')); if (f.senders.size) parts.push(f.senders.size + ' sender' + (f.senders.size > 1 ? 's' : '')); if (f.kinds.size) parts.push(Array.from(f.kinds).map(function (k) { return KIND_LABEL[k].replace(/^\S+\s/, ''); }).join(', ')); $('ftext').textContent = 'Filtered: ' + S.view.filter(function (i) { return S.msgs[i].s !== null; }).length + ' msgs · ' + parts.join(' · '); }
}
$('fclear').addEventListener('click', function () { S.filter = { from: '', to: '', senders: new Set(), kinds: new Set() }; computeView(); updateFbar(); renderAt(S.view.length); });
$('fedit').addEventListener('click', filterSheet);

/* ---------- message rendering (windowed) ---------- */
var WIN = 160;
function fmtText(b) {
  if (S.q) return hl(b, S.q.toLowerCase());
  var s = esc(b);
  s = s.replace(/```([\s\S]+?)```/g, '<code>$1</code>')
    .replace(/(^|[\s(])\*(?!\s)([^*\n]+?)\*(?=[\s).,!?:;]|$)/g, '$1<b>$2</b>')
    .replace(/(^|[\s(])_(?!\s)([^_\n]+?)_(?=[\s).,!?:;]|$)/g, '$1<i>$2</i>')
    .replace(/(^|[\s(])~(?!\s)([^~\n]+?)~(?=[\s).,!?:;]|$)/g, '$1<s>$2</s>')
    .replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>'; });
  return s;
}
function msgHtml(pos) {
  var m = S.msgs[S.view[pos]], prev = pos > 0 ? S.msgs[S.view[pos - 1]] : null, h = '';
  if (!prev || prev.d !== m.d) h += '<div class="ds"><span>' + dLabel(m.d) + '</span></div>';
  if (m.s === null) return h + '<div class="sys" data-p="' + pos + '"><span>' + esc(m.b) + '</span></div>';
  var me = S.me.has(m.s), first = !prev || prev.s !== m.s || prev.d !== m.d;
  var stk = m.k === 'sticker' && !m.b && S.have.has(m.m);
  var cls = 'row ' + (me ? 'me' : 'them') + (first ? ' first' : '') + (stk ? ' stk' : '') + (S.hits.length && S.hits[S.hitPos] === pos ? ' hit' : '');
  h += '<div class="' + cls + '" data-p="' + pos + '"><div class="bub">';
  if (!me && first) h += '<button class="sn" data-s="' + esc(m.s) + '" style="color:' + colorOf(m.s) + '">' + esc(m.s) + '</button>';
  if (m.m) {
    if (S.have.has(m.m)) h += '<div class="md md-' + m.k + '" data-f="' + esc(m.m) + '" data-k="' + m.k + '">' + KIND_ICON[m.k] + '</div>';
    else h += '<div class="att"><span class="ic">' + (KIND_ICON[m.k] || '📎') + '</span><div><b>' + esc(m.m) + '</b><small>File not in this export</small></div></div>';
  } else if (m.k === 'omitted') h += '<div class="att"><span class="ic">📎</span><div><b>' + (m.ok ? esc(m.ok[0].toUpperCase() + m.ok.slice(1)) + ' omitted' : 'Media omitted') + '</b><small>Exported without media</small></div></div>';
  if (m.k === 'deleted') h += '<span class="del">🚫 ' + esc(m.b) + '</span>';
  else if (m.b) h += '<span class="tx">' + fmtText(m.b) + '</span>';
  h += '<span class="tm">' + (m.e ? 'Edited ' : '') + fmtTime(m.t) + '</span></div></div>';
  return h;
}
function rangeHtml(a, b) { var h = ''; for (var i = a; i < b; i++) h += msgHtml(i); return h; }
function renderAt(pos, center) {
  var n = S.view.length, box = $('msgs');
  if (!n) { box.innerHTML = '<div class="sys"><span>No messages match these filters.</span></div>'; S.start = S.end = 0; updateFab(); return; }
  if (center) { S.start = Math.max(0, pos - (WIN >> 1)); S.end = Math.min(n, S.start + WIN); S.start = Math.max(0, S.end - WIN); }
  else { S.end = Math.min(n, Math.max(pos, 1)); S.start = Math.max(0, S.end - WIN); }
  box.innerHTML = rangeHtml(S.start, S.end);
  observeMedia(box);
  if (!center) box.scrollTop = box.scrollHeight;
  updateFab();
}
function jumpTo(pos) {
  renderAt(pos, true);
  var el = $('msgs').querySelector('[data-p="' + pos + '"]');
  if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1700); }
}
var loadingMore = false;
$('msgs').addEventListener('scroll', function () {
  var box = this; updateFab(); floatDate();
  if (loadingMore) return;
  if (box.scrollTop < 500 && S.start > 0) {
    loadingMore = true; var ns = Math.max(0, S.start - 120), oh = box.scrollHeight, firstOld = box.firstElementChild;
    var tmp = document.createElement('div'); tmp.innerHTML = rangeHtml(ns, S.start);
    // the old first item may now not need its date separator
    if (firstOld && firstOld.classList.contains('ds') && S.msgs[S.view[ns + (S.start - ns) - 1]].d === S.msgs[S.view[S.start]].d) firstOld.remove();
    var frag = document.createDocumentFragment(); while (tmp.firstChild) frag.appendChild(tmp.firstChild);
    box.insertBefore(frag, box.firstChild); S.start = ns; box.scrollTop += box.scrollHeight - oh; observeMedia(box);
    loadingMore = false;
  } else if (box.scrollHeight - box.scrollTop - box.clientHeight < 500 && S.end < S.view.length) {
    loadingMore = true; var ne = Math.min(S.view.length, S.end + 120); box.insertAdjacentHTML('beforeend', rangeHtml(S.end, ne)); S.end = ne; observeMedia(box); loadingMore = false;
  }
}, { passive: true });
var fdT;
function floatDate() {
  var box = $('msgs'), r = box.getBoundingClientRect(), fd = $('fdate');
  var el = document.elementFromPoint(r.left + r.width / 2, r.top + 24), row = el && el.closest && el.closest('[data-p]');
  if (!row) { var ds0 = el && el.closest && el.closest('.ds'); if (ds0) { fd.classList.remove('on'); return; } }
  if (!row || !S.view.length) return;
  var m = S.msgs[S.view[+row.dataset.p]]; if (!m) return;
  fd.textContent = dLabel(m.d); fd.style.top = (box.offsetTop + 6) + 'px'; fd.classList.add('on');
  clearTimeout(fdT); fdT = setTimeout(function () { fd.classList.remove('on'); }, 1400);
}
function updateFab() { var box = $('msgs'); $('fab').classList.toggle('on', S.end < S.view.length || box.scrollHeight - box.scrollTop - box.clientHeight > 700); }
$('fab').addEventListener('click', function () { if (S.end < S.view.length) renderAt(S.view.length); else { var b = $('msgs'); b.scrollTop = b.scrollHeight; } updateFab(); });

/* ---------- media ---------- */
var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); loadMedia(e.target); } }); }, { root: $('msgs'), rootMargin: '600px 0px' }) : null;
function observeMedia(root) { root.querySelectorAll('.md:not([data-o])').forEach(function (el) { el.setAttribute('data-o', '1'); io ? io.observe(el) : loadMedia(el); }); }
async function mediaUrl(f) {
  if (S.urls.has(f)) return S.urls.get(f);
  var b = await DB.getMedia(S.cur.id, f); if (!b) return null;
  if (!b.type || b.type === 'application/octet-stream') b = new Blob([b], { type: mimeOf(f) });
  var u = URL.createObjectURL(b); S.urls.set(f, u); S.urls.set(f + '\u0001size', b.size); return u;
}
var opusOK = (function () { try { return !!document.createElement('audio').canPlayType('audio/ogg; codecs="opus"'); } catch (e) { return false; } })();
async function loadMedia(el) {
  var f = el.dataset.f, k = el.dataset.k, cid = S.cur.id, u;
  try { u = await mediaUrl(f); } catch (e) { u = null; }
  if (!S.cur || S.cur.id !== cid || !el.isConnected) return;
  if (!u) { el.outerHTML = '<div class="att"><span class="ic">' + (KIND_ICON[k] || '📎') + '</span><div><b>' + esc(f) + '</b><small>File not found</small></div></div>'; return; }
  var dl = '<a href="' + u + '" download="' + esc(f) + '">Save</a>';
  if (k === 'image' || k === 'sticker') { var img = new Image(); img.alt = f; img.decoding = 'async'; img.src = u; img.dataset.f = f; img.className = 'zoom'; img.onerror = function () { el.innerHTML = '<div class="att"><span class="ic">🖼️</span><div><b>' + esc(f) + '</b><small>Can\'t show this image here · ' + dl + '</small></div></div>'; }; el.textContent = ''; el.appendChild(img); }
  else if (k === 'video') { el.innerHTML = '<video controls playsinline preload="metadata" src="' + u + '#t=0.1"></video>'; el.querySelector('video').onerror = function () { el.outerHTML = '<div class="att"><span class="ic">🎥</span><div><b>' + esc(f) + '</b><small>This browser can\'t play it · ' + dl + '</small></div></div>'; }; }
  else if (k === 'audio') {
    var isOpus = /\.(opus|ogg|oga)$/i.test(f);
    var warn = '<div class="warnln">This browser can\'t play .opus voice notes. Tap Save and open it in a music/voice app.</div>';
    el.innerHTML = (isOpus && !opusOK ? '' : '<audio controls preload="none" src="' + u + '"></audio>') + '<div class="mlinks"><span class="warnln">🎤 ' + esc(f) + '</span>' + dl + '</div>' + (isOpus && !opusOK ? warn : '');
    var au = el.querySelector('audio'); if (au) au.onerror = function () { au.remove(); el.insertAdjacentHTML('beforeend', warn); };
  } else {
    var size = S.urls.get(f + '\u0001size'), ext = (f.split('.').pop() || '').toUpperCase();
    el.innerHTML = '<a class="doc" href="' + u + '" target="_blank" rel="noopener"><span class="ic">📄</span><div><b>' + esc(f) + '</b><small>' + ext + ' · ' + fmtBytes(size) + ' · tap to open</small></div></a><div class="mlinks">' + dl + '</div>';
  }
}
$('msgs').addEventListener('click', function (e) {
  var img = e.target.closest('img.zoom'); if (img) { openLightbox(img.src, img.dataset.f); return; }
  var sn = e.target.closest('.sn'); if (sn) { senderSheet(sn.dataset.s); return; }
});
function openLightbox(src, name) { $('lbI').src = src; $('lbN').textContent = name; $('lbS').href = src; $('lbS').setAttribute('download', name); $('lb').classList.add('on'); pushOverlay('lb', function () { $('lb').classList.remove('on'); $('lbI').removeAttribute('src'); }); }
$('lbX').addEventListener('click', function () { popOverlay('lb'); });
$('lb').addEventListener('click', function (e) { if (e.target === this) popOverlay('lb'); });

/* ---------- in-chat search ---------- */
function openSearch() { $('sbar').classList.add('on'); $('chat').classList.add('searching'); setTimeout(function () { $('cs').focus(); }, 30); }
function closeSearch(silent) { $('sbar').classList.remove('on'); $('chat').classList.remove('searching'); if (S.q) { S.q = ''; S.hits = []; S.hitPos = -1; $('cs').value = ''; if (!silent) renderAt(S.end || S.view.length, false); } $('scount').textContent = ''; }
$('srchBtn').addEventListener('click', function () { $('sbar').classList.contains('on') ? closeSearch() : openSearch(); });
$('sclose').addEventListener('click', function () { closeSearch(); });
var csT;
$('cs').addEventListener('input', function () { clearTimeout(csT); csT = setTimeout(function () { runSearch(true); }, 250); });
$('cs').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); stepHit(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') closeSearch(); });
function runSearch(jump) {
  var q = $('cs').value.trim().toLowerCase(); S.q = q; S.hits = [];
  if (q) for (var p = 0; p < S.view.length; p++) { var m = S.msgs[S.view[p]]; if (m.s !== null && ((m.b && m.b.toLowerCase().indexOf(q) >= 0) || (m.m && m.m.toLowerCase().indexOf(q) >= 0) || m.s.toLowerCase().indexOf(q) >= 0)) S.hits.push(p); }
  S.hitPos = S.hits.length ? S.hits.length - 1 : -1;
  updateCount();
  if (jump) { if (S.hitPos >= 0) jumpTo(S.hits[S.hitPos]); else renderAt(S.view.length); }
}
function updateCount() { $('scount').textContent = S.q ? (S.hits.length ? (S.hitPos + 1) + '/' + S.hits.length : '0') : ''; }
function markHit() { document.querySelectorAll('.row.hit').forEach(function (x) { x.classList.remove('hit'); }); var el = $('msgs').querySelector('[data-p="' + S.hits[S.hitPos] + '"]'); if (el) el.classList.add('hit'); }
function stepHit(d) {
  if (!S.hits.length) return; S.hitPos = (S.hitPos + d + S.hits.length) % S.hits.length; updateCount();
  var pos = S.hits[S.hitPos];
  if (pos < S.start || pos >= S.end) jumpTo(pos); else { var el = $('msgs').querySelector('[data-p="' + pos + '"]'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  markHit();
}
$('snext').addEventListener('click', function () { stepHit(1); });
$('sprev').addEventListener('click', function () { stepHit(-1); });

/* ---------- sheets ---------- */
function openSheet(title, html, mount) {
  var already = $('sheet').classList.contains('on');
  $('shT').textContent = title; $('shB').innerHTML = html; $('shB').scrollTop = 0;
  $('sheet').classList.add('on'); $('veil').classList.add('on');
  if (!already) pushOverlay('sheet', function () { $('sheet').classList.remove('on'); $('veil').classList.remove('on'); });
  if (mount) mount($('shB'));
}
function closeSheet(now) { if ($('sheet').classList.contains('on')) popOverlay('sheet'); }
$('shX').addEventListener('click', function () { closeSheet(); });
$('veil').addEventListener('click', function () { closeSheet(); });
function menu(items) { return '<div class="menu">' + items.map(function (it, i) { return '<button data-i="' + i + '"><span class="e">' + it[0] + '</span>' + esc(it[1]) + '</button>'; }).join('') + '</div>'; }
function menuSheet(title, items) { openSheet(title, menu(items), function (r) { r.querySelectorAll('[data-i]').forEach(function (b) { b.addEventListener('click', function () { items[+b.dataset.i][2](); }); }); }); }

$('addBtn').addEventListener('click', addSheet);
$('listMenu').addEventListener('click', function () {
  menuSheet('Menu', [
    ['➕', 'Add chats', addSheet],
    ['📊', 'Stats for all chats', allStats],
    ['🗄️', 'Manage stored chats', manageSheet],
    ['🌓', 'Switch light / dark', function () { toggleTheme(); closeSheet(); }],
    ['🔒', 'Privacy & help', aboutSheet],
    ['📤', 'Share this app', shareApp],
    ['ℹ️', 'About', aboutAppSheet]
  ]);
});
$('chatMenu').addEventListener('click', function () {
  menuSheet(S.cur ? S.cur.name : 'Chat', [
    ['🔍', 'Search in this chat', function () { closeSheet(); openSearch(); }],
    ['📅', 'Jump to date', dateSheet],
    ['⚙️', 'Filter messages', filterSheet],
    ['📊', 'Chat stats', function () { chatStats(); }],
    ['🙋', 'Who is "me"?', meSheet],
    ['⬆️', 'First message', function () { closeSheet(); renderAt(0, true); $('msgs').scrollTop = 0; }],
    ['🗑️', 'Remove from viewer', function () { removeChat(S.cur.id); }]
  ]);
});
$('dateBtn').addEventListener('click', dateSheet);
$('chName').addEventListener('click', chatStats);

function dateSheet() {
  var c = S.cur;
  openSheet('Jump to date', '<div class="fl"><div class="two"><label>Date<input type="date" id="jd" min="' + c.firstD + '" max="' + c.lastD + '" value="' + c.lastD + '"></label></div></div><div class="acts" style="justify-content:space-between"><button class="btn alt" id="jf">First</button><button class="btn alt" id="jl">Latest</button><button class="btn" id="jg">Go</button></div>', function () {
    $('jg').onclick = function () { var v = $('jd').value; if (!v) return; var pos = -1; for (var p = 0; p < S.view.length; p++) if (S.msgs[S.view[p]].d >= v) { pos = p; break; } closeSheet(); if (pos < 0) { toast('No messages on or after that date'); return; } jumpToDate(pos); };
    $('jf').onclick = function () { closeSheet(); renderAt(0, true); $('msgs').scrollTop = 0; };
    $('jl').onclick = function () { closeSheet(); renderAt(S.view.length); };
  });
}
function jumpToDate(pos) {
  renderAt(pos, true);
  var el = $('msgs').querySelector('[data-p="' + pos + '"]');
  if (el) { var ds = el.previousElementSibling && el.previousElementSibling.classList.contains('ds') ? el.previousElementSibling : el; $('msgs').scrollTop = Math.max(0, ds.offsetTop - $('msgs').offsetTop - 8); el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1700); }
}
function filterSheet() {
  var c = S.cur, f = S.filter, counts = {};
  S.msgs.forEach(function (m) { if (m.s !== null) counts[m.s] = (counts[m.s] || 0) + 1; });
  var senders = c.senders.slice().sort(function (a, b) { return (counts[b] || 0) - (counts[a] || 0); });
  var kinds = ['text', 'image', 'sticker', 'video', 'audio', 'doc', 'omitted'];
  openSheet('Filter messages',
    '<div class="fl"><b>Date range</b><div class="two"><label>From<input type="date" id="ff" min="' + c.firstD + '" max="' + c.lastD + '" value="' + f.from + '"></label><label>To<input type="date" id="ft" min="' + c.firstD + '" max="' + c.lastD + '" value="' + f.to + '"></label></div></div>' +
    '<div class="fl"><b>Type</b><div class="chips">' + kinds.map(function (k) { return '<label class="chip"><input type="checkbox" name="fk" value="' + k + '"' + (f.kinds.has(k) ? ' checked' : '') + '>' + KIND_LABEL[k] + '</label>'; }).join('') + '</div></div>' +
    '<div class="fl"><b>Sender</b>' + senders.map(function (s) { return '<label class="ck"><input type="checkbox" name="fs" value="' + esc(s) + '"' + (f.senders.has(s) ? ' checked' : '') + '><span>' + esc(s) + (S.me.has(s) ? ' (me)' : '') + '</span><small>' + (counts[s] || 0) + '</small></label>'; }).join('') + '</div>' +
    '<div class="acts"><button class="btn alt" id="fr">Reset</button><button class="btn" id="fa">Apply</button></div>', function (r) {
      $('fr').onclick = function () { r.querySelectorAll('input[type=checkbox]').forEach(function (x) { x.checked = false; }); $('ff').value = ''; $('ft').value = ''; };
      $('fa').onclick = function () {
        S.filter = { from: $('ff').value, to: $('ft').value, senders: new Set(Array.from(r.querySelectorAll('input[name=fs]:checked')).map(function (x) { return x.value; })), kinds: new Set(Array.from(r.querySelectorAll('input[name=fk]:checked')).map(function (x) { return x.value; })) };
        closeSheet(); computeView(); updateFbar(); renderAt(S.view.length);
      };
    });
}
function senderSheet(s) {
  var isMe = S.me.has(s);
  menuSheet(s, [
    [isMe ? '↩️' : '🙋', isMe ? 'This is not me' : 'This is me (show on the right)', function () { isMe ? S.me.delete(s) : S.me.add(s); saveMe(); closeSheet(); rerender(); }],
    ['👤', 'Show only ' + s + '\'s messages', function () { S.filter.senders = new Set([s]); closeSheet(); computeView(); updateFbar(); renderAt(S.view.length); }]
  ]);
}
function rerender() { var keep = $('msgs').scrollTop; var a = S.start, b = S.end; $('msgs').innerHTML = rangeHtml(a, b); observeMedia($('msgs')); $('msgs').scrollTop = keep; showSuggest(); renderList(); }
function meSheet() {
  var c = S.cur;
  openSheet('Who is "me"?', '<div class="note" style="margin-bottom:8px">Your messages are shown on the right in green. Pick every name you used (it applies to all chats and is saved in this browser).</div>' +
    c.senders.map(function (s) { return '<label class="ck"><input type="checkbox" value="' + esc(s) + '"' + (S.me.has(s) ? ' checked' : '') + '><span>' + esc(s) + '</span></label>'; }).join('') +
    '<div class="acts"><button class="btn" id="mok">Done</button></div>', function (r) {
      $('mok').onclick = function () { r.querySelectorAll('input').forEach(function (x) { x.checked ? S.me.add(x.value) : S.me.delete(x.value); }); saveMe(); closeSheet(); rerender(); };
    });
}
function showSuggest() {
  var el = $('suggest'); el.classList.add('hidden');
  if (!S.cur || S.cur.senders.some(function (s) { return S.me.has(s); })) return;
  try { if (localStorage.getItem('cev-me-dismiss-' + S.cur.id)) return; } catch (e) {}
  var cand = S.cur.senders.find(function (s) { return /^you$/i.test(s.replace(/^~\s*/, '').trim()); });
  if (!cand) return;
  el.innerHTML = '<span>Is <b>' + esc(cand) + '</b> you? Your messages will show on the right.</span><button class="btn sm" id="sgy">Yes</button><button class="btn sm alt" id="sgp">Pick</button><button class="btn sm alt" id="sgn">No</button>';
  el.classList.remove('hidden');
  $('sgy').onclick = function () { S.me.add(cand); saveMe(); rerender(); };
  $('sgp').onclick = meSheet;
  $('sgn').onclick = function () { try { localStorage.setItem('cev-me-dismiss-' + S.cur.id, '1'); } catch (e) {} el.classList.add('hidden'); };
}

/* ---------- stats ---------- */
var STOP = new Set(('a an the and or but if then else of to in on at by for with from as is are was were be been being am i me my mine you your yours he him his she her hers it its we us our they them their this that these those there here what which who whom whose when where why how all any both each few more most other some such no nor not only own same so than too very can will just don should now do does did done have has had having get got go going gone also into out up down over under again once off about after before because while until would could shall should may might must let lets one two its im ive dont cant wont didnt doesnt isnt thats youre yes yeah ok okay okk oh ohh hmm hm ha haha hahaha lol pls plz please thanks thank thx ya yaa yah hi hii hello hey bro sir mam madam ' +
  'media omitted message deleted edited file attached null http https www com jpg webp opus pdf mp4 ' +
  'hai hain ka ki ke ko se na nahi nhi kya toh to bhi aur ho hoga tha thi the mein main mai hum tum aap ye yeh wo woh kar karo kr ab abhi ek bas haan han ji accha acha theek thik ' +
  'da di la le nu ah eh illa enna oru than dhan thaan sari seri nee naan avan aval ithu athu inga anga ena ennoda unakku enaku podu vaa po ille aama amma appa').split(/\s+/));
function statsHtml(ms, perChat) {
  var users = ms.filter(function (m) { return m.s !== null; });
  if (!users.length) return '<div class="note">No messages.</div>';
  var bySender = {}, byDay = {}, hm = [], media = 0, words = {};
  for (var w = 0; w < 7; w++) { hm.push(new Array(24).fill(0)); }
  users.forEach(function (m) {
    bySender[m.s] = (bySender[m.s] || 0) + 1; byDay[m.d] = (byDay[m.d] || 0) + 1; hm[m.w][m.h]++;
    if (m.m || m.k === 'omitted') media++;
    if (m.b && m.k !== 'deleted') {
      var t = m.b.toLowerCase().replace(/https?:\/\/\S+|www\.\S+/g, ' ').match(/[\p{L}\p{M}\p{N}']+/gu);
      if (t) t.forEach(function (x) { x = x.replace(/'/g, ''); if (x.length < 3 || /^\d+$/.test(x) || STOP.has(x)) return; words[x] = (words[x] || 0) + 1; });
    }
  });
  var days = Object.keys(byDay).sort(), first = days[0], last = days[days.length - 1];
  var h = '<div class="st"><div class="kp"><div><b>' + users.length.toLocaleString() + '</b><small>messages</small></div><div><b>' + Object.keys(bySender).length + '</b><small>people</small></div><div><b>' + media + '</b><small>media</small></div><div><b>' + days.length + '</b><small>active days</small></div><div><b>' + (users.length / days.length).toFixed(1) + '</b><small>msgs / active day</small></div></div>';
  h += '<div class="note">' + dLabel(first) + ' – ' + dLabel(last) + '</div>';
  if (perChat) { h += '<h4>Messages by chat</h4>' + bars(perChat, 25); }
  h += '<h4>Messages by sender</h4>' + bars(Object.keys(bySender).map(function (s) { return [s + (S.me.has(s) ? ' (me)' : ''), bySender[s]]; }), 25);
  // per day / week / month chart
  var span = Math.round((dObj(last) - dObj(first)) / 864e5) + 1, unit = span > 1100 ? 'month' : span > 200 ? 'week' : 'day', buckets = [], keyIdx = {};
  for (var d = dObj(first); d <= dObj(last); d.setDate(d.getDate() + 1)) {
    var k = unit === 'month' ? dkey(d).slice(0, 7) : unit === 'week' ? dkey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))) : dkey(d);
    if (!(k in keyIdx)) { keyIdx[k] = buckets.length; buckets.push([k, 0]); }
    buckets[keyIdx[k]][1] += byDay[dkey(d)] || 0;
  }
  var mx = Math.max.apply(null, buckets.map(function (b) { return b[1]; })) || 1, n = buckets.length;
  h += '<h4>Messages per ' + unit + '</h4><svg class="daychart" viewBox="0 0 ' + n * 10 + ' 100" preserveAspectRatio="none">' + buckets.map(function (b, i) { var bh = b[1] / mx * 96; return b[1] ? '<rect x="' + (i * 10 + 1) + '" y="' + (100 - bh) + '" width="8" height="' + bh + '" fill="#00a884"><title>' + b[0] + ': ' + b[1] + '</title></rect>' : ''; }).join('') + '</svg><div class="axis"><span>' + dShort(first) + '</span><span>busiest: ' + mx + '</span><span>' + dShort(last) + '</span></div>';
  // heatmap (Mon..Sun)
  var hmx = 1; hm.forEach(function (r) { r.forEach(function (v) { if (v > hmx) hmx = v; }); });
  var order = [1, 2, 3, 4, 5, 6, 0], dn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  h += '<h4>Active hours</h4><div class="hm">' + order.map(function (w) { return '<span>' + dn[w] + '</span>' + hm[w].map(function (v, hr) { return '<i title="' + dn[w] + ' ' + hr + ':00 – ' + v + '" style="opacity:' + (v ? (0.15 + 0.85 * v / hmx).toFixed(2) : 0.06) + '"></i>'; }).join(''); }).join('') + '</div><div class="axis" style="margin-left:32px"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span></div>';
  var tw = Object.keys(words).sort(function (a, b) { return words[b] - words[a]; }).slice(0, 40);
  h += '<h4>Top words</h4><div class="words">' + (tw.length ? tw.map(function (x) { return '<span>' + esc(x) + '<small>' + words[x] + '</small></span>'; }).join('') : '<span class="note">Not enough text</span>') + '</div></div>';
  return h;
}
function bars(rows, lim) {
  rows.sort(function (a, b) { return b[1] - a[1]; }); var mx = rows.length ? rows[0][1] : 1, tot = rows.reduce(function (a, r) { return a + r[1]; }, 0);
  var more = rows.length > lim ? '<div class="note">+' + (rows.length - lim) + ' more</div>' : '';
  return rows.slice(0, lim).map(function (r) { return '<div class="br"><span class="l" title="' + esc(r[0]) + '">' + esc(r[0]) + '</span><span class="t"><i style="width:' + (r[1] / mx * 100).toFixed(1) + '%"></i></span><span class="n">' + r[1] + ' · ' + Math.round(r[1] / tot * 100) + '%</span></div>'; }).join('') + more;
}
function chatStats() { var ms = S.view.map(function (i) { return S.msgs[i]; }); openSheet('Stats · ' + S.cur.name + (filterActive() ? ' (filtered)' : ''), statsHtml(ms)); }
async function allStats() {
  if (!S.chats.length) { toast('Add some chats first'); return; }
  openSheet('Stats · all chats', '<div class="note">Crunching…</div>');
  var all = [], per = [];
  for (var i = 0; i < S.chats.length; i++) { var ms = await loadMsgs(S.chats[i].id); per.push([S.chats[i].name, S.chats[i].users]); for (var j = 0; j < ms.length; j++) all.push(ms[j]); }
  $('shB').innerHTML = statsHtml(all, per);
}

/* ---------- manage / about ---------- */
async function manageSheet() {
  var est = '', pers = '';
  try { if (navigator.storage && navigator.storage.estimate) { var e = await navigator.storage.estimate(); est = fmtBytes(e.usage) + ' used of about ' + fmtBytes(e.quota); } } catch (x) {}
  try { if (navigator.storage && navigator.storage.persisted) pers = (await navigator.storage.persisted()) ? 'Protected from automatic clean-up.' : 'Browser may clear this under storage pressure.'; } catch (x) {}
  openSheet('Manage stored chats',
    '<div class="note" style="margin-bottom:10px">' + (DB.mode === 'idb' ? 'Saved in this browser. ' + esc(est) + '. ' + esc(pers) : 'Not saved (' + esc(DB.why) + '). Chats disappear when you close this page.') + '<br>Removing a chat here only removes it from this viewer. Your export files are never touched.</div>' +
    (S.chats.length ? S.chats.map(function (c) { return '<div class="ck"><span>' + esc(c.name) + '<br><small>' + c.users + ' msgs · ' + (c.have || []).length + '/' + c.refs + ' media files · ' + fmtBytes(c.size) + '</small></span><button class="btn sm warn" data-rm="' + c.id + '">Remove</button></div>'; }).join('') + '<div class="acts"><button class="btn warn" id="rmall">Remove all from viewer</button></div>' : '<div class="note">No chats yet.</div>'), function (r) {
      r.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { removeChat(b.dataset.rm); }; });
      var ra = $('rmall'); if (ra) ra.onclick = async function () { if (!confirm('Remove all ' + S.chats.length + ' chats from this viewer? (Your export files are not affected.)')) return; for (var i = 0; i < S.chats.length; i++) await DB.remove(S.chats[i].id); S.cache.clear(); resetChat(); closeSheet(); refreshChats(); };
    });
}
function resetChat() { revokeUrls(); S.cur = null; S.msgs = null; $('chat').classList.remove('has'); if ($('app').classList.contains('show-chat')) { if (stack.length && stack[stack.length - 1].name === 'chat') popOverlay('chat'); else closeChatView(); } }
async function removeChat(id) {
  var c = S.chats.find(function (x) { return x.id === id; }); if (!c) return;
  if (!confirm('Remove "' + c.name + '" from this viewer?\nYour export file is not affected; you can add it again later.')) return;
  await DB.remove(id); S.cache.delete(id); closeSheet();
  if (S.cur && S.cur.id === id) setTimeout(resetChat, 50);
  await refreshChats(); toast('Removed from viewer');
}
function aboutSheet() {
  openSheet('Privacy & help', '<div class="note" style="font-size:15px;color:var(--txt)"><p>🔒 <b>Private by design.</b> This page has no server and makes no network requests. Your chats are read and shown only inside this browser on this device. A built-in security policy blocks the page from contacting the internet.</p>' +
    '<p><b>Chat Export Viewer v1</b> reads WhatsApp chat exports: .zip files (with media), unzipped export folders, and .txt exports.</p><p><b>Add chats:</b> In WhatsApp, open a group → ⋮ → More → Export chat → Include media. Save the .zip, then use “Add chats” here and pick one or many .zip files.</p>' +
    '<p><b>Your name:</b> tap a sender name in a chat → “This is me” to show your messages on the right.</p>' +
    '<p><b>Voice notes (.opus):</b> some browsers, mainly Safari on iPhone, can\'t play them; use Save and open them in another app.</p>' +
    '<p><b>Storage:</b> ' + (DB.mode === 'idb' ? 'chats you add are saved in this browser (IndexedDB). Clearing site data or low storage on the phone can remove them; just add the .zip files again.' : 'this browser does not allow saving here (' + esc(DB.why) + '), so chats are kept only while this page is open.') + '</p></div>');
}
function toggleTheme() { var t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = t; try { localStorage.setItem('cev-theme', t); } catch (e) {} document.querySelector('meta[name=theme-color]').content = t === 'light' ? '#f0f2f5' : '#202c33'; }
try { if (localStorage.getItem('cev-theme') === 'light') toggleTheme(); } catch (e) {}


/* ---------- about + share this app (no chat data is ever shared) ---------- */
var APP_VERSION = '1.2.0';
var PUBLIC_URL = 'https://me-rk.github.io/chat-export-viewer/';
var REPO_URL = 'https://github.com/me-RK/chat-export-viewer';
function xlink(href, text) { return '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + text + '</a>'; }
function aboutAppSheet() {
  openSheet('About',
    '<div class="about"><div class="ab-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 6h-2v9H6v2c0 .55.45 1 1 1h11l4 4V7c0-.55-.45-1-1-1zm-4 6V3c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v14l4-4h10c.55 0 1-.45 1-1z"/></svg></div>' +
    '<h4>Chat Export Viewer</h4><div class="ver">Version ' + APP_VERSION + '</div>' +
    '<p>View exported WhatsApp group chats offline, in your browser.</p>' +
    '<p class="priv">🔒 Nothing is uploaded. Your chats stay on this device.</p>' +
    '<div class="ab-links">' +
      xlink(REPO_URL, '⭐ Star on GitHub') +
      xlink(REPO_URL + '/issues/new', '🐞 Report a bug') +
      xlink('https://github.com/me-RK', '👨‍💻 More projects') +
      xlink(REPO_URL + '/blob/main/LICENSE', '📄 MIT license') +
      '<button type="button" id="abShare">📤 Share this app</button>' +
    '</div>' +
    '<input class="ab-url" id="abUrl" readonly value="' + PUBLIC_URL + '" aria-label="App link">' +
    '<div class="ab-na">Made by Rithik Krisna · Not affiliated with WhatsApp or Meta.</div></div>',
    function (r) {
      r.querySelector('#abShare').addEventListener('click', function () { shareApp(); });
    });
}
function closeSheetThen(fn) { // close the open sheet through history, then run fn (avoids racing history.back)
  if (!$('sheet').classList.contains('on')) { fn(); return; }
  window.addEventListener('popstate', function () { setTimeout(fn, 0); }, { once: true });
  closeSheet();
}
function shareApp() {
  var data = { title: 'Chat Export Viewer', text: 'View WhatsApp chat exports offline. Nothing is uploaded.', url: PUBLIC_URL };
  if (navigator.share) {
    navigator.share(data).then(function () { closeSheetThen(function () {}); }, function (e) { if (!e || e.name !== 'AbortError') copyAppLink(); });
    return;
  }
  copyAppLink();
}
function copyAppLink() {
  var ok = function () { toast('Link copied: ' + PUBLIC_URL); closeSheetThen(function () {}); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(PUBLIC_URL).then(ok, showAppLink);
  else showAppLink();
}
function showAppLink() {
  toast('Copy this link: ' + PUBLIC_URL, 6000);
  aboutAppSheet(); // replaces the open sheet in place (no new history entry) or opens About
  var i = $('abUrl');
  if (i) { i.style.display = 'block'; try { i.focus(); i.select(); } catch (e) {} }
}
$('aboutLink').addEventListener('click', aboutAppSheet);

/* ---------- boot ---------- */
window.addEventListener('pagehide', revokeUrls);
(async function () {
  await DB.open();
  if (DB.mode !== 'idb') { $('banner').textContent = 'Heads up: this browser won\'t let the page save chats here, so they\'re kept only until you close it.'; $('banner').classList.add('on'); }
  await refreshChats();
  window.__waReady = true;
})();
window.__wa = { S: S, DB: DB, ingest: ingest, worker: function () { return { used: !!worker, failed: workerFailed }; } };
})();

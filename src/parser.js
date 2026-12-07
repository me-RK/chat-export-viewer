/* WhatsApp export parser. Pure JS, no DOM. Runs in a Worker, on the main thread, or in Node. */
var WAParser = (function () {
  'use strict';
  var SP = '[\\s\\u202f\\u00a0]';
  var DATE = '(\\d{1,4})[\\/.\\-](\\d{1,2})[\\/.\\-](\\d{1,4}),?' + SP + '+';
  var TIME = '(\\d{1,2})[:.](\\d{2})(?:[:.](\\d{2}))?(?:' + SP + '*([AaPp])\\.?' + SP + '?[Mm]\\.?)?';
  var RE_A = new RegExp('^[\\u200e\\u200f\\ufeff]?' + DATE + TIME + SP + '*[-\\u2013]' + SP + '(.*)$');
  var RE_I = new RegExp('^[\\u200e\\u200f\\ufeff]?\\[' + DATE + TIME + '\\]' + SP + '?(.*)$');
  var RE_ATTACH = /^[\u200e]?(.+?\.[A-Za-z0-9]{1,6})\s+\(file attached\)\s*$/;
  var RE_ATTACH_IOS = /^[\u200e]?<attached:\s*(.+?)>\s*$/;
  var RE_OMIT = /^[\u200e]?(?:<Media omitted>|(?:.*\s)?(?:image|video|audio|sticker|GIF|document|Contact card) omitted)\s*$/i;
  var RE_DELETED = /^[\u200e]?(?:This message was deleted\.?|You deleted this message\.?|This message was deleted by .{1,80})$/;
  var RE_EDITED = /\s*[\u200e]?<This message was edited>\s*$/;
  var RE_SUBJ = /(?:created group|changed the subject from ".*" to|changed the subject to|changed the group name (?:from ".*" )?to|changed this group's name (?:from ".*" )?to) [\u201c"](.+)[\u201d"]\s*$/;

  function kindOf(fn) {
    var f = String(fn).toLowerCase();
    if (/(^|[-_ ])stk-|sticker|\.webp$/.test(f)) return 'sticker';
    if (/\.(jpe?g|png|gif|heic|heif|bmp)$/.test(f)) return 'image';
    if (/\.(mp4|3gp|mov|mkv|webm|avi|m4v)$/.test(f)) return 'video';
    if (/\.(opus|ogg|oga|m4a|mp3|aac|amr|wav|weba|flac)$/.test(f)) return 'audio';
    return 'doc';
  }
  function omitKind(b) {
    var m = /(image|video|audio|sticker|GIF|document)\s+omitted/i.exec(b);
    if (!m) return '';
    var k = m[1].toLowerCase();
    return k === 'gif' ? 'video' : k === 'document' ? 'doc' : k;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function detectOrder(lines) {
    var dmy = 0, mdy = 0, ymd = 0, n = 0;
    for (var i = 0; i < lines.length && n < 5000; i++) {
      var m = RE_A.exec(lines[i]) || RE_I.exec(lines[i]);
      if (!m) continue; n++;
      var a = +m[1], b = +m[2];
      if (m[1].length === 4) ymd++;
      else if (a > 12) dmy++;
      else if (b > 12) mdy++;
    }
    if (ymd > 0) return 'ymd';
    if (mdy > dmy) return 'mdy';
    return 'dmy';
  }

  function parse(text, opts) {
    opts = opts || {};
    text = String(text).replace(/^\ufeff/, '');
    var lines = text.split(/\r\n|\n|\r/);
    var order = opts.order || detectOrder(lines);
    var msgs = [], cur = null, cont = 0, subject = '', fmt = '';
    var counts = { user: 0, system: 0, continuation: 0, attached: 0, omitted: 0, deleted: 0, edited: 0, byExt: {} };

    function finish(msg) {
      if (!msg) return;
      var b = msg.b;
      if (msg.s === null) {
        msg.k = 'system';
        var sm = RE_SUBJ.exec(b); if (sm) subject = sm[1];
        counts.system++;
        return;
      }
      counts.user++;
      if (RE_EDITED.test(b)) { b = b.replace(RE_EDITED, ''); msg.e = 1; counts.edited++; }
      var nl = b.indexOf('\n');
      var first = nl < 0 ? b : b.slice(0, nl), rest = nl < 0 ? '' : b.slice(nl + 1);
      var am = RE_ATTACH.exec(first) || RE_ATTACH_IOS.exec(first);
      if (am) {
        msg.m = am[1].trim(); msg.k = kindOf(msg.m); b = rest; counts.attached++;
        var ext = (msg.m.split('.').pop() || '').toLowerCase();
        counts.byExt[ext] = (counts.byExt[ext] || 0) + 1;
      } else if (RE_OMIT.test(first)) {
        msg.k = 'omitted'; msg.ok = omitKind(first); b = rest; counts.omitted++;
      } else if (RE_DELETED.test(b.trim())) {
        msg.k = 'deleted'; counts.deleted++;
      } else msg.k = 'text';
      msg.b = b.replace(/\u200e/g, '');
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var m = RE_A.exec(line), ios = false;
      if (!m) { m = RE_I.exec(line); ios = !!m; }
      if (!m) {
        if (cur) { cur.b += '\n' + line; cont++; }
        else if (line.trim()) cont++;
        continue;
      }
      if (!fmt) fmt = ios ? 'ios' : 'android';
      finish(cur);
      var p1 = +m[1], p2 = +m[2], p3 = +m[3], d, mo, y;
      if (order === 'ymd') { y = p1; mo = p2; d = p3; }
      else if (order === 'mdy') { mo = p1; d = p2; y = p3; }
      else { d = p1; mo = p2; y = p3; }
      if (y < 100) y += 2000;
      var h = +m[4], mi = +m[5], s = m[6] ? +m[6] : 0, ap = m[7];
      if (ap) { ap = ap.toLowerCase(); if (ap === 'p' && h < 12) h += 12; if (ap === 'a' && h === 12) h = 0; }
      var dt = new Date(y, mo - 1, d, h, mi, s);
      var rest = m[8];
      var sender = null, body = rest;
      var ci = rest.indexOf(': ');
      if (ios) {
        if (ci > 0 && ci < 120) {
          sender = rest.slice(0, ci).replace(/[\u200e\u202a\u202c]/g, '').trim(); body = rest.slice(ci + 2);
          if (/^\u200e/.test(body) && !RE_ATTACH_IOS.test(body) && !RE_OMIT.test(body) && !RE_DELETED.test(body.trim()) && !RE_EDITED.test(body)) { sender = null; body = body.replace(/^\u200e/, ''); }
        } else { body = rest.replace(/^\u200e/, ''); }
      } else if (ci > 0 && ci < 120) {
        sender = rest.slice(0, ci).trim(); body = rest.slice(ci + 2);
      }
      cur = { t: dt.getTime(), d: y + '-' + pad(mo) + '-' + pad(d), h: h, w: dt.getDay(), s: sender, b: body };
      if (sender === null) cur.s = null;
      msgs.push(cur);
    }
    finish(cur);
    // trailing empty lines at EOF are not real continuations
    var trail = 0;
    for (var j = lines.length - 1; j >= 0 && lines[j] === ''; j--) trail++;
    if (cur) { cur.b = cur.b.replace(/\n+$/, ''); cont -= Math.min(trail, cont); }
    counts.continuation = cont;
    var senders = {}, sl = [];
    for (var k = 0; k < msgs.length; k++) if (msgs[k].s !== null) { var sn = msgs[k].s; if (!senders[sn]) { senders[sn] = 0; sl.push(sn); } senders[sn]++; }
    return { messages: msgs, senders: sl, senderCounts: senders, subject: subject, order: order, format: fmt || 'unknown', counts: counts };
  }

  function looksLikeChat(text) {
    var lines = String(text).replace(/^\ufeff/, '').split(/\r?\n/, 20);
    for (var i = 0; i < lines.length; i++) if (RE_A.test(lines[i]) || RE_I.test(lines[i])) return true;
    return false;
  }

  function nameFromFile(fn) {
    var n = String(fn).split(/[\\/]/).pop().replace(/\.(txt|zip)$/i, '');
    var m = /^WhatsApp Chat (?:with|-|–)\s*(.+)$/i.exec(n);
    return (m ? m[1] : n).trim();
  }
  function isMangled(s) { return !s || /[\ufffd\u0080-\u009f]/.test(s) || /_chat$/i.test(s); }

  return { parse: parse, kindOf: kindOf, looksLikeChat: looksLikeChat, nameFromFile: nameFromFile, isMangled: isMangled };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WAParser;

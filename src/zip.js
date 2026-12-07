/* Minimal random-access ZIP reader over a File/Blob. Reads only the central directory and the entries asked for. */
var WAZip = (function () {
  'use strict';
  function u16(v, o) { return v.getUint16(o, true); }
  function u32(v, o) { return v.getUint32(o, true); }
  function u64(v, o) { return v.getUint32(o, true) + v.getUint32(o + 4, true) * 4294967296; }
  async function buf(file, a, b) { return new DataView(await file.slice(a, b).arrayBuffer()); }
  var utf8 = new TextDecoder('utf-8');
  var cp437 = '\u00c7\u00fc\u00e9\u00e2\u00e4\u00e0\u00e5\u00e7\u00ea\u00eb\u00e8\u00ef\u00ee\u00ec\u00c4\u00c5\u00c9\u00e6\u00c6\u00f4\u00f6\u00f2\u00fb\u00f9\u00ff\u00d6\u00dc\u00a2\u00a3\u00a5\u20a7\u0192\u00e1\u00ed\u00f3\u00fa\u00f1\u00d1\u00aa\u00ba\u00bf\u2310\u00ac\u00bd\u00bc\u00a1\u00ab\u00bb';
  function decodeName(bytes, isUtf8) {
    if (isUtf8) return utf8.decode(bytes);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (e) {}
    var s = ''; for (var i = 0; i < bytes.length; i++) { var c = bytes[i]; s += c < 128 ? String.fromCharCode(c) : (cp437[c - 128] || '\ufffd'); } return s;
  }
  async function index(file) {
    var size = file.size, tailLen = Math.min(size, 65557 + 20);
    var tail = await buf(file, size - tailLen, size);
    var p = -1;
    for (var i = tail.byteLength - 22; i >= 0; i--) if (u32(tail, i) === 0x06054b50) { p = i; break; }
    if (p < 0) throw new Error('Not a zip file (no end record)');
    var count = u16(tail, p + 10), cdSize = u32(tail, p + 12), cdOff = u32(tail, p + 16);
    if (count === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) {
      var lp = p - 20;
      if (lp >= 0 && u32(tail, lp) === 0x07064b50) {
        var z64off = u64(tail, lp + 8);
        var z = await buf(file, z64off, z64off + 56);
        if (u32(z, 0) === 0x06064b50) { count = u64(z, 32); cdSize = u64(z, 40); cdOff = u64(z, 48); }
      }
    }
    var cd = await buf(file, cdOff, cdOff + cdSize), o = 0, entries = [];
    var cdBytes = new Uint8Array(cd.buffer);
    while (o + 46 <= cd.byteLength && u32(cd, o) === 0x02014b50) {
      var flags = u16(cd, o + 8), method = u16(cd, o + 10), csize = u32(cd, o + 20), usize = u32(cd, o + 24);
      var nlen = u16(cd, o + 28), xlen = u16(cd, o + 30), clen = u16(cd, o + 32), off = u32(cd, o + 42);
      var name = decodeName(cdBytes.subarray(o + 46, o + 46 + nlen), !!(flags & 0x800));
      var xo = o + 46 + nlen, xe = xo + xlen;
      while (xo + 4 <= xe) {
        var id = u16(cd, xo), sz = u16(cd, xo + 2), q = xo + 4;
        if (id === 1) {
          if (usize === 0xffffffff) { usize = u64(cd, q); q += 8; }
          if (csize === 0xffffffff) { csize = u64(cd, q); q += 8; }
          if (off === 0xffffffff) { off = u64(cd, q); q += 8; }
        } else if (id === 0x7075 && !(flags & 0x800)) { // Info-ZIP unicode path
          try { name = utf8.decode(cdBytes.subarray(xo + 9, xo + 4 + sz)); } catch (e) {}
        }
        xo += 4 + sz;
      }
      if (!/\/$/.test(name)) entries.push({ name: name, base: name.split('/').pop(), method: method, csize: csize, usize: usize, off: off, flags: flags });
      o += 46 + nlen + xlen + clen;
    }
    return entries;
  }
  async function inflateRaw(blob) {
    if (typeof DecompressionStream !== 'undefined') {
      try { return await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob(); } catch (e) {}
    }
    return new Blob([fflate.inflateSync(new Uint8Array(await blob.arrayBuffer()))]);
  }
  async function entryBlob(file, e, type) {
    var h = await buf(file, e.off, e.off + 30);
    if (u32(h, 0) !== 0x04034b50) throw new Error('Bad local header for ' + e.name);
    var start = e.off + 30 + u16(h, 26) + u16(h, 28);
    var raw = file.slice(start, start + e.csize);
    if (e.flags & 1) throw new Error('Encrypted zip entry: ' + e.name);
    var out;
    if (e.method === 0) out = raw;
    else if (e.method === 8) out = await inflateRaw(raw);
    else throw new Error('Unsupported zip compression ' + e.method);
    return type ? new Blob([out], { type: type }) : out;
  }
  return { index: index, entryBlob: entryBlob };
})();

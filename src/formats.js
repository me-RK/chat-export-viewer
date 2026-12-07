/* Chat Export Viewer - export format registry.
   Each format: { id, label, fileHint: RegExp for the chat text file name,
                  detect(text, fileName) -> bool, parse(text) -> { messages, senders, subject, counts, format },
                  nameFromFile(fileName) -> string, isMangled(name) -> bool }
   Message shape produced by parse(): { t, d:'YYYY-MM-DD', h, w, s (sender or null for system), b, m (media file), k (kind), e (edited) }
   v1 registers WhatsApp only. To add another app later, write its parser and call CEVFormats.register({...}). */
var CEVFormats = (function () {
  'use strict';
  var list = [];
  return {
    register: function (f) { list.push(f); },
    get: function (id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; },
    detect: function (text, fileName) { for (var i = 0; i < list.length; i++) if (list[i].detect(text, fileName)) return list[i]; return null; },
    isChatFileName: function (n) { return list.some(function (f) { return f.fileHint.test(n); }); },
    list: list
  };
})();
CEVFormats.register({
  id: 'whatsapp', label: 'WhatsApp',
  fileHint: /^WhatsApp Chat|^_chat\.txt$/i,
  detect: function (text) { return WAParser.looksLikeChat(text); },
  parse: WAParser.parse, nameFromFile: WAParser.nameFromFile, isMangled: WAParser.isMangled
});

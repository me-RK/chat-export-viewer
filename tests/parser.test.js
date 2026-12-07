// Parser tests for Chat Export Viewer. Uses ONLY made-up sample data (examples/ and inline fixtures).
// Run:  npm install && npm test
process.env.TZ = process.env.TZ || 'Asia/Kolkata';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { unzipSync, strFromU8 } = require('fflate');
const P = require('../src/parser.js');

let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log('PASS', name); } catch (e) { fail++; console.log('FAIL', name, '\n   ', e.message); } }

// --- Demo export from examples/ (Android format) ---
const zip = unzipSync(new Uint8Array(fs.readFileSync(path.join(__dirname, '../examples/WhatsApp Chat with Robotics Club Demo.zip'))));
const txtName = Object.keys(zip).find(n => n.endsWith('.txt'));
const r = P.parse(strFromU8(zip[txtName]));
t('demo: 18 user messages, 4 system', () => { assert.strictEqual(r.counts.user, 18); assert.strictEqual(r.counts.system, 4); });
t('demo: 7 continuation lines kept in their messages', () => assert.strictEqual(r.counts.continuation, 7));
t('demo: 6 attachments by type', () => { assert.strictEqual(r.counts.attached, 6); assert.deepStrictEqual(r.counts.byExt, { webp: 1, jpg: 2, opus: 1, pdf: 1, mp4: 1, }); });
t('demo: every attached file exists in the zip', () => r.messages.filter(m => m.m).forEach(m => assert.ok(zip[m.m], m.m)));
t('demo: omitted / deleted / edited', () => { assert.strictEqual(r.counts.omitted, 1); assert.strictEqual(r.counts.deleted, 1); assert.strictEqual(r.counts.edited, 1); });
t('demo: 6 senders, group name from "created group"', () => { assert.strictEqual(r.senders.length, 6); assert.ok(r.subject.startsWith('Robotics Club Demo')); });
t('demo: dd/mm dates (2 Sep 2025, not 9 Feb)', () => { const m = r.messages.find(x => x.m === 'IMG-20250902-WA0002.jpg'); assert.strictEqual(m.d, '2025-09-02'); assert.strictEqual(m.h, 19); });
t('demo: caption after attachment', () => assert.strictEqual(r.messages.find(x => x.m === 'DOC-20250903-WA0004.pdf').b, 'Worksheet for Friday'));

// --- Unzipped folder example (24h, yyyy) ---
const sf = fs.readFileSync(path.join(__dirname, '../examples/Science Fair Demo (unzipped folder)/WhatsApp Chat with Science Fair Demo.txt'), 'utf8');
t('folder example: 24h + yyyy + "Name:" inside continuation', () => {
  const x = P.parse(sf); assert.strictEqual(x.counts.user, 4); assert.strictEqual(x.messages[2].h, 21);
  assert.ok(x.messages[3].b.includes('Name: this line is part of the message'));
});

// --- Inline fixtures ---
t('iOS bracket format with seconds, attached, omitted, deleted, system', () => {
  const s = '[03/01/2024, 9:05:33\u202fPM] Group X: \u200eMessages and calls are end-to-end encrypted.\n' +
    '[03/01/2024, 9:06:01\u202fPM] Ana: hello\nline two with Bob: colon\n' +
    '[03/01/2024, 9:07:00\u202fPM] Ana: \u200e<attached: 00000012-PHOTO-2024-01-03-21-07-00.jpg>\n' +
    '[13/01/2024, 12:07:10\u202fAM] \u202a+91 99999 11111\u202c: \u200eimage omitted\n' +
    '[13/01/2024, 12:08:10\u202fPM] Bob: \u200eThis message was deleted.\n';
  const x = P.parse(s);
  assert.strictEqual(x.format, 'ios'); assert.strictEqual(x.counts.system, 1); assert.strictEqual(x.counts.user, 4);
  assert.strictEqual(x.messages[1].b, 'hello\nline two with Bob: colon');
  assert.strictEqual(x.messages[2].k, 'image'); assert.strictEqual(x.messages[3].k, 'omitted');
  assert.strictEqual(x.messages[3].s, '+91 99999 11111'); assert.strictEqual(x.messages[3].h, 0); assert.strictEqual(x.messages[4].k, 'deleted');
});
t('US order auto-detected (m/d/yy)', () => { const x = P.parse('12/25/23, 10:00 AM - A: x\n1/2/24, 1:00 PM - B: y'); assert.strictEqual(x.order, 'mdy'); assert.strictEqual(x.messages[1].d, '2024-01-02'); });
t('ambiguous dates default to dd/mm', () => assert.strictEqual(P.parse('01/02/24, 10:00 am - A: x').messages[0].d, '2024-02-01'));
t('12am / 12pm / narrow no-break space', () => assert.deepStrictEqual(P.parse('1/2/24, 12:00\u202fAM - A: a\n1/2/24, 12:30\u00a0PM - A: b\n1/2/24, 7:15 pm - A: c').messages.map(m => m.h), [0, 12, 19]));
t('unicode names and system lines', () => {
  const x = P.parse('1/2/24, 1:00 pm - ~\u202fப்ரியா 🌸: வணக்கம்\n1/2/24, 1:01 pm - ~ Priya left\n1/2/24, 1:02 pm - You\'re now an admin');
  assert.strictEqual(x.messages[0].s, '~\u202fப்ரியா 🌸'); assert.strictEqual(x.counts.system, 2);
});
t('renamed group: latest subject wins', () => assert.strictEqual(P.parse('1/2/24, 1:00 pm - A created group "Old"\n1/2/24, 1:05 pm - A changed the subject from "Old" to "New name"').subject, 'New name'));
t('group name from file name', () => { assert.strictEqual(P.nameFromFile('WhatsApp Chat with Family ❤.txt'), 'Family ❤'); assert.strictEqual(P.nameFromFile('WhatsApp Chat - Friends.zip'), 'Friends'); });
t('looksLikeChat rejects random text', () => { assert.ok(!P.looksLikeChat('hello world\nnot a chat')); assert.ok(P.looksLikeChat(sf)); });

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

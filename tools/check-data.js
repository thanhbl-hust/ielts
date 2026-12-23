/* Kiểm tra dữ liệu đề. Không in đáp án ra màn hình.
   Cách dùng:
     node tools/check-data.js                  kiểm tra mọi đề trong data/index.js
     node tools/check-data.js cam21-t1-p1      chỉ một đề
     node tools/check-data.js đường/dẫn.js     một file chưa đưa vào danh sách
   Thoát với mã 1 nếu có lỗi. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const T = require('../assets/js/text.js');
const V = require('../assets/js/vocab.js');
const S = require('../assets/js/structures.js');

const norm = s => T.fold(String(s).normalize('NFC')).toLowerCase().replace(/\s+/g, ' ').trim();

/* Đáp án có vượt giới hạn từ của đề không? Từ có gạch nối tính là 1 từ; số viết bằng chữ vẫn là số. */
const SPELLED = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|' +
  'eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million';
const NUMBER = new RegExp(`^([£$€]?\\d[\\d.,:]*(st|nd|rd|th|s|%)?|(${SPELLED})(-(${SPELLED}))?)$`);
function tooManyWords(value, maxWords, numberAllowed) {
  const parts = norm(value).split(' '), numbers = parts.filter(w => NUMBER.test(w)).length;
  return numberAllowed ? parts.length - numbers > maxWords || numbers > 1 : parts.length > maxWords;
}

/* Từ chức năng rất cơ bản: không bắt buộc có trong glossary. */
const BASIC = new Set(('a an the of and to in is am are was were be been being they them their theirs she her hers he him his ' +
  'it its we us our i me my you your this that these those do does did').split(' '));

const GAP = /\((\d+)\) _{3,}/g;

function load(file, box) {
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), box, { filename: file });
}

function checkTest(test, entry, isFixture) {
  const errors = [], warnings = [];
  const err = m => errors.push(m), warn = m => warnings.push(m);

  /* ---- Thông tin chung ---- */
  ['id', 'skill', 'title', 'source', 'pdf', 'passage', 'groups', 'answers', 'glossary'].forEach(k => {
    if (!test[k]) err(`thiếu trường "${k}"`);
  });
  if (errors.length) return { errors, warnings, stats: '' };
  if (!isFixture && !fs.existsSync(path.join(ROOT, test.pdf))) err(`không có file ${test.pdf}`);

  const list = T.questionList(test), numbers = list.map(x => x.q);
  if (entry) {
    const same = (name, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) err(`data/index.js: "${name}" là ${JSON.stringify(a)}, trong file đề là ${JSON.stringify(b)}`); };
    if (typeof entry.release_solution !== 'boolean') err('data/index.js: "release_solution" phải là true hoặc false');
    const day = new Date(entry.date + 'T00:00:00Z');
    if (!/^\d{4}-\d\d-\d\d$/.test(entry.date) || isNaN(day) || day.toISOString().slice(0, 10) !== entry.date) err('data/index.js: "date" phải là ngày có thật, dạng "2026-12-16"');
    same('title', entry.title, test.title);
    same('pdf', entry.pdf, test.pdf);
    same('skill', entry.skill, test.skill);
    same('book/test/part', [entry.book, entry.test, entry.part], [test.source.book, test.source.test, test.source.part]);
    same('questions', entry.questions, list.length);
    same('types', entry.types, [...new Set(test.groups.map(g => g.type))]);
  }

  /* ---- Câu hỏi ---- */
  const seen = new Set();
  numbers.forEach(q => { if (seen.has(q)) err(`câu ${q} xuất hiện 2 lần`); seen.add(q); });
  test.groups.forEach((g, gi) => {
    const name = `nhóm ${g.from}–${g.to}`, kind = T.kindOf(g.type);
    if (!kind) { err(`${name}: dạng "${g.type}" chưa được hỗ trợ`); return; }
    for (let q = g.from; q <= g.to; q++) if (!list.some(x => x.q === q && x.group === g)) err(`${name}: thiếu câu ${q}`);
    list.filter(x => x.group === g && (x.q < g.from || x.q > g.to)).forEach(x => err(`${name}: câu ${x.q} nằm ngoài nhóm`));
    if (gi && g.from !== test.groups[gi - 1].to + 1) err(`${name}: số câu không nối tiếp nhóm trước`);
    if (!(g.instructions || []).length) err(`${name}: thiếu hướng dẫn`);
    if (kind === 'gap') checkGapGroup(g, name);
    if (kind === 'match' && !(g.options || []).length) err(`${name}: thiếu options`);
    if (kind === 'choice') g.items.forEach(it => { if (!(it.options || []).length) err(`câu ${it.q}: thiếu options`); });
    if (kind === 'judge') g.items.forEach(it => { if (!it.vi) err(`câu ${it.q}: thiếu bản dịch câu nhận định`); });
  });

  /* Điền từ: đủ bản dịch, giữ đúng chỗ trống, không lộ đáp án. */
  function checkGapGroup(g, name) {
    const c = g.content, vis = [];
    const need = (en, vi, where) => { if (!vi) err(`${name}: thiếu bản dịch của ${where} "${en.slice(0, 50)}"`); else vis.push({ en, vi }); };
    (g.instructions || []).forEach(i => { if (!i.vi) err(`${name}: thiếu bản dịch hướng dẫn "${i.text.slice(0, 50)}"`); });
    if (c.title) need(c.title, c.titleVi, 'tiêu đề');
    (c.sections || []).forEach(s => { if (s.heading) need(s.heading, s.headingVi, 'mục'); });
    ((c.table && c.table.head) || []).forEach((t, i) => { if (t) need(t, (c.table.headVi || [])[i], 'đầu cột'); });
    T.contentLines(c).forEach(line => {
      if (!line.text) return;
      need(line.text, line.vi, 'dòng');
      const en = T.splitGaps(line.text).filter(p => p.q).map(p => p.q).sort().join();
      const vi = [...(line.vi || '').matchAll(GAP)].map(m => +m[1]).sort().join();
      if (line.vi && en !== vi) err(`${name}: bản dịch phải giữ chỗ trống dạng "(n) ______": "${line.vi.slice(0, 60)}"`);
    });
    list.filter(x => x.group === g).forEach(x => {
      const key = test.answers[x.q];
      if (!key) return;
      const words = g.options ? (key.leakVi || []) : T.answerForms(key).concat(key.leakVi || []);
      if (!g.options && !(key.leakVi || []).length) warn(`câu ${x.q}: chưa khai báo leakVi (từ tiếng Việt trùng nghĩa với đáp án)`);
      vis.forEach(v => {
        // Từ có sẵn trong dòng gốc thì không tính là lộ.
        if (words.some(w => T.findAll(v.vi, w, true).length && !T.findAll(v.en, w, true).length)) {
          err(`câu ${x.q}: bản dịch có thể lộ đáp án ở dòng "${v.en.slice(0, 50)}"`);
        }
      });
      if (!g.options && T.answerForms(key).some(a => tooManyWords(a, g.maxWords, g.numberAllowed))) err(`câu ${x.q}: đáp án vượt quá maxWords`);
    });
    if (!g.options && !g.maxWords) err(`${name}: thiếu maxWords`);
  }

  /* ---- Đáp án và lời giải ---- */
  test.passage.paragraphs.forEach((p, i) => { if (!p.heading && !(p.sentences || []).length) err(`đoạn ${i + 1}: thiếu "sentences"`); });
  if (errors.some(m => /thiếu "sentences"/.test(m))) return { errors, warnings, stats: '' };
  T.passageBlocks(test.passage).filter(b => b.role !== 'title').forEach(b => b.sentences.forEach(s => {
    const at = `"${s.text.slice(0, 50)}…"`;
    if (!s.vi) err(`bài đọc: thiếu bản dịch câu ${at}`);
    if (s.text !== s.text.trim()) err(`bài đọc: câu có dấu cách thừa ở đầu hoặc cuối: ${at}`);
    if (/(?<!\b[A-Z])[.?!][’”"*]*\s+[A-Z]/.test(s.text)) warn(`bài đọc: có thể gồm 2 câu, nên tách ra: ${at}`);
  }));
  const blocks = T.passageBlocks(test.passage).map(b => Object.assign({ plain: T.parseInline(b.src).plain }, b));
  const plains = blocks.map(b => b.plain), everything = plains.join('\n');
  const JUDGE = { 'true-false-not-given': ['TRUE', 'FALSE', 'NOT GIVEN'], 'yes-no-not-given': ['YES', 'NO', 'NOT GIVEN'] };
  list.forEach(x => {
    const a = test.answers[x.q], at = `câu ${x.q}`;
    if (!a || !a.answer) { err(`${at}: chưa có đáp án`); return; }
    if (!a.explain || ![].concat(a.explain).join('').trim()) err(`${at}: chưa có giải thích`);
    if (!(a.evidence || []).length) err(`${at}: chưa có câu bằng chứng`);
    (a.evidence || []).forEach(quote => {
      const hit = T.findQuote(plains, quote);
      if (!hit) err(`${at}: câu bằng chứng không có nguyên văn trong bài: "${quote.slice(0, 60)}…"`);
      else if (plains.some((p, i) => T.fold(p).indexOf(T.fold(quote), i === hit.p ? hit.start + 1 : 0) !== -1)) warn(`${at}: câu bằng chứng xuất hiện nhiều lần, chỉ chỗ đầu được tô`);
    });
    if (!(a.paraphrase || []).length) warn(`${at}: chưa có bảng đối chiếu`);
    const opts = JUDGE[x.group.type] || (x.item.options || x.group.options || []).map(o => [].concat(o)[0]);
    if (opts.length && !opts.some(o => norm(o) === norm(a.answer))) err(`${at}: đáp án không nằm trong các lựa chọn`);
    if (T.kindOf(x.group.type) === 'gap' && !x.group.options && !T.findAll(everything, a.answer, true).length) warn(`${at}: đáp án không xuất hiện nguyên dạng trong bài`);
  });
  Object.keys(test.answers).forEach(q => { if (!seen.has(+q)) err(`có đáp án cho câu ${q} nhưng đề không có câu này`); });

  /* ---- Glossary ---- */
  const missing = new Map(), used = new Set(), words = test.glossary.words || {};
  let distinct = new Set();
  blocks.forEach(b => {
    T.tokenize(b.plain).forEach(tok => {
      if (tok.t !== 'w') return;
      const low = tok.key.toLowerCase();
      distinct.add(low);
      const hits = T.lookupWord(test.glossary, tok.key);
      [tok.key, low].forEach(k => used.add(k));
      if (hits.length > 1) hits.forEach(h => { used.add(h.word); used.add(h.word.toLowerCase()); });
      if (BASIC.has(low)) return;
      if (!hits.length || hits.some(h => !h.entry)) missing.set(low, b.plain.slice(Math.max(0, tok.start - 25), tok.end + 25));
      hits.forEach(h => {
        if (!h.entry || !h.entry.senses) return;
        const here = T.sensesAt(h.entry, b.plain, tok.start, tok.end).filter(s => s.here).length;
        if (here !== 1) err(`glossary "${h.word}": ${here} nghĩa được chọn tại "…${b.plain.slice(Math.max(0, tok.start - 25), tok.end + 25)}…" (cần đúng 1, sửa "at")`);
      });
    });
  });
  if (missing.size && !isFixture) err(`glossary còn thiếu ${missing.size} từ:\n` + [...missing].map(([w, ctx]) => `      ${w}   (…${ctx}…)`).join('\n'));
  Object.keys(words).forEach(k => {
    const e = words[k], senses = e.senses || [e];
    if (!used.has(k)) warn(`glossary "${k}" không có trong bài`);
    if (!e.ipa) warn(`glossary "${k}": thiếu phiên âm`);
    senses.forEach(s => {
      if (!s.vi) err(`glossary "${k}": thiếu nghĩa tiếng Việt`);
      if (!T.POS_LABELS[s.pos || e.pos]) err(`glossary "${k}": từ loại "${s.pos || e.pos}" không hợp lệ`);
      (s.at || []).forEach(ctx => { if (!plains.some(p => T.findAll(p, ctx, false).length)) err(`glossary "${k}": ngữ cảnh "${ctx}" không có trong bài`); });
    });
  });
  (test.glossary.phrases || []).forEach(ph => {
    if (!ph.vi) err(`cụm "${ph.text}": thiếu nghĩa tiếng Việt`);
    if (ph.pos && !T.POS_LABELS[ph.pos]) err(`cụm "${ph.text}": từ loại "${ph.pos}" không hợp lệ`);
    if (!plains.some(p => T.findPhrases(p, test.glossary.phrases).some(h => h.phrase === ph))) err(`cụm "${ph.text}" không được gạch chân ở đâu cả (sai chữ, hoặc bị cụm dài hơn che)`);
  });

  // Trang Luyện từ dựng thẻ từ glossary: mỗi thẻ phải có câu trong bài và nghĩa.
  const deck = V.cards(test), study = deck.list.filter(c => c.study);
  deck.list.forEach(c => {
    if (!c.ctx) err(`luyện từ: thẻ "${c.word}" không tìm được câu trong bài`);
    if (!c.vi) err(`luyện từ: thẻ "${c.word}" thiếu nghĩa`);
  });

  // Cấu trúc câu (không bắt buộc): mỗi mục tìm được đúng 1 câu trong bài, đủ nghĩa và 2 câu luyện.
  const structs = S.cards(test), patterns = new Set();
  (test.structures || []).forEach((st, i) => {
    const c = structs[i], name = `cấu trúc "${st.pattern || '#' + (i + 1)}"`;
    if (!st.pattern || !st.vi || !st.blank) err(`${name}: thiếu pattern, vi hoặc blank`);
    if (patterns.has(st.pattern)) err(`${name}: trùng`); patterns.add(st.pattern);
    if (c.error) err(`${name}: blank/at ${c.error}`);
    ['arrange', 'translate'].forEach(k => { if (!st[k] || !st[k].vi || !st[k].en) err(`${name}: thiếu ${k} { vi, en }`); });
    if (st.arrange && st.arrange.en && new Set(S.tokens(st.arrange.en)).size < 3) err(`${name}: câu sắp xếp quá ngắn`);
  });

  return { errors, warnings, stats: `${list.length} câu, ${distinct.size} từ khác nhau, ${Object.keys(words).length} mục từ, ${(test.glossary.phrases || []).length} cụm từ, ${study.length} thẻ luyện từ, ${structs.length} cấu trúc câu` };
}

/* ---- Chạy ---- */
const box = { window: {} };
load(path.join(ROOT, 'data/index.js'), box);
const data = box.window.IELTS_DATA, arg = process.argv[2];
let jobs = data.index.map(e => ({ id: e.id, entry: e, file: path.join(ROOT, 'data/tests', e.id + '.js') }));
if (arg && /\.js$/.test(arg)) jobs = [{ file: path.resolve(arg), fixture: /fixtures/.test(arg) }];
else if (arg) jobs = jobs.filter(j => j.id === arg);
if (!jobs.length) { console.error(`Không có đề "${arg}" trong data/index.js`); process.exit(1); }

const ids = data.index.map(e => e.id);
let failed = false;
if (new Set(ids).size !== ids.length) { console.error('LỖI  data/index.js có id trùng nhau'); failed = true; }
fs.readdirSync(path.join(ROOT, 'data/tests')).filter(f => /\.js$/.test(f) && !ids.includes(f.slice(0, -3)))
  .forEach(f => console.log(`CHÚ Ý  data/tests/${f} chưa có trong data/index.js`));

jobs.forEach(job => {
  const before = Object.keys(data.tests);
  let result;
  try {
    load(job.file, box);
    const id = job.id || Object.keys(data.tests).find(k => !before.includes(k));
    const test = data.tests[id];
    if (!test) throw new Error(`file không gán IELTS_DATA.tests["${id}"]`);
    if (test.id !== id) throw new Error(`"id" trong file (${test.id}) khác tên khai báo (${id})`);
    result = checkTest(test, job.entry, job.fixture);
  } catch (e) { result = { errors: [e.message], warnings: [], stats: '' }; }
  console.log(`\n${result.errors.length ? 'LỖI ' : 'OK  '} ${job.id || path.basename(job.file)}${result.stats ? '  (' + result.stats + ')' : ''}`);
  result.errors.forEach(m => console.log('  ✗ ' + m));
  result.warnings.forEach(m => console.log('  ! ' + m));
  if (result.errors.length) failed = true;
});
process.exit(failed ? 1 : 0);

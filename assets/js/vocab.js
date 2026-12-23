/* Thẻ luyện từ: dựng từ glossary của một đề, mỗi thẻ kèm câu trong bài nơi từ xuất hiện lần đầu.
   Không dùng đáp án, nên đề chưa release vẫn luyện được.
   Dùng chung cho trang web (window.IELTS.vocab) và script kiểm tra (require). */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./text.js'));
  else (root.IELTS = root.IELTS || {}).vocab = factory(root.IELTS.text);
})(typeof self !== 'undefined' ? self : this, function (T) {
  'use strict';

  /* Không đưa vào bộ từ của bài: tên riêng, số, từ chức năng. Lưu vào Sổ từ thì vẫn luyện được. */
  var SKIP_POS = ['name', 'place', 'org', 'title', 'event', 'num', 'prep', 'pron', 'det', 'conj', 'modal'];
  /* Lặp lại ngắt quãng: nhớ được thì lên 1 hộp, ôn lại sau số ngày của hộp; quên thì về hộp 0, ôn ngay. */
  var DAYS = [0, 1, 3, 7, 14, 30];
  var DAY = 864e5;

  function own(obj, key) {
    return obj && Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : null;
  }

  /* id của thẻ: <đề>|w|<từ trong glossary>|<số thứ tự nghĩa> hoặc <đề>|p|<cụm từ>| */
  function cardId(testId, kind, key, sense) {
    return testId + '|' + kind + '|' + key + '|' + (sense == null ? '' : sense);
  }
  function testOf(id) { return id.split('|')[0]; }

  /* Từ gốc của một dạng chia, đọc từ `form`: "quá khứ của amass", "help, ngôi thứ ba số ít", "số nhiều". */
  function baseOf(key, form, words) {
    var m = /của ([A-Za-z-]+)\s*$/.exec(form) || /^([A-Za-z-]+),/.exec(form);
    if (m) return own(words, m[1]) ? m[1] : null;
    if (/^số nhiều/.test(form)) {
      var guess = [key.replace(/ies$/, 'y'), key.replace(/es$/, ''), key.replace(/s$/, '')];
      for (var i = 0; i < guess.length; i++) if (guess[i] !== key && own(words, guess[i])) return guess[i];
    }
    return null;
  }

  function worthStudying(card, words) {
    if (/['’]/.test(card.key) || /^[A-Z]/.test(card.key)) return false;   // didn't, tên riêng viết hoa
    if (SKIP_POS.indexOf(card.pos) !== -1) return false;
    return !(card.form && baseOf(card.key, card.form, words));            // đã có thẻ của từ gốc
  }

  /* Mọi thẻ của một đề, theo thứ tự xuất hiện trong bài. study = có trong bộ từ của bài. */
  function cards(test) {
    var g = test.glossary || {}, words = g.words || {}, list = [], byId = {}, keyOf = new Map();
    Object.keys(words).forEach(function (k) { keyOf.set(words[k], k); });

    function add(card, ctx) {
      if (byId[card.id]) return;
      card.testId = test.id;
      card.ctx = ctx;
      card.where = ctx ? T.paragraphOf(test.passage, ctx.text) : null;
      byId[card.id] = card;
      list.push(card);
    }

    T.passageBlocks(test.passage).forEach(function (block, b) {
      var plain = T.parseInline(block.src).plain, pos = 0;
      var sentences = block.sentences.map(function (s) {
        var text = T.parseInline(s.text).plain, x = { start: pos, end: pos + text.length, text: text, vi: s.vi || null };
        pos = x.end + 1;
        return x;
      });
      function ctxAt(start, end) {
        var s = sentences.find(function (x) { return start >= x.start && start < x.end; });
        return s ? { text: s.text, start: start - s.start, end: Math.min(end, s.end) - s.start, vi: s.vi, order: b * 1e6 + start } : null;
      }

      T.findPhrases(plain, g.phrases).forEach(function (r) {
        var ph = r.phrase;
        add({ id: cardId(test.id, 'p', ph.text), kind: 'p', key: ph.text, word: ph.text, sense: null, ipa: ph.ipa || null,
          pos: ph.pos || 'phr', form: null, vi: ph.vi, note: ph.note || null, study: true }, ctxAt(r.start, r.end));
      });

      T.tokenize(plain).forEach(function (tok) {
        if (tok.t !== 'w') return;
        var off = tok.start;
        T.lookupWord(g, tok.key).forEach(function (f) {
          var start = off;
          off += f.word.length + 1;   // từ ghép: các phần cách nhau bằng dấu gạch nối
          if (!f.entry) return;
          // Chọn nghĩa giống hệt khung tra từ (cùng vị trí cả token), để thẻ lưu từ khung tra từ khớp với thẻ ở đây.
          var here = T.sensesAt(f.entry, plain, tok.start, tok.end)[0].sense, key = keyOf.get(f.entry);
          var si = f.entry.senses ? f.entry.senses.indexOf(here) : null;
          var card = { id: cardId(test.id, 'w', key, si), kind: 'w', key: key, word: key, sense: si, ipa: f.entry.ipa || null,
            pos: here.pos || f.entry.pos || null, form: here.form || f.entry.form || null, vi: here.vi, note: here.note || null };
          card.study = worthStudying(card, words);
          add(card, ctxAt(start, start + f.word.length));
        });
      });
    });

    list.sort(function (a, b) { return (a.ctx ? a.ctx.order : 0) - (b.ctx ? b.ctx.order : 0); });
    return { list: list, byId: byId };
  }

  /* ---- Lịch ôn ---- */
  function startOfDay(now) { var d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function grade(rec, ok, now) {
    var box = ok ? Math.min(((rec && rec.b) || 0) + 1, DAYS.length - 1) : 0;
    return { b: box, due: ok ? startOfDay(now) + DAYS[box] * DAY : now };
  }
  /* new = chưa học, due = cần ôn, later = đang nhớ (chưa tới ngày ôn), known = đã biết, không luyện nữa. */
  function status(rec, now) {
    if (!rec) return 'new';
    if (rec.k) return 'known';
    return rec.due <= now ? 'due' : 'later';
  }
  /* Một lượt học: thẻ cần ôn trước (tới hạn sớm nhất trước), rồi thẻ mới theo thứ tự trong bài. */
  function session(list, recs, now, size) {
    var due = list.filter(function (c) { return status(recs[c.id], now) === 'due'; })
      .sort(function (a, b) { return recs[a.id].due - recs[b.id].due; });
    var fresh = list.filter(function (c) { return status(recs[c.id], now) === 'new'; });
    return due.concat(fresh).slice(0, size);
  }

  /* ---- Trắc nghiệm nghĩa ---- */
  function shuffle(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor((rnd || Math.random)() * (i + 1)), t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  function sameMeaning(a, b) {
    var n = function (s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); };
    return n(a) === n(b);
  }
  /* 4 lựa chọn: nghĩa đúng + 3 nghĩa khác, ưu tiên cùng loại (từ / cụm từ) và cùng từ loại cho khó đoán. */
  function choices(card, pool, rnd) {
    var picked = [card];
    function fresh(c) {
      return c.key !== card.key && picked.every(function (p) { return !sameMeaning(p.vi, c.vi); });
    }
    [function (c) { return c.kind === card.kind && c.pos === card.pos; },
     function (c) { return c.kind === card.kind; },
     function () { return true; }].forEach(function (tier) {
      shuffle(pool.filter(tier), rnd).forEach(function (c) { if (picked.length < 4 && fresh(c)) picked.push(c); });
    });
    return shuffle(picked, rnd);
  }

  return {
    SKIP_POS: SKIP_POS, DAYS: DAYS, cardId: cardId, testOf: testOf, baseOf: baseOf, cards: cards,
    grade: grade, status: status, session: session, shuffle: shuffle, choices: choices
  };
});

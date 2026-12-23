/* Xử lý chữ: tách từ, tra glossary, tìm câu trích, đọc số.
   Dùng chung cho trang web (window.IELTS.text) và script kiểm tra (require). */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.IELTS = root.IELTS || {}).text = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var POS_LABELS = {
    n: 'danh từ', v: 'động từ', adj: 'tính từ', adv: 'trạng từ', prep: 'giới từ',
    conj: 'liên từ', pron: 'đại từ', det: 'từ hạn định', num: 'số từ', modal: 'trợ động từ',
    phr: 'cụm từ', phrv: 'cụm động từ', idiom: 'thành ngữ',
    name: 'tên người', place: 'địa danh', org: 'tên tổ chức', title: 'tên tác phẩm', event: 'tên sự kiện'
  };

  var TYPE_LABELS = {
    'note-completion': 'Note completion',
    'sentence-completion': 'Sentence completion',
    'summary-completion': 'Summary completion',
    'table-completion': 'Table completion',
    'flow-chart-completion': 'Flow-chart completion',
    'short-answer': 'Short answer',
    'true-false-not-given': 'True / False / Not Given',
    'yes-no-not-given': 'Yes / No / Not Given',
    'multiple-choice': 'Multiple choice',
    'matching-information': 'Matching information',
    'matching-headings': 'Matching headings',
    'matching-features': 'Matching features',
    'matching-sentence-endings': 'Matching sentence endings'
  };

  /* Tên ngắn trên tab chọn nhóm câu hỏi ("Q1–7 · Điền từ"). Thêm dạng mới thì thêm tên ở đây. */
  var SHORT_TYPE_LABELS = {
    'note-completion': 'Điền từ',
    'sentence-completion': 'Điền từ',
    'summary-completion': 'Điền từ',
    'table-completion': 'Điền từ',
    'flow-chart-completion': 'Điền từ',
    'short-answer': 'Trả lời ngắn',
    'true-false-not-given': 'True/False/NG',
    'yes-no-not-given': 'Yes/No/NG',
    'multiple-choice': 'Trắc nghiệm',
    'matching-information': 'Nối thông tin',
    'matching-headings': 'Nối tiêu đề',
    'matching-features': 'Nối đặc điểm',
    'matching-sentence-endings': 'Nối vế câu'
  };
  function groupKey(g) { return 'q' + g.from + (g.to === g.from ? '' : '-' + g.to); }
  function groupLabel(g) {
    return 'Q' + g.from + (g.to === g.from ? '' : '–' + g.to) + ' · ' + (SHORT_TYPE_LABELS[g.type] || TYPE_LABELS[g.type] || g.type);
  }

  function kindOf(type) {
    if (/completion$|^short-answer$/.test(type)) return 'gap';
    if (type === 'true-false-not-given' || type === 'yes-no-not-given') return 'judge';
    if (type === 'multiple-choice') return 'choice';
    if (/^matching-/.test(type)) return 'match';
    return null;
  }

  /* Quy các kiểu nháy / gạch ngang về một dạng. Thay 1 ký tự bằng 1 ký tự nên vị trí không đổi. */
  function fold(s) {
    return s.replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/[‐-—]/g, '-');
  }

  /* Dữ liệu chỉ được dùng các thẻ <b> <i> <sup> <sub>. Trả về chữ thuần + vùng định dạng. */
  function parseInline(src) {
    var plain = '', marks = [], open = [], re = /<(\/?)(b|i|sup|sub)>/g, last = 0, m;
    while ((m = re.exec(src))) {
      plain += src.slice(last, m.index);
      last = re.lastIndex;
      if (!m[1]) open.push({ tag: m[2], start: plain.length });
      else {
        for (var i = open.length - 1; i >= 0; i--) {
          if (open[i].tag === m[2]) {
            marks.push({ tag: m[2], start: open[i].start, end: plain.length });
            open.splice(i, 1);
            break;
          }
        }
      }
    }
    plain += src.slice(last);
    return { plain: plain, marks: marks };
  }

  var NOT_POSSESSIVE = /^(it|that|there|here|what|who|he|she|let|where|how|when)'s$/i;
  var TOKEN = /\*+|\d+(?:[.,]\d+)*(?:st|nd|rd|th|s)?(?![\p{L}\p{M}\d])|[\p{L}\p{M}\d]+(?:['’][\p{L}\p{M}]+|-[\p{L}\p{M}\d]+)*/gu;

  /* Cắt chữ thành token: w = từ, n = số, f = dấu chú thích (*), x = phần còn lại. */
  function tokenize(plain) {
    var out = [], last = 0, m;
    // Dấu câu và khoảng trắng tách riêng, để vệt tô vàng dừng đúng ở dấu chấm cuối câu.
    function rest(from, to) {
      plain.slice(from, to).split(/(\s+)/).forEach(function (part) {
        if (part) out.push({ t: 'x', start: from, end: from += part.length, text: part });
      });
    }
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(plain))) {
      var start = m.index, text = m[0], end = start + text.length;
      var tok = { start: start, end: end, text: text };
      if (text[0] === '*') tok.t = 'f';
      else if (/^\d/.test(text) && !/[\p{L}]{2,}/u.test(text.replace(/(st|nd|rd|th)$/, ''))) tok.t = 'n';
      else {
        tok.t = 'w';
        tok.key = fold(text);
        if (/'s$/i.test(tok.key) && !NOT_POSSESSIVE.test(tok.key)) {
          tok.key = tok.key.slice(0, -2);
          tok.poss = true;
        } else if (/s$/i.test(text) && /['’]/.test(plain[end] || '') && !insideQuote(plain, start)) {
          tok.poss = true;
          tok.end = end = end + 1;
          tok.text = plain.slice(start, end);
          TOKEN.lastIndex = end;
        }
      }
      rest(last, start);
      out.push(tok);
      last = end;
    }
    rest(last, plain.length);
    return out;
  }

  /* Dấu ’ sau chữ s là dấu đóng ngoặc kép đơn nếu trước đó còn dấu ‘ chưa đóng. */
  function insideQuote(plain, pos) {
    return plain.lastIndexOf('‘', pos) > plain.lastIndexOf('’', pos);
  }

  function own(obj, key) {
    return obj && Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : null;
  }

  /* Tra một từ: đúng hoa/thường trước, rồi chữ thường, rồi từng phần của từ ghép. */
  function lookupWord(glossary, key) {
    var words = (glossary && glossary.words) || {};
    var hit = own(words, key) || own(words, key.toLowerCase());
    if (hit) return [{ word: key, entry: hit }];
    if (key.indexOf('-') > 0) {
      var parts = key.split('-').map(function (p) {
        return { word: p, entry: own(words, p) || own(words, p.toLowerCase()) };
      });
      if (parts.some(function (p) { return p.entry; })) return parts;
    }
    return [];
  }

  function isEdge(ch) { return !ch || !/[\p{L}\p{M}\d]/u.test(ch); }

  /* Mọi vị trí của một chuỗi trong đoạn (không phân biệt hoa thường, kiểu nháy). */
  function findAll(plain, needle, wholeWord) {
    var hay = fold(plain).toLowerCase(), nd = fold(needle).toLowerCase(), out = [], i = 0;
    if (!nd) return out;
    while ((i = hay.indexOf(nd, i)) !== -1) {
      var end = i + nd.length;
      if (!wholeWord || (isEdge(hay[i - 1]) && isEdge(hay[end]))) out.push({ start: i, end: end });
      i += 1;
    }
    return out;
  }

  /* Cụm từ trong một đoạn; cụm dài được ưu tiên, không chồng nhau. */
  function findPhrases(plain, phrases) {
    var hits = [];
    (phrases || []).forEach(function (ph) {
      (ph.match || [ph.text]).forEach(function (form) {
        findAll(plain, form, true).forEach(function (r) {
          hits.push({ start: r.start, end: r.end, phrase: ph });
        });
      });
    });
    hits.sort(function (a, b) { return (b.end - b.start) - (a.end - a.start) || a.start - b.start; });
    var kept = [];
    hits.forEach(function (h) {
      if (kept.every(function (k) { return h.end <= k.start || h.start >= k.end; })) kept.push(h);
    });
    return kept.sort(function (a, b) { return a.start - b.start; });
  }

  /* Câu trích phải khớp từng chữ (kể cả hoa/thường); chỉ bỏ qua kiểu nháy và gạch ngang. */
  function findQuote(plains, quote) {
    var q = fold(quote);
    for (var p = 0; p < plains.length; p++) {
      var i = fold(plains[p]).indexOf(q);
      if (i !== -1) return { p: p, start: i, end: i + q.length };
    }
    return null;
  }

  /* Chọn nghĩa đúng chỗ: sense có `at` chứa vị trí đang xét đứng đầu và được đánh dấu. */
  function sensesAt(entry, plain, start, end) {
    if (!entry.senses) return [{ sense: entry, here: true }];
    var list = entry.senses.map(function (s) {
      var here = (s.at || []).some(function (ctx) {
        return findAll(plain, ctx, false).some(function (r) { return r.start <= start && r.end >= end; });
      });
      return { sense: s, here: here };
    });
    if (!list.some(function (x) { return x.here; })) {
      // Nghĩa không khai báo `at` là nghĩa chung cho các chỗ còn lại.
      list.forEach(function (x) { if (!x.sense.at) x.here = true; });
    }
    return list.sort(function (a, b) { return (b.here ? 1 : 0) - (a.here ? 1 : 0); });
  }

  /* ---- Đọc số và năm ---- */
  var ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
    'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

  function below100(n) {
    return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  }
  function cardinal(n) {
    if (n < 100) return below100(n);
    if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + below100(n % 100) : '');
    if (n < 1e6) {
      var r = n % 1000;
      return cardinal(Math.floor(n / 1000)) + ' thousand' + (r ? (r < 100 ? ' and ' : ' ') + cardinal(r) : '');
    }
    return null;
  }
  function yearWords(y) {
    var hi = Math.floor(y / 100), lo = y % 100;
    if (y % 1000 === 0 || (y > 2000 && y < 2010)) return cardinal(y);
    if (lo === 0) return below100(hi) + ' hundred';
    return below100(hi) + ' ' + (lo < 10 ? 'oh ' + ONES[lo] : below100(lo));
  }
  function plural(words) { return /y$/.test(words) ? words.replace(/y$/, 'ies') : words + 's'; }

  function describeNumber(text) {
    var m = /^(\d{4})(s?)$/.exec(text);
    if (m && +m[1] >= 1000 && +m[1] < 2100) {
      var y = +m[1];
      if (!m[2]) return { pos: 'năm', vi: 'năm ' + y, read: yearWords(y) };
      return y % 100 === 0
        ? { pos: 'khoảng thời gian', vi: 'những năm ' + y + ' (thế kỷ ' + (y / 100 + 1) + ')', read: 'the ' + plural(yearWords(y)) }
        : { pos: 'thập niên', vi: 'thập niên ' + y + ' (' + y + '–' + (y + 9) + ')', read: 'the ' + plural(yearWords(y)) };
    }
    var ord = /^(\d+)(st|nd|rd|th)$/.exec(text);
    if (ord) return { pos: 'số thứ tự', vi: 'thứ ' + ord[1] };
    var n = Number(text.replace(/,/g, ''));
    return { pos: 'số', vi: 'số ' + text, read: Number.isInteger(n) ? cardinal(n) : null };
  }

  /* "their {2} was designed" -> ["their ", {q:2}, " was designed"] */
  function splitGaps(text) {
    return text.split(/(\{\d+\})/).filter(Boolean).map(function (part) {
      var m = /^\{(\d+)\}$/.exec(part);
      return m ? { q: +m[1] } : part;
    });
  }

  /* Mọi dòng có bản dịch trong phần nội dung của nhóm điền từ. */
  function contentLines(content) {
    var out = [];
    (content.sections || []).forEach(function (s) { (s.items || []).forEach(function (it) { out.push(it); }); });
    if (content.table) content.table.rows.forEach(function (row) { row.forEach(function (c) { [].concat(c).forEach(function (x) { out.push(x); }); }); });
    return out;
  }

  /* Danh sách câu hỏi phẳng: [{q, group, item}] theo thứ tự. */
  function questionList(test) {
    var out = [];
    test.groups.forEach(function (g) {
      if (kindOf(g.type) === 'gap') {
        contentLines(g.content).forEach(function (line) {
          splitGaps(line.text).forEach(function (p) { if (p.q) out.push({ q: p.q, group: g, item: line }); });
        });
      } else {
        g.items.forEach(function (it) {
          [].concat(it.q).forEach(function (q) { out.push({ q: q, group: g, item: it }); });
        });
      }
    });
    return out.sort(function (a, b) { return a.q - b.q; });
  }

  /* Các khối chữ của bài đọc theo thứ tự hiển thị (đều tra từ và tô vàng được).
     sentences: [{text, vi}]; src là các câu nối lại bằng một dấu cách. */
  function block(role, sentences, more) {
    return Object.assign({ role: role, sentences: sentences, src: sentences.map(function (s) { return s.text; }).join(' ') }, more);
  }
  function passageBlocks(passage) {
    var out = [];
    if (passage.title) out.push(block('title', [{ text: passage.title }]));
    if (passage.subtitle) out.push(block('subtitle', [{ text: passage.subtitle, vi: passage.subtitleVi }]));
    passage.paragraphs.forEach(function (p) {
      if (p.heading) out.push(block('heading', [{ text: p.heading, vi: p.vi }]));
      else out.push(block('para', p.sentences, { label: p.label }));
    });
    (passage.footnotes || []).forEach(function (f) { out.push(block('footnote', [{ text: f.text, vi: f.vi }], { mark: f.mark })); });
    return out;
  }

  /* Câu trích nằm ở đâu trong bài: "Đoạn C" khi đề có chữ cái đầu đoạn (đoạn không có chữ cái thuộc mục phía trên),
     "Đoạn 3" khi đề không có. Không tìm thấy thì trả về null. */
  function paragraphOf(passage, quote) {
    var blocks = passageBlocks(passage), q = fold(quote), n = 0, label = null;
    var lettered = passage.paragraphs.some(function (p) { return p.label; });
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (b.role === 'para') { n++; if (b.label) label = b.label; }
      if (fold(parseInline(b.src).plain).indexOf(q) === -1) continue;
      if (b.role === 'para') return lettered ? (label ? 'Đoạn ' + label : 'Đoạn mở đầu') : 'Đoạn ' + n;
      if (b.role === 'subtitle') return 'Đoạn giới thiệu dưới tên bài';
      if (b.role === 'footnote') return 'Chú thích cuối bài';
      if (b.role === 'heading') return 'Tiêu đề trong bài';
      return null;
    }
    return null;
  }

  /* Mọi cách viết đáp án được chấp nhận: "mining" hoặc "a carpenter / carpenter". */
  function answerForms(key) { return [key.answer].concat(key.accept || []); }

  function sourceLabel(e) {
    return e.book + ' – Test ' + e.test + ' – ' + (e.skill === 'listening' ? 'Part ' : 'Passage ') + e.part;
  }

  return {
    POS_LABELS: POS_LABELS, TYPE_LABELS: TYPE_LABELS, SHORT_TYPE_LABELS: SHORT_TYPE_LABELS, groupKey: groupKey, groupLabel: groupLabel,
    paragraphOf: paragraphOf, kindOf: kindOf, fold: fold, parseInline: parseInline,
    tokenize: tokenize, lookupWord: lookupWord, findAll: findAll, findPhrases: findPhrases, findQuote: findQuote,
    sensesAt: sensesAt, describeNumber: describeNumber, splitGaps: splitGaps, contentLines: contentLines,
    questionList: questionList, passageBlocks: passageBlocks, answerForms: answerForms, sourceLabel: sourceLabel
  };
});

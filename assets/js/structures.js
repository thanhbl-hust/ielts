/* Cấu trúc câu của một đề: đọc mục `structures` trong file dữ liệu, tìm câu trong bài chứa cấu trúc,
   chấm bài điền và bài sắp xếp. Chỉ dùng câu trong bài đọc, không dùng câu hỏi hay đáp án.
   Dùng chung cho trang web (window.IELTS.structures) và script kiểm tra (require). */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./text.js'));
  else (root.IELTS = root.IELTS || {}).structures = factory(root.IELTS.text);
})(typeof self !== 'undefined' ? self : this, function (T) {
  'use strict';

  /* So sánh không phân biệt hoa thường, kiểu dấu nháy, khoảng trắng và dấu câu ở hai đầu. */
  function norm(s) {
    return T.fold(String(s || '')).toLowerCase().replace(/\s+/g, ' ').replace(/^[\s.,;:!?"]+|[\s.,;:!?"]+$/g, '');
  }
  function sameText(a, b) { return norm(a) === norm(b); }

  /* Ô chữ của bài sắp xếp: tách theo khoảng trắng, dấu câu dính vào chữ đứng trước. */
  function tokens(en) { return String(en).trim().split(/\s+/); }
  function sameOrder(picked, en) { return norm(picked.join(' ')) === norm(en); }

  /* Mọi câu trong bài: { text (chữ thuần), vi, order } */
  function sentences(test) {
    var out = [];
    T.passageBlocks(test.passage).forEach(function (block, b) {
      block.sentences.forEach(function (s, i) { out.push({ text: T.parseInline(s.text).plain, vi: s.vi || null, order: b * 1000 + i }); });
    });
    return out;
  }

  /* Câu chứa cấu trúc: tìm theo `at` (nếu có) hoặc theo `blank`; phải đúng 1 câu. */
  function locate(test, st, all) {
    var key = st.at || st.blank, hits = (all || sentences(test)).filter(function (s) { return T.findAll(s.text, key, false).length; });
    if (hits.length !== 1) return { error: hits.length ? 'có ở ' + hits.length + ' câu, thêm `at` để chọn 1 câu' : 'không có trong bài' };
    var s = hits[0], r = T.findAll(s.text, st.blank, false);
    if (!r.length) return { error: '`blank` không nằm trong câu tìm theo `at`' };
    return { text: s.text, vi: s.vi, start: r[0].start, end: r[0].end, order: s.order };
  }

  function cards(test) {
    var all = sentences(test);
    return (test.structures || []).map(function (st) {
      var ctx = locate(test, st, all);
      return {
        id: test.id + '|s|' + st.pattern, kind: 's', testId: test.id, pattern: st.pattern, vi: st.vi, note: st.note || null,
        ctx: ctx.error ? null : ctx, error: ctx.error || null, where: ctx.error ? null : T.paragraphOf(test.passage, ctx.text),
        arrange: st.arrange || null, translate: st.translate || null
      };
    });
  }

  return { norm: norm, sameText: sameText, tokens: tokens, sameOrder: sameOrder, sentences: sentences, cards: cards };
});

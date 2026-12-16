/* Khung lời giải của một câu. */
(function () {
  'use strict';
  var I = window.IELTS, T = I.text, h = I.dom.h, inline = I.dom.inline;

  var VERDICT = { 'TRUE': 'yes', 'YES': 'yes', 'FALSE': 'no', 'NO': 'no', 'NOT GIVEN': 'ng' };

  function row(label, body) { return h('div', { class: 'ex-row' }, h('h4', {}, label), body); }

  /* onEvidence(quotes): tô vàng trong bài và đưa bài đọc ra trước mặt. */
  I.explainPanel = function (test, q, onEvidence) {
    var key = test.answers[q], info = T.questionList(test).find(function (x) { return x.q === q; });
    var notGiven = key.answer === 'NOT GIVEN', kids = [];

    kids.push(h('p', { class: 'ex-answer' }, 'Đáp án câu ' + q + ': ',
      h('b', { class: 'badge badge-' + (VERDICT[key.answer] || 'word') }, T.answerForms(key).join(' / '))));
    if (T.kindOf(info.group.type) !== 'gap' && info.item.vi) {
      kids.push(row('Câu hỏi nghĩa là', h('p', { class: 'vi' }, inline(info.item.vi))));
    }
    if (key.evidence && key.evidence.length) {
      kids.push(row(notGiven ? 'Đoạn liên quan nhất trong bài' : 'Câu bằng chứng trong bài', h('div', {}, key.evidence.map(function (quote) {
        return h('button', {
          type: 'button', class: 'quote', title: 'Tô vàng câu này trong bài đọc',
          onclick: function () { onEvidence([quote]); }
        }, h('span', { lang: 'en' }, quote), h('span', { class: 'quote-go' }, 'Xem trong bài'));
      }))));
    }
    if (key.paraphrase && key.paraphrase.length) {
      kids.push(row('Đối chiếu cách diễn đạt', h('table', { class: 'para-table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Trong câu hỏi'), h('th', {}, 'Trong bài đọc'))),
        h('tbody', {}, key.paraphrase.map(function (p) {
          return h('tr', {}, h('td', {}, h('span', { lang: 'en' }, p[0])),
            h('td', {}, h('span', { lang: 'en' }, p[1]), p[2] ? h('span', { class: 'para-note' }, p[2]) : null));
        })))));
    }
    kids.push(row('Giải thích', h('div', {}, [].concat(key.explain).map(function (t) { return h('p', {}, inline(t)); }))));
    if (key.note) kids.push(row('Lưu ý khi viết đáp án', h('p', {}, inline(key.note))));
    return h('div', { class: 'explain' }, kids);
  };
})();

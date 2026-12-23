/* Trang chủ: danh sách đề, nhóm theo sách rồi theo test. */
(function () {
  'use strict';
  var I = window.IELTS, T = I.text, h = I.dom.h, icon = I.dom.icon;
  var root = document.getElementById('list'), index = window.IELTS_DATA.index || [];

  function groupBy(list, keyOf) {
    var map = new Map();
    list.forEach(function (x) {
      var k = keyOf(x);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(x);
    });
    return Array.from(map);
  }

  function row(e) {
    var url = 'solution.html?id=' + encodeURIComponent(e.id);
    return h('li', { class: 'item' },
      h('div', { class: 'item-title', lang: 'en' },
        h('h4', {}, h('a', { href: url }, e.title)),
        e.release_solution === true
          ? h('span', { class: 'tag tag-released' }, 'Solution Released')
          : h('span', { class: 'tag' }, 'Solution Not Released')),
      h('p', { class: 'item-source' }, T.sourceLabel(e)),
      h('p', { class: 'item-meta' }, e.questions + ' câu · ' + e.types.map(function (t) { return T.TYPE_LABELS[t] || t; }).join(', ')),
      e.date ? h('p', { class: 'item-meta' }, 'Ngày: ', h('time', { datetime: e.date }, e.date.split('-').reverse().join('/'))) : null,
      h('div', { class: 'item-actions' },
        I.dom.asDownload(h('a', { class: 'btn btn-primary' }, icon('down'), 'Tải PDF'), e.pdf),
        h('a', { class: 'btn', href: e.pdf, target: '_blank', rel: 'noopener' }, icon('eye'), 'Xem PDF'),
        h('a', { class: 'btn', href: url }, 'Xem lời giải'),
        h('a', { class: 'btn', href: 'vocab.html?src=' + encodeURIComponent(e.id) }, 'Luyện từ')));
  }

  if (!index.length) root.append(h('p', { class: 'empty' }, 'Chưa có đề nào. Xem README.md để thêm đề.'));
  groupBy(index, function (e) { return e.book; }).forEach(function (book) {
    root.append(h('section', { class: 'book' }, h('h2', {}, book[0]),
      groupBy(book[1], function (e) { return e.test; }).map(function (t) {
        return h('section', { class: 'test' }, h('h3', {}, 'Test ' + t[0]), h('ul', {}, t[1].map(row)));
      })));
  });
  document.body.classList.add('ready');
})();

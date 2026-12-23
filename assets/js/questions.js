/* Hiển thị câu hỏi đúng như đề gốc (chỉ đọc), kèm nút dịch và nút mở lời giải từng câu.
   Đáp án chỉ được đưa vào trang khi người dùng mở lời giải. */
(function () {
  'use strict';
  var I = window.IELTS, T = I.text, h = I.dom.h, inline = I.dom.inline;

  function rangeTitle(g) {
    return g.title || (g.from === g.to ? 'Question ' + g.from : 'Questions ' + g.from + '–' + g.to);
  }
  function optionOf(o) { return Array.isArray(o) ? { value: o[0], text: o[1] || '' } : { value: o, text: '' }; }

  /* ---- Nút mở lời giải cho một hoặc vài câu ----
     paint(open): phần hiển thị riêng của từng dạng (điền từ vào chỗ trống, đánh dấu lựa chọn đúng). */
  function solver(ctx, qs, paint) {
    var slot = h('div', { class: 'ex-slot' }), name = 'lời giải câu ' + qs.join(', ');
    var btn = h('button', { type: 'button', class: 'sol-btn', lang: 'vi', onclick: function () {
      if (ctx.released) set(!slot.firstChild, true); else ctx.onLocked();
    } });

    function set(open, byUser) {
      if (open === !!slot.firstChild && btn.textContent) return;
      slot.replaceChildren.apply(slot, open ? qs.map(function (q) { return I.explainPanel(ctx.test, q, ctx.onEvidence); }) : []);
      btn.textContent = open ? 'Ẩn lời giải' : 'Xem lời giải';
      btn.setAttribute('aria-label', (open ? 'Ẩn ' : 'Xem ') + name);
      btn.setAttribute('aria-expanded', String(open));
      if (paint) paint(open);
      if (byUser) ctx.onToggle(qs, open);
    }
    set(false);
    ctx.solvers.push({ set: set, isOpen: function () { return !!slot.firstChild; } });
    return { btn: btn, slot: slot };
  }

  /* ---- Dịch: mỗi dòng có bản dịch ẩn ngay dưới dòng gốc ---- */
  function viLine(src) { return h('span', { class: 'vi-line', lang: 'vi', hidden: true }, inline(src)); }

  function setLine(el, open) {
    el.querySelector(':scope > .vi-line').hidden = !open;
    var btn = el.querySelector(':scope > .tr-btn');
    if (btn) {
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Ẩn dịch' : 'Dịch';
    }
  }
  /* extra: {btns, slots} của các câu nằm trong dòng. */
  function line(tag, cls, en, vi, extra) {
    var el = h(tag, { class: cls }, h('span', { class: 'en', lang: 'en' }, en));
    if (vi) {
      el.classList.add('has-vi');
      el.append(h('button', {
        type: 'button', class: 'tr-btn', 'aria-expanded': 'false', title: 'Dịch dòng này',
        onclick: function () { setLine(el, el.querySelector(':scope > .vi-line').hidden); }
      }, 'Dịch'));
    }
    if (extra) el.append.apply(el, extra.btns);
    if (vi) el.append(viLine(vi));
    if (extra) el.append.apply(el, extra.slots);
    return el;
  }

  /* ---- Các dạng điền từ ----
     Nút lời giải nằm ngay sau chỗ trống của câu đó; khung lời giải mở bên dưới dòng (bảng: bên dưới bảng). */
  function gapLine(ctx, tag, item, slotHost) {
    var slots = [];
    var en = T.splitGaps(item.text).map(function (p) {
      if (!p.q) return inline(p);
      var blank = h('span', { class: 'gap-blank' });
      var s = solver(ctx, [p.q], function (open) {
        blank.textContent = open ? ctx.test.answers[p.q].answer : '';
        blank.classList.toggle('filled', open);
      });
      slots.push(s.slot);
      // Số câu, chỗ trống và nút đi liền một khối (.gap không ngắt dòng), để nút không bị đẩy xuống dòng dưới.
      // Riêng trong ô bảng, nút được xuống dòng khi ô hẹp; số câu và chỗ trống (.gap-core) vẫn luôn liền nhau.
      return h('span', { class: 'gap' }, h('span', { class: 'gap-core' }, h('b', { class: 'gap-num' }, p.q), blank), s.btn);
    });
    if (slotHost) { slotHost.append.apply(slotHost, slots); slots = []; }
    return line(tag, 'notes-line', en, item.vi, { btns: [], slots: slots });
  }
  function gapTable(ctx, table) {
    var slots = h('div', { class: 'table-slots' });
    return [h('div', { class: 'table-wrap' }, h('table', { class: 'notes-table' },
      table.head ? h('thead', {}, h('tr', {}, table.head.map(function (t, i) {
        return h('th', {}, line('div', '', inline(t), (table.headVi || [])[i]));
      }))) : null,
      h('tbody', {}, table.rows.map(function (r) {
        return h('tr', {}, r.map(function (cell) {
          // Ô là mảng = nhiều dòng có gạch đầu dòng, như các ô "• …" trong đề gốc.
          return h('td', {}, Array.isArray(cell)
            ? h('ul', { class: 'cell-list' }, cell.map(function (x) { return gapLine(ctx, 'li', x, slots); }))
            : gapLine(ctx, 'div', cell, slots));
        }));
      })))), slots];
  }
  function gapContent(ctx, g) {
    var c = g.content, bullets = g.type === 'note-completion', box = h('div', { class: 'notes notes-' + g.type });
    if (c.image) box.append(h('img', { class: 'notes-img', src: c.image, alt: c.imageAlt || 'Hình của đề' }));
    if (c.title) box.append(line('h3', 'notes-title', inline(c.title), c.titleVi));
    (c.sections || []).forEach(function (s) {
      if (s.heading) box.append(line('h4', 'notes-heading', inline(s.heading), s.headingVi));
      box.append(h(bullets ? 'ul' : 'div', { class: 'notes-lines' }, (s.items || []).map(function (it) {
        return gapLine(ctx, bullets ? 'li' : 'div', it);
      })));
    });
    if (c.table) box.append.apply(box, gapTable(ctx, c.table));
    return box;
  }
  function optionBox(g) {
    if (!g.options || !g.options.some(function (o) { return optionOf(o).text; })) return null;
    return h('div', { class: 'optbox', lang: 'en' },
      g.optionsTitle ? h('h4', {}, g.optionsTitle) : null,
      h('ul', {}, g.options.map(function (raw) {
        var o = optionOf(raw);
        return h('li', {}, h('b', {}, o.value), h('span', {}, inline(o.text)));
      })));
  }

  /* ---- Các dạng còn lại: câu hỏi, (lựa chọn), nút lời giải ---- */
  function item(ctx, it) {
    var qs = [].concat(it.q), keys = qs.map(function (q) { return ctx.test.answers[q].answer; });
    var choices = (it.options || []).map(function (raw) {
      var o = optionOf(raw);
      return { value: o.value, el: h('li', {}, h('b', {}, o.value), h('span', { lang: 'en' }, inline(o.text))) };
    });
    var s = solver(ctx, qs, function (open) {
      choices.forEach(function (c) { c.el.classList.toggle('is-key', open && keys.indexOf(c.value) !== -1); });
    });
    return h('div', { class: 'q' },
      h('p', { class: 'q-text', lang: 'en' }, h('b', { class: 'qnum' }, qs.join(', ')), h('span', {}, inline(it.text))),
      choices.length ? h('ul', { class: 'choices' }, choices.map(function (c) { return c.el; })) : null,
      h('div', { class: 'q-actions' }, s.btn), s.slot);
  }

  /* ---- Một nhóm câu hỏi ---- */
  function group(ctx, g) {
    var kind = T.kindOf(g.type), el = h('section', { class: 'group', 'aria-label': rangeTitle(g) });
    var head = h('div', { class: 'group-head' }, h('h2', { lang: 'en' }, rangeTitle(g)));
    el.append(head);

    (g.instructions || []).forEach(function (ins) {
      var p = h('p', { class: 'instr' }, h('span', { class: 'en', lang: 'en' }, inline(ins.text)));
      if (kind === 'gap' && ins.vi) {
        p.classList.add('has-vi');
        p.append(viLine(ins.vi));
      }
      el.append(p);
    });

    if (kind === 'gap') {
      var all = h('button', {
        type: 'button', class: 'btn btn-small tr-all', 'aria-pressed': 'false',
        onclick: function () {
          var open = all.getAttribute('aria-pressed') !== 'true';
          el.querySelectorAll('.has-vi').forEach(function (x) { setLine(x, open); });
          all.setAttribute('aria-pressed', String(open));
          all.textContent = open ? 'Ẩn bản dịch' : 'Dịch cả nhóm';
        }
      }, 'Dịch cả nhóm');
      head.append(all);
      el.append(optionBox(g) || '', gapContent(ctx, g));
      return el;
    }
    if (kind === 'judge' && g.options) {
      el.append(h('dl', { class: 'legend', lang: 'en' }, g.options.map(function (o) {
        return h('div', {}, h('dt', {}, o[0]), h('dd', {}, o[1]));
      })));
    }
    if (kind === 'match') el.append(optionBox(g) || '');
    g.items.forEach(function (it) { el.append(item(ctx, it)); });
    return el;
  }

  /* opts: {test, released, onLocked(), onEvidence(quotes), onToggle(qs, open)}.
     Chưa release: ẩn các nút dịch, bấm mở lời giải thì gọi onLocked.
     Trả về các nhóm ({group, key, el}) và cách mở / ẩn tất cả lời giải của một nhóm (gi) hoặc cả bài (bỏ trống gi). */
  I.renderQuestions = function (opts, root) {
    var ctx = Object.assign({ solvers: [] }, opts);
    var groups = ctx.test.groups.map(function (g) {
      var first = ctx.solvers.length, el = group(ctx, g), key = T.groupKey(g);
      el.id = 'group-' + key;
      return { group: g, key: key, el: el, solvers: ctx.solvers.slice(first) };
    });
    root.classList.toggle('locked', !ctx.released);
    root.replaceChildren.apply(root, groups.map(function (x) { return x.el; }));
    function pick(gi) { return gi == null ? ctx.solvers : groups[gi].solvers; }
    return {
      groups: groups,
      setAll: function (open, gi) { pick(gi).forEach(function (s) { s.set(open); }); },
      allOpen: function (gi) { return pick(gi).every(function (s) { return s.isOpen(); }); }
    };
  };
})();

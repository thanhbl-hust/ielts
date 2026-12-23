/* Trang luyện tập, 2 tab:
   - Từ mới: chọn nguồn từ (Sổ từ, một bài, tất cả các bài), học bằng thẻ ghi nhớ hoặc trắc nghiệm nghĩa.
   - Cấu trúc câu: mỗi cấu trúc 3 bước (điền vào câu trong bài, sắp xếp từ, tự dịch Việt → Anh), rồi tự chấm.
   Sổ từ và tiến độ lưu trong trình duyệt này (localStorage), không đồng bộ sang máy khác. */
(function () {
  'use strict';
  var I = window.IELTS, T = I.text, V = I.vocab, S = I.structures, h = I.dom.h;
  var $ = function (id) { return document.getElementById(id); };
  var SESSION = 20, STRUCT_SESSION = 5;
  var STATUS = { new: 'Mới', due: 'Cần ôn', later: 'Đang nhớ', known: 'Đã biết' };
  var FILTERS = [['all', 'Tất cả'], ['new', 'Mới'], ['due', 'Cần ôn'], ['later', 'Đang nhớ'], ['known', 'Đã biết']];
  var index = window.IELTS_DATA.index || [], tests = window.IELTS_DATA.tests;
  var version = document.currentScript.src.split('?')[1];
  var decks = {}, sdecks = {}, state = I.store.vocab(), src = null, run = null, keys = {}, area = 'words';

  /* ---- Nguồn từ ---- */
  function entryOf(id) { return index.find(function (e) { return e.id === id; }); }
  function deckOf(id) { return decks[id] || (decks[id] = V.cards(tests[id])); }
  /* Thẻ cấu trúc: word = pattern để dùng chung danh sách, lịch ôn và màn kết quả với thẻ từ. */
  function structsOf(id) {
    return sdecks[id] || (sdecks[id] = S.cards(tests[id]).filter(function (c) { return c.ctx; })
      .map(function (c) { c.word = c.pattern; return c; }));
  }
  function savedIds() {
    return Object.keys(state.saved).sort(function (a, b) { return state.saved[a] - state.saved[b]; });
  }
  function testsFor(s) {
    var ids = s === 'saved' ? savedIds().map(V.testOf) : s === 'all' ? index.map(function (e) { return e.id; }) : [s];
    return ids.filter(function (id, i) { return ids.indexOf(id) === i && entryOf(id); });
  }
  /* Nạp file dữ liệu của các đề còn thiếu, cùng phiên bản ?v= với trang. */
  function load(ids, done) {
    var need = ids.filter(function (id) { return !tests[id]; }), left = need.length;
    if (!left) { done(); return; }
    need.forEach(function (id) {
      var script = document.createElement('script');
      script.src = 'data/tests/' + id + '.js' + (version ? '?' + version : '');
      script.onload = script.onerror = function () {
        if (!tests[id]) I.dom.toast('Không nạp được từ của đề ' + id);
        if (!--left) done();
      };
      document.head.append(script);
    });
  }
  /* Sổ từ: các từ đã lưu, theo thứ tự lưu. Một bài / tất cả: bộ từ của bài (đã bỏ tên riêng, từ chức năng…). */
  function cardsFor(s) {
    if (area === 'struct') {
      return [].concat.apply([], testsFor(s).filter(function (id) { return tests[id]; }).map(structsOf));
    }
    if (s === 'saved') {
      return savedIds().map(function (id) {
        var t = V.testOf(id);
        return tests[t] ? deckOf(t).byId[id] : null;
      }).filter(Boolean);
    }
    return [].concat.apply([], testsFor(s).filter(function (id) { return tests[id]; }).map(function (id) {
      return deckOf(id).list.filter(function (c) { return c.study; });
    }));
  }

  /* ---- Ghi lại thay đổi ---- */
  function update(change) { state = I.store.updateVocab(change); }
  function toggleSaved(c) {
    var on = !state.saved[c.id];
    update(function (v) { if (on) v.saved[c.id] = Date.now(); else delete v.saved[c.id]; });
    return on;
  }
  function setKnown(c, on) {
    update(function (v) {
      var r = v.cards[c.id] || {};
      if (on) r.k = 1; else delete r.k;
      if (r.k || r.due != null) v.cards[c.id] = r; else delete v.cards[c.id];
    });
  }

  /* ---- Mảnh giao diện dùng chung ---- */
  function posText(c) { return [T.POS_LABELS[c.pos] || c.pos, c.form].filter(Boolean).join(' · '); }
  function sourceOf(c) {
    return [src === 'saved' || src === 'all' ? tests[c.testId].title : null, c.where].filter(Boolean).join(' · ');
  }
  function dueText(rec) { var d = new Date(rec.due); return 'Ôn lại ' + d.getDate() + '/' + (d.getMonth() + 1); }
  function context(c) {
    var x = c.ctx;
    return x ? h('p', { class: 'ctx', lang: 'en' }, x.text.slice(0, x.start), h('mark', {}, x.text.slice(x.start, x.end)), x.text.slice(x.end)) : null;
  }
  function starButton(c, onChange, withText) {
    var btn = h('button', { type: 'button', class: withText ? 'star star-text' : 'star' });
    function paint() {
      var on = !!state.saved[c.id];
      btn.textContent = (on ? '★' : '☆') + (withText ? (on ? ' Đã lưu vào Sổ từ' : ' Lưu vào Sổ từ') : '');
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', (on ? 'Bỏ khỏi Sổ từ: ' : 'Lưu vào Sổ từ: ') + c.word);
      btn.title = on ? 'Bỏ khỏi Sổ từ' : 'Lưu vào Sổ từ';
    }
    btn.addEventListener('click', function () {
      var on = toggleSaved(c);
      paint();
      I.dom.toast(on ? 'Đã lưu vào Sổ từ' : 'Đã bỏ khỏi Sổ từ');
      if (onChange) onChange();
    });
    paint();
    return btn;
  }

  /* ---- Trang chọn từ ---- */
  function showOverview() {
    run = null;
    keys = {};
    $('study').hidden = true;
    $('done').hidden = true;
    $('overview').hidden = false;

    var struct = area === 'struct';
    document.querySelectorAll('.area-tabs [role=tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.area === area)); });
    $('source-label').textContent = struct ? 'Học cấu trúc từ' : 'Học từ';
    $('list-title').textContent = struct ? 'Danh sách cấu trúc' : 'Danh sách từ';
    document.querySelector('.modes').hidden = struct;
    var sources = struct ? [] : [h('option', { value: 'saved' }, 'Sổ từ của tôi (' + cardsFor('saved').length + ' từ)')];
    index.forEach(function (e) { sources.push(h('option', { value: e.id }, e.title + ' – ' + T.sourceLabel(e))); });
    if (index.length > 1) sources.push(h('option', { value: 'all' }, 'Tất cả các bài'));
    $('source').replaceChildren.apply($('source'), sources);
    $('source').value = src;

    var cards = cardsFor(src), now = Date.now(), count = { new: 0, due: 0, later: 0, known: 0 };
    cards.forEach(function (c) { count[V.status(state.cards[c.id], now)]++; });
    $('stats').replaceChildren.apply($('stats'), ['new', 'due', 'later', 'known'].map(function (k) {
      return h('li', { class: 'stat-' + k }, h('b', {}, String(count[k])), h('span', {}, k === 'due' ? 'Cần ôn hôm nay' : STATUS[k]));
    }));
    $('src-hint').textContent = struct
      ? (cards.length ? cards.length + ' cấu trúc chọn từ câu trong bài đọc. Mỗi cấu trúc có 3 bước: điền vào câu trong bài, sắp xếp từ thành câu, tự dịch sang tiếng Anh; xong thì tự chấm “Chưa nắm” / “Nắm rồi”.'
        : 'Bài này chưa có cấu trúc câu.')
      : src === 'saved'
      ? (cards.length ? 'Các từ bạn đã lưu khi tra từ ở trang lời giải.'
        : 'Sổ từ đang trống. Ở trang lời giải, bấm vào một từ trong bài đọc rồi bấm “☆ Lưu từ” để thêm vào đây.')
      : cards.length + ' từ và cụm từ trong bài, đã bỏ tên riêng, số và từ chức năng (giới từ, đại từ, liên từ…). ' +
        'Từ nào đã biết thì bấm “Đã biết” để không gặp lại.';

    var size = struct ? STRUCT_SESSION : SESSION, unit = struct ? ' cấu trúc' : ' thẻ';
    var next = V.session(cards, state.cards, now, size);
    var due = next.filter(function (c) { return V.status(state.cards[c.id], now) === 'due'; }).length;
    $('start').disabled = !next.length;
    $('start').textContent = next.length ? 'Bắt đầu: ' + next.length + unit : cards.length ? 'Hôm nay đã học xong' : 'Bắt đầu';
    $('start-note').textContent = next.length
      ? [due ? due + unit + ' cần ôn' : '', next.length - due ? next.length - due + unit + ' mới' : ''].filter(Boolean).join(', ') +
        '. Mỗi lượt tối đa ' + size + unit + '.'
      : cards.length ? 'Những mục đang nhớ sẽ quay lại vào ngày ôn.' : '';
    paintModes();
    renderList(cards);
  }
  function paintModes() {
    document.querySelectorAll('.modes button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)); });
  }

  function renderList(cards) {
    var now = Date.now(), f = $('filter').value || 'all', count = { all: cards.length };
    cards.forEach(function (c) { var s = V.status(state.cards[c.id], now); count[s] = (count[s] || 0) + 1; });
    $('filter').replaceChildren.apply($('filter'), FILTERS.map(function (x) { return h('option', { value: x[0] }, x[1] + ' (' + (count[x[0]] || 0) + ')'); }));
    $('filter').value = f;
    var rows = cards.filter(function (c) { return f === 'all' || V.status(state.cards[c.id], now) === f; });
    $('words').replaceChildren.apply($('words'), rows.length ? rows.map(function (c) { return row(c, now); })
      : [h('li', { class: 'words-empty' }, cards.length ? 'Không có mục nào ở đây.' : area === 'struct' ? 'Chưa có cấu trúc nào.' : 'Chưa có từ nào.')]);
  }
  function row(c, now) {
    var rec = state.cards[c.id], st = V.status(rec, now), where = sourceOf(c), struct = c.kind === 's';
    return h('li', { class: 'wrow' + (struct ? ' srow' : '') },
      struct ? null : starButton(c, showOverview),
      h('div', { class: 'wrow-main' },
        h('p', { class: 'wrow-word' }, h('b', { lang: 'en' }, c.word),
          c.ipa ? h('span', { class: 'ipa' }, '/' + c.ipa + '/') : null, struct ? null : h('span', { class: 'pos' }, posText(c))),
        h('p', { class: 'wrow-vi' }, c.vi),
        struct ? context(c) : null,
        struct && c.ctx.vi ? h('p', { class: 'srow-vi' }, I.dom.inline(c.ctx.vi)) : null,
        where ? h('p', { class: 'wrow-src' }, where) : null),
      h('div', { class: 'wrow-side' },
        h('span', { class: 'st st-' + st }, st === 'later' ? dueText(rec) : STATUS[st]),
        h('button', {
          type: 'button', class: 'link-btn', 'aria-label': (st === 'known' ? 'Học lại: ' : 'Đã biết: ') + c.word,
          onclick: function () { setKnown(c, st !== 'known'); showOverview(); }
        }, st === 'known' ? 'Học lại' : 'Đã biết')));
  }

  /* ---- Một lượt học ---- */
  function start() {
    var queue = V.session(cardsFor(src), state.cards, Date.now(), area === 'struct' ? STRUCT_SESSION : SESSION);
    if (!queue.length) return;
    run = { mode: state.mode, queue: queue, total: queue.length, first: {}, seen: [] };
    $('overview').hidden = true;
    $('done').hidden = true;
    $('study').hidden = false;
    window.scrollTo(0, 0);
    show();
  }
  function show() {
    if (!run.queue.length) { finish(); return; }
    if (run.queue[0].kind === 's') showStruct(run.queue[0]);
    else if (run.mode === 'quiz') showQuiz(run.queue[0]); else showCard(run.queue[0]);
  }
  /* Lần trả lời đầu tiên của mỗi thẻ được tính điểm; lần nào cũng cập nhật lịch ôn. */
  function record(c, ok) {
    if (!(c.id in run.first)) { run.first[c.id] = ok; run.seen.push(c); }
    update(function (v) { v.cards[c.id] = V.grade(v.cards[c.id], ok, Date.now()); });
  }
  function advance(c, ok) {
    run.queue.shift();
    if (!ok) run.queue.splice(Math.min(3, run.queue.length), 0, c);   // chưa nhớ: gặp lại sau vài thẻ
    show();
  }

  function header() {
    var left = run.queue.length, pct = Math.round((run.total - left) / run.total * 100);
    return h('div', { class: 'study-top' },
      h('span', { class: 'study-count' }, 'Còn ' + left + (run.queue[0] && run.queue[0].kind === 's' ? ' cấu trúc' : ' thẻ')),
      h('span', {
        class: 'bar', role: 'progressbar', 'aria-label': 'Tiến độ lượt học',
        'aria-valuemin': '0', 'aria-valuemax': String(run.total), 'aria-valuenow': String(run.total - left)
      }, h('span', { style: 'width:' + pct + '%' })),
      h('button', { type: 'button', class: 'btn btn-small', onclick: finish }, 'Kết thúc'));
  }
  function cardView(c) {
    var where = sourceOf(c);
    return h('article', { class: 'fcard', tabindex: '-1' },
      where ? h('p', { class: 'fcard-src' }, where) : null,
      h('h2', { class: 'fcard-word', lang: 'en' }, c.word),
      h('p', { class: 'fcard-meta' }, c.ipa ? h('span', { class: 'ipa' }, '/' + c.ipa + '/') : null, h('span', {}, posText(c))),
      context(c));
  }
  /* Mặt sau: nghĩa (thẻ ghi nhớ), ghi chú, bản dịch cả câu. Trắc nghiệm thì nghĩa đã nằm ở lựa chọn đúng. */
  function backView(c, withMeaning) {
    var back = h('div', { class: 'fcard-back', hidden: true },
      withMeaning ? h('p', { class: 'fcard-vi' }, c.vi) : null,
      c.note ? h('p', { class: 'fcard-note' }, c.note) : null,
      c.ctx && c.ctx.vi ? h('p', { class: 'fcard-ctx-vi' }, h('span', { class: 'fcard-label' }, 'Cả câu: '), I.dom.inline(c.ctx.vi)) : null);
    back.empty = !back.childNodes.length;   // không có gì để hiện thì giữ ẩn, khỏi thừa đường kẻ
    return back;
  }
  function extras(c) {
    var struct = c.kind === 's';
    return h('div', { class: 'study-extra' },
      struct ? h('span') : starButton(c, null, true),
      h('button', {
        type: 'button', class: 'link-btn',
        onclick: function () {
          setKnown(c, true);
          run.queue = run.queue.filter(function (x) { return x !== c; });
          I.dom.toast('Đã đánh dấu “' + c.word + '” là đã biết');
          show();
        }
      }, struct ? 'Đã biết cấu trúc này, bỏ qua' : 'Đã biết từ này, bỏ qua'));
  }

  function showCard(c) {
    var card = cardView(c), back = backView(c, true);
    card.append(back);
    var flip = h('button', { type: 'button', class: 'btn btn-primary btn-wide', onclick: reveal }, 'Lật thẻ', h('kbd', {}, 'Space'));
    var grades = h('div', { class: 'grades', hidden: true },
      h('button', { type: 'button', class: 'btn grade-no', onclick: function () { answer(false); } }, h('kbd', {}, '1'), 'Chưa nhớ'),
      h('button', { type: 'button', class: 'btn grade-yes', onclick: function () { answer(true); } }, h('kbd', {}, '2'), 'Nhớ rồi'));
    function reveal() {
      back.hidden = false;
      flip.hidden = true;
      grades.hidden = false;
      card.focus({ preventScroll: true });
      keys = { 1: function () { answer(false); }, 2: function () { answer(true); } };
    }
    function answer(ok) { record(c, ok); advance(c, ok); }
    $('study').replaceChildren(header(), card, h('div', { class: 'study-actions' }, flip, grades), extras(c));
    keys = { ' ': reveal, Enter: reveal };
    flip.focus({ preventScroll: true });
  }

  function showQuiz(c) {
    var pool = deckOf(c.testId).list.filter(function (x) { return x.study; });
    var options = V.choices(c, pool), card = cardView(c), back = backView(c, false), picked = false;
    card.append(back);
    var verdict = h('p', { class: 'verdict', role: 'status' });
    var next = h('button', { type: 'button', class: 'btn btn-primary btn-wide', hidden: true }, 'Tiếp', h('kbd', {}, 'Enter'));
    var buttons = options.map(function (o, i) {
      return h('button', { type: 'button', class: 'quiz-opt', onclick: function () { pick(i); } }, h('kbd', {}, String(i + 1)), h('span', {}, o.vi));
    });
    function pick(i) {
      if (picked) return;
      picked = true;
      var ok = options[i] === c;
      buttons.forEach(function (b, j) {
        b.disabled = true;
        if (options[j] === c) b.classList.add('right');
        else if (j === i) b.classList.add('wrong');
      });
      verdict.textContent = ok ? 'Đúng rồi!' : 'Chưa đúng. Nghĩa đúng được tô xanh.';
      verdict.className = 'verdict ' + (ok ? 'ok' : 'bad');
      back.hidden = back.empty;
      record(c, ok);
      function go() { advance(c, ok); }
      next.onclick = go;
      next.hidden = false;
      next.focus({ preventScroll: true });
      keys = { Enter: go, ' ': go };
    }
    $('study').replaceChildren(header(), card, h('ol', { class: 'quiz' }, buttons.map(function (b) { return h('li', {}, b); })),
      verdict, h('div', { class: 'study-actions' }, next), extras(c));
    keys = {};
    buttons.forEach(function (b, i) { keys[i + 1] = function () { pick(i); }; });
    card.focus({ preventScroll: true });
  }

  /* ---- Một cấu trúc: 3 bước lần lượt hiện ra, xong bước 3 thì tự chấm ---- */
  function showStruct(c) {
    var x = c.ctx, answer = x.text.slice(x.start, x.end), score = { cloze: null, order: null };
    var where = sourceOf(c);
    var card = h('article', { class: 'fcard scard', tabindex: '-1' },
      where ? h('p', { class: 'fcard-src' }, where) : null,
      h('h2', { class: 'scard-pattern', lang: 'en' }, c.pattern),
      h('p', { class: 'scard-vi' }, c.vi),
      c.note ? h('p', { class: 'scard-note' }, c.note) : null);

    /* Bước 1: điền phần bị che trong câu của bài */
    var input = h('input', { type: 'text', class: 'cloze-input', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
      'aria-label': 'Phần còn thiếu trong câu', style: 'width:' + Math.max(6, answer.length + 2) + 'ch' });
    var check1 = h('button', { type: 'button', class: 'btn btn-primary' }, 'Kiểm tra', h('kbd', {}, 'Enter'));
    var res1 = h('p', { class: 'verdict', role: 'status' });
    var line1 = h('p', { class: 'ctx', lang: 'en' }, x.text.slice(0, x.start), input, x.text.slice(x.end));
    var step1 = h('section', { class: 'step' }, h('h3', {}, h('span', { class: 'step-n' }, '1'), 'Điền phần còn thiếu vào câu trong bài'),
      line1, x.vi ? h('p', { class: 'step-vi' }, I.dom.inline(x.vi)) : null, h('div', { class: 'step-actions' }, check1), res1);
    function doCheck1() {
      if (score.cloze !== null) return;
      var ok = S.sameText(input.value, answer);
      score.cloze = ok;
      var shown = h('mark', { class: ok ? 'fill-ok' : 'fill-bad' }, answer);
      input.replaceWith(shown);
      check1.hidden = true;
      res1.className = 'verdict ' + (ok ? 'ok' : 'bad');
      res1.replaceChildren(ok ? 'Đúng rồi!' : 'Chưa đúng. ', ok ? '' : h('span', {}, 'Bạn viết: ', h('s', { lang: 'en' }, input.value.trim() || '(để trống)')));
      open(step2);
    }
    check1.addEventListener('click', doCheck1);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doCheck1(); } });

    /* Bước 2: bấm các ô chữ theo đúng thứ tự */
    var words = S.tokens(c.arrange.en), order = V.shuffle(words);
    for (var tries = 0; tries < 5 && order.join(' ') === words.join(' ') && new Set(words).size > 1; tries++) order = V.shuffle(words);
    var built = h('div', { class: 'built', lang: 'en', 'aria-label': 'Câu bạn ghép' }), pool = h('div', { class: 'pool', lang: 'en', 'aria-label': 'Các ô chữ' });
    var check2 = h('button', { type: 'button', class: 'btn btn-primary', disabled: true }, 'Kiểm tra');
    var res2 = h('p', { class: 'verdict', role: 'status' });
    order.forEach(function (w) {
      var chip = h('button', { type: 'button', class: 'chip' }, w);
      chip.addEventListener('click', function () {
        if (score.order !== null) return;
        (chip.parentNode === pool ? built : pool).append(chip);
        check2.disabled = pool.children.length > 0;
        built.classList.toggle('built-empty', !built.children.length);
      });
      pool.append(chip);
    });
    built.classList.add('built-empty');
    check2.addEventListener('click', function () {
      var picked = [].map.call(built.children, function (b) { return b.textContent; }), ok = S.sameOrder(picked, c.arrange.en);
      score.order = ok;
      check2.hidden = true;
      built.classList.add(ok ? 'built-ok' : 'built-bad');
      [].forEach.call(built.children, function (b) { b.disabled = true; });
      res2.className = 'verdict ' + (ok ? 'ok' : 'bad');
      res2.replaceChildren(ok ? 'Đúng rồi!' : 'Chưa đúng. Câu đúng: ', ok ? '' : h('span', { lang: 'en', class: 'model' }, c.arrange.en));
      open(step3);
    });
    var step2 = h('section', { class: 'step', hidden: true }, h('h3', {}, h('span', { class: 'step-n' }, '2'), 'Sắp xếp các ô chữ thành câu'),
      h('p', { class: 'step-vi' }, c.arrange.vi), built, pool, h('div', { class: 'step-actions' }, check2), res2);

    /* Bước 3: tự dịch rồi so với câu mẫu */
    var text = h('textarea', { class: 'translate-input', rows: '2', lang: 'en', spellcheck: 'true', 'aria-label': 'Câu tiếng Anh của bạn', placeholder: 'Viết câu tiếng Anh của bạn…' });
    var show3 = h('button', { type: 'button', class: 'btn btn-primary' }, 'Xem câu mẫu');
    var model = h('div', { class: 'model-box', hidden: true },
      h('p', {}, h('span', { class: 'fcard-label' }, 'Câu mẫu: '), h('b', { lang: 'en' }, c.translate.en)),
      h('p', { class: 'hint' }, 'Câu của bạn không cần giống hệt, chỉ cần dùng đúng cấu trúc và đúng ngữ pháp.'));
    var grades = h('div', { class: 'grades', hidden: true },
      h('button', { type: 'button', class: 'btn grade-no', onclick: function () { finishStruct(false); } }, h('kbd', {}, '1'), 'Chưa nắm'),
      h('button', { type: 'button', class: 'btn grade-yes', onclick: function () { finishStruct(true); } }, h('kbd', {}, '2'), 'Nắm rồi'));
    show3.addEventListener('click', function () {
      show3.hidden = true;
      model.hidden = false;
      grades.hidden = false;
      var tally = h('p', { class: 'hint tally' }, 'Bước 1: ' + (score.cloze ? 'đúng' : 'sai') + ' · Bước 2: ' + (score.order ? 'đúng' : 'sai') + '. Tự chấm cấu trúc này:');
      grades.before(tally);
      grades.querySelector(score.cloze && score.order ? '.grade-yes' : '.grade-no').focus({ preventScroll: true });
      keys = { 1: function () { finishStruct(false); }, 2: function () { finishStruct(true); } };
    });
    var step3 = h('section', { class: 'step', hidden: true }, h('h3', {}, h('span', { class: 'step-n' }, '3'), 'Tự dịch sang tiếng Anh, dùng cấu trúc trên'),
      h('p', { class: 'step-vi' }, c.translate.vi), text, h('div', { class: 'step-actions' }, show3), model, grades);

    function open(step) {
      step.hidden = false;
      step.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      var f = step === step2 ? pool.querySelector('.chip') : step === step3 ? text : null;
      if (f) f.focus({ preventScroll: true });
    }
    function finishStruct(ok) { record(c, ok); advance(c, ok); }

    card.append(step1, step2, step3);
    $('study').replaceChildren(header(), card, extras(c));
    keys = {};
    input.focus({ preventScroll: true });
  }

  function finish() {
    if (!run) return;
    var seen = run.seen, missed = seen.filter(function (c) { return !run.first[c.id]; });
    run = null;
    keys = {};
    if (!seen.length) { showOverview(); return; }
    var struct = seen[0].kind === 's', more = V.session(cardsFor(src), state.cards, Date.now(), struct ? STRUCT_SESSION : SESSION).length;
    $('study').hidden = true;
    $('done').hidden = false;
    $('done').replaceChildren(
      h('h2', {}, 'Xong lượt này'),
      h('p', { class: 'done-score' }, struct ? 'Nắm được ngay: ' : 'Nhớ ngay từ lần đầu: ', h('b', {}, (seen.length - missed.length) + ' / ' + seen.length), struct ? ' cấu trúc.' : ' thẻ.'),
      missed.length ? h('div', { class: 'missed' }, h('h3', {}, struct ? 'Cấu trúc cần xem lại' : 'Từ cần xem lại'),
        h('p', { class: 'hint' }, 'Các từ này sẽ quay lại sớm ở lượt ôn sau.'),
        h('ul', {}, missed.map(function (c) { return h('li', {}, h('b', { lang: 'en' }, c.word), ' – ', h('span', { class: 'vi' }, c.vi)); }))) : null,
      h('div', { class: 'done-actions' },
        more ? h('button', { type: 'button', class: 'btn btn-primary', onclick: start }, 'Học lượt tiếp (' + more + (struct ? ' cấu trúc)' : ' thẻ)')) : null,
        h('button', { type: 'button', class: 'btn', onclick: showOverview }, struct ? 'Về danh sách cấu trúc' : 'Về danh sách từ')));
    window.scrollTo(0, 0);
    $('done').querySelector('button').focus({ preventScroll: true });
  }

  /* Phím tắt khi đang học. Nút đang được chọn thì để Space / Enter bấm chính nút đó. */
  document.addEventListener('keydown', function (e) {
    if (!run || e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    if ((e.key === ' ' || e.key === 'Enter') && (tag === 'BUTTON' || tag === 'A')) return;
    var fn = keys[e.key];
    if (fn) { e.preventDefault(); fn(); }
  });

  /* ---- Bắt đầu ---- */
  function choose(s) {
    src = s;
    var url = new URL(location.href);
    url.searchParams.set('src', s);
    if (area === 'struct') url.searchParams.set('tab', 'struct'); else url.searchParams.delete('tab');
    history.replaceState(history.state, '', url.href);
    $('filter').value = 'all';
    load(testsFor(s), showOverview);
  }
  $('source').addEventListener('change', function () { choose(this.value); });
  $('filter').addEventListener('change', function () { renderList(cardsFor(src)); });
  $('start').addEventListener('click', start);
  /* Đổi tab: Sổ từ chỉ có ở tab Từ mới, nên sang tab Cấu trúc câu thì học cấu trúc của tất cả các bài. */
  function firstWithStructs() { return index.length > 1 ? 'all' : index.length ? index[0].id : 'all'; }
  document.querySelectorAll('.area-tabs [role=tab]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.area === area) return;
      area = b.dataset.area;
      run = null;
      // Bài đang chọn chưa có cấu trúc (hoặc đang ở Sổ từ) thì chuyển sang tất cả các bài.
      var has = tests[src] && (tests[src].structures || []).length;
      choose(area === 'struct' && src !== 'all' && !has ? firstWithStructs() : src);
    });
  });
  document.querySelectorAll('.modes button').forEach(function (b) {
    b.addEventListener('click', function () {
      update(function (v) { v.mode = b.dataset.mode; });
      paintModes();
    });
  });
  // Lưu từ ở trang lời giải (tab khác) thì danh sách ở đây tự cập nhật.
  window.addEventListener('storage', function (e) {
    if (e.key && e.key !== 'ielts:v1:vocab') return;
    state = I.store.vocab();
    if (!run && !$('overview').hidden) load(testsFor(src), showOverview);
  });

  var params = new URLSearchParams(location.search), asked = params.get('src');
  area = params.get('tab') === 'struct' ? 'struct' : 'words';
  src = (asked === 'saved' && area === 'words') || (asked === 'all' && index.length > 1) || entryOf(asked) ? asked
    : area === 'struct' ? firstWithStructs() : savedIds().length ? 'saved' : index.length ? index[0].id : 'saved';
  load(testsFor(src), function () {
    showOverview();
    document.body.classList.add('ready');
  });
})();

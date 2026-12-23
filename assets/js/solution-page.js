/* Trang lời giải: nạp dữ liệu đề theo ?id=, nối các phần lại với nhau. */
(function () {
  'use strict';
  var I = window.IELTS, T = I.text, h = I.dom.h;
  var $ = function (id) { return document.getElementById(id); };

  var id = new URLSearchParams(location.search).get('id');
  var entry = (window.IELTS_DATA.index || []).find(function (e) { return e.id === id; });
  if (!entry) { fail('Không tìm thấy đề “' + (id || '') + '”.'); return; }

  /* Lúc deploy, tools/stamp.js gắn ?v=<phiên bản> vào các file trang nạp; file dữ liệu đề dùng cùng phiên bản. */
  var version = document.currentScript.src.split('?')[1];
  var script = document.createElement('script');
  script.src = 'data/tests/' + entry.id + '.js' + (version ? '?' + version : '');
  script.onload = function () {
    var test = window.IELTS_DATA.tests[entry.id];
    if (test) start(test); else fail('File dữ liệu của đề không đúng định dạng.');
  };
  script.onerror = function () { fail('Không nạp được file data/tests/' + entry.id + '.js.'); };
  document.head.append(script);

  function fail(msg) {
    document.body.classList.add('failed');
    document.querySelector('main').replaceChildren(h('div', { class: 'empty' },
      h('p', {}, msg), h('a', { class: 'btn btn-primary', href: 'index.html' }, 'Về danh sách đề')));
  }

  /* ---- Thanh kéo giữa hai cột (màn hình rộng): kéo chuột, phím mũi tên, bấm đúp để chia đôi ---- */
  function resizable(prefs, lookup) {
    var bar = $('splitter'), panels = bar.parentNode, MIN = 25, MAX = 75;
    function set(pct) {
      prefs.split = Math.round(Math.max(MIN, Math.min(MAX, pct)) * 10) / 10;
      panels.style.setProperty('--split', prefs.split + '%');
      bar.setAttribute('aria-valuenow', String(Math.round(prefs.split)));
      bar.setAttribute('aria-valuetext', 'Bài đọc ' + Math.round(prefs.split) + '%, câu hỏi ' + Math.round(100 - prefs.split) + '%');
    }
    function done() { document.body.classList.remove('resizing'); I.store.savePrefs(prefs); }
    bar.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      bar.setPointerCapture(e.pointerId);
      document.body.classList.add('resizing');
      lookup.hide();
    });
    bar.addEventListener('pointermove', function (e) {
      if (!bar.hasPointerCapture(e.pointerId)) return;
      var r = panels.getBoundingClientRect();
      set((e.clientX - r.left) / r.width * 100);
    });
    bar.addEventListener('lostpointercapture', done);
    bar.addEventListener('dblclick', function () { set(50); I.store.savePrefs(prefs); });
    bar.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 2, to = { ArrowLeft: prefs.split - step, ArrowRight: prefs.split + step, Home: MIN, End: MAX, Enter: 50 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      set(to); I.store.savePrefs(prefs);
    });
    set(prefs.split);
  }

  function start(test) {
    var prefs = I.store.prefs(), narrow = matchMedia('(max-width: 899px)');

    document.title = test.title + ' – ' + T.sourceLabel(entry);
    $('t-title').textContent = test.title;
    $('t-source').textContent = T.sourceLabel(entry);
    I.dom.asDownload($('pdf-link'), test.pdf);

    /* ---- Bài đọc, tra từ ---- */
    if (test.intro) $('passage').append(h('p', { class: 'p-intro', lang: 'en' }, I.dom.inline(test.intro)));
    var passage = I.renderPassage(test, $('passage'));
    var lookup = I.attachLookup({ root: $('passage'), passage: passage, glossary: test.glossary, scroller: $('panel-passage'), testId: entry.id });

    /* ---- Tô vàng câu bằng chứng ---- */
    function mark(quotes) { $('hl-bar').hidden = !passage.highlight(quotes); }
    function unmark() { passage.clear(); $('hl-bar').hidden = true; }
    $('hl-clear').addEventListener('click', unmark);
    $('hl-back').addEventListener('click', function () { showTab('questions'); });

    /* ---- Câu hỏi và lời giải ---- */
    var released = entry.release_solution === true, current = 0;
    function showLocked() { I.dom.toast('Chưa release'); }
    var questions = I.renderQuestions({
      test: test,
      released: released,
      onLocked: showLocked,
      onEvidence: function (quotes) {
        if (narrow.matches) showTab('passage');
        mark(quotes);
      },
      onToggle: function (qs, open) {
        if (open) mark([].concat.apply([], qs.map(function (q) { return test.answers[q].evidence || []; })));
        else unmark();
        showAllState();
      }
    }, $('questions'));

    /* "Mở tất cả lời giải" chỉ áp dụng cho nhóm đang xem. */
    function showAllState() {
      var open = questions.allOpen(current);
      $('all').textContent = open ? 'Ẩn tất cả lời giải' : 'Mở tất cả lời giải';
      $('all').setAttribute('aria-pressed', String(open));
    }
    $('all').addEventListener('click', function () {
      if (!released) { showLocked(); return; }
      questions.setAll(!questions.allOpen(current), current);
      unmark();
      showAllState();
    });

    /* ---- Mỗi lần hiện một nhóm câu hỏi; nhóm đang xem ghi vào địa chỉ trang (#q8-13) ----
       Các nhóm khác chỉ bị ẩn đi nên lời giải và bản dịch đang mở vẫn giữ nguyên khi quay lại. */
    var groups = questions.groups, bar = $('group-tabs');
    var tabs = groups.map(function (x, i) {
      x.el.setAttribute('role', 'tabpanel');
      x.el.setAttribute('aria-labelledby', 'gtab-' + x.key);
      return h('button', {
        type: 'button', role: 'tab', id: 'gtab-' + x.key, 'aria-controls': x.el.id, lang: 'vi',
        onclick: function () { showGroup(i, true); }
      }, T.groupLabel(x.group));
    });
    bar.replaceChildren.apply(bar, tabs);
    bar.hidden = groups.length < 2;
    bar.addEventListener('keydown', function (e) {
      var to = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: groups.length - 1 }[e.key];
      if (to == null) return;
      e.preventDefault();
      showGroup(Math.max(0, Math.min(groups.length - 1, to)), true);
      tabs[current].focus();
    });
    if (groups.length > 1) groups.forEach(function (x, i) {
      x.el.append(h('nav', { class: 'group-nav', 'aria-label': 'Chuyển nhóm câu hỏi' },
        i > 0 ? h('button', { type: 'button', class: 'btn btn-small', onclick: function () { showGroup(i - 1, true); } }, '← Nhóm trước') : null,
        i < groups.length - 1 ? h('button', { type: 'button', class: 'btn btn-small group-next', onclick: function () { showGroup(i + 1, true); } }, 'Nhóm tiếp →') : null));
    });
    function groupFromUrl() {
      var key = decodeURIComponent(location.hash.slice(1));
      var i = groups.findIndex(function (x) { return x.key === key; });
      return i < 0 ? 0 : i;
    }
    function showGroup(i, byUser) {
      current = i;
      groups.forEach(function (x, j) {
        x.el.hidden = j !== i;
        tabs[j].setAttribute('aria-selected', String(j === i));
        tabs[j].tabIndex = j === i ? 0 : -1;
      });
      // Tab đang chọn luôn nằm trong vùng nhìn thấy của thanh tab (màn hẹp cuộn ngang).
      var t = tabs[i];
      if (t.offsetLeft < bar.scrollLeft || t.offsetLeft + t.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = t.offsetLeft - 8;
      unmark();
      showAllState();
      if (byUser) {
        if (groups.length > 1) history.replaceState(history.state, '', '#' + groups[i].key);
        $('panel-questions').scrollTop = 0;
      }
    }
    window.addEventListener('hashchange', function () { showGroup(groupFromUrl(), false); });
    showGroup(groupFromUrl(), false);

    /* ---- Tab trên màn hình hẹp ---- */
    function showTab(name) {
      document.body.dataset.tab = name;
      ['passage', 'questions'].forEach(function (n) { $('tab-' + n).setAttribute('aria-selected', String(n === name)); });
      lookup.hide();
    }
    ['passage', 'questions'].forEach(function (n) { $('tab-' + n).addEventListener('click', function () { showTab(n); }); });
    showTab('questions');

    /* ---- Công tắc tra từ, cỡ chữ ---- */
    function setLookup(on) {
      prefs.lookup = on;
      $('lookup').setAttribute('aria-checked', String(on));
      lookup.set(on);
    }
    function setFont(size) {
      prefs.fontSize = Math.max(14, Math.min(24, size));
      document.documentElement.style.setProperty('--reading', prefs.fontSize + 'px');
      $('font-down').disabled = prefs.fontSize <= 14;
      $('font-up').disabled = prefs.fontSize >= 24;
    }
    $('lookup').addEventListener('click', function () { setLookup(!prefs.lookup); I.store.savePrefs(prefs); });
    $('font-down').addEventListener('click', function () { setFont(prefs.fontSize - 1); I.store.savePrefs(prefs); });
    $('font-up').addEventListener('click', function () { setFont(prefs.fontSize + 1); I.store.savePrefs(prefs); });
    setLookup(prefs.lookup);
    setFont(prefs.fontSize);
    resizable(prefs, lookup);
    document.body.classList.add('ready');
  }
})();

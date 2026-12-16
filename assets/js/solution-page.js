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

  function start(test) {
    var prefs = I.store.prefs(), narrow = matchMedia('(max-width: 899px)');

    document.title = test.title + ' – ' + T.sourceLabel(entry);
    $('t-title').textContent = test.title;
    $('t-source').textContent = T.sourceLabel(entry);
    I.dom.asDownload($('pdf-link'), test.pdf);

    /* ---- Bài đọc, tra từ ---- */
    if (test.intro) $('passage').append(h('p', { class: 'p-intro', lang: 'en' }, I.dom.inline(test.intro)));
    var passage = I.renderPassage(test, $('passage'));
    var lookup = I.attachLookup({ root: $('passage'), passage: passage, glossary: test.glossary, scroller: $('panel-passage') });

    /* ---- Tô vàng câu bằng chứng ---- */
    function mark(quotes) { $('hl-bar').hidden = !passage.highlight(quotes); }
    function unmark() { passage.clear(); $('hl-bar').hidden = true; }
    $('hl-clear').addEventListener('click', unmark);
    $('hl-back').addEventListener('click', function () { showTab('questions'); });

    /* ---- Câu hỏi và lời giải ---- */
    var released = entry.release_solution === true;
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

    function showAllState() {
      var open = questions.allOpen();
      $('all').textContent = open ? 'Ẩn tất cả lời giải' : 'Mở tất cả lời giải';
      $('all').setAttribute('aria-pressed', String(open));
    }
    $('all').addEventListener('click', function () {
      if (!released) { showLocked(); return; }
      questions.setAll(!questions.allOpen());
      unmark();
      showAllState();
    });
    showAllState();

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
    document.body.classList.add('ready');
  }
})();

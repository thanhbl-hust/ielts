/* Tra từ: rê chuột / chạm / bàn phím vào một từ trong bài đọc để xem nghĩa. */
(function () {
  'use strict';
  var I = window.IELTS, T = I.text, h = I.dom.h;
  var SHOW_DELAY = 200, HIDE_DELAY = 180, MARGIN = 8;

  I.attachLookup = function (opts) {
    var root = opts.root, passage = opts.passage, glossary = opts.glossary || {}, scroller = opts.scroller;
    var words = passage.tokens.filter(function (t) { return t.t === 'w' || t.t === 'n'; });
    var tip = h('div', { class: 'tip', id: 'word-tip', role: 'tooltip', hidden: true });
    document.body.append(tip);
    var enabled = false, current = null, cursor = 0, showTimer, hideTimer;
    // Nút lưu vào Sổ từ: chỉ có khi trang báo đề nào (testId) và đã nạp vocab.js.
    var testId = opts.testId, V = I.vocab, keyOf = new Map();
    Object.keys(glossary.words || {}).forEach(function (k) { keyOf.set(glossary.words[k], k); });

    /* ---- Nội dung ---- */
    function dictLink(word) {
      var clean = T.fold(word).toLowerCase();
      return h('a', {
        class: 'tip-link', target: '_blank', rel: 'noopener',
        href: 'https://dictionary.cambridge.org/dictionary/english-vietnamese/' + encodeURIComponent(clean)
      }, 'Tra “' + word + '” trong Cambridge Dictionary');
    }
    function posLine(s) {
      var label = T.POS_LABELS[s.pos] || s.pos || '';
      var full = [label, s.form].filter(Boolean).join(' · ');
      return full ? h('span', { class: 'tip-pos' }, full) : null;
    }
    function saveButton(id) {
      if (!testId || !V || !id) return null;
      var btn = h('button', { type: 'button', class: 'tip-save', data: { id: id } });
      function paint() {
        var on = !!I.store.vocab().saved[id];
        btn.textContent = on ? '★ Đã lưu' : '☆ Lưu từ';
        btn.title = on ? 'Bỏ khỏi Sổ từ' : 'Lưu vào Sổ từ để luyện ở trang Luyện từ';
        btn.setAttribute('aria-pressed', String(on));
      }
      btn.addEventListener('click', function () {
        var on = !I.store.vocab().saved[id];
        I.store.updateVocab(function (v) { if (on) v.saved[id] = Date.now(); else delete v.saved[id]; });
        paint();
        I.dom.toast(on ? 'Đã lưu vào Sổ từ' : 'Đã bỏ khỏi Sổ từ');
      });
      paint();
      return btn;
    }
    function head(word, ipa, id) {
      return h('div', { class: 'tip-head' }, saveButton(id), h('b', { lang: 'en' }, word),
        ipa ? h('span', { class: 'tip-ipa' }, '/' + ipa + '/') : null);
    }
    function meaning(s, label) {
      return h('div', { class: 'tip-sense' + (label ? ' other' : '') },
        label ? h('span', { class: 'tip-else' }, label) : null,
        posLine(s), h('span', { class: 'tip-vi' }, s.vi),
        s.note ? h('span', { class: 'tip-note' }, s.note) : null);
    }
    function wordView(word, entry, tok) {
      var senses = T.sensesAt(entry, passage.blocks[tok.block].plain, tok.start, tok.end);
      var id = V && V.cardId(testId, 'w', keyOf.get(entry), entry.senses ? entry.senses.indexOf(senses[0].sense) : null);
      return h('div', { class: 'tip-entry' }, head(word, entry.ipa, id), senses.map(function (x) {
        return meaning(Object.assign({ pos: entry.pos, form: entry.form }, x.sense), x.here ? '' : 'Ở chỗ khác trong bài');
      }));
    }
    function build(tok) {
      var kids = [];
      if (tok.phrase) {
        var ph = tok.phrase;
        kids.push(h('div', { class: 'tip-entry' }, head(ph.text, ph.ipa, V && V.cardId(testId, 'p', ph.text)),
          meaning({ pos: ph.pos || 'phr', vi: ph.vi, note: ph.note })));
      }
      if (tok.t === 'n') {
        var d = (glossary.words || {})[tok.text] || T.describeNumber(tok.text);
        kids.push(h('div', { class: 'tip-entry' }, head(tok.text),
          meaning({ pos: d.pos, vi: d.vi, note: d.note || (d.read ? 'Đọc là: ' + d.read : '') })));
        return kids;
      }
      var found = T.lookupWord(glossary, tok.key);
      found.forEach(function (f) { if (f.entry) kids.push(wordView(f.word, f.entry, tok)); });
      if (tok.poss && found.length) {
        kids.push(h('p', { class: 'tip-poss' }, '“' + tok.text + '” là sở hữu cách: “… của ' + tok.key + '”.'));
      }
      kids.push(dictLink(tok.key));
      return kids;
    }

    /* ---- Hiện / ẩn ---- */
    function place() {
      if (!current) return;
      var r = current.el.getClientRects()[0] || current.el.getBoundingClientRect(), box = scroller.getBoundingClientRect();
      if (r.bottom < box.top || r.top > box.bottom) { close(); return; }
      var w = tip.offsetWidth, ht = tip.offsetHeight;
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      var left = Math.max(MARGIN, Math.min(r.left + r.width / 2 - w / 2, vw - w - MARGIN));
      var top = r.top - ht - 6;
      if (top < MARGIN) top = r.bottom + 6;
      if (top + ht > vh - MARGIN) top = Math.max(MARGIN, vh - ht - MARGIN);
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
    }
    function unmark() {
      current.el.classList.remove('active');
      current.el.removeAttribute('aria-describedby');
    }
    function show(tok) {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      if (!enabled) return;
      if (current) unmark();
      current = tok;
      cursorTo(words.indexOf(tok));
      tok.el.classList.add('active');
      tok.el.setAttribute('aria-describedby', 'word-tip');
      tip.replaceChildren.apply(tip, build(tok));
      tip.hidden = false;
      tip.scrollTop = 0;
      place();
    }
    /* close: chỉ đóng. hide: đóng và hủy cả tooltip đang chờ hiện. */
    function close() {
      if (current) unmark();
      current = null;
      tip.hidden = true;
    }
    function hide() {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      close();
    }
    function hideSoon() {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hide, HIDE_DELAY);
    }
    function tokenOf(node) {
      var el = node && node.closest && node.closest('.w');
      return el && root.contains(el) ? passage.tokens[+el.dataset.i] : null;
    }

    /* ---- Chuột và chạm ---- */
    root.addEventListener('pointerover', function (e) {
      if (!enabled || e.pointerType !== 'mouse') return;
      var tok = tokenOf(e.target);
      if (!tok) return;
      clearTimeout(hideTimer);
      clearTimeout(showTimer);
      if (tok !== current) showTimer = setTimeout(function () { show(tok); }, SHOW_DELAY);
    });
    root.addEventListener('pointerout', function (e) {
      if (e.pointerType !== 'mouse' || !tokenOf(e.target)) return;
      clearTimeout(showTimer);
      if (current) hideSoon();
    });
    tip.addEventListener('pointerenter', function () { clearTimeout(hideTimer); });
    tip.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hideSoon(); });
    root.addEventListener('click', function (e) {
      var tok = enabled && tokenOf(e.target);
      if (tok) show(tok);
    });
    document.addEventListener('pointerdown', function (e) {
      if (current && !tip.contains(e.target) && !tokenOf(e.target)) hide();
    });
    scroller.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', hide);

    /* ---- Bàn phím: Tab vào bài, mũi tên trái/phải đổi từ, Enter sang liên kết, Esc đóng ---- */
    function cursorTo(i) {
      if (i < 0 || i >= words.length || i === cursor) return;
      var old = words[cursor].el, hadFocus = document.activeElement === old;
      cursor = i;
      if (enabled) words[cursor].el.tabIndex = 0;
      if (hadFocus) words[cursor].el.focus({ preventScroll: true });
      old.removeAttribute('tabindex');
    }
    root.addEventListener('focusin', function (e) {
      var tok = enabled && tokenOf(e.target);
      if (tok && e.target.matches(':focus-visible')) show(tok);
    });
    root.addEventListener('keydown', function (e) {
      if (!enabled || !tokenOf(e.target)) return;
      var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (step) {
        e.preventDefault();
        cursorTo(cursor + step);
        words[cursor].el.scrollIntoView({ block: 'nearest' });
        show(words[cursor]);
      } else if (e.key === 'Enter') {
        var link = tip.querySelector('a');
        if (!tip.hidden && link) { e.preventDefault(); link.focus(); }
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !current) return;
      var back = tip.contains(document.activeElement) ? current.el : null;
      hide();
      if (back) { back.focus({ preventScroll: true }); hide(); }
    });
    document.addEventListener('focusin', function (e) {
      if (current && !tip.contains(e.target) && !root.contains(e.target)) hide();
    });

    return {
      hide: hide,
      set: function (on) {
        enabled = on;
        root.classList.toggle('lookup-on', on);
        if (on) words[cursor].el.tabIndex = 0;
        else { words[cursor].el.removeAttribute('tabindex'); hide(); }
      }
    };
  };
})();

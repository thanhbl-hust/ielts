/* Hiển thị bài đọc: tự tách từng từ thành <span>, gạch chân cụm từ, tô vàng câu trích. */
(function () {
  'use strict';
  var I = window.IELTS, T = I.text, h = I.dom.h;

  I.renderPassage = function (test, root) {
    var blocks = T.passageBlocks(test.passage), tokens = [], notes = [];
    var phrases = (test.glossary && test.glossary.phrases) || [];

    blocks.forEach(function (block, b) {
      var parsed = T.parseInline(block.src);
      block.plain = parsed.plain;
      var line = h('span', { class: 'block-text' }), ranges = T.findPhrases(parsed.plain, phrases), wrap = null;

      T.tokenize(parsed.plain).forEach(function (tok) {
        var range = ranges.find(function (r) { return tok.start >= r.start && tok.start < r.end; });
        var span = h('span', { class: tok.t === 'x' ? 't' : tok.t === 'f' ? 't fnmark' : 't w' });
        span.append(I.dom.wrapMarks(document.createTextNode(tok.text), parsed.marks, tok.start));
        if (range) {
          if (!wrap || wrap.range !== range) {
            wrap = { range: range, el: h('span', { class: 'phrase' }) };
            line.append(wrap.el);
          }
          wrap.el.append(span);
        } else {
          wrap = null;
          line.append(span);
        }
        tok.el = span;
        tok.block = b;
        tok.phrase = range ? range.phrase : null;
        span.dataset.i = tokens.length;
        tokens.push(tok);
      });

      if (block.role === 'title') root.append(h('h2', { class: 'p-title', lang: 'en' }, line));
      else if (block.role === 'subtitle') root.append(h('p', { class: 'p-subtitle', lang: 'en' }, line));
      else if (block.role === 'heading') root.append(h('h3', { class: 'p-heading', lang: 'en' }, line));
      else if (block.role === 'footnote') notes.push(h('p', { lang: 'en' }, h('span', { class: 'fn-mark' }, block.mark + ' '), line));
      else {
        root.append(h('p', { class: 'p-para' + (block.label ? ' has-label' : ''), lang: 'en' },
          block.label ? h('b', { class: 'p-label' }, block.label) : null, line));
      }
    });
    if (notes.length) root.append(h('div', { class: 'p-notes' }, notes));

    function clear() {
      tokens.forEach(function (t) { t.el.classList.remove('hl', 'hl-start', 'hl-end'); });
    }

    /* Tô vàng các câu trích và cuộn tới câu đầu tiên. */
    function highlight(quotes) {
      clear();
      var first = null, plains = blocks.map(function (b) { return b.plain; });
      (quotes || []).forEach(function (quote) {
        var hit = T.findQuote(plains, quote);
        if (!hit) return;
        var hits = tokens.filter(function (t) { return t.block === hit.p && t.end > hit.start && t.start < hit.end; });
        hits.forEach(function (t) { t.el.classList.add('hl'); });
        hits[0].el.classList.add('hl-start');
        hits[hits.length - 1].el.classList.add('hl-end');
        first = first || hits[0].el;
      });
      if (first) {
        var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        first.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
      }
      return !!first;
    }

    return { tokens: tokens, blocks: blocks, highlight: highlight, clear: clear };
  };
})();

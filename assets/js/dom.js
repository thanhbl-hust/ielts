/* Tạo phần tử, chữ có định dạng, biểu tượng. */
(function () {
  'use strict';
  var I = window.IELTS = window.IELTS || {};

  function h(tag, props) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'data') Object.keys(v).forEach(function (d) { el.dataset[d] = v[d]; });
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    append(el, Array.prototype.slice.call(arguments, 2));
    return el;
  }
  function append(el, kids) {
    kids.forEach(function (kid) {
      if (Array.isArray(kid)) append(el, kid);
      else if (kid != null && kid !== false) el.append(kid);
    });
  }

  /* Chữ có <b>, <i>… trong dữ liệu -> node, không dùng innerHTML. */
  function inline(src) {
    var parsed = I.text.parseInline(src), frag = document.createDocumentFragment();
    var cuts = [0, parsed.plain.length];
    parsed.marks.forEach(function (m) { cuts.push(m.start, m.end); });
    cuts = cuts.filter(function (c, i) { return cuts.indexOf(c) === i; }).sort(function (a, b) { return a - b; });
    for (var i = 0; i < cuts.length - 1; i++) {
      frag.append(wrapMarks(document.createTextNode(parsed.plain.slice(cuts[i], cuts[i + 1])), parsed.marks, cuts[i]));
    }
    return frag;
  }
  function wrapMarks(node, marks, pos) {
    marks.forEach(function (m) {
      if (m.start <= pos && m.end > pos) { var w = document.createElement(m.tag); w.append(node); node = w; }
    });
    return node;
  }

  function icon(name) {
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), use = document.createElementNS(ns, 'use');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#i-' + name);
    svg.append(use);
    return svg;
  }

  /* Nút tải PDF. Trang mở bằng file:// thì Chrome/Edge bỏ qua `download` và mở đè lên trang,
     nên lúc đó mở PDF ở tab mới. */
  function asDownload(link, pdf) {
    link.href = pdf;
    link.setAttribute('download', pdf.split('/').pop());
    if (location.protocol === 'file:') { link.target = '_blank'; link.rel = 'noopener'; }
    return link;
  }

  /* Thông báo ngắn, tự tắt sau 2,5 giây. */
  var toastTimer;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) { el = h('div', { id: 'toast', class: 'toast', role: 'status' }); document.body.append(el); }
    el.textContent = msg;
    void el.offsetWidth; // để hiệu ứng chạy cả ở lần đầu
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2500);
  }

  /* Ngay sau khi trang được cập nhật, trình duyệt có thể còn giữ vài file cũ lẫn với file mới,
     làm trang lỗi và trống trơn. Lỗi xảy ra khi trang chưa hiện xong (body chưa có class "ready")
     thì tải lại một lần bằng địa chỉ mới (thêm r=) để lấy đủ bản mới; vẫn lỗi thì báo cho người dùng. */
  function withoutRetry() {
    var url = new URL(location.href);
    url.searchParams.delete('r');
    return url.href;
  }
  window.addEventListener('error', function () {
    if (document.body.classList.contains('ready')) return;
    var url = new URL(location.href);
    if (!url.searchParams.has('r')) {
      url.searchParams.set('r', Date.now());
      location.replace(url.href);
      return;
    }
    document.body.classList.add('failed');
    document.querySelector('main').replaceChildren(h('div', { class: 'empty' },
      h('p', {}, 'Trang chưa tải được. Bạn thử tải lại trang nhé.'),
      h('a', { class: 'btn btn-primary', href: withoutRetry() }, 'Tải lại')));
  });
  /* Hiện xong thì bỏ r= khỏi địa chỉ, để lần lỗi sau vẫn được tự tải lại. */
  window.addEventListener('load', function () {
    if (document.body.classList.contains('ready') && /[?&]r=/.test(location.search)) history.replaceState(history.state, '', withoutRetry());
  });

  I.dom = { h: h, inline: inline, wrapMarks: wrapMarks, icon: icon, asDownload: asDownload, toast: toast };
})();

/* Nhớ trên máy này: cỡ chữ, công tắc tra từ, độ rộng cột bài đọc, Sổ từ và tiến độ luyện từ.
   Trình duyệt chặn localStorage thì trang vẫn chạy, chỉ không nhớ được sau khi đóng trang. */
(function () {
  'use strict';
  var KEY = 'ielts:v1:prefs', VOCAB = 'ielts:v1:vocab', memory = null;

  /* saved: { id thẻ: lúc lưu }, cards: { id thẻ: { b: hộp, due: ngày ôn, k: 1 = đã biết } }, mode: cards | quiz */
  function vocab() {
    var raw = memory, v = null;
    try { raw = localStorage.getItem(VOCAB); } catch (e) { /* dùng bản trong bộ nhớ */ }
    try { v = JSON.parse(raw); } catch (e) { /* hỏng thì bắt đầu lại */ }
    v = v && typeof v === 'object' ? v : {};
    return { saved: v.saved || {}, cards: v.cards || {}, mode: v.mode === 'quiz' ? 'quiz' : 'cards' };
  }

  (window.IELTS = window.IELTS || {}).store = {
    prefs: function () {
      var saved = {};
      try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* dùng mặc định */ }
      return { lookup: saved.lookup !== false, fontSize: +saved.fontSize || 17, split: +saved.split || 50 };
    },
    savePrefs: function (p) {
      try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* bỏ qua */ }
    },
    vocab: vocab,
    /* Đọc lại rồi mới ghi, để trang lời giải và trang luyện từ mở cùng lúc không ghi đè lên nhau. */
    updateVocab: function (change) {
      var v = vocab();
      change(v);
      memory = JSON.stringify(v);
      try { localStorage.setItem(VOCAB, memory); } catch (e) { /* bỏ qua */ }
      return v;
    }
  };
})();

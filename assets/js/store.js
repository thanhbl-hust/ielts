/* Nhớ cỡ chữ và công tắc tra từ trên máy này. Trình duyệt chặn localStorage thì trang vẫn chạy. */
(function () {
  'use strict';
  var KEY = 'ielts:v1:prefs';

  (window.IELTS = window.IELTS || {}).store = {
    prefs: function () {
      var saved = {};
      try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* dùng mặc định */ }
      return { lookup: saved.lookup !== false, fontSize: +saved.fontSize || 17 };
    },
    savePrefs: function (p) {
      try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* bỏ qua */ }
    }
  };
})();

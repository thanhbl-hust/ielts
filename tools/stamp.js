#!/usr/bin/env node
/* Dùng lúc deploy: gắn ?v=<phiên bản> vào mọi file JS/CSS mà các trang HTML nạp.
   GitHub Pages cho trình duyệt giữ file 10 phút; không có phiên bản thì ngay sau khi deploy,
   trình duyệt có thể dùng lẫn file cũ với file mới và trang bị trống.
   File trong repo giữ nguyên, nên mở thẳng index.html (file://) vẫn chạy.

     node tools/stamp.js <thư mục site> <phiên bản>        ví dụ: node tools/stamp.js _site 88ad932 */
'use strict';
const fs = require('fs'), path = require('path');

const [dir, version] = process.argv.slice(2);
if (!dir || !/^[\w.-]+$/.test(version || '')) {
  console.error('Cách dùng: node tools/stamp.js <thư mục site> <phiên bản>');
  process.exit(1);
}

let total = 0;
for (const name of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) {
  const file = path.join(dir, name);
  let n = 0;
  const html = fs.readFileSync(file, 'utf8').replace(
    /(<(?:script|link)\b[^>]*?\b(?:src|href)=")((?:assets|data)\/[^"?#]+\.(?:js|css))"/g,
    (m, before, url) => { n++; return `${before}${url}?v=${version}"`; });
  fs.writeFileSync(file, html);
  console.log(`${name}: gắn ?v=${version} cho ${n} file`);
  total += n;
}
if (!total) { console.error('Không tìm thấy file JS/CSS nào để gắn phiên bản'); process.exit(1); }

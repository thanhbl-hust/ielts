/* Danh sách đề. Thêm đề mới = thêm 1 dòng ở đây + data/tests/<id>.js + file PDF trong assets/pdf/
   date: ngày của đề, dạng "năm-tháng-ngày"
   pdf: tên file ở đây cũng là tên file khi tải về
   release_solution: true  = mở lời giải và bản dịch câu hỏi; trang chủ gắn nhãn xanh lá "Solution Released"
                     false = chỉ cho tra từ và dịch từng câu trong bài đọc; bấm "Xem lời giải" thì báo "Chưa release";
                             trang chủ gắn nhãn "Solution Not Released" */
window.IELTS_DATA = { tests: {}, index: [
  { id: "cam21-t1-p1", skill: "reading", book: "Cambridge 21", test: 1, part: 1, title: "The Davies Sisters", date: "2026-12-16", questions: 13, types: ["note-completion", "true-false-not-given"], pdf: "assets/pdf/IELTS_161226_Reading_task_1.pdf", release_solution: true },
  { id: "cam21-t1-p2", skill: "reading", book: "Cambridge 21", test: 1, part: 2, title: "Why we need silence", date: "2026-12-17", questions: 13, types: ["matching-information", "summary-completion", "matching-features"], pdf: "assets/pdf/IELTS_171226_Reading_task_2.pdf", release_solution: false },
  { id: "cam21-t2-p1", skill: "reading", book: "Cambridge 21", test: 2, part: 1, title: "Do animals dream?", date: "2026-12-23", questions: 13, types: ["table-completion", "true-false-not-given"], pdf: "assets/pdf/IELTS_231226_Reading_task_1.pdf", release_solution: false },
] };

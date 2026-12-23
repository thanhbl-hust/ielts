# Website lời giải IELTS Reading

Website tĩnh: tải đề PDF và xem lời giải. **Không có chức năng làm bài trên web** (nhập đáp án, chấm điểm, đồng hồ): chủ dự án đã quyết định bỏ, đừng thêm lại.

## Quy tắc

- **Không viết đáp án vào tin nhắn hay bản tóm tắt.** Chủ dự án dùng đề để tự luyện. Đáp án chỉ nằm trong file dữ liệu; trên trang chỉ hiện khi bấm "Xem lời giải".
- Giao diện và giải thích bằng tiếng Việt, dễ hiểu cho người mới học. Nội dung đề giữ nguyên tiếng Anh.
- HTML + CSS + JS thuần. Không framework, bước build, CDN, ES module hay `fetch()`: trang phải chạy được khi mở thẳng `index.html` (`file://`). Chỉ dùng đường dẫn tương đối.
- Không đưa `source/` lên git.

## Cấu trúc

| File | Vai trò |
|---|---|
| `index.html`, `assets/js/home.js` | Trang chủ, danh sách đề |
| `solution.html?id=<id>`, `assets/js/solution-page.js` | Trang lời giải. Câu hỏi chia tab theo nhóm, mỗi lần hiện 1 nhóm (các nhóm khác chỉ bị ẩn, nên lời giải / bản dịch đang mở vẫn giữ). Nhóm đang xem ghi vào địa chỉ trang: `solution.html?id=<id>#q8-13`. "Mở tất cả lời giải" chỉ áp dụng cho nhóm đang xem |
| `assets/js/text.js` | Tách từ, tra glossary, tìm câu trích, đọc số. Dùng chung với script kiểm tra |
| `assets/js/passage.js`, `tooltip.js` | Hiển thị bài đọc, tô vàng, tra từ (khung tra từ có nút "☆ Lưu từ" vào Sổ từ) |
| `vocab.html`, `assets/js/vocab-page.js` | Trang Luyện tập, 2 tab. **Từ mới** (`vocab.html?src=<id>` / `saved` / `all`): Sổ từ, thẻ ghi nhớ, trắc nghiệm nghĩa; từ lấy thẳng từ glossary của đề, không dùng đáp án. **Cấu trúc câu** (`&tab=struct`): mỗi cấu trúc 3 bước (điền vào câu trong bài, sắp xếp ô chữ, tự dịch Việt → Anh) rồi tự chấm; dữ liệu ở mục `structures` của đề |
| `assets/js/vocab.js` | Dựng thẻ luyện từ từ glossary (mỗi thẻ kèm câu trong bài), lịch ôn, chọn nghĩa nhiễu. Dùng chung với script kiểm tra |
| `assets/js/structures.js` | Đọc `structures` của đề, tìm câu trong bài chứa cấu trúc, chấm bài điền và bài sắp xếp. Dùng chung với script kiểm tra |
| `assets/js/store.js` | Lưu trong trình duyệt: cỡ chữ, công tắc tra từ, độ rộng cột bài đọc, Sổ từ và tiến độ luyện từ / cấu trúc (`ielts:v1:vocab`) |
| `assets/js/questions.js`, `explain.js` | Hiển thị câu hỏi, nút dịch, khung lời giải (tiêu đề "Câu N — Đáp án: …"; câu bằng chứng ghi kèm đoạn, tự tính từ vị trí câu trích trong bài; câu điền từ tự tô đáp án trong câu trích) |
| `data/index.js` | Danh sách đề, mỗi đề 1 dòng. `date` = ngày của đề, hiện ở trang chủ. `release_solution: false` = khóa lời giải và nút dịch câu hỏi; tra từ và dịch từng câu trong bài đọc luôn mở; trang chủ gắn nhãn "Solution Not Released"; `true` thì nhãn xanh lá "Solution Released" |
| `data/tests/<id>.js` | Dữ liệu một đề |
| `tools/check-data.js` | Kiểm tra dữ liệu (Node, không cần cài gì) |
| `tools/pdf.py` | Cắt trang, chụp ảnh trang, lấy lớp chữ OCR (Python + pymupdf) |
| `tools/stamp.js` | Lúc deploy, gắn `?v=<commit>` vào mọi file JS/CSS trong HTML để trình duyệt không dùng lẫn file cũ với file mới. Đừng tự viết `?v=` vào HTML. Thêm trang HTML mới thì trang phải thêm class `ready` vào body khi hiện xong (`dom.js` dựa vào đó để tự tải lại khi lỗi) |
| `assets/icons/` | Favicon: `favicon.svg` (bản gốc, chữ IELTS vẽ bằng khối), `favicon-32.png` và `apple-touch-icon.png` (180px, góc vuông) xuất từ SVG bằng Chrome. Trang HTML mới thì chép 3 dòng `<link rel="icon"…>` từ `index.html` |
| `tools/fixtures/all-types.js` | Đề mẫu tự viết, có đủ mọi dạng câu hỏi |
| `.github/workflows/deploy.yml` | Push lên `main` → kiểm tra dữ liệu → deploy GitHub Pages. Repo public: không commit gì riêng tư. Thêm trang HTML mới thì thêm tên file vào bước "Gom file của trang" |

## Dữ liệu một đề

Xem `data/tests/cam21-t1-p1.js` làm mẫu. `id` có dạng `cam<sách>-t<test>-p<passage>`.

```js
window.IELTS_DATA.tests["cam21-t1-p1"] = {
  id, skill: "reading", title, source: { book: "Cambridge 21", test: 1, part: 1 }, pdf, intro,
  passage: {
    title, subtitle, subtitleVi,
    paragraphs: [{ label: "A", sentences: [{ text, vi }] }],   // label chỉ khi đề có; { heading, vi } cho tiêu đề phụ trong bài
    footnotes: [{ mark: "*", text, vi }]
  },
  groups: [ ... ],
  glossary: { words: { ... }, phrases: [ ... ] },
  answers: { 1: { ... }, ... }               // luôn để cuối file
};
```

Trong chữ chỉ được dùng các thẻ `<b> <i> <sup> <sub>`.

Bài đọc tách theo từng câu, mỗi câu kèm bản dịch `vi` cho nút "dịch" cuối câu. Các câu được nối lại bằng một dấu cách. Dịch sát nghĩa, tự nhiên, dùng cùng cách dịch với glossary.

### groups

Chung: `type, from, to, instructions: [{ text, vi }]`.

Mỗi nhóm thành 1 tab, nhãn tự tạo từ `from`, `to` và `type`, ví dụ "Q1–7 · Điền từ". Thêm nhóm chỉ cần thêm 1 phần tử vào `groups`, không sửa code. Tên ngắn của từng dạng nằm ở `SHORT_TYPE_LABELS` trong `assets/js/text.js`; có dạng mới thì thêm tên vào đó.

| `type` | Khai báo thêm |
|---|---|
| `note-` / `sentence-` / `summary-` / `flow-chart-completion`, `short-answer` | `maxWords` (thêm `numberAllowed: true` nếu "AND/OR A NUMBER"), `content: { title, titleVi, sections: [{ heading, headingVi, items: [{ text, vi }] }] }` |
| `table-completion` | `maxWords`, `content: { table: { head, headVi, rows: [[{ text, vi }]] } }`. Ô có nhiều dòng gạch đầu dòng (“• …”) thì viết ô là mảng `[{ text, vi }, …]`. Có thể thêm `title, titleVi` cho tên bảng |
| Điền từ có danh sách cho sẵn | thêm `options: [["A", "từ"]]`, bỏ `maxWords`; đáp án là chữ cái |
| `true-false-not-given`, `yes-no-not-given` | `options: [["TRUE", "if…"]]`, `items: [{ q, text, vi }]` |
| `multiple-choice` | `items: [{ q, text, vi, options: [["A", "…"]] }]`; chọn 2 thì `q: [20, 21]` |
| `matching-information` / `-headings` / `-features` / `-sentence-endings` | `options`, `optionsTitle`, `items: [{ q, text, vi }]` |

- Chỗ trống viết `{3}` trong `text` và `(3) ______` trong `vi`.
- **Bản dịch không được lộ đáp án:** không điền, không gợi ý, không dùng từ làm người đọc đoán ra.
- Hình của đề (sơ đồ, bản đồ): `content.image: "assets/img/<tên>.png"`.

### glossary

```js
words: {
  amassed: { ipa: "əˈmæst", pos: "v", form: "quá khứ của amass", vi: "tích lũy được", note: "…" },
  work: { ipa: "wɜːk", pos: "n", senses: [
    { vi: "tác phẩm", at: ["examples of work by"] },       // at: đoạn chữ trong bài, chứa từ này
    { vi: "công việc", at: ["tedious and distressing work"] }
  ] }
},
phrases: [{ text: "came into her inheritance", pos: "idiom", vi: "nhận được tài sản thừa kế", note: "…" }]
```

- Nghĩa phải **đúng ngữ cảnh của bài**. Từ có nghĩa khác nhau ở các chỗ khác nhau thì dùng `senses` + `at`; mỗi chỗ phải khớp đúng 1 nghĩa.
- Phủ mọi từ, kể cả dạng chia, từ nối (yet, while, although…) và chữ trong chú thích. Chỉ trừ các từ rất cơ bản (danh sách `BASIC` trong `tools/check-data.js`).
- Khóa viết thường; tên riêng viết hoa. Từ có sở hữu cách khai báo dạng gốc (`sisters`, không phải `sisters’`). Năm và số tự xử lý.
- `pos`: các mã trong `POS_LABELS` của `assets/js/text.js`. Tên người dùng `name`, địa danh dùng `place`. IPA theo giọng Anh-Anh.

### answers

```js
8: {
  answer: "…", accept: ["cách viết khác"],
  evidence: ["Câu trích nguyên văn từ bài."],
  paraphrase: [["chữ trong câu hỏi", "chữ trong bài", "ghi chú tiếng Việt"]],
  explain: "…" /* hoặc mảng nhiều đoạn */,
  note: "lưu ý số từ, chính tả (câu điền từ)",
  leakVi: ["từ tiếng Việt trùng nghĩa với đáp án"]   // script dùng để bắt bản dịch lộ đáp án
}
```

- Không cần ghi đoạn nào: trang tự tìm câu trích trong bài và ghi "Đoạn C" (đề có chữ cái đầu đoạn) hoặc "Đoạn 3".
- TRUE / YES: vì sao cùng ý. FALSE / NO: chỉ rõ chữ nào mâu thuẫn. NOT GIVEN: đoạn liên quan nhất là gì, thông tin nào bài không hề nhắc tới, bẫy ở đâu.

### structures (không bắt buộc)

Cấu trúc câu cho tab Cấu trúc câu, đặt trước `glossary`. Mỗi đề khoảng 8–12 cấu trúc đáng học, dùng được cho Writing.

```js
structures: [
  { pattern: "A, let alone B", vi: "nghĩa tiếng Việt", note: "cách dùng, lỗi hay gặp",
    blank: "let alone",            // phần bị che ở bước 1; phải nằm trong đúng 1 câu của bài
    at: "…",                        // (tuỳ chọn) đoạn chữ để chọn câu khi `blank` có ở nhiều câu
    arrange: { vi: "…", en: "câu mới, ngắn, dùng cấu trúc" },     // bước 2: sắp xếp ô chữ
    translate: { vi: "…", en: "câu mẫu" } }                        // bước 3: tự dịch rồi so
]
```

- Chỉ lấy câu trong bài đọc, không lấy câu hỏi hay đáp án. Với đề chưa release, tránh chọn câu bằng chứng của câu điền từ.
- `pattern` chỉ dùng chữ tiếng Anh và ký hiệu (`+ S + V`, `V-ing`, `V3`): phông chữ của tiêu đề không có đủ dấu tiếng Việt.
- `arrange.en` và `translate.en` là 2 câu khác nhau, không lấy lại câu trong bài.

## Quy trình thêm đề

Ví dụ yêu cầu: "thêm Test 1 Passage 2 từ file X", hoặc chỉ đưa số trang trong file sách.

1. **Chuẩn bị công cụ** (một lần): `python -m venv .venv`, rồi `.venv/Scripts/python -m pip install pymupdf`.
2. **Tìm trang.** Cambridge 21 xem bảng dưới. Sách khác: dùng `tools/pdf.py text` để tìm "READING PASSAGE" và trang answer key.
3. **Tạo PDF để tải.** Nếu người dùng đưa file PDF riêng thì chép vào `assets/pdf/`. Tên file cũng là tên khi tải về, theo mẫu `IELTS_<ngày tháng năm>_Reading_task_<passage>.pdf`, ví dụ `IELTS_161226_Reading_task_1.pdf` (ngày khớp với `date`; bỏ đuôi ` (1)` do trình duyệt thêm). Nếu chỉ có số trang thì cắt từ sách:
   `.venv/Scripts/python tools/pdf.py cut source/Cambridge_IELTS_21.pdf 21-25 assets/pdf/IELTS_<ngày>_Reading_task_2.pdf` (thêm `--printed` nếu là số trang in). Không cắt kèm trang đáp án.
4. **Đọc ảnh trang, đừng tin lớp OCR.** `tools/pdf.py images <pdf> <trang> tmp` rồi xem từng ảnh. OCR hay sai: "lmow" → know, mất dấu é/ç, số câu dính vào chữ. Chép đúng từng chữ, dấu ’ và –, cách chia đoạn, chú thích, kể cả chỗ sách in sai.
5. **Lấy đáp án từ answer key chính thức**, không tự đoán. Nếu thấy lời giải không khớp với key thì báo cho người dùng (không nêu đáp án).
6. Viết `data/tests/<id>.js`, thêm 1 dòng vào `data/index.js` với `date` và `release_solution: false`. Chỉ đổi sang `true` khi chủ dự án yêu cầu.
7. Chạy `node tools/check-data.js` và sửa tới khi hết lỗi ✗; đọc kỹ các dòng `!`.
8. Đối chiếu lại bản chép với lớp chữ OCR (`tools/pdf.py text`): mỗi chỗ khác nhau phải là lỗi của OCR.
9. Mở trang thử: không lỗi console, mở đủ lời giải ở từng tab nhóm, tô vàng đúng câu, màn hình hẹp không tràn ngang.
10. Xóa `tmp/`. Tóm tắt cho người dùng, không kèm đáp án.

### Cambridge 21: số trang trong file PDF (= số trang in + 1)

| | Passage 1 | Passage 2 | Passage 3 | Answer key Reading |
|---|---|---|---|---|
| Test 1 | 17–20 | 21–25 | 26–29 | 119 |
| Test 2 | 39–42 | 43–46 | 47–51 | 121 |
| Test 3 | 61–64 | 65–68 | 69–72 | 123 |
| Test 4 | 82–85 | 86–89 | 90–94 | 125 |

Kiểm tra lại trang đầu và trang cuối bằng ảnh trước khi cắt.

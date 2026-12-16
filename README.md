# Luyện IELTS Reading

Website tĩnh để tải đề IELTS Reading về làm, rồi xem lời giải từng câu bằng tiếng Việt. Không cần cài đặt, chạy được khi không có mạng.

## Dùng thế nào

1. Ở trang chủ, bấm **Tải PDF** và làm bài trên giấy (hoặc trên file PDF).
2. Làm xong, bấm **Xem lời giải**. Đáp án được ẩn sẵn; bấm "Xem lời giải" ở câu nào thì chỉ mở câu đó.

Trang lời giải có:

- **Tra từ:** rê chuột (hoặc chạm) vào từ trong bài đọc để xem phiên âm và nghĩa đúng ngữ cảnh. Cụm từ được gạch chân chấm. Dùng bàn phím: Tab vào bài, mũi tên trái/phải để đổi từ, Esc để đóng.
- **Dịch** phần điền từ, từng dòng hoặc cả nhóm. Bản dịch giữ nguyên chỗ trống, không lộ đáp án.
- **Lời giải từng câu:** đáp án, câu bằng chứng (tô vàng trong bài), bảng đối chiếu cách diễn đạt, giải thích.

## Mở trên máy

Bấm đúp vào `index.html`. Khi mở kiểu này, trình duyệt không cho tải file nên nút "Tải PDF" sẽ mở PDF ở tab mới.

Muốn nút tải hoạt động như trên mạng thì chạy một server nhỏ rồi mở http://localhost:8080:

```
python -m http.server 8080 --bind 127.0.0.1
```

## Đưa lên GitHub Pages

1. Đẩy code lên nhánh `main`.
2. Vào **Settings → Pages**. Ở mục *Build and deployment*, chọn **Deploy from a branch**, nhánh **main**, thư mục **/ (root)**, rồi bấm **Save**.
3. Đợi khoảng một phút, trang sẽ có ở `https://<user>.github.io/<repo>/`.

**Đọc trước khi bật:** trang GitHub Pages ai có đường dẫn cũng xem được, kể cả khi repo là private. Tài khoản GitHub miễn phí còn phải chuyển repo sang public mới bật được Pages. Xem thêm mục Bản quyền bên dưới.

## Thêm đề mới

Mỗi đề gồm 3 thứ, không phải sửa code:

| Việc | Ở đâu |
|---|---|
| File PDF của đề | `assets/pdf/<id>.pdf` |
| Dữ liệu đề và lời giải | `data/tests/<id>.js` |
| Một dòng trong danh sách | `data/index.js` |

Cách nhanh nhất là mở Claude Code trong thư mục này và nói, ví dụ: *"thêm Test 1 Passage 2 từ file source/Cambridge_IELTS_21.pdf"*. Quy trình nằm trong `CLAUDE.md`.

Kiểm tra dữ liệu (cần Node.js):

```
node tools/check-data.js
```

## Bản quyền

Nội dung đề thi thuộc bản quyền của Cambridge University Press & Assessment, chỉ dùng để tự học cá nhân. Không chia sẻ hay phát tán lại. Thư mục `source/` (file sách gốc) đã nằm trong `.gitignore` nên không bị đưa lên GitHub.

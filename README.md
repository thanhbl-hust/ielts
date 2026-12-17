# Luyện IELTS Reading

Website tĩnh để tải đề IELTS Reading về làm, rồi xem lời giải từng câu bằng tiếng Việt. Không cần cài đặt, chạy được khi không có mạng.

## Dùng thế nào

1. Ở trang chủ, bấm **Tải PDF** và làm bài trên giấy (hoặc trên file PDF).
2. Làm xong, bấm **Xem lời giải**. Đáp án được ẩn sẵn; bấm "Xem lời giải" ở câu nào thì chỉ mở câu đó.

Trang lời giải có:

- **Tra từ:** rê chuột (hoặc chạm) vào từ trong bài đọc để xem phiên âm và nghĩa đúng ngữ cảnh. Cụm từ được gạch chân chấm. Dùng bàn phím: Tab vào bài, mũi tên trái/phải để đổi từ, Esc để đóng.
- **Dịch từng câu** trong bài đọc: bấm nút "dịch" ở cuối câu, bản dịch hiện ngay bên dưới.
- **Dịch** phần điền từ, từng dòng hoặc cả nhóm. Bản dịch giữ nguyên chỗ trống, không lộ đáp án.
- **Lời giải từng câu:** đáp án, câu bằng chứng (tô vàng trong bài), bảng đối chiếu cách diễn đạt, giải thích.

## Mở trên máy

Bấm đúp vào `index.html`. Khi mở kiểu này, trình duyệt không cho tải file nên nút "Tải PDF" sẽ mở PDF ở tab mới.

Muốn nút tải hoạt động như trên mạng thì chạy một server nhỏ rồi mở http://localhost:8080:

```
python -m http.server 8080 --bind 127.0.0.1
```

## GitHub Pages

Trang chạy ở https://thanhbl-hust.github.io/ielts/. Mỗi lần push lên `main`, GitHub Actions (`.github/workflows/deploy.yml`) kiểm tra dữ liệu đề rồi tự cập nhật trang. Dữ liệu có lỗi thì trang cũ được giữ nguyên.

Nếu dựng ở repo khác: vào **Settings → Pages**, mục *Source* chọn **GitHub Actions**. Tài khoản GitHub miễn phí cần để repo public.

## Mở / khóa lời giải

Trong `data/index.js`, mỗi đề có biến `release_solution`:

- `true`: xem được lời giải và bản dịch câu hỏi. Trang chủ gắn nhãn xanh lá "Solution Released".
- `false`: chỉ tra từ và dịch từng câu trong bài đọc. Bấm "Xem lời giải" thì hiện thông báo "Chưa release".

Biến này chỉ ẩn lời giải trên giao diện. Đáp án vẫn nằm trong file dữ liệu, người rành kỹ thuật mở file ra là thấy.

## Thêm đề mới

Mỗi đề gồm 3 thứ, không phải sửa code:

| Việc | Ở đâu |
|---|---|
| File PDF của đề | `assets/pdf/`, ví dụ `IELTS_161226_Reading_task_1.pdf` (đây cũng là tên file khi tải về) |
| Dữ liệu đề và lời giải | `data/tests/<id>.js` |
| Một dòng trong danh sách | `data/index.js` |

Cách nhanh nhất là mở Claude Code trong thư mục này và nói, ví dụ: *"thêm Test 1 Passage 2 từ file source/Cambridge_IELTS_21.pdf"*. Quy trình nằm trong `CLAUDE.md`.

Kiểm tra dữ liệu (cần Node.js):

```
node tools/check-data.js
```

## Bản quyền

Nội dung đề thi thuộc bản quyền của Cambridge University Press & Assessment, chỉ dùng để tự học cá nhân. Không chia sẻ hay phát tán lại. Thư mục `source/` (file sách gốc) đã nằm trong `.gitignore` nên không bị đưa lên GitHub.

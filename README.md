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
- **Lưu từ:** trong khung tra từ, bấm "☆ Lưu từ" để đưa từ vào Sổ từ.

Trang **Luyện tập** (nút "Luyện từ" ở mỗi đề, hoặc "Luyện từ vựng · Cấu trúc câu" ở đầu trang chủ), tab **Từ mới**:

- Học từ **Sổ từ của tôi**, từ **một bài** (mọi từ và cụm từ trong bài, đã bỏ tên riêng, số và từ chức năng), hoặc **tất cả các bài**.
- **Thẻ ghi nhớ:** xem từ và câu trong bài, lật thẻ để xem nghĩa, tự chấm "Nhớ rồi" / "Chưa nhớ". Phím tắt: Space lật thẻ, 1 / 2 để chấm.
- **Trắc nghiệm nghĩa:** chọn 1 trong 4 nghĩa tiếng Việt. Phím tắt: 1–4 để chọn, Enter để sang thẻ sau.
- Mỗi lượt tối đa 20 thẻ: thẻ cần ôn trước, rồi thẻ mới. Nhớ được thì thẻ quay lại sau 1, 3, 7, 14, 30 ngày; chưa nhớ thì gặp lại ngay trong lượt. Từ đã biết thì bấm "Đã biết" để không gặp lại.

Tab **Cấu trúc câu**: các cấu trúc chọn từ câu trong bài đọc (ví dụ "A, let alone B", "It is believed that + S + V"). Mỗi cấu trúc có 3 bước:

1. **Điền** phần còn thiếu vào câu trong bài (có bản dịch câu để gợi ý). Enter để kiểm tra.
2. **Sắp xếp** các ô chữ thành câu mới theo nghĩa tiếng Việt cho sẵn.
3. **Tự dịch** một câu tiếng Việt sang tiếng Anh, rồi so với câu mẫu.

Xong thì tự chấm "Chưa nắm" / "Nắm rồi" (phím 1 / 2). Mỗi lượt tối đa 5 cấu trúc, ôn lại theo lịch giống thẻ từ.

- Sổ từ và tiến độ lưu trong trình duyệt đang dùng: laptop và điện thoại không dùng chung; mở bằng file trên máy và mở trên web cũng là hai sổ riêng.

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

"""Cắt, chụp ảnh và lấy chữ từ PDF. Cần thư viện pymupdf:

    python -m venv .venv
    .venv/Scripts/python -m pip install pymupdf      (macOS/Linux: .venv/bin/python)

Số trang là SỐ TRANG CỦA FILE PDF, đếm từ 1. Thêm --printed nếu dùng số trang in
trong sách (Cambridge 21: trang PDF = số trang in + 1; sách khác đổi bằng --offset).

    python tools/pdf.py cut    source/Cambridge_IELTS_21.pdf 17-20 assets/pdf/cam21-t1-p1.pdf
    python tools/pdf.py cut    source/Cambridge_IELTS_21.pdf 16-19 assets/pdf/cam21-t1-p1.pdf --printed
    python tools/pdf.py images source/Cambridge_IELTS_21.pdf 17-20,119 tmp
    python tools/pdf.py text   source/Cambridge_IELTS_21.pdf 17-20
"""
import argparse
import pathlib
import sys

try:
    import pymupdf
except ImportError:
    sys.exit("Chưa có pymupdf. Cài: python -m pip install pymupdf")


def page_list(spec, offset, total):
    pages = []
    for part in spec.split(","):
        first, _, last = part.partition("-")
        pages += range(int(first) + offset, int(last or first) + offset + 1)
    bad = [p for p in pages if not 1 <= p <= total]
    if bad:
        sys.exit(f"Trang ngoài phạm vi (file có {total} trang): {bad}")
    return pages


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("action", choices=["cut", "images", "text"])
    ap.add_argument("pdf")
    ap.add_argument("pages", help="ví dụ 17-20 hoặc 17-20,119")
    ap.add_argument("out", nargs="?", help="file PDF (cut) hoặc thư mục ảnh (images)")
    ap.add_argument("--printed", action="store_true", help="số trang là số in trong sách")
    ap.add_argument("--offset", type=int, default=1, help="trang PDF trừ số trang in (mặc định 1)")
    ap.add_argument("--dpi", type=int, default=130)
    args = ap.parse_args()
    if args.action != "text" and not args.out:
        ap.error("thiếu nơi lưu kết quả")

    doc = pymupdf.open(args.pdf)
    pages = page_list(args.pages, args.offset if args.printed else 0, len(doc))

    if args.action == "cut":
        new = pymupdf.open()
        for p in pages:
            new.insert_pdf(doc, from_page=p - 1, to_page=p - 1)
        pathlib.Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        new.save(args.out, garbage=4, deflate=True)
        print(f"{args.out}: {len(new)} trang, {pathlib.Path(args.out).stat().st_size // 1024} KB")
    elif args.action == "images":
        out = pathlib.Path(args.out)
        out.mkdir(parents=True, exist_ok=True)
        for p in pages:
            name = out / f"page-{p:03d}.png"
            doc[p - 1].get_pixmap(dpi=args.dpi).save(name)
            print(name)
    else:
        for p in pages:
            print(f"===== trang PDF {p} =====")
            print(doc[p - 1].get_text())


if __name__ == "__main__":
    main()

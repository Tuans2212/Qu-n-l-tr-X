# -*- coding: utf-8 -*-
"""
Kiểm duyệt toàn diện PDF báo cáo v5 bằng PyMuPDF (pymupdf/fitz).
- Quét tràn lề phải từng span chữ trên mọi trang dọc
- Phát hiện trang trắng / gần trắng
- Quét chuỗi cấm & dấu vết AI
- Xác nhận đủ 15/15 UC ở Mục 3.5
- Xác nhận thứ tự danh mục đầu báo cáo
- Xuất ảnh PNG (140 dpi) của các trang trọng tâm để kiểm tra trực quan
"""
import os
import re
import shutil
import pymupdf

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PDF_PATH = os.path.abspath(os.path.join(BASE, "..", "1_BaoCao", "BaoCao_PTTKHDT_QuanLyPhongTroX.pdf"))
OUT_TXT = os.path.join(BASE, "scripts/extracted_pdf_v5.txt")
PREVIEW_DIR = os.path.join(BASE, "report_assets/pdf_preview_v5")

doc = pymupdf.open(PDF_PATH)
print(f"=== AUDIT REPORT V5: {len(doc)} PDF pages | {os.path.getsize(PDF_PATH):,} bytes ===")

pages_txt = []
overflows = []
blanks = []

for idx, page in enumerate(doc):
    pnum = idx + 1
    rect = page.rect
    txt = page.get_text("text")
    pages_txt.append(txt)

    # 1. Blank page detection
    if len(txt.strip()) < 20 and len(page.get_images()) == 0:
        blanks.append((pnum, len(txt.strip())))

    # 2. Right margin overflow detection on portrait pages (A4 width = 595.28pt, right margin 2cm => 538.58pt)
    if rect.width < 600:
        d = page.get_text("dict")
        for block in d.get("blocks", []):
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                for span in line.get("spans", []):
                    stext = span.get("text", "").strip()
                    if not stext:
                        continue
                    x1 = span["bbox"][2]
                    if x1 > 546:
                        overflows.append((pnum, round(x1, 1), stext[:60]))

full_txt = "\f".join(pages_txt)
with open(OUT_TXT, "w", encoding="utf-8") as f:
    f.write(full_txt)

print(f"[1] Blank/empty pages: {len(blanks)} {blanks}")
print(f"[2] Portrait right-margin overflows (x1 > 546pt): {len(overflows)}")
for pnum, x1, snip in overflows[:35]:
    print(f"    p{pnum:3d} x1={x1:5.1f}pt | {snip}")

# 3. Forbidden strings & AI traces
forbidden = [
    "??",
    "SLA",
    "đúng 6",
    "Cả sáu",
    "10 cặp",
    "Mười chức năng",
    "TRUNG_BINH",
    "CHO_DUYET_CHI_PHI",
    "(tech1)",
    "’ACTIVE’",
    "’EXTEND_REQUESTED’",
    "’technician’",
    "’DANG_CHUAN_BI’",
    "’DA_XAC_NHAN’",
    "đều được kiểm thử tự động",
    "Vanilla JS",
    "localhost:8080",
    "HTTP 403",
    "số tay",
    "cửa số",
    "Phân bố",
    "\\$\\$",
]
# Allow code-level enum strings inside listings or RBTV predicates only where appropriate;
# report raw count and exact pages for any hit!
print("[3] Forbidden / AI-trace string check:")
for term in forbidden:
    hits = [i + 1 for i, t in enumerate(pages_txt) if term in t]
    if hits:
        print(f"    HIT '{term}' on PDF pages: {hits[:15]} (total pages={len(hits)})")

# 4. Curly quotes balance
lq, rq = full_txt.count("“"), full_txt.count("”")
lsq, rsq = full_txt.count("‘"), full_txt.count("’")
print(f"[4] Double quotes: left={lq}, right={rq}, balanced={lq == rq}")
print(f"    Single quotes: left={lsq}, right={rsq}, balanced={lsq == rsq}")

# 5. Front matter order check (using first occurrence page)
def find_page_exact(needle, start_p=1, end_p=None):
    end = end_p if end_p else len(pages_txt)
    for i in range(start_p - 1, end):
        if needle in pages_txt[i]:
            return i + 1
    return -1

fm_items = [
    ("LỜI CẢM ƠN", find_page_exact("LỜI CẢM ƠN", 2, 15)),
    ("MỤC LỤC", find_page_exact("MỤC LỤC", 2, 15)),
    ("DANH MỤC CÁC KÝ HIỆU", find_page_exact("DANH MỤC CÁC KÝ HIỆU", 2, 20)),
    ("DANH MỤC CÁC HÌNH VẼ", find_page_exact("DANH MỤC CÁC HÌNH VẼ", 2, 20)),
    ("DANH MỤC CÁC BẢNG BIỂU", find_page_exact("DANH MỤC CÁC BẢNG BIỂU", 2, 20)),
    ("MỞ ĐẦU", find_page_exact("MỞ ĐẦU", 5, 25)),
]
print("[5] Front matter order:", fm_items)

# 6. Check 15/15 UCs in Section 3.5 (search after chapter 3.5 heading in body)
ch35_start = find_page_exact("3.5. THIẾT KẾ CHỨC NĂNG HỆ THỐNG", 20)
if ch35_start < 0:
    ch35_start = find_page_exact("THIẾT KẾ CHỨC NĂNG HỆ THỐNG", 20)
found_35 = []
for n in range(1, 16):
    p = find_page_exact(f"3.5.{n}.", ch35_start)
    found_35.append((f"3.5.{n}", p))
print(f"[6] Section 3.5 entries ({sum(1 for _, p in found_35 if p > 0)}/15):")
print("   ", found_35)

# 7. Export key preview PNGs for visual inspection
if os.path.exists(PREVIEW_DIR):
    shutil.rmtree(PREVIEW_DIR)
os.makedirs(PREVIEW_DIR, exist_ok=True)

key_pages = set([1, 2])
for label, needle, start in [
    ("Intro", "CHƯƠNG 1.", 10),
    ("BM03", "Biểu mẫu BM-03", 10),
    ("Hinh2.1", "Hình 2.1:", 12),
    ("Hinh2.5", "Hình 2.5:", 15),
    ("Hinh2.6", "Hình 2.6:", 15),
    ("Hinh2.7", "Hình 2.7:", 15),
    ("Hinh2.11", "Hình 2.11:", 20),
    ("Hinh2.12", "Hình 2.12:", 20),
    ("Hinh2.13", "Hình 2.13:", 20),
    ("Hinh2.14", "Hình 2.14:", 25),
    ("Hinh2.15", "Hình 2.15:", 35),
    ("Hinh3.1", "Hình 3.1:", 40),
    ("Hinh3.2", "Hình 3.2:", 40),
    ("RB1", "Bảng 3.1:", 40),
    ("RB6", "Bảng 3.6:", 40),
    ("UI02", "3.3.2.", 45),
    ("UI03", "3.3.3.", 45),
    ("UI05", "3.3.5.", 45),
    ("UI09", "3.3.9.", 45),
    ("UI10", "3.3.10.", 45),
    ("UI11", "3.3.11.", 45),
    ("UI13", "3.3.13.", 45),
    ("UI13c", "MHLuongNhanVien", 45),
    ("UI15", "3.3.15.", 45),
    ("Hinh3.18", "Hình 3.18:", 55),
    ("UC02Seq", "Hình 3.22:", 60),
    ("UC05Seq", "Hình 3.28:", 60),
    ("UC06Seq", "Hình 3.30:", 60),
    ("UC10Seq", "Hình 3.38:", 60),
    ("UC11Seq", "Hình 3.40:", 60),
    ("UC13Seq", "Hình 3.44:", 60),
    ("UC14Seq", "Hình 3.46:", 60),
    ("Hinh4.1", "Hình 4.1:", 90),
    ("Hinh4.3", "Hình 4.3:", 90),
    ("Hinh4.5", "Hình 4.5:", 90),
    ("Seed", "Bảng 4.3:", 90),
    ("Refs", "TÀI LIỆU THAM KHẢO", 90),
]:
    p = find_page_exact(needle, start)
    if p > 0:
        key_pages.add(p)
        print(f"    KEY {label:10s} -> PDF page {p}")

for p in sorted(key_pages):
    pix = doc[p - 1].get_pixmap(dpi=130)
    pix.save(os.path.join(PREVIEW_DIR, f"page-{p:03d}.png"))

# Also save last page
last_p = len(doc)
if last_p not in key_pages:
    doc[last_p - 1].get_pixmap(dpi=130).save(os.path.join(PREVIEW_DIR, f"page-{last_p:03d}.png"))

print(f"Saved {len(os.listdir(PREVIEW_DIR))} preview PNGs to {PREVIEW_DIR}")

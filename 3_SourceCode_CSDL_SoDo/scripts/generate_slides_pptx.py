# -*- coding: utf-8 -*-
"""
Tao file PowerPoint (.pptx) 16:9 Clean Modern Academic (15 slides)
dong bo 100% voi 6 phong cach tham khao do nguoi dung cung cap va he thong moi:
- 2 Website doc lap: Web 1 Khach hang (:8080, bat buoc CCCD) & Web 2 Noi bo (:8081)
- 4 tang x 6-7 phong = 26 phong (anh thuc te tu phongtro123.com)
- 13 bang PostgreSQL 16 (+cashflow_entries, +users.permissions, +rooms.image_source_url) + MongoDB 7 + MinIO S3
- VietQR / Ngan hang actor, Quan ly (chuyen HD, Thu-Chi, dieu phoi KTV), Chu tro Admin (ky HD, han HD, lai rong, cap quyen)
Output: ../5_SlideBaoVe/Slide_BaoVe_QuanLyPhongTroX.pptx
"""
import io
import os
from PIL import Image, ImageChops
from lxml import etree
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS = os.path.join(BASE, "report_assets")
DIAGS = os.path.join(BASE, "SoDo_PhanMem", "diagrams")
SHOTS = os.path.join(ASSETS, "screenshots")
LOGO = os.path.join(ASSETS, "hcmue_logo.png")
OUT_PPTX = os.path.abspath(os.path.join(BASE, "..", "5_SlideBaoVe", "Slide_BaoVe_QuanLyPhongTroX.pptx"))

FONT = "Be Vietnam Pro"
SW, SH = Inches(13.333), Inches(7.5)
SW_F, SH_F = 13.333, 7.5

# Palette matching the 6 user-uploaded reference slides
C_NAVY = RGBColor(0x0B, 0x43, 0x6E)         # Deep primary navy (#0B436E)
C_NAVY_DARK = RGBColor(0x08, 0x2F, 0x4E)    # Cover dark navy
C_EMERALD = RGBColor(0x0F, 0x7C, 0x60)      # Emerald green (#0F7C60)
C_EMERALD_BG = RGBColor(0xF2, 0xFB, 0xF7)   # Soft mint card fill
C_EMERALD_BORDER = RGBColor(0x86, 0xC9, 0xB4)
C_CRIMSON = RGBColor(0xC8, 0x1E, 0x1E)      # Red accent (#C81E1E)
C_RED_BG = RGBColor(0xFE, 0xF2, 0xF2)       # Soft red card fill
C_RED_BORDER = RGBColor(0xE0, 0x7A, 0x7A)
C_ORANGE = RGBColor(0xC2, 0x54, 0x0A)       # Burnt orange (#C2540A)
C_ORANGE_BG = RGBColor(0xFF, 0xF7, 0xED)
C_ORANGE_BORDER = RGBColor(0xEC, 0xA8, 0x6E)
C_LIGHT_BLUE_BG = RGBColor(0xE9, 0xF1, 0xF8)
C_CARD_BORDER = RGBColor(0xC7, 0xD3, 0xE0)
C_TEXT = RGBColor(0x0F, 0x17, 0x2A)
C_MUTED = RGBColor(0x47, 0x55, 0x69)
C_WHITE = RGBColor(0xFF, 0xFF, 0xFF)
C_SOFT = RGBColor(0xF8, 0xFA, 0xFC)
C_RULE = RGBColor(0xE2, 0xE8, 0xF0)


def set_font(run, size_pt, bold=False, italic=False, color=C_TEXT, name=FONT):
    run.font.name = name
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = color
    rPr = run._r.get_or_add_rPr()
    for tag in ("a:latin", "a:ea", "a:cs"):
        el = rPr.find(qn(tag))
        if el is None:
            el = etree.SubElement(rPr, qn(tag))
        el.set("typeface", name)


def add_rect(slide, x, y, w, h, fill=None, line_color=None, line_pt=1.0,
             rounded=False, radius=0.06):
    st = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(st, Inches(x), Inches(y), Inches(w), Inches(h))
    if rounded and hasattr(shp, "adjustments") and len(shp.adjustments) > 0:
        shp.adjustments[0] = radius
    if fill is None:
        shp.fill.background()
    else:
        shp.fill.solid()
        shp.fill.fore_color.rgb = fill
    if line_color is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line_color
        shp.line.width = Pt(line_pt)
    shp.shadow.inherit = False
    return shp


def add_text(slide, x, y, w, h, text, size_pt=15, bold=False, italic=False,
             color=C_TEXT, align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP,
             line_spacing=1.18, margin=(0.04, 0.02, 0.04, 0.02)):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Inches(margin[0])
    tf.margin_top = Inches(margin[1])
    tf.margin_right = Inches(margin[2])
    tf.margin_bottom = Inches(margin[3])
    for i, line in enumerate(text.split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        r = p.add_run()
        r.text = line
        set_font(r, size_pt, bold=bold, italic=italic, color=color)
    return tb


def add_pill(slide, x, y, w, h, text, fill, text_color=C_WHITE, size_pt=12, bold=True, radius=0.32):
    p = add_rect(slide, x, y, w, h, fill=fill, rounded=True, radius=radius)
    tf = p.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.06)
    tf.margin_top = tf.margin_bottom = Inches(0.01)
    para = tf.paragraphs[0]
    para.alignment = PP_ALIGN.CENTER
    r = para.add_run()
    r.text = text
    set_font(r, size_pt, bold=bold, color=text_color)
    return p


def add_image_fit(slide, path, x, y, w, h, border_color=None, border_pt=0.8, trim_white=False):
    if not os.path.exists(path):
        add_rect(slide, x, y, w, h, fill=C_SOFT, line_color=C_CRIMSON, line_pt=1.0)
        add_text(slide, x, y, w, h, f"Thiếu ảnh: {os.path.basename(path)}", 11, True, color=C_CRIMSON,
                 align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
        return
    im = Image.open(path).convert("RGB")
    if trim_white:
        bg = Image.new("RGB", im.size, (255, 255, 255))
        diff = ImageChops.difference(im, bg)
        bbox = diff.getbbox()
        if bbox:
            pad = 12
            im = im.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad),
                          min(im.width, bbox[2] + pad), min(im.height, bbox[3] + pad)))
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    buf.seek(0)
    iw, ih = im.size
    ratio = iw / ih
    if w / h > ratio:
        fh = h
        fw = fh * ratio
    else:
        fw = w
        fh = fw / ratio
    fx = x + (w - fw) / 2
    fy = y + (h - fh) / 2
    if border_color:
        add_rect(slide, fx - 0.03, fy - 0.03, fw + 0.06, fh + 0.06, fill=C_WHITE,
                 line_color=border_color, line_pt=border_pt)
    slide.shapes.add_picture(buf, Inches(fx), Inches(fy), width=Inches(fw), height=Inches(fh))


def add_header(slide, kicker, title, slide_num, total_slides):
    add_rect(slide, 0, 0, SW_F, SH_F, fill=C_WHITE)
    add_rect(slide, 0, 0, SW_F, 0.06, fill=C_NAVY)
    add_text(slide, 0.55, 0.24, 9.0, 0.30, kicker.upper(), 11.5, True, color=C_CRIMSON)
    add_text(slide, 0.55, 0.50, 12.1, 0.52, title, 23.5, True, color=C_NAVY)
    add_rect(slide, 0.55, 1.04, 12.23, 0.015, fill=C_RULE)
    # Minimal footer
    add_text(slide, 0.55, 7.12, 9.5, 0.28,
             "Đồ án PTTKHDT · Hệ thống Quản lý Phòng trọ X (2 Website · 26 phòng · 13 bảng PostgreSQL)",
             9.5, color=C_MUTED)
    add_text(slide, 11.8, 7.12, 0.98, 0.28, f"{slide_num} / {total_slides}",
             10.0, True, color=C_NAVY, align=PP_ALIGN.RIGHT)


def add_browser_frame(slide, img_path, x, y, w, h, url_label, caption):
    add_rect(slide, x, y, w, h, fill=C_WHITE, line_color=C_CARD_BORDER, line_pt=1.0, rounded=True, radius=0.03)
    bar_h = 0.30
    add_rect(slide, x, y, w, bar_h, fill=RGBColor(0xF1, 0xF5, 0xF9), line_color=C_CARD_BORDER, line_pt=0.6)
    for i, c in enumerate([RGBColor(0xEF, 0x44, 0x44), RGBColor(0xF5, 0x9E, 0x0B), RGBColor(0x10, 0xB9, 0x81)]):
        dot = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x + 0.12 + i * 0.17), Inches(y + 0.10), Inches(0.10), Inches(0.10))
        dot.fill.solid()
        dot.fill.fore_color.rgb = c
        dot.line.fill.background()
    add_text(slide, x + 0.68, y + 0.05, w - 0.80, 0.21, url_label, 9.0, color=C_MUTED, valign=MSO_ANCHOR.MIDDLE)
    add_image_fit(slide, img_path, x + 0.05, y + bar_h + 0.05, w - 0.10, h - bar_h - 0.40)
    add_text(slide, x + 0.08, y + h - 0.33, w - 0.16, 0.28, caption, 10.2, True, color=C_NAVY,
             align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)


def build_deck():
    prs = Presentation()
    prs.slide_width = SW
    prs.slide_height = SH
    blank = prs.slide_layouts[6]
    TOTAL = 15

    # =========================================================================
    # SLIDE 1 — COVER (BÌA BẢO VỆ)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_rect(s, 0, 0, SW_F, SH_F, fill=C_NAVY_DARK)
    add_rect(s, 0, 0, 0.22, SH_F, fill=C_EMERALD)
    add_rect(s, 0.22, 0, SW_F - 0.22, 0.08, fill=C_CRIMSON)

    if os.path.exists(LOGO):
        add_rect(s, 0.72, 0.52, 0.98, 0.98, fill=C_WHITE, rounded=True, radius=0.14)
        add_image_fit(s, LOGO, 0.80, 0.60, 0.82, 0.82)
    add_text(s, 1.88, 0.60, 6.2, 0.34, "TRƯỜNG ĐẠI HỌC SƯ PHẠM TP.HCM · KHOA CNTT", 12.5, True,
             color=RGBColor(0xA8, 0xDF, 0xF9))
    add_text(s, 1.88, 0.95, 6.2, 0.30, "Tiểu luận học phần Phân tích Thiết kế Hướng đối tượng", 11.5,
             color=RGBColor(0xCB, 0xD5, 0xE1))

    add_text(s, 0.72, 1.86, 6.45, 1.75, "Hệ thống Quản lý\nPhòng trọ X", 41, True, color=C_WHITE, line_spacing=1.10)
    add_text(s, 0.72, 3.60, 6.2, 0.86,
             "Kiến trúc 2 Website độc lập (Khách hàng có CCCD & Nội bộ Quản trị),\n"
             "mở rộng 26 phòng thực tế, Sổ Thu–Chi & phân quyền Chủ trọ Admin",
             14.0, color=RGBColor(0xE2, 0xE8, 0xF0), line_spacing=1.28)

    # Metrics badges on cover
    chips = [
        ("2 Website", "Cổng :8080 & :8081"),
        ("26 phòng", "4 tầng · phongtro123"),
        ("13 bảng PG", "MongoDB · MinIO S3"),
    ]
    for i, (big, sub) in enumerate(chips):
        cx = 0.72 + i * 2.02
        add_rect(s, cx, 4.70, 1.86, 0.92, fill=RGBColor(0x13, 0x4E, 0x7A),
                 line_color=RGBColor(0x38, 0x8B, 0xBD), line_pt=1.0, rounded=True, radius=0.14)
        add_text(s, cx, 4.82, 1.86, 0.42, big, 17, True, color=RGBColor(0x78, 0xD0, 0xF5), align=PP_ALIGN.CENTER)
        add_text(s, cx, 5.22, 1.86, 0.28, sub, 9.8, color=C_WHITE, align=PP_ALIGN.CENTER)

    add_text(s, 0.72, 6.08, 6.6, 0.92,
             "GVHD: ThS. Nguyễn Văn Thịnh\n"
             "SVTH: 1. Nguyễn Văn Tuấn (50.01.104.175)   2. Võ Tấn Thiện (50.01.104.153)\n"
             "TP. Hồ Chí Minh — 2026",
             11.8, color=RGBColor(0xCB, 0xD5, 0xE1), line_spacing=1.35)

    # Right preview browser screenshot
    add_browser_frame(s, os.path.join(SHOTS, "Web2_Landlord_Dashboard.png"),
                      7.26, 1.48, 5.62, 4.35,
                      "http://localhost:8081 · Trang quản trị Chủ trọ (Admin)",
                      "Thống kê tiền bạc & Lãi ròng thực tế (6 tháng)")

    # =========================================================================
    # SLIDE 2 — BÀI TOÁN (EXACT Reference Image 4 3-Column Style!)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "BÀI TOÁN", "Nhà trọ X vận hành và quản lý 26 phòng thế nào?", 2, TOTAL)

    cols = [
        {
            "x": 0.55, "hdr_fill": C_NAVY, "border": C_CARD_BORDER, "bg": C_WHITE, "bw": 1.2,
            "title": "Hiện trạng rời rạc",
            "img": os.path.join(DIAGS, "Slide_BaiToan_Col1.png"),
            "items": [
                ("×", C_RED_BG, C_CRIMSON, "BẤT CẬP",
                 "Khách đặt xem qua điện thoại dễ giữ trùng phòng; thiếu kiểm soát CCCD ngay từ đầu."),
                ("×", C_RED_BG, C_CRIMSON, "RỦI RO TÀI CHÍNH",
                 "Ghi sổ điện nước thủ công, thiếu ảnh công tơ, khó theo dõi Thu–Chi & hạn hợp đồng đã ký."),
            ],
        },
        {
            "x": 4.70, "hdr_fill": C_NAVY, "border": C_CARD_BORDER, "bg": C_WHITE, "bw": 1.2,
            "title": "Giải pháp số hóa",
            "img": os.path.join(DIAGS, "Slide_BaiToan_Col2.png"),
            "items": [
                ("✓", C_EMERALD_BG, C_EMERALD, "TÁCH 2 WEBSITE & PHÂN QUYỀN",
                 "Web 1 bắt buộc tài khoản + CCCD; Web 2 phân rõ Chủ trọ Admin, Quản lý & Kỹ thuật viên."),
                ("✓", C_EMERALD_BG, C_EMERALD, "VẬN HÀNH KHÉP KÍN",
                 "Chốt phòng → Chủ trọ ký HĐ, đối soát VietQR, Sổ Thu–Chi, điều phối KTV & lãi ròng."),
            ],
        },
        {
            "x": 8.85, "hdr_fill": C_EMERALD, "border": C_EMERALD, "bg": C_EMERALD_BG, "bw": 2.4,
            "title": "Phạm vi đồ án (nhóm chọn)",
            "img": os.path.join(DIAGS, "Slide_BaiToan_Col3.png"),
            "items": [
                ("✓", C_WHITE, C_EMERALD, "TRỌNG TÂM ĐỒ ÁN",
                 "Làm sâu 01 nhà trọ 4 tầng (26 phòng, ảnh phongtro123.com), 13 bảng PG & chuẩn UML PTTKHDT."),
                ("△", C_ORANGE_BG, C_ORANGE, "ĐỊNH HƯỚNG MỞ RỘNG",
                 "Webhook ngân hàng tự động gạch nợ, OCR đồng hồ điện nước & quản lý chuỗi đa chi nhánh."),
            ],
        },
    ]

    col_w = 3.93
    for c in cols:
        x = c["x"]
        add_rect(s, x, 1.32, col_w, 5.56, fill=c["bg"], line_color=c["border"], line_pt=c["bw"], rounded=False)
        add_rect(s, x, 1.32, col_w, 0.72, fill=c["hdr_fill"])
        add_text(s, x, 1.32, col_w, 0.72, c["title"], 17.5, True, color=C_WHITE,
                 align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
        add_image_fit(s, c["img"], x + 0.16, 2.22, col_w - 0.32, 1.66)

        for idx, (sym, icon_bg, acc_col, label, desc) in enumerate(c["items"]):
            iy = 4.10 + idx * 1.34
            add_rect(s, x + 0.20, iy, 0.56, 0.56, fill=icon_bg, line_color=acc_col, line_pt=0.8,
                     rounded=True, radius=0.22)
            add_text(s, x + 0.20, iy, 0.56, 0.56, sym, 18, True, color=acc_col,
                     align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
            add_text(s, x + 0.88, iy - 0.04, col_w - 1.08, 0.28, label, 11.2, True, color=acc_col)
            add_text(s, x + 0.88, iy + 0.24, col_w - 1.08, 0.96, desc, 11.5, color=C_TEXT, line_spacing=1.22)

    # =========================================================================
    # SLIDE 3 — KIẾN TRÚC TRIỂN KHAI (EXACT Reference Image 1 Style — Req 1!)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "LỜI GIẢI", "Kiến trúc triển khai", 3, TOTAL)
    add_image_fit(s, os.path.join(DIAGS, "Slide_KienTrucTrienKhai.png"), 0.45, 1.18, 12.43, 5.14)

    # Compact bottom pills summarizing ports & storage
    pills = [
        ("Web 1 · :8080 (Khách hàng · CCCD)", C_CRIMSON),
        ("Web 2 · :8081 (Chủ trọ / Quản lý / KTV)", C_NAVY),
        ("PG 16 (13 bảng) + Mongo 7 + MinIO S3", C_EMERALD),
        ("VietQR · 26 ảnh phongtro123.com", RGBColor(0xB4, 0x53, 0x09)),
    ]
    pw = 2.94
    for i, (txt, col) in enumerate(pills):
        add_pill(s, 0.55 + i * 3.09, 6.46, pw, 0.44, txt, col, C_WHITE, 10.6, True, 0.28)

    # =========================================================================
    # SLIDE 4 — 7 YÊU CẦU CĂN BẢN / BẮT BUỘC (Y1 – Y7) (EXACT Image 2 Style!)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "YÊU CẦU HỆ THỐNG", "7 Yêu cầu Căn bản / Bắt buộc (Y1 – Y7)", 4, TOTAL)

    y_must = [
        ("Y1", "Tách 2 Website độc lập (Web 1 :8080 Khách hàng & Web 2 :8081 Nội bộ), chặn đăng nhập chéo cổng", "Chức năng", False),
        ("Y2", "Đăng ký tài khoản khách hàng bắt buộc CCCD (9–12 số), duy nhất 1 SĐT / 1 tài khoản", "Chức năng", False),
        ("Y3", "Quản lý 26 phòng (4 tầng × 6–7 phòng), bảng giá dịch vụ, phân quyền chi tiết từng nhân viên", "Chức năng", False),
        ("Y4", "Quy trình thuê 4 bước: Quản lý tiếp khách chốt → chuyển Chủ trọ Admin ký & đóng dấu HĐ", "Chức năng", False),
        ("Y5", "Chốt điện nước kèm ảnh công tơ, lập hóa đơn tự động & chống trùng kỳ theo từng phòng", "Chức năng", False),
        ("Y6", "Thanh toán Online (VietQR + biên lai) / Tiền mặt, đối soát gạch nợ & ghi nhận Sổ Thu–Chi", "Chức năng", False),
        ("Y7", "Mã hóa mật khẩu bcrypt, CCCD AES-256-GCM, JWT 8h & kiểm soát quyền RBAC + JSONB ở backend", "Phi chức năng", True),
    ]
    row_h = 0.68
    gap = 0.13
    start_y = 1.24
    for i, (code, desc, tag, is_nfr) in enumerate(y_must):
        ry = start_y + i * (row_h + gap)
        bg = C_RED_BG if is_nfr else C_WHITE
        bdr = C_RED_BORDER if is_nfr else C_CARD_BORDER
        add_rect(s, 0.55, ry, 12.23, row_h, fill=bg, line_color=bdr, line_pt=1.3 if is_nfr else 1.0,
                 rounded=True, radius=0.18)
        add_pill(s, 0.72, ry + 0.12, 0.86, 0.44, code, C_CRIMSON if is_nfr else C_NAVY, C_WHITE, 13.5, True, 0.28)
        add_text(s, 1.76, ry + 0.04, 8.70, row_h - 0.08, desc, 13.4, True, color=C_TEXT, valign=MSO_ANCHOR.MIDDLE)
        if is_nfr:
            add_pill(s, 10.68, ry + 0.13, 1.90, 0.42, tag, C_CRIMSON, C_WHITE, 11.4, True, 0.30)
        else:
            add_pill(s, 10.68, ry + 0.13, 1.90, 0.42, tag, C_LIGHT_BLUE_BG, C_NAVY, 11.4, True, 0.30)

    # =========================================================================
    # SLIDE 5 — 5 YÊU CẦU CẦN THIẾT & MONG MUỐN (Y8 – Y12) (EXACT Image 3 Style!)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "YÊU CẦU HỆ THỐNG", "5 Yêu cầu Cần thiết & Mong muốn (Y8 – Y12)", 5, TOTAL)

    y_more = [
        ("Y8", "Quản lý hồ sơ hợp đồng đã ký kèm đếm ngược số ngày còn lại trước khi hết hạn (Chủ trọ Admin)", "Cần thiết · CN", False),
        ("Y9", "Quản lý tạo phiếu & sắp xếp Kỹ thuật viên thay Chủ trọ; báo giá vật tư trình Chủ trọ duyệt", "Cần thiết · CN", False),
        ("Y10", "Sổ Thu–Chi bất biến (cashflow_entries): Quản lý ghi nhận khoản thu/chi phát sinh, cấm xóa vật lý", "Cần thiết · CN", False),
        ("Y11", "Thống kê tiền bạc & lợi nhuận ròng 6 tháng (Hóa đơn + Thu khác − Chi − Bảo trì − Lương)", "Cần thiết · CN", False),
        ("Y12", "Tra cứu hợp nhất 3 kho (PG/Mongo/MinIO), cảnh báo phòng chờ > 48h & giao diện Responsive", "Mong muốn · PCN", True),
    ]
    row_h2 = 0.84
    gap2 = 0.18
    start_y2 = 1.48
    for i, (code, desc, tag, is_wish) in enumerate(y_more):
        ry = start_y2 + i * (row_h2 + gap2)
        bg = C_ORANGE_BG if is_wish else C_EMERALD_BG
        bdr = C_ORANGE_BORDER if is_wish else C_EMERALD_BORDER
        accent = C_ORANGE if is_wish else C_EMERALD
        add_rect(s, 0.55, ry, 12.23, row_h2, fill=bg, line_color=bdr, line_pt=1.35, rounded=True, radius=0.18)
        add_pill(s, 0.72, ry + 0.18, 0.90, 0.48, code, accent, C_WHITE, 14.0, True, 0.28)
        add_text(s, 1.80, ry + 0.04, 8.38, row_h2 - 0.08, desc, 13.8, True, color=C_TEXT, valign=MSO_ANCHOR.MIDDLE)
        add_pill(s, 10.34, ry + 0.18, 2.24, 0.48, tag, accent, C_WHITE, 11.4, True, 0.30)

    # =========================================================================
    # SLIDE 6 — SƠ ĐỒ ERD (13 BẢNG POSTGRESQL 16) (Requirement 3a!)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "THIẾT KẾ DỮ LIỆU", "Sơ đồ ERD — 13 bảng PostgreSQL 16 & Polyglot Persistence", 6, TOTAL)
    add_image_fit(s, os.path.join(DIAGS, "Slide_ERD_Overview.png"), 0.42, 1.16, 12.50, 5.18, border_color=C_RULE)

    erd_notes = [
        ("★ MỚI: cashflow_entries", C_CRIMSON),
        ("★ users.permissions (JSONB)", C_NAVY),
        ("★ rooms.image_source_url", C_EMERALD),
        ("6 RBTV · 4 Trigger bất biến", RGBColor(0xB4, 0x53, 0x09)),
    ]
    for i, (txt, col) in enumerate(erd_notes):
        add_pill(s, 0.55 + i * 3.09, 6.48, 2.94, 0.42, txt, col, C_WHITE, 10.5, True, 0.28)

    # =========================================================================
    # SLIDE 7 — CƠ CẤU TỔ CHỨC & PHÂN QUYỀN 4 VAI TRÒ
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "KHẢO SÁT & PHÂN QUYỀN", "Cơ cấu tổ chức & Phân trách nhiệm 4 vai trò", 7, TOTAL)
    add_image_fit(s, os.path.join(DIAGS, "Hinh_1_1_CoCauToChuc.png"), 0.55, 1.18, 12.23, 5.05)

    role_cards = [
        ("Khách hàng (Web 1 :8080)", "Bắt buộc tạo TK có CCCD; xem 26 phòng; đặt hẹn xem; nộp biên lai VietQR.", C_CRIMSON),
        ("Chủ trọ Admin (Web 2 :8081)", "Ký HĐ; xem hạn HĐ đã ký; thống kê tiền bạc (lãi ròng); cấp quyền nhân viên.", C_NAVY),
        ("Quản lý (4 tầng · Web 2)", "Tiếp khách → chuyển HĐ cho Chủ trọ; Sổ Thu–Chi; điện nước; sắp xếp KTV.", C_EMERALD),
        ("Kỹ thuật viên (Web 2)", "Nhận phiếu từ Quản lý; khảo sát, báo giá vật tư & tải ảnh nghiệm thu.", RGBColor(0xB4, 0x53, 0x09)),
    ]
    for i, (t, d, col) in enumerate(role_cards):
        cx = 0.55 + i * 3.10
        add_rect(s, cx, 6.30, 2.95, 0.72, fill=C_SOFT, line_color=col, line_pt=1.2, rounded=True, radius=0.14)
        add_text(s, cx + 0.08, 6.34, 2.79, 0.24, t, 9.8, True, color=col)
        add_text(s, cx + 0.08, 6.57, 2.79, 0.42, d, 8.6, color=C_TEXT, line_spacing=1.12)

    # =========================================================================
    # SLIDE 8 — SƠ ĐỒ USE-CASE NGHIỆP VỤ (CÓ TÁC NHÂN VIETQR)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "PHÂN TÍCH NGHIỆP VỤ", "Sơ đồ Use-Case Nghiệp vụ (bổ sung tác nhân VietQR / Ngân hàng)", 8, TOTAL)
    add_image_fit(s, os.path.join(DIAGS, "Hinh_2_1_UC_Nghiep_Vu.png"), 0.48, 1.18, 12.37, 5.75, border_color=C_RULE)

    # =========================================================================
    # SLIDE 9 — SƠ ĐỒ USE-CASE HỆ THỐNG (15 UC · 2 WEBSITE)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "PHÂN TÍCH CHỨC NĂNG", "Sơ đồ Use-Case Hệ thống (15 UC · Web 1 & Web 2)", 9, TOTAL)
    add_image_fit(s, os.path.join(DIAGS, "Hinh_2_14_UC_He_Thong.png"), 0.48, 1.16, 12.37, 5.80, border_color=C_RULE)

    # =========================================================================
    # SLIDE 10 — SƠ ĐỒ HOẠT ĐỘNG THỐNG NHẤT (THANH TOÁN CÓ VIETQR!)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "PHÂN TÍCH QUY TRÌNH", "Sơ đồ Hoạt động — Thanh toán & Đối soát (có làn VietQR / Ngân hàng)", 10, TOTAL)
    add_image_fit(s, os.path.join(DIAGS, "Hinh_2_4_Activity_ThanhToan.png"), 0.45, 1.16, 12.43, 5.78, border_color=C_RULE)

    # =========================================================================
    # SLIDE 11 — SƠ ĐỒ TUẦN TỰ (PHONG CÁCH VISUAL PARADIGM BCE MỚI!)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "THIẾT KẾ CHI TIẾT", "Sơ đồ Tuần tự (UC07 — Thanh toán VietQR, phong cách BCE mới)", 11, TOTAL)
    add_image_fit(s, os.path.join(DIAGS, "Hinh_3_32_UC07_Sequence.png"), 0.42, 1.18, 12.50, 5.72)

    # =========================================================================
    # SLIDE 12 — DEMO WEBSITE 1 (KHÁCH HÀNG :8080)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "DEMO SẢN PHẨM · WEBSITE 1", "Cổng Khách hàng (:8080) — 26 phòng thực tế & Đăng ký bắt buộc CCCD", 12, TOTAL)
    add_browser_frame(s, os.path.join(SHOTS, "Web1_Rooms_26.png"),
                      0.55, 1.30, 6.95, 5.45,
                      "http://localhost:8080 · Danh sách 26 phòng (ảnh phongtro123.com)",
                      "4 tầng × 6–7 phòng (P101–P406) · Lọc giá & trạng thái TRONG")
    add_browser_frame(s, os.path.join(SHOTS, "Web1_Register_CCCD.png"),
                      7.72, 1.30, 5.06, 5.45,
                      "http://localhost:8080 · Đăng ký tài khoản có CCCD",
                      "Bắt buộc CCCD (9–12 số) trước khi đặt lịch xem phòng")

    # =========================================================================
    # SLIDE 13 — DEMO WEBSITE 2 — CHỦ TRỌ (ADMIN :8081)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "DEMO SẢN PHẨM · WEBSITE 2 (CHỦ TRỌ)", "Thống kê tiền bạc (Lãi ròng) & Hồ sơ hợp đồng đã ký", 13, TOTAL)
    add_browser_frame(s, os.path.join(SHOTS, "Web2_Landlord_Dashboard.png"),
                      0.55, 1.30, 6.02, 5.45,
                      "http://localhost:8081 · Dashboard Tiền bạc (Chủ trọ)",
                      "Hóa đơn + Thu khác − Chi − Bảo trì − Lương = Lãi ròng 6 tháng")
    add_browser_frame(s, os.path.join(SHOTS, "Web2_Signed_Contracts.png"),
                      6.78, 1.30, 6.00, 5.45,
                      "http://localhost:8081 · Hồ sơ hợp đồng đã ký",
                      "Theo dõi số ngày còn lại đến khi hết hạn từng hợp đồng")

    # =========================================================================
    # SLIDE 14 — DEMO WEBSITE 2 — CẤP QUYỀN, THU–CHI & ĐIỀU PHỐI KTV
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_header(s, "DEMO SẢN PHẨM · WEBSITE 2 (PHÂN QUYỀN & QUẢN LÝ)", "Cấp quyền nhân viên, Sổ Thu–Chi & Sắp xếp Kỹ thuật viên", 14, TOTAL)
    add_browser_frame(s, os.path.join(SHOTS, "Web2_Accounts_Permissions.png"),
                      0.52, 1.34, 4.00, 5.20,
                      "Chủ trọ · Tài khoản & Cấp quyền",
                      "Tick cấp quyền JSONB chi tiết")
    add_browser_frame(s, os.path.join(SHOTS, "Web2_Manager_Cashflow.png"),
                      4.67, 1.34, 4.00, 5.20,
                      "Quản lý · Sổ Thu–Chi (bất biến)",
                      "Ghi thu/chi phát sinh theo tầng")
    add_browser_frame(s, os.path.join(SHOTS, "Web2_Manager_Dispatch.png"),
                      8.82, 1.34, 4.00, 5.20,
                      "Quản lý · Điều phối KTV",
                      "Tạo phiếu & sắp xếp thợ cho Chủ trọ")

    # =========================================================================
    # SLIDE 15 — KẾT QUẢ KIỂM THỬ & KẾT LUẬN
    # =========================================================================
    s = prs.slides.add_slide(blank)
    add_rect(s, 0, 0, SW_F, SH_F, fill=C_NAVY_DARK)
    add_rect(s, 0, 0, 0.22, SH_F, fill=C_EMERALD)
    add_rect(s, 0.22, 0, SW_F - 0.22, 0.08, fill=C_CRIMSON)

    add_text(s, 0.72, 0.56, 10.0, 0.34, "KẾT LUẬN & ĐÁNH GIÁ", 12, True, color=RGBColor(0x78, 0xD0, 0xF5))
    add_text(s, 0.72, 0.90, 11.8, 0.62, "Tổng kết kết quả thực hiện đề tài", 30, True, color=C_WHITE)

    kpis = [
        ("2", "Website độc lập\nWeb 1 :8080 · Web 2 :8081", RGBColor(0x78, 0xD0, 0xF5)),
        ("26", "Phòng thực tế (4 tầng)\nNguồn ảnh phongtro123.com", RGBColor(0x6E, 0xE7, 0xB7)),
        ("13", "Bảng PostgreSQL 16 (3NF)\n+ MongoDB 7 + MinIO S3", RGBColor(0xFC, 0xD3, 0x4D)),
        ("18/18", "Kịch bản E2E đạt 100%\n+ 12/12 hạng mục Bảo mật", RGBColor(0xFD, 0xA4, 0xAF)),
    ]
    for i, (num, lbl, col) in enumerate(kpis):
        kx = 0.72 + i * 3.02
        add_rect(s, kx, 1.84, 2.80, 1.56, fill=RGBColor(0x13, 0x4E, 0x7A),
                 line_color=col, line_pt=1.5, rounded=True, radius=0.14)
        add_text(s, kx, 2.02, 2.80, 0.62, num, 34, True, color=col, align=PP_ALIGN.CENTER)
        add_text(s, kx + 0.12, 2.66, 2.56, 0.58, lbl, 11.2, color=C_WHITE, align=PP_ALIGN.CENTER, line_spacing=1.22)

    # Two summary panels
    add_rect(s, 0.72, 3.80, 5.82, 2.38, fill=RGBColor(0x0D, 0x3B, 0x5C),
             line_color=RGBColor(0x38, 0x8B, 0xBD), line_pt=1.0, rounded=True, radius=0.08)
    add_text(s, 0.98, 4.00, 5.30, 0.34, "✓  KẾT QUẢ NỔI BẬT", 14, True, color=RGBColor(0x6E, 0xE7, 0xB7))
    add_text(s, 0.98, 4.40, 5.30, 1.62,
             "• Tách bạch hoàn toàn cổng Khách hàng (bắt buộc CCCD) & cổng Nội bộ.\n"
             "• Đồng bộ 100% UML (Swimlane có VietQR, BCE Sequence, ERD 13 bảng).\n"
             "• Chủ trọ kiểm soát tiền bạc (lãi ròng), hạn hợp đồng & cấp quyền NV.\n"
             "• Quản lý tiếp khách chuyển HĐ, Sổ Thu–Chi bất biến & điều phối KTV.",
             12.0, color=C_WHITE, line_spacing=1.42)

    add_rect(s, 6.78, 3.80, 5.82, 2.38, fill=RGBColor(0x0D, 0x3B, 0x5C),
             line_color=RGBColor(0x38, 0x8B, 0xBD), line_pt=1.0, rounded=True, radius=0.08)
    add_text(s, 7.04, 4.00, 5.30, 0.34, "△  HƯỚNG PHÁT TRIỂN", 14, True, color=RGBColor(0xFC, 0xD3, 0x4D))
    add_text(s, 7.04, 4.40, 5.30, 1.62,
             "• Tích hợp webhook ngân hàng VietQR để tự động đối soát gạch nợ.\n"
             "• Ứng dụng OCR tự động đọc chỉ số công tơ điện nước từ ảnh chụp.\n"
             "• Gửi nhắc nợ & cảnh báo hết hạn hợp đồng tự động qua Zalo/Email.\n"
             "• Mở rộng mô hình quản lý chuỗi nhiều cơ sở nhà trọ trên cùng hệ thống.",
             12.0, color=C_WHITE, line_spacing=1.42)

    add_text(s, 0.72, 6.54, 11.88, 0.44,
             "Cảm ơn Thầy và Hội đồng đã lắng nghe!  ·  Nhóm thực hiện: Nguyễn Văn Tuấn & Võ Tấn Thiện",
             14.5, True, color=RGBColor(0xA8, 0xDF, 0xF9), align=PP_ALIGN.CENTER)

    os.makedirs(os.path.dirname(OUT_PPTX), exist_ok=True)
    prs.save(OUT_PPTX)
    print(f"SUCCESS! Saved {OUT_PPTX} ({os.path.getsize(OUT_PPTX):,} bytes, {len(prs.slides)} slides)")


if __name__ == "__main__":
    build_deck()

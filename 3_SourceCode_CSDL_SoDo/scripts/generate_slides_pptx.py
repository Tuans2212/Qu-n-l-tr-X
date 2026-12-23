# -*- coding: utf-8 -*-
"""
Tao file PowerPoint (.pptx) 16:9 Clean Academic Tech (HCMUE) cho de tai:
"Phan tich, thiet ke va xay dung He thong Quan ly Phong tro X"
Output: Slide_BaoVe_QuanLyPhongTroX_HCMUE.pptx (24 slides: 16 chinh [11:30] + 6 demo [8:00] + 2 phu luc)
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
DIAGS = os.path.join(BASE, "SoDo_PhanMem/diagrams")
SHOTS = os.path.join(ASSETS, "screenshots")
LOGO = os.path.join(ASSETS, "hcmue_logo.png")
OUT_PPTX = os.path.abspath(os.path.join(BASE, "..", "1_BaoCao", "Slide_BaoVe_QuanLyPhongTroX_HCMUE.pptx"))

# ===== DESIGN SYSTEM (HCMUE Clean Academic Tech) =====
FONT = "Be Vietnam Pro"
SW, SH = Inches(13.333), Inches(7.5)
SW_F, SH_F = 13.333, 7.5

C_NAVY = RGBColor(0x1F, 0x4E, 0x79)       # Primary HCMUE Navy
C_HCMUE_BLUE = RGBColor(0x00, 0x54, 0xA6) # HCMUE Logo Blue (cover accent)
C_TEAL = RGBColor(0x0F, 0x76, 0x6E)       # Accent Teal
C_AMBER = RGBColor(0xD9, 0x77, 0x06)      # Highlight Amber
C_RED = RGBColor(0xDC, 0x26, 0x26)        # Attention Red (ONLY for highlights)
C_WHITE = RGBColor(0xFF, 0xFF, 0xFF)
C_BG_SOFT = RGBColor(0xF8, 0xFA, 0xFC)
C_SURFACE = RGBColor(0xE9, 0xEE, 0xF3)
C_BORDER = RGBColor(0xCB, 0xD5, 0xE1)
C_RULE = RGBColor(0xE2, 0xE8, 0xF0)
C_TEXT = RGBColor(0x0F, 0x17, 0x2A)
C_MUTED = RGBColor(0x47, 0x55, 0x69)

C_NAVY_TINT = RGBColor(0xEC, 0xF3, 0xF9)
C_TEAL_TINT = RGBColor(0xEA, 0xF7, 0xF5)
C_AMBER_TINT = RGBColor(0xFE, 0xF6, 0xE7)
C_SLATE_TINT = RGBColor(0xF1, 0xF5, 0xF9)

FOOTER_TEXT = "Hệ thống Quản lý Phòng trọ X | PTTKHDT 2026 – HCMUE"
TV1 = "Nguyễn Văn Tuấn (TV1)"
TV2 = "Võ Tấn Thiện (TV2)"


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
             shape_type=MSO_SHAPE.RECTANGLE, rounded=False, dashed=False, radius=0.06):
    st = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else shape_type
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
        if dashed:
            ln = shp._element.spPr.find(qn("a:ln"))
            if ln is not None:
                prst = etree.SubElement(ln, qn("a:prstDash"))
                prst.set("val", "dash")
    shp.shadow.inherit = False
    return shp


def add_text(slide, x, y, w, h, text, size_pt=18, bold=False, italic=False,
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
    lines = text.split("\n")
    for idx, line in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        p.space_before = Pt(0)
        p.space_after = Pt(2 if idx < len(lines) - 1 else 0)
        r = p.add_run()
        r.text = line
        set_font(r, size_pt, bold=bold, italic=italic, color=color)
    return tb


def add_rich_text(slide, x, y, w, h, segments, align=PP_ALIGN.LEFT,
                  valign=MSO_ANCHOR.TOP, line_spacing=1.18,
                  margin=(0.03, 0.02, 0.03, 0.02)):
    """segments: list of paragraphs, each a list of (text, size_pt, bold, italic, color)."""
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Inches(margin[0])
    tf.margin_top = Inches(margin[1])
    tf.margin_right = Inches(margin[2])
    tf.margin_bottom = Inches(margin[3])
    for pi, segs in enumerate(segments):
        p = tf.paragraphs[0] if pi == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        p.space_after = Pt(3 if pi < len(segments) - 1 else 0)
        for text, sz, bld, itl, col in segs:
            r = p.add_run()
            r.text = text
            set_font(r, sz, bold=bld, italic=itl, color=col)
    return tb


def add_line(slide, x1, y1, x2, y2, color=C_RULE, width_pt=1.25):
    conn = slide.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    conn.line.color.rgb = color
    conn.line.width = Pt(width_pt)
    conn.shadow.inherit = False
    return conn


def add_dot_leader(slide, px, py, cx, cy, color=C_NAVY, dot_d=0.14, width_pt=1.8):
    """Non-crossing elbow/straight leader line with solid dot at (px, py) on image."""
    # Draw connector from dot to elbow (horizontal) then vertical if needed, or clean straight line
    mid_x = cx
    add_line(slide, px, py, cx, py, color=color, width_pt=width_pt)
    if abs(cy - py) > 0.02:
        add_line(slide, cx, py, cx, cy, color=color, width_pt=width_pt)
    dot = add_rect(slide, px - dot_d / 2, py - dot_d / 2, dot_d, dot_d,
                   fill=color, line_color=C_WHITE, line_pt=1.2, shape_type=MSO_SHAPE.OVAL)
    return dot


def add_badge_pill(slide, x, y, w, h, label, bg=C_NAVY, fg=C_WHITE, size_pt=14, bold=True):
    shp = add_rect(slide, x, y, w, h, fill=bg, line_color=None, rounded=True, radius=0.45)
    tf = shp.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.06)
    tf.margin_top = tf.margin_bottom = Inches(0.01)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = label
    set_font(r, size_pt, bold=bold, color=fg)
    return shp


def add_circle_num(slide, x, y, d, num_str, bg=C_NAVY, fg=C_WHITE, size_pt=18):
    shp = add_rect(slide, x, y, d, d, fill=bg, line_color=None, shape_type=MSO_SHAPE.OVAL)
    tf = shp.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = str(num_str)
    set_font(r, size_pt, bold=True, color=fg)
    return shp


def load_trimmed_image(path, pad=10, crop_box=None, trim=True):
    """Returns (BytesIO, orig_w, orig_h, crop_bbox_tuple_in_orig_coords)."""
    im = Image.open(path)
    if im.mode == "RGBA":
        # Composite onto white only if trimming/opaque display
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[3])
        im_rgb = bg
    else:
        im_rgb = im.convert("RGB")
    orig_w, orig_h = im_rgb.size
    if crop_box is not None:
        l, t, r, b = crop_box
        im_rgb = im_rgb.crop((l, t, r, b))
        bbox = (l, t, r, b)
    elif trim:
        bg = Image.new("RGB", im_rgb.size, (255, 255, 255))
        diff = ImageChops.difference(im_rgb, bg)
        # Threshold small compression noise
        gray = diff.convert("L").point(lambda p: 255 if p > 6 else 0)
        bb = gray.getbbox()
        if bb:
            l = max(0, bb[0] - pad)
            t = max(0, bb[1] - pad)
            r = min(orig_w, bb[2] + pad)
            b = min(orig_h, bb[3] + pad)
            im_rgb = im_rgb.crop((l, t, r, b))
            bbox = (l, t, r, b)
        else:
            bbox = (0, 0, orig_w, orig_h)
    else:
        bbox = (0, 0, orig_w, orig_h)
    bio = io.BytesIO()
    im_rgb.save(bio, format="PNG")
    bio.seek(0)
    return bio, orig_w, orig_h, bbox


def add_picture_fit(slide, path, x, y, w, h, trim=True, crop_box=None, border=C_BORDER,
                    border_pt=0.9, shadow_bg=True, pad=10, return_meta=False):
    """Places image centered inside (x, y, w, h) preserving exact aspect ratio."""
    bio, orig_w, orig_h, bbox = load_trimmed_image(path, pad=pad, crop_box=crop_box, trim=trim)
    cw, ch = bbox[2] - bbox[0], bbox[3] - bbox[1]
    scale = min(w / cw, h / ch)
    dw, dh = cw * scale, ch * scale
    dx = x + (w - dw) / 2
    dy = y + (h - dh) / 2
    if shadow_bg:
        add_rect(slide, dx - 0.04, dy - 0.04, dw + 0.08, dh + 0.08,
                 fill=C_WHITE, line_color=border, line_pt=border_pt)
    pic = slide.shapes.add_picture(bio, Inches(dx), Inches(dy), Inches(dw), Inches(dh))
    if return_meta:
        return pic, (dx, dy, dw, dh, orig_w, orig_h, bbox)
    return pic


def set_notes(slide, text):
    ns = slide.notes_slide
    tf = ns.notes_text_frame
    tf.text = text.strip()


def apply_fade_transition(slide):
    """Adds clean OOXML Fade transition (0.3s) — allowed Fade/Appear only."""
    sld = slide._element
    old = sld.find(qn("p:transition"))
    if old is not None:
        sld.remove(old)
    trans = etree.Element(qn("p:transition"))
    trans.set("spd", "fast")
    fade = etree.SubElement(trans, qn("p:fade"))
    fade.set("thruBlk", "0")
    # Insert after p:clrMapOvr if present
    anchor = sld.find(qn("p:clrMapOvr"))
    if anchor is not None:
        idx = list(sld).index(anchor) + 1
        sld.insert(idx, trans)
    else:
        sld.append(trans)


def set_white_bg(slide):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = C_WHITE


def setup_chrome(slide, section_label, title_text, page_label, right_footer,
                 badge_bg=C_NAVY, title_size=28):
    set_white_bg(slide)
    apply_fade_transition(slide)
    # Subtle top accent bar (HCMUE Navy)
    add_rect(slide, 0, 0, SW_F, 0.08, fill=C_NAVY)
    # Part badge pill
    bw = max(2.0, min(4.3, len(section_label) * 0.118 + 0.45))
    add_badge_pill(slide, 0.55, 0.24, bw, 0.34, section_label, bg=badge_bg, fg=C_WHITE, size_pt=14)
    # Page number pill
    pw = max(0.95, len(page_label) * 0.135 + 0.36)
    add_badge_pill(slide, SW_F - 0.55 - pw, 0.24, pw, 0.34, page_label,
                   bg=C_SURFACE, fg=C_NAVY, size_pt=14)
    # Title (single conclusion sentence, 28-32 pt)
    add_text(slide, 0.55, 0.64, SW_F - 1.10, 0.60, title_text,
             size_pt=title_size, bold=True, color=C_NAVY,
             valign=MSO_ANCHOR.MIDDLE, line_spacing=1.05, margin=(0.0, 0.0, 0.0, 0.0))
    # Header divider
    add_line(slide, 0.55, 1.28, SW_F - 0.55, 1.28, color=C_RULE, width_pt=1.2)
    # Footer rule & labels (14 pt minimum)
    add_line(slide, 0.55, 6.98, SW_F - 0.55, 6.98, color=C_RULE, width_pt=1.0)
    add_text(slide, 0.55, 7.03, 7.8, 0.34, FOOTER_TEXT,
             size_pt=14, color=C_MUTED, valign=MSO_ANCHOR.MIDDLE, margin=(0.0, 0.0, 0.0, 0.0))
    add_text(slide, 8.35, 7.03, 4.43, 0.34, right_footer,
             size_pt=14, color=C_MUTED, align=PP_ALIGN.RIGHT, valign=MSO_ANCHOR.MIDDLE,
             margin=(0.0, 0.0, 0.0, 0.0))


def add_k1_item(slide, x, y, w, h, num, title, body, accent=C_NAVY, body_size=18, title_size=19):
    """Right-column numbered circle item for K1 layout."""
    add_circle_num(slide, x, y + 0.06, 0.48, num, bg=accent, fg=C_WHITE, size_pt=18)
    add_rich_text(slide, x + 0.60, y, w - 0.60, h, [
        [(title, title_size, True, False, C_NAVY if accent == C_NAVY else accent)],
        [(body, body_size, False, False, C_TEXT)],
    ], line_spacing=1.15, margin=(0.0, 0.0, 0.0, 0.0))


def add_k2_card(slide, x, y, w, h, header, subtitle_badge, body_lines, accent=C_NAVY,
                tint=C_BG_SOFT, badge_bg=None, big_stat=None, bottom_reserve=0.16):
    add_rect(slide, x, y, w, h, fill=tint, line_color=C_BORDER, line_pt=1.1, rounded=True, radius=0.04)
    # Top accent strip inside card
    add_rect(slide, x + 0.08, y + 0.0, w - 0.16, 0.10, fill=accent)
    cy = y + 0.22
    if subtitle_badge:
        bw = min(w - 0.40, max(1.3, len(subtitle_badge) * 0.125 + 0.35))
        add_badge_pill(slide, x + 0.20, cy, bw, 0.34, subtitle_badge,
                       bg=badge_bg or accent, fg=C_WHITE, size_pt=14)
        cy += 0.46
    if big_stat:
        add_text(slide, x + 0.20, cy, w - 0.40, 0.72, big_stat,
                 size_pt=32, bold=True, color=accent, valign=MSO_ANCHOR.MIDDLE,
                 margin=(0.0, 0.0, 0.0, 0.0))
        cy += 0.76
    add_text(slide, x + 0.20, cy, w - 0.40, 0.56, header,
             size_pt=20, bold=True, color=C_TEXT, line_spacing=1.12,
             valign=MSO_ANCHOR.MIDDLE, margin=(0.0, 0.0, 0.0, 0.0))
    cy += 0.62
    add_line(slide, x + 0.20, cy, x + w - 0.20, cy, color=C_RULE, width_pt=1.0)
    cy += 0.14
    segs = [[(line, 18, False, False, C_TEXT)] for line in body_lines]
    add_rich_text(slide, x + 0.20, cy, w - 0.40, (y + h) - cy - bottom_reserve, segs,
                  line_spacing=1.22, margin=(0.0, 0.0, 0.0, 0.0))


def build_deck():
    prs = Presentation()
    prs.slide_width = SW
    prs.slide_height = SH
    blank = prs.slide_layouts[6]

    # =========================================================================
    # SLIDE 1: TRANG BÌA (0:30 | TV1)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    set_white_bg(s)
    apply_fade_transition(s)
    # Left HCMUE Navy vertical brand bar
    add_rect(s, 0, 0, 0.26, SH_F, fill=C_NAVY)
    add_rect(s, 0.26, 0, 0.08, SH_F, fill=C_HCMUE_BLUE)
    # Soft right background panel
    add_rect(s, 7.65, 0, SW_F - 7.65, 6.28, fill=C_NAVY_TINT)
    # Logo HCMUE (transparent PNG cleanly placed without border)
    s.shapes.add_picture(LOGO, Inches(0.68), Inches(0.45), height=Inches(0.95))
    add_rich_text(s, 2.75, 0.50, 4.75, 0.90, [
        [("TRƯỜNG ĐẠI HỌC SƯ PHẠM TP.HCM", 16, True, False, C_NAVY)],
        [("KHOA CÔNG NGHỆ THÔNG TIN", 15, False, False, C_MUTED)],
    ], valign=MSO_ANCHOR.MIDDLE, line_spacing=1.25)

    add_badge_pill(s, 0.68, 1.72, 4.85, 0.40, "HỌC PHẦN PTTKHDT • NĂM HỌC 2026",
                   bg=C_TEAL, fg=C_WHITE, size_pt=14)
    add_text(s, 0.68, 2.30, 6.70, 1.85,
             "PHÂN TÍCH, THIẾT KẾ VÀ XÂY DỰNG\nHỆ THỐNG QUẢN LÝ PHÒNG TRỌ X",
             size_pt=31, bold=True, color=C_NAVY, line_spacing=1.20, margin=(0.0, 0.0, 0.0, 0.0))
    add_rect(s, 0.68, 4.18, 1.80, 0.08, fill=C_AMBER)

    add_rich_text(s, 0.68, 4.44, 6.65, 1.65, [
        [("Giảng viên hướng dẫn: ", 18, False, False, C_MUTED),
         ("ThS. Nguyễn Văn Thịnh", 18, True, False, C_TEXT)],
        [("Sinh viên thực hiện:", 18, False, False, C_MUTED)],
        [("• 50.01.104.175 – Nguyễn Văn Tuấn (TV1)", 18, True, False, C_TEXT)],
        [("• 50.01.104.153 – Võ Tấn Thiện (TV2)", 18, True, False, C_TEXT)],
    ], line_spacing=1.32, margin=(0.0, 0.0, 0.0, 0.0))

    # Right mockup laptop/browser frame with MH15a
    add_rect(s, 7.98, 1.05, 4.92, 4.20, fill=C_NAVY, rounded=True, radius=0.04)
    # Browser dots
    for di, dc in enumerate((C_RED, C_AMBER, C_TEAL)):
        add_rect(s, 8.20 + di * 0.22, 1.21, 0.12, 0.12, fill=dc, shape_type=MSO_SHAPE.OVAL)
    add_text(s, 8.95, 1.14, 3.65, 0.26, "Bảng điều hành • Phòng Trọ X",
             size_pt=14, color=C_WHITE, margin=(0.0, 0.0, 0.0, 0.0))
    add_picture_fit(s, os.path.join(SHOTS, "MH15a_TongQuanCanhBao.png"),
                    8.10, 1.48, 4.68, 3.55, trim=False, shadow_bg=False, border=None)
    add_text(s, 7.98, 5.40, 4.92, 0.45, "Mô hình 16 phòng (4×4) • 3 kho dữ liệu • 15 UC",
             size_pt=15, bold=True, color=C_NAVY, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

    # Bottom 5-stage roadmap bar
    add_rect(s, 0.34, 6.28, SW_F - 0.34, 1.22, fill=C_NAVY)
    stages = [
        ("1. Khảo sát & YC", 0.68, 2.15),
        ("2. Chức năng", 3.05, 1.90),
        ("3. UML & CSDL", 5.17, 2.05),
        ("4. Công nghệ & Demo 8'", 7.44, 2.75),
        ("5. Kết luận", 10.41, 2.15),
    ]
    for idx, (lbl, sx, sw_) in enumerate(stages):
        add_badge_pill(s, sx, 6.62, sw_, 0.50, lbl,
                       bg=C_TEAL if idx == 3 else C_WHITE,
                       fg=C_WHITE if idx == 3 else C_NAVY, size_pt=14)
        if idx < len(stages) - 1:
            nx = stages[idx + 1][1]
            add_text(s, sx + sw_, 6.62, nx - (sx + sw_), 0.50, "›",
                     size_pt=20, bold=True, color=C_WHITE,
                     align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE, margin=(0, 0, 0, 0))
    set_notes(s, (
        "Người trình bày: Nguyễn Văn Tuấn (TV1) | Thời lượng: 0:30\n\n"
        "Em xin chào Thầy và các bạn. Hôm nay nhóm em gồm Nguyễn Văn Tuấn và Võ Tấn Thiện xin trình bày "
        "đồ án môn Phân tích Thiết kế Hướng đối tượng với đề tài: Phân tích, thiết kế và xây dựng Hệ thống "
        "Quản lý Phòng trọ X.\n\n"
        "Bài trình bày gồm 11 phút 30 giây slide chính qua 5 phần (khảo sát, chức năng, UML và CSDL, "
        "kiến trúc công nghệ, kết luận), xen giữa là 8 phút demo trực tiếp ứng dụng. "
        "Tổng buổi trình bày: 19 phút 30 giây. Em xin bắt đầu ngay với bối cảnh và phạm vi đề tài."
    ))

    # =========================================================================
    # SLIDE 2: KHẢO SÁT (1:00 | TV1) – K1
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "01 | KHẢO SÁT HIỆN TRẠNG",
                 "Quản lý thủ công qua 5 biểu mẫu giấy gây 3 nhóm điểm nghẽn",
                 "2/13", f"{TV1} • 1:00")
    add_picture_fit(s, os.path.join(DIAGS, "Hinh_1_1_CoCauToChuc.png"),
                    0.55, 1.50, 7.95, 4.45, trim=True, border=C_BORDER, border_pt=1.0)
    add_text(s, 0.55, 5.98, 7.95, 0.34, "Sơ đồ cơ cấu tổ chức Nhà trọ X (1 Chủ trọ • 4 NV tầng • 2 KTV • 16 phòng)",
             size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, margin=(0, 0, 0, 0))
    add_k1_item(s, 8.78, 1.62, 4.00, 1.32, "1", "Giữ phòng, hợp đồng",
                "BM-01, BM-02: hẹn miệng dễ giữ trùng, khó đối chiếu tiền cọc.", C_NAVY)
    add_k1_item(s, 8.78, 3.08, 4.00, 1.32, "2", "Điện nước, thu tiền",
                "BM-03, BM-04: ghi sổ thiếu ảnh công tơ, dễ thất lạc biên lai.", C_TEAL)
    add_k1_item(s, 8.78, 4.54, 4.00, 1.32, "3", "Bảo trì & nghiệm thu",
                "BM-05: báo giá vật tư trôi trong tin nhắn, thiếu ảnh sau sửa.", C_AMBER)
    # 1-line scope strip
    add_rect(s, 0.55, 6.40, SW_F - 1.10, 0.46, fill=C_NAVY_TINT, line_color=C_NAVY, line_pt=0.8,
             rounded=True, radius=0.2)
    add_text(s, 0.72, 6.40, SW_F - 1.44, 0.46,
             "Phạm vi: 1 cơ sở 16 phòng (4×4) • VietQR kèm biên lai & Tiền mặt • Chưa làm webhook ngân hàng / OCR",
             size_pt=16, bold=True, color=C_NAVY, valign=MSO_ANCHOR.MIDDLE, margin=(0, 0, 0, 0))
    set_notes(s, (
        "Người trình bày: Nguyễn Văn Tuấn (TV1) | Thời lượng: 1:00\n\n"
        "Qua khảo sát trực tiếp và thu thập 5 biểu mẫu giấy từ BM-01 đến BM-05 tại Nhà trọ X, nhóm nhận thấy "
        "cách quản lý thủ công gây ra 3 nhóm điểm nghẽn: (1) BM-01, BM-02 dễ hứa giữ trùng 1 phòng cho 2 khách "
        "và khó đối soát cọc khi trả phòng; (2) BM-03, BM-04 ghi chỉ số điện nước bằng sổ tay thiếu ảnh công tơ, "
        "biên lai chuyển khoản rời rạc; (3) BM-05 báo giá sửa chữa qua tin nhắn không có ảnh nghiệm thu.\n\n"
        "Về phạm vi, hệ thống số hóa 1 cơ sở gồm 4 tầng × 4 phòng (16 phòng), 1 Chủ trọ, 4 Nhân viên tầng và 2 KTV. "
        "Dữ liệu mẫu chừa trống 4 phòng P104–P404. Hệ thống hỗ trợ VietQR kèm ảnh biên lai và Tiền mặt, chưa tích hợp webhook hay OCR."
    ))

    # =========================================================================
    # SLIDE 3: YÊU CẦU (1:00 | TV1) – K2 (4 cards + 6-process strip + 1-line NFR)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "02 | PHÂN TÍCH YÊU CẦU",
                 "4 vai trò phân quyền chặt theo tầng vận hành 6 quy trình cốt lõi",
                 "3/13", f"{TV1} • 1:00")
    roles = [
        ("Người thuê trọ", "tenant", C_TEAL, C_TEAL_TINT, [
            "• Đặt xem, điền hồ sơ",
            "• Xem HĐ, nộp tiền",
            "• Báo hỏng kèm ảnh",
            "Chặn: chỉ xem phòng mình",
        ]),
        ("Nhân viên tầng", "staff1–4", C_AMBER, C_AMBER_TINT, [
            "• Cô lập tầng 1–4",
            "• Dẫn xem, ghi điện nước",
            "• Thu tiền, điều phối KTV",
            "Chặn: HĐ, giá, lương",
        ]),
        ("Kỹ thuật viên", "tech1–2", C_HCMUE_BLUE, C_NAVY_TINT, [
            "• Nhận phiếu được giao",
            "• Khảo sát, báo giá",
            "• Tải ảnh hoàn thành",
            "Chặn: tự giao / tự duyệt",
        ]),
        ("Chủ trọ", "landlord", C_NAVY, C_NAVY_TINT, [
            "• Duy nhất đóng dấu HĐ",
            "• Gia hạn, thanh lý cọc",
            "• Duyệt giá, trả lương",
            "Chặn: điều phối thay NV",
        ]),
    ]
    cw, gap = 2.88, 0.237
    for i, (name, tag, acc, tint, lines) in enumerate(roles):
        cx = 0.55 + i * (cw + gap)
        add_k2_card(s, cx, 1.50, cw, 3.60, name, tag, lines, accent=acc, tint=tint)

    # 6-process horizontal chevron strip
    add_text(s, 0.55, 5.24, 12.23, 0.30, "6 QUY TRÌNH NGHIỆP VỤ NỀN TẢNG",
             size_pt=14, bold=True, color=C_MUTED, margin=(0, 0, 0, 0))
    procs = ["1. Thuê phòng", "2. Điện nước", "3. Thu tiền", "4. Bảo trì", "5. Trả phòng", "6. Quản trị"]
    pw_c = 1.94
    for i, pl in enumerate(procs):
        px = 0.55 + i * 2.06
        shp = add_rect(s, px, 5.58, pw_c, 0.62,
                       fill=C_NAVY if i % 2 == 0 else C_TEAL,
                       line_color=None, shape_type=MSO_SHAPE.CHEVRON)
        tf = shp.text_frame
        tf.word_wrap = False
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        tf.margin_left = Inches(0.18)
        tf.margin_right = Inches(0.14)
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        r = p.add_run()
        r.text = pl
        set_font(r, 15, bold=True, color=C_WHITE)

    # 1-line NFR strip
    add_rect(s, 0.55, 6.38, SW_F - 1.10, 0.46, fill=C_SLATE_TINT, line_color=C_BORDER, line_pt=0.8,
             rounded=True, radius=0.2)
    add_text(s, 0.72, 6.38, SW_F - 1.44, 0.46,
             "Phi chức năng: RBAC + cô lập tầng • Bất biến chứng từ • Cache-Control: no-store • Cỡ chữ A−/A/A+",
             size_pt=16, bold=True, color=C_NAVY, valign=MSO_ANCHOR.MIDDLE, margin=(0, 0, 0, 0))
    set_notes(s, (
        "Người trình bày: Nguyễn Văn Tuấn (TV1) | Thời lượng: 1:00\n\n"
        "Từ khảo sát, nhóm đặc tả 4 vai trò theo 2 nguyên tắc cứng: (1) Cô lập dữ liệu theo tầng — 4 nhân viên "
        "staff1..staff4 chỉ thấy và xử lý đúng tầng managed_floor của mình; (2) Tách biệt quyền hợp đồng và tài chính — "
        "chỉ Chủ trọ được đóng dấu hợp đồng, thanh lý trừ cọc, duyệt chi phí vật tư và trả lương.\n\n"
        "Sáu quy trình nghiệp vụ gồm: Thuê phòng, Điện nước, Thu tiền, Bảo trì, Trả phòng và Quản trị. "
        "Các yêu cầu phi chức năng cốt lõi: kiểm tra RBAC tại mọi API, không xóa cứng chứng từ tài chính, "
        "header Cache-Control: no-store để đồng bộ tức thời và nút chỉnh cỡ chữ A−/A/A+ cho người lớn tuổi."
    ))

    # =========================================================================
    # SLIDE 4: CHỨC NĂNG (1:00 | TV1) – K1 (MH13a + 5 subsystems)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "02 | CHỨC NĂNG HỆ THỐNG",
                 "15 chức năng (UC01–UC15) liên thông thành 5 phân hệ khép kín",
                 "4/13", f"{TV1} • 1:00")
    # Crop MH13a cleanly to top viewport (summary + Floors 1 & 2, ratio ~1.05 so text is crisp)
    add_picture_fit(s, os.path.join(SHOTS, "MH13a_DanhMucPhong.png"),
                    0.55, 1.50, 6.20, 4.78, crop_box=(0, 0, 1494, 1180),
                    border=C_BORDER, border_pt=1.0)
    add_text(s, 0.55, 6.32, 6.20, 0.42,
             "MH13a: Sơ đồ 16 phòng chia 4 tầng (cắt khung hiển thị tầng 1–2)",
             size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

    subsystems = [
        ("1", "Xác thực & Quản trị", "UC02, UC13 • 1 SĐT/1 TK, lương, phân tầng", C_NAVY),
        ("2", "Lưu trú & Hợp đồng", "UC01, 03, 04, 05 • Đặt 4 bước, gia hạn, cọc", C_TEAL),
        ("3", "Điện nước & Thu chi", "UC06, 07, 08 • Ảnh công tơ, VietQR, nhắc nợ", C_HCMUE_BLUE),
        ("4", "Bảo trì & Quyết toán", "UC09–UC12 • Báo giá KTV, duyệt & nghiệm thu", C_AMBER),
        ("5", "Điều hành & 3 Kho", "UC14, UC15 • Kanban, cảnh báo 48h, tìm R32", C_NAVY),
    ]
    for i, (num, stitle, sbody, acc) in enumerate(subsystems):
        sy = 1.48 + i * 0.96
        add_rect(s, 7.05, sy, 5.73, 0.84, fill=C_BG_SOFT, line_color=C_BORDER, line_pt=0.9,
                 rounded=True, radius=0.08)
        add_circle_num(s, 7.22, sy + 0.18, 0.48, num, bg=acc, fg=C_WHITE, size_pt=18)
        add_rich_text(s, 7.82, sy + 0.08, 4.82, 0.68, [
            [(stitle, 18, True, False, acc)],
            [(sbody, 15, False, False, C_TEXT)],
        ], valign=MSO_ANCHOR.MIDDLE, line_spacing=1.10, margin=(0, 0, 0, 0))

    add_rect(s, 7.05, 6.32, 5.73, 0.46, fill=C_TEAL_TINT, line_color=C_TEAL, line_pt=0.9,
             rounded=True, radius=0.2)
    add_text(s, 7.18, 6.32, 5.47, 0.46,
             "Liên thông: UC12 (phí khách) → UC06 (HĐơn) → UC05 (trừ cọc)",
             size_pt=14, bold=True, color=C_TEAL, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE,
             margin=(0, 0, 0, 0))
    set_notes(s, (
        "Người trình bày: Nguyễn Văn Tuấn (TV1) | Thời lượng: 1:00\n\n"
        "Toàn bộ yêu cầu được đóng gói thành 15 ca sử dụng hệ thống từ UC01 đến UC15, chia làm 5 phân hệ: "
        "(1) Xác thực & Quản trị (UC02, UC13); (2) Lưu trú & Hợp đồng (UC01, 03, 04, 05); "
        "(3) Điện nước & Thu chi (UC06, 07, 08); (4) Bảo trì & Quyết toán (UC09–UC12); "
        "(5) Điều hành & Tra cứu 3 kho (UC14, UC15).\n\n"
        "Điểm mạnh là luồng dữ liệu liên thông khép kín: phí sửa chữa khách chịu ở UC12 tự động cộng vào "
        "hóa đơn kỳ sau ở UC06, và nợ tồn đọng ở UC08 tự khấu trừ vào tiền cọc khi thanh lý ở UC05."
    ))

    # =========================================================================
    # SLIDE 5: ĐẶT PHÒNG (0:50 | TV1) – K2 (4 cards with arrows & status)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "02 | CHỨC NĂNG CỐT LÕI",
                 "Quy trình đặt phòng 4 bước chấm dứt tình trạng giữ trùng phòng",
                 "5/13", f"{TV1} • 0:50")
    steps_data = [
        ("BƯỚC 1", "Khách đặt xem", "CHO_DUYET", C_TEAL, C_TEAL_TINT, [
            "Tác nhân: Khách (UC01)",
            "Chọn phòng trống",
            "Tạm khóa DANG_GIU_CHO",
        ]),
        ("BƯỚC 2", "NV tầng chốt", "KHACH_CHOT_PHONG", C_AMBER, C_AMBER_TINT, [
            "Tác nhân: NV đúng tầng",
            "Dẫn xem phòng thực tế",
            "Xác nhận khách chốt",
        ]),
        ("BƯỚC 3", "Khách nộp hồ sơ", "CHO_CHU_DONG_DAU", C_HCMUE_BLUE, C_NAVY_TINT, [
            "Tác nhân: Khách (UC03)",
            "Nhập CCCD, địa chỉ",
            "Chọn ngày bắt đầu thuê",
        ]),
        ("BƯỚC 4", "Chủ đóng dấu", "DA_DUYET", C_NAVY, C_NAVY_TINT, [
            "Tác nhân: Chủ trọ",
            "Nhập cọc, kích hoạt HĐ",
            "Phòng sang DANG_THUE",
        ]),
    ]
    cw, gap = 2.75, 0.41
    for i, (step_no, stitle, status, acc, tint, lines) in enumerate(steps_data):
        cx = 0.55 + i * (cw + gap)
        add_k2_card(s, cx, 1.68, cw, 3.62, stitle, step_no, lines, accent=acc, tint=tint,
                    bottom_reserve=0.72)
        # Status pill at bottom of each card (clear of body textbox)
        add_badge_pill(s, cx + 0.14, 4.74, cw - 0.28, 0.40, status, bg=acc, fg=C_WHITE, size_pt=14)
        if i < 3:
            add_text(s, cx + cw, 3.15, gap, 0.60, "➔", size_pt=24, bold=True, color=C_NAVY,
                     align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE, margin=(0, 0, 0, 0))

    # Room lifecycle strip + operational optimization
    add_rect(s, 0.55, 5.56, SW_F - 1.10, 0.58, fill=C_NAVY_TINT, line_color=C_NAVY, line_pt=0.9,
             rounded=True, radius=0.18)
    add_text(s, 0.75, 5.56, SW_F - 1.50, 0.58,
             "Vòng đời phòng:  TRONG  →  DANG_GIU_CHO  →  DANG_THUE  →  DANG_CHUAN_BI  →  TRONG",
             size_pt=17, bold=True, color=C_NAVY, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE,
             margin=(0, 0, 0, 0))
    add_text(s, 0.55, 6.28, SW_F - 1.10, 0.50,
             "Tối ưu vận hành:  Mục \"Hôm nay cần làm\" đầu menu (badge tự giảm)  •  Cảnh báo phòng chờ > 48h (P203)",
             size_pt=16, bold=True, color=C_TEAL, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE,
             margin=(0, 0, 0, 0))
    set_notes(s, (
        "Người trình bày: Nguyễn Văn Tuấn (TV1) | Thời lượng: 0:50\n\n"
        "Quy trình đặt phòng 4 bước chấm dứt việc hứa giữ trùng phòng: (1) Khách đặt lịch xem phòng trống "
        "tạo phiếu CHO_DUYET và tạm khóa DANG_GIU_CHO; (2) Nhân viên đúng tầng dẫn xem và xác nhận "
        "KHACH_CHOT_PHONG; (3) Khách tự điền CCCD (được mã hóa trước khi lưu), địa chỉ, ngày thuê "
        "chuyển CHO_CHU_DONG_DAU; (4) Chủ trọ kiểm tra tiền cọc và bấm Đóng dấu kích hoạt hợp đồng DA_DUYET.\n\n"
        "Ngoài ra, mục 'Hôm nay cần làm' đặt đầu menu có badge tự giảm nhờ no-store và cảnh báo phòng dọn chờ quá 48h (P203). "
        "Trong phần Demo chặng 2, nhóm đã chuẩn bị sẵn 3 hồ sơ P103, P303, P403 để trình diễn trọn 4 bước."
    ))

    # =========================================================================
    # SLIDE 6a: USE CASE NGHIỆP VỤ (0:30 | TV1) – K1
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "03 | UML – USE CASE NGHIỆP VỤ",
                 "6 Use-Case nghiệp vụ mô tả trọn vận hành tổ chức Nhà trọ X",
                 "6a/13", f"{TV1} • 0:30")
    add_picture_fit(s, os.path.join(DIAGS, "Hinh_2_1_UC_Nghiep_Vu.png"),
                    0.55, 1.50, 8.20, 4.95, trim=True, border=C_BORDER, border_pt=1.0)
    add_text(s, 0.55, 6.48, 8.20, 0.34, "Hinh_2_1: Sơ đồ Use-Case nghiệp vụ (BUC) tại Nhà trọ X",
             size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, margin=(0, 0, 0, 0))
    add_k1_item(s, 9.00, 1.78, 3.78, 1.35, "1", "1 Actor + 3 Worker",
                "1 tác nhân ngoài (Người thuê), 3 thừa tác viên nội bộ.", C_NAVY)
    add_k1_item(s, 9.00, 3.30, 3.78, 1.35, "2", "6 BUC cốt lõi",
                "Bao phủ trọn 6 quy trình vận hành thực tế của nhà trọ.", C_TEAL)
    add_k1_item(s, 9.00, 4.82, 3.78, 1.35, "3", "Quan hệ <<include>>",
                "Thanh toán & Đối soát bao gồm Chốt điện nước.", C_AMBER)
    set_notes(s, (
        "Người trình bày: Nguyễn Văn Tuấn (TV1) | Thời lượng: 0:30\n\n"
        "Ở mức nghiệp vụ (Hình 2.1), nhóm phân tách rõ 1 Business Actor là Người thuê trọ và 3 Business Worker "
        "nội bộ gồm Nhân viên vận hành, Kỹ thuật viên và Chủ trọ. Mô hình gồm 6 Use-Case nghiệp vụ (BUC) bao phủ "
        "toàn bộ hoạt động tại Nhà trọ X, nổi bật với quan hệ <<include>> giữa Thanh toán & Đối soát công nợ "
        "và Chốt điện nước & Lập hóa đơn."
    ))

    # =========================================================================
    # SLIDE 6b: USE CASE HỆ THỐNG (0:30 | TV1) – K1
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "03 | UML – USE CASE HỆ THỐNG",
                 "Tinh rã 6 BUC thành 15 System UC bảo đảm truy vết 1–1",
                 "6b/13", f"{TV1} • 0:30")
    add_picture_fit(s, os.path.join(DIAGS, "Hinh_2_14_UC_He_Thong.png"),
                    0.55, 1.50, 8.20, 4.95, trim=True, border=C_BORDER, border_pt=1.0)
    add_text(s, 0.55, 6.48, 8.20, 0.34, "Hinh_2_14: Sơ đồ Use-Case hệ thống (UC01–UC15)",
             size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, margin=(0, 0, 0, 0))
    add_k1_item(s, 9.00, 1.78, 3.78, 1.35, "1", "15 System UC",
                "Tinh rã đầy đủ từ UC01 đến UC15 trên biên ứng dụng Web.", C_NAVY)
    add_k1_item(s, 9.00, 3.30, 3.78, 1.35, "2", "Không có Actor Ngân hàng",
                "VietQR giao dịch ngoài; hệ thống chỉ nhận ảnh biên lai.", C_TEAL)
    add_k1_item(s, 9.00, 4.82, 3.78, 1.35, "3", "Truy vết 1–1 đầy đủ",
                "15 UC ↔ 15 bảng đặc tả ↔ 15 MH ↔ 15 cặp 3 tầng.", C_AMBER)
    set_notes(s, (
        "Người trình bày: Nguyễn Văn Tuấn (TV1) | Thời lượng: 0:30\n\n"
        "Từ 6 BUC, nhóm tinh rã sang 15 Use-Case hệ thống từ UC01 đến UC15 (Hình 2.14). Một điểm chuẩn OOAD "
        "là nhóm KHÔNG mô hình hóa tác nhân Ngân hàng vì chuyển khoản VietQR diễn ra ngoài hệ thống; ứng dụng "
        "chỉ nhận ảnh biên lai và xác nhận đối soát. Cả 15 UC đều truy vết 1–1 sang 15 bảng đặc tả, "
        "15 màn hình giao diện (MH01–MH15) và 15 cặp sơ đồ thiết kế 3 tầng."
    ))

    # =========================================================================
    # SLIDE 7: SWIMLANE BẢO TRÌ (0:50 | TV1) – K1 with 2 RED dashed circles
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "03 | UML – SWIMLANE BẢO TRÌ",
                 "Swimlane 4 làn kiểm soát chặt 2 điểm rẽ nhánh báo giá vật tư",
                 "7/13", f"{TV1} • 0:50")
    _, meta = add_picture_fit(
        s, os.path.join(DIAGS, "Hinh_2_11_Swimlane_BaoTri.png"),
        0.55, 1.50, 8.20, 4.88, trim=True, border=C_BORDER, border_pt=1.0, return_meta=True
    )
    dx, dy, dw, dh, orig_w, orig_h, (bl, bt, br, bb) = meta
    cw_px, ch_px = br - bl, bb - bt

    def map_svg_pt(svg_x, svg_y, svg_w=1600.0, svg_h=760.0):
        px = svg_x * (orig_w / svg_w)
        py = svg_y * (orig_h / svg_h)
        return dx + (px - bl) / cw_px * dw, dy + (py - bt) / ch_px * dh

    # Red dashed highlight circles strictly over the 2 decision diamonds
    d1x, d1y = map_svg_pt(806.5, 272.0)
    d2x, d2y = map_svg_pt(1124.7, 460.0)
    add_rect(s, d1x - 0.34, d1y - 0.34, 0.68, 0.68, fill=None, line_color=C_RED,
             line_pt=2.6, shape_type=MSO_SHAPE.OVAL, dashed=True)
    add_circle_num(s, d1x + 0.22, d1y - 0.44, 0.30, "1", bg=C_RED, fg=C_WHITE, size_pt=14)

    add_rect(s, d2x - 0.34, d2y - 0.34, 0.68, 0.68, fill=None, line_color=C_RED,
             line_pt=2.6, shape_type=MSO_SHAPE.OVAL, dashed=True)
    add_circle_num(s, d2x + 0.22, d2y - 0.44, 0.30, "2", bg=C_RED, fg=C_WHITE, size_pt=14)

    add_text(s, 0.55, 6.44, 8.20, 0.36, "Hinh_2_11: Swimlane quy trình Bảo trì, Báo giá & Nghiệm thu (4 làn vai trò)",
             size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, margin=(0, 0, 0, 0))

    add_k1_item(s, 9.00, 1.66, 3.78, 1.40, "1", "Cần vật tư?",
                "Không → sửa ngay; Có → lập báo giá trình Chủ trọ.", C_RED)
    add_k1_item(s, 9.00, 3.22, 3.78, 1.40, "2", "Chủ duyệt giá?",
                "Từ chối → quay vòng báo lại; Đồng ý → sửa chữa.", C_RED)
    add_k1_item(s, 9.00, 4.78, 3.78, 1.40, "3", "Đủ 12 sơ đồ quy trình",
                "6 Activity thuần + 6 Swimlane (4 làn bảo trì đủ vai trò).", C_NAVY)
    set_notes(s, (
        "Người trình bày: Nguyễn Văn Tuấn (TV1) | Thời lượng: 0:50\n\n"
        "Nhóm vẽ đủ 6 sơ đồ Activity thuần và 6 Swimlane cho toàn bộ 6 quy trình. Trên slide là quy trình "
        "phức tạp nhất gồm đủ 4 làn vai trò: Người thuê báo hỏng kèm ảnh, Nhân viên tầng điều phối và duyệt "
        "nghiệm thu sau sửa, Kỹ thuật viên khảo sát – sửa chữa, và Chủ trọ duyệt chi phí.\n\n"
        "Hai nút rẽ nhánh khoanh đỏ: (1) Cần vật tư? Nếu không thì sửa ngay; nếu có phải lập báo giá; "
        "(2) Chủ trọ duyệt giá? Nếu từ chối sẽ quay vòng khảo sát lại. "
        "Phần thiết kế hướng đối tượng tiếp theo em xin mời bạn Võ Tấn Thiện trình bày."
    ))

    # =========================================================================
    # SLIDE 8: SƠ ĐỒ LỚP THIẾT KẾ (1:10 | TV2) – K1
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "03 | UML – CLASS DIAGRAM",
                 "4 quyết định tinh chỉnh đưa mô hình lớp từ phân tích sang thiết kế",
                 "8/13", f"{TV2} • 1:10")
    add_picture_fit(s, os.path.join(DIAGS, "Hinh_3_18_SoDoLop_ThietKe.png"),
                    0.55, 1.48, 8.15, 4.98, trim=True, border=C_BORDER, border_pt=1.0)
    add_text(s, 0.55, 6.48, 8.15, 0.34, "Hinh_3_18: Sơ đồ lớp mức thiết kế (khớp Backend/Repositories)",
             size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, margin=(0, 0, 0, 0))
    add_k1_item(s, 8.95, 1.56, 3.83, 1.18, "1", "Đóng gói (- / +)",
                "Thuộc tính private, phương thức public, kiểu tường minh.", C_NAVY, body_size=17)
    add_k1_item(s, 8.95, 2.86, 3.83, 1.18, "2", "Gộp User + RoleEnum",
                "4 lớp con → 1 lớp User kèm managedFloor, gọn JWT.", C_TEAL, body_size=17)
    add_k1_item(s, 8.95, 4.16, 3.83, 1.18, "3", "Composition ◆",
                "Tách InvoiceItem gắn vòng đời với Invoice.", C_AMBER, body_size=17)
    add_k1_item(s, 8.95, 5.46, 3.83, 1.18, "4", "5 lớp đa kho",
                "Thêm 4 DAO MongoDB và 1 lớp MinIOStorage.", C_HCMUE_BLUE, body_size=17)
    set_notes(s, (
        "Người trình bày: Võ Tấn Thiện (TV2) | Thời lượng: 1:10\n\n"
        "Em chào Thầy và các bạn, em là Võ Tấn Thiện xin tiếp tục phần thiết kế chi tiết. "
        "Từ sơ đồ lớp phân tích (Phụ lục A1 – Hinh_2_15), nhóm thực hiện 4 quyết định tinh chỉnh OOAD sang Hinh_3_18:\n"
        "(1) Đóng gói: chuyển toàn bộ thuộc tính sang private (-) và chuẩn hóa kiểu dữ liệu tường minh.\n"
        "(2) Gộp 4 lớp con kế thừa từ NguoiDung thành 1 lớp User duy nhất kèm RoleEnum và managedFloor, "
        "khớp bảng users và tối ưu xác thực JWT/RBAC.\n"
        "(3) Áp dụng hợp thành Composition ◆ giữa Invoice và InvoiceItem để tách bạch từng khoản tiền.\n"
        "(4) Bổ sung 5 lớp truy cập cho MongoDB (4 collections) và MinIOStorage ở tầng đáy."
    ))

    # =========================================================================
    # SLIDE 9a: LỚP 3 TẦNG UC06 (0:25 | TV2) – K1
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "03 | UML – 3 TẦNG (UC06)",
                 "Thiết kế 3 tầng tách rõ Biên – Điều khiển – Dữ liệu cho 15/15 UC",
                 "9a/13", f"{TV2} • 0:25")
    add_picture_fit(s, os.path.join(DIAGS, "Hinh_3_29_UC06_Class3Lop.png"),
                    0.55, 1.50, 8.20, 4.90, trim=True, border=C_BORDER, border_pt=1.0)
    add_text(s, 0.55, 6.44, 8.20, 0.36, "Hinh_3_29: Sơ đồ lớp 3 tầng UC06 (Chốt điện nước & Lập hóa đơn)",
             size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, margin=(0, 0, 0, 0))
    add_k1_item(s, 9.00, 1.76, 3.78, 1.38, "1", "Biên (Boundary)",
                "MHChotDienNuoc và MHThongBao hiển thị biểu mẫu.", C_NAVY)
    add_k1_item(s, 9.00, 3.30, 3.78, 1.38, "2", "Điều khiển (Control)",
                "BillingService điều phối giao dịch và tính tiền.", C_TEAL)
    add_k1_item(s, 9.00, 4.84, 3.78, 1.38, "3", "Dữ liệu (Entity / DAO)",
                "MinIOStorage, UtilityReadingDB, InvoiceDB, AuditLog.", C_AMBER)
    set_notes(s, (
        "Người trình bày: Võ Tấn Thiện (TV2) | Thời lượng: 0:25\n\n"
        "Toàn bộ 15 ca sử dụng đều được thiết kế theo mô hình 3 tầng: Biên – Điều khiển – Dữ liệu. "
        "Tiêu biểu trên UC06 (Chốt điện nước và phát hành hóa đơn): tầng Biên gồm MHChotDienNuoc và MHThongBao; "
        "tầng Điều khiển là BillingService.recordReadingAndIssueInvoice(); tầng Dữ liệu gồm MinIOStorage, "
        "UtilityReadingDB, InvoiceDB và AuditLogMongoDB."
    ))

    # =========================================================================
    # SLIDE 9b: TUẦN TỰ UC06 (0:45 | TV2) – K1 with RED alt rollback frame
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "03 | UML – TUẦN TỰ (UC06)",
                 "Nhánh alt rollback xóa ngay ảnh MinIO khi giao dịch PG thất bại",
                 "9b/13", f"{TV2} • 0:45")
    _, meta = add_picture_fit(
        s, os.path.join(DIAGS, "Hinh_3_30_UC06_Sequence.png"),
        0.55, 1.48, 8.20, 4.96, trim=True, border=C_BORDER, border_pt=1.0, return_meta=True
    )
    dx, dy, dw, dh, orig_w, orig_h, (bl, bt, br, bb) = meta
    cw_px, ch_px = br - bl, bb - bt

    def map_seq(svg_x, svg_y):
        px = svg_x * (orig_w / 1620.0)
        py = svg_y * (orig_h / 1108.0)
        return dx + (px - bl) / cw_px * dw, dy + (py - bt) / ch_px * dh

    ax1, ay1 = map_seq(226.0, 606.0)
    ax2, ay2 = map_seq(1590.0, 820.0)
    add_rect(s, ax1, ay1, ax2 - ax1, ay2 - ay1, fill=None, line_color=C_RED, line_pt=2.8)
    add_badge_pill(s, ax2 - 2.75, ay1 - 0.18, 2.75, 0.32, "alt: Rollback + Xóa ảnh",
                   bg=C_RED, fg=C_WHITE, size_pt=14)

    add_text(s, 0.55, 6.48, 8.20, 0.34, "Hinh_3_30: Sơ đồ tuần tự UC06 (khớp Đoạn mã 4.2 trong báo cáo)",
             size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, margin=(0, 0, 0, 0))
    add_k1_item(s, 9.00, 1.76, 3.78, 1.38, "1", "Tải ảnh trước, mở TX",
                "Đẩy ảnh công tơ lên MinIO rồi mở PG Transaction.", C_NAVY)
    add_k1_item(s, 9.00, 3.30, 3.78, 1.38, "2", "Rollback xóa ảnh rác",
                "Lỗi chỉ số/trùng kỳ → gọi removeObject(uploadedKey).", C_RED)
    add_k1_item(s, 9.00, 4.84, 3.78, 1.38, "3", "Log Mongo ngoài TX",
                "Lỗi ghi audit log không làm hỏng hóa đơn đã commit.", C_TEAL)
    set_notes(s, (
        "Người trình bày: Võ Tấn Thiện (TV2) | Thời lượng: 0:45\n\n"
        "Trên sơ đồ tuần tự UC06 (khớp Đoạn mã 4.2), hệ thống tải ảnh công tơ lên MinIO lấy uploadedKey trước, "
        "sau đó mới mở giao dịch PostgreSQL để lưu chỉ số và lập hóa đơn.\n\n"
        "Điểm nhấn trong khung đỏ alt: nếu xảy ra lỗi (chỉ số mới nhỏ hơn số cũ hoặc trùng kỳ), PostgreSQL sẽ "
        "rollback và khối catch lập tức gọi MinIOStorage.removeObject(uploadedKey) để tuyệt đối không sinh ảnh "
        "mồ côi. Ngược lại, khi PG commit thành công, việc ghi AuditLogMongoDB được tách riêng bên ngoài."
    ))

    # =========================================================================
    # SLIDE 10a: ERD (0:20 | TV2) – 2 large side-by-side frames
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "03 | CSDL – LƯỢC ĐỒ ERD",
                 "12 bảng PostgreSQL 16 chuẩn hóa chia làm 2 phân vùng rõ ràng",
                 "10a/13", f"{TV2} • 0:20")
    add_rect(s, 0.55, 1.48, 6.00, 4.80, fill=C_WHITE, line_color=C_NAVY, line_pt=1.2, rounded=True, radius=0.02)
    add_badge_pill(s, 0.72, 1.60, 4.20, 0.34, "Phần 1: Lưu trú & Quản trị (7 bảng)",
                   bg=C_NAVY, fg=C_WHITE, size_pt=14)
    add_picture_fit(s, os.path.join(DIAGS, "Hinh_3_1_MoHinhDuLieuQuanHe_Phan1.png"),
                    0.66, 2.00, 5.78, 4.18, trim=True, shadow_bg=False, border=None)

    add_rect(s, 6.78, 1.48, 6.00, 4.80, fill=C_WHITE, line_color=C_TEAL, line_pt=1.2, rounded=True, radius=0.02)
    add_badge_pill(s, 6.95, 1.60, 4.70, 0.34, "Phần 2: Điện nước, Thu chi & Bảo trì (5 bảng)",
                   bg=C_TEAL, fg=C_WHITE, size_pt=14)
    add_picture_fit(s, os.path.join(DIAGS, "Hinh_3_2_MoHinhDuLieuQuanHe_Phan2.png"),
                    6.89, 2.00, 5.78, 4.18, trim=True, shadow_bg=False, border=None)

    add_rect(s, 0.55, 6.40, SW_F - 1.10, 0.46, fill=C_NAVY_TINT, line_color=C_NAVY, line_pt=0.8,
             rounded=True, radius=0.2)
    add_text(s, 0.72, 6.40, SW_F - 1.44, 0.46,
             "12 bảng: users, rooms, service_prices, bookings, contracts, staff_tasks, staff_salaries | utility_readings, invoices, invoice_items, payments, maintenance_tickets",
             size_pt=14, bold=True, color=C_NAVY, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE,
             margin=(0, 0, 0, 0))
    set_notes(s, (
        "Người trình bày: Võ Tấn Thiện (TV2) | Thời lượng: 0:20\n\n"
        "Từ sơ đồ lớp thiết kế, nhóm ánh xạ sang lược đồ quan hệ chuẩn hóa gồm 12 bảng trên PostgreSQL 16, "
        "tách làm 2 sơ đồ: Phần 1 gồm 7 bảng Lưu trú & Quản trị (Hinh_3_1) và Phần 2 gồm 5 bảng Điện nước, "
        "Thu chi & Bảo trì (Hinh_3_2). Lưu ý các khóa ngoại và ràng buộc kiểm tra đều được đặt tên chuẩn trong db/init.sql."
    ))

    # =========================================================================
    # SLIDE 10b: RÀNG BUỘC TOÀN VẸN (0:30 | TV2) – K2 (3 cards)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "03 | CSDL – 6 RÀNG BUỘC TOÀN VẸN",
                 "6 RBTV được thực thi trực tiếp dưới tầng DBMS PostgreSQL 16",
                 "10b/13", f"{TV2} • 0:30")
    rbtv_cards = [
        ("Miền giá trị & Duy nhất", "RB1 – RB3", C_NAVY, C_NAVY_TINT, [
            "• 1 SĐT / 1 TK (Partial Index)",
            "• Khóa cứng users.role",
            "• 1 HĐ hiệu lực / 1 phòng",
            "• Duy nhất kỳ chốt, Σ item",
        ]),
        ("Bất biến tài chính", "RB4", C_AMBER, C_AMBER_TINT, [
            "• Trigger BEFORE DELETE",
            "• Chặn xóa cứng 3 bảng:",
            "  invoices, payments, readings",
            "• Hủy sai chỉ đổi sang DA_HUY",
        ]),
        ("Đúng vai trò & Điều kiện", "RB5 – RB6", C_TEAL, C_TEAL_TINT, [
            "• RB5: technician_id bắt buộc",
            "  thuộc vai trò technician",
            "• RB6: Chỉ gạch nợ khi tổng",
            "  DA_XAC_NHAN ≥ tổng HĐ",
        ]),
    ]
    cw, gap = 3.84, 0.355
    for i, (ht, sb, acc, tint, lines) in enumerate(rbtv_cards):
        add_k2_card(s, 0.55 + i * (cw + gap), 1.62, cw, 3.85, ht, sb, lines, accent=acc, tint=tint)

    # Compact SQL highlight strip
    add_rect(s, 0.55, 5.70, SW_F - 1.10, 1.06, fill=C_TEXT, rounded=True, radius=0.08)
    add_rich_text(s, 0.80, 5.80, SW_F - 1.60, 0.86, [
        [("CREATE UNIQUE INDEX ", 14, True, False, RGBColor(0x38, 0xBD, 0xF8)),
         ("uq_one_active_contract_per_room ON contracts(room_id) WHERE status IN ('ACTIVE',...);", 14, False, False, RGBColor(0xE2, 0xE8, 0xF0))],
        [("CREATE TRIGGER ", 14, True, False, RGBColor(0xFB, 0xBF, 0x24)),
         ("trg_no_delete_invoices BEFORE DELETE ON invoices FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();", 14, False, False, RGBColor(0xE2, 0xE8, 0xF0))],
    ], valign=MSO_ANCHOR.MIDDLE, line_spacing=1.28, margin=(0, 0, 0, 0))
    set_notes(s, (
        "Người trình bày: Võ Tấn Thiện (TV2) | Thời lượng: 0:30\n\n"
        "Thay vì chỉ validate ở tầng Node.js, nhóm cài đặt đủ 6 ràng buộc toàn vẹn (RB1–RB6) trực tiếp tại "
        "tầng PostgreSQL: Partial Unique Index cho 1 SĐT/1 TK và 1 hợp đồng hiệu lực/1 phòng; CHECK/UNIQUE "
        "kiểm soát chỉ số và kỳ chốt; Trigger PL/pgSQL khóa cứng users.role và chặn tuyệt đối DELETE trên "
        "3 bảng tài chính (hóa đơn sai chỉ chuyển sang DA_HUY). Sẽ kiểm chứng bằng bộ test tự động ở Demo."
    ))

    # =========================================================================
    # SLIDE 11: KIẾN TRÚC (1:00 | TV2) – K1 (NO "4 lớp" wording!)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "04 | KIẾN TRÚC & CÔNG NGHỆ",
                 "Kiến trúc đa kho dữ liệu theo nguyên tắc đúng dữ liệu – đúng kho",
                 "11/13", f"{TV2} • 1:00")
    add_picture_fit(s, os.path.join(DIAGS, "Hinh_4_1_KienTruc_HeThong.png"),
                    0.55, 1.56, 8.05, 4.48, trim=True, border=C_BORDER, border_pt=1.0)
    add_text(s, 0.55, 6.08, 8.05, 0.30,
             "FE: HTML5/CSS3/JS • BE: Node.js + Express (no-store) • Đóng gói: Docker Compose (4 container)",
             size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, margin=(0, 0, 0, 0))
    add_k1_item(s, 8.88, 1.66, 3.90, 1.38, "1", "PostgreSQL 16 (5433)",
                "12 bảng giao dịch cần ACID, Partial Index & Trigger.", C_NAVY)
    add_k1_item(s, 8.88, 3.18, 3.90, 1.38, "2", "MongoDB 7 (27018)",
                "4 collections linh hoạt; Text Index tìm kiếm \"R32\".", C_TEAL)
    add_k1_item(s, 8.88, 4.70, 3.90, 1.38, "3", "MinIO S3 (9000/9001)",
                "Bucket công khai & riêng tư; Presigned URL 600 giây.", C_AMBER)

    # 1-line security strip — ONLY measures present in DE_XUAT_LAM_SLIDE_THUYET_TRINH.md, NO "4 lớp"
    add_rect(s, 0.55, 6.42, SW_F - 1.10, 0.44, fill=C_TEAL_TINT, line_color=C_TEAL, line_pt=0.9,
             rounded=True, radius=0.2)
    add_text(s, 0.70, 6.42, SW_F - 1.40, 0.44,
             "Bảo mật: bcrypt • JWT 8h • helmet • express-rate-limit • mã hóa CCCD • MIME ≤ 5MB • ẩn lỗi/JSON thô",
             size_pt=15, bold=True, color=C_TEAL, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE,
             margin=(0, 0, 0, 0))
    set_notes(s, (
        "Người trình bày: Võ Tấn Thiện (TV2) | Thời lượng: 1:00\n\n"
        "Hệ thống sử dụng Frontend HTML/CSS/JS thuần, Backend Node.js + Express và đóng gói 4 container bằng "
        "Docker Compose. Áp dụng Polyglot Persistence: PostgreSQL 16 quản lý 12 bảng giao dịch ACID; MongoDB 7 "
        "lưu 4 collections phi cấu trúc (audit_logs, ticket_timelines có Text Index tìm kiếm 'R32', room_inspections, "
        "notifications); MinIO S3 tách ảnh công khai (public-rooms) và minh chứng riêng tư (private-evidence, "
        "liên kết tạm thời hạn 600s sau khi kiểm tra RBAC/quyền sở hữu).\n\n"
        "Các biện pháp bảo mật triển khai gồm: bcrypt, JWT 8 giờ, helmet, express-rate-limit, mã hóa CCCD "
        "(CCCD_ENCRYPTION_KEY), kiểm duyệt MIME giới hạn 5MB và ẩn hoàn toàn lỗi kỹ thuật/JSON thô."
    ))

    # =========================================================================
    # SLIDE 12: KIỂM THỬ (0:30 | TV2) – K2 (3 cards)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "04 | KẾT QUẢ & KIỂM THỬ",
                 "Hệ thống vượt qua 11/11 kịch bản tự động và 10/10 kịch bản giao diện",
                 "12/13", f"{TV2} • 0:30")
    t_cards = [
        ("Kiểm thử tự động", "test_system.mjs", "11/11", C_TEAL, C_TEAL_TINT, [
            "• 3 kho xanh + no-store",
            "• Phân quyền tầng & Trigger",
            "• 1 SĐT/1 TK, 4 bước, lương",
        ]),
        ("Kiểm thử giao diện", "K1 – K10", "10/10", C_NAVY, C_NAVY_TINT, [
            "• Bao phủ đủ 4 vai trò",
            "• Chặng kéo–thả & badge",
            "• Mọi thao tác đều đạt",
        ]),
        ("Dữ liệu mẫu thực nghiệm", "seedData.js", "16 P / 20 TK", C_AMBER, C_AMBER_TINT, [
            "• 16 phòng, 20 tài khoản",
            "• 9 HĐ, 6 HĐơn, 6 bảo trì",
            "• Trống sẵn P104–P404",
        ]),
    ]
    cw, gap = 3.84, 0.355
    for i, (ht, sb, stat, acc, tint, lines) in enumerate(t_cards):
        add_k2_card(s, 0.55 + i * (cw + gap), 1.56, cw, 4.30, ht, sb, lines,
                    accent=acc, tint=tint, big_stat=stat)

    add_rect(s, 0.55, 6.10, SW_F - 1.10, 0.68, fill=C_TEAL, rounded=True, radius=0.18)
    add_text(s, 0.75, 6.10, SW_F - 1.50, 0.68,
             "▶   CHUYỂN SANG DEMO TRỰC TIẾP ỨNG DỤNG (8:00 — 6 CHẶNG D1 → D6)",
             size_pt=20, bold=True, color=C_WHITE, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE,
             margin=(0, 0, 0, 0))
    set_notes(s, (
        "Người trình bày: Võ Tấn Thiện (TV2) | Thời lượng: 0:30\n\n"
        "Dữ liệu thực nghiệm nạp sẵn gồm 16 phòng (chừa trống P104–P404), 20 tài khoản, 9 hợp đồng, "
        "6 hóa đơn, 6 phiếu bảo trì và 4 đầu việc vận hành. Chạy bộ test_system.mjs đạt 11/11 (100%) "
        "và kiểm chứng 10/10 kịch bản giao diện K1–K10 đều đạt.\n\n"
        "Bây giờ nhóm em xin chuyển sang 8 phút demo trực tiếp ứng dụng qua 6 slide dẫn D1–D6 "
        "(kiêm dự phòng nếu sự cố mạng). Mở đầu bạn Tuấn demo chặng D1 đến D3."
    ))

    # =========================================================================
    # HELPER FOR K3 DEMO SLIDES (D1 – D6)
    # =========================================================================
    def build_demo_slide(d_label, title, shot_file, account_info, duration, presenter,
                         left_calls, right_calls, notes_text, crop_box=None,
                         meta_img_w=6.75, meta_img_h=4.68):
        """
        left_calls / right_calls: list of (rel_x, rel_y, heading, desc, color)
        rel_x, rel_y are normalized (0..1) inside the *displayed* image rectangle.
        Callout boxes stay strictly outside image, horizontal+vertical non-crossing leaders.
        """
        sl = prs.slides.add_slide(blank)
        setup_chrome(sl, f"DEMO {d_label} | THỰC TẾ", title, d_label, f"{presenter} • {duration}",
                     badge_bg=C_TEAL, title_size=28)
        # Top info strip: account + presenter + duration
        add_rect(sl, 0.55, 1.38, SW_F - 1.10, 0.42, fill=C_NAVY_TINT, line_color=C_NAVY,
                 line_pt=0.8, rounded=True, radius=0.22)
        add_text(sl, 0.72, 1.38, SW_F - 1.44, 0.42,
                 f"Tài khoản demo: {account_info}   |   Thời lượng: {duration}   |   Người demo: {presenter}",
                 size_pt=14, bold=True, color=C_NAVY, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE,
                 margin=(0, 0, 0, 0))

        img_x = (SW_F - meta_img_w) / 2.0
        img_y = 1.98
        _, meta_d = add_picture_fit(
            sl, os.path.join(SHOTS, shot_file),
            img_x, img_y, meta_img_w, meta_img_h,
            trim=False, crop_box=crop_box, border=C_NAVY, border_pt=1.3, return_meta=True
        )
        dx, dy, dw, dh, _, _, _ = meta_d

        # Left callouts (evenly spaced vertically, never overlapping)
        box_w = 2.68
        if left_calls:
            lx = 0.45
            step = 4.50 / max(len(left_calls), 1)
            for idx, (rx, ry, head, desc, col) in enumerate(left_calls):
                by = 2.15 + idx * step
                bh = min(1.38, step - 0.18)
                px = dx + rx * dw
                py = dy + ry * dh
                cx_edge = lx + box_w
                # Clean non-crossing elbow: connect right edge midpoint height to dot
                add_line(sl, px, py, cx_edge + 0.18, py, color=col, width_pt=2.0)
                add_line(sl, cx_edge + 0.18, py, cx_edge + 0.18, by + bh / 2, color=col, width_pt=2.0)
                add_line(sl, cx_edge + 0.18, by + bh / 2, cx_edge, by + bh / 2, color=col, width_pt=2.0)
                add_rect(sl, px - 0.075, py - 0.075, 0.15, 0.15, fill=col,
                         line_color=C_WHITE, line_pt=1.2, shape_type=MSO_SHAPE.OVAL)
                add_rect(sl, lx, by, box_w, bh, fill=C_WHITE, line_color=col, line_pt=1.5,
                         rounded=True, radius=0.06)
                add_rich_text(sl, lx + 0.12, by + 0.06, box_w - 0.24, bh - 0.12, [
                    [(head, 15, True, False, col)],
                    [(desc, 14, False, False, C_TEXT)],
                ], valign=MSO_ANCHOR.MIDDLE, line_spacing=1.12, margin=(0, 0, 0, 0))

        # Right callouts
        if right_calls:
            rx_box = SW_F - 0.45 - box_w
            step = 4.50 / max(len(right_calls), 1)
            for idx, (rx, ry, head, desc, col) in enumerate(right_calls):
                by = 2.15 + idx * step
                bh = min(1.38, step - 0.18)
                px = dx + rx * dw
                py = dy + ry * dh
                cx_edge = rx_box
                add_line(sl, px, py, cx_edge - 0.18, py, color=col, width_pt=2.0)
                add_line(sl, cx_edge - 0.18, py, cx_edge - 0.18, by + bh / 2, color=col, width_pt=2.0)
                add_line(sl, cx_edge - 0.18, by + bh / 2, cx_edge, by + bh / 2, color=col, width_pt=2.0)
                add_rect(sl, px - 0.075, py - 0.075, 0.15, 0.15, fill=col,
                         line_color=C_WHITE, line_pt=1.2, shape_type=MSO_SHAPE.OVAL)
                add_rect(sl, rx_box, by, box_w, bh, fill=C_WHITE, line_color=col, line_pt=1.5,
                         rounded=True, radius=0.06)
                add_rich_text(sl, rx_box + 0.12, by + 0.06, box_w - 0.24, bh - 0.12, [
                    [(head, 15, True, False, col)],
                    [(desc, 14, False, False, C_TEXT)],
                ], valign=MSO_ANCHOR.MIDDLE, line_spacing=1.12, margin=(0, 0, 0, 0))

        # Bottom caption reminder
        add_text(sl, 0.55, 6.66, SW_F - 1.10, 0.28,
                 f"Ảnh dự phòng: {shot_file}  •  Mật khẩu demo xem biến DEMO_DEFAULT_PASSWORD trong .env",
                 size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, margin=(0, 0, 0, 0))
        set_notes(sl, notes_text)

    # D1 (1:00 | TV1) – MH01
    build_demo_slide(
        "D1", "Trang công khai 4 phòng trống, chặn trùng SĐT đăng ký",
        "MH01_MHDatGiuCho.png", "Chưa đăng nhập → Trang đăng ký", "1:00", TV1,
        left_calls=[
            (0.22, 0.13, "Lọc giá & trạng thái", "Tách Public Storefront, không hiện sidebar.", C_NAVY),
            (0.20, 0.62, "Phòng trống P104–P304", "Mỗi tầng chừa sẵn 1 phòng trống minh họa.", C_TEAL),
        ],
        right_calls=[
            (0.88, 0.14, "Tìm phòng tức thời", "Lọc theo giá tối đa từ API no-store.", C_HCMUE_BLUE),
            (0.75, 0.52, "Đăng ký: 1 SĐT / 1 TK", "Khóa cứng role tenant; chặn trùng tenant101.", C_AMBER),
        ],
        crop_box=(0, 120, 1920, 860),
        notes_text=(
            "Chặng D1 (0:00–1:00) | Người demo: Nguyễn Văn Tuấn (TV1) | Tài khoản: Chưa đăng nhập → Đăng ký\n\n"
            "Thao tác trực tiếp:\n"
            "1. Mở trang chủ công khai: chỉ rõ giao diện Public Storefront không có thanh menu trái, lọc giá → "
            "thấy đúng 4 phòng trống P104, P204, P304, P404.\n"
            "2. Vào Đăng ký, nhập SĐT trùng của tenant101 → bị chặn lỗi 409 (chứng minh Partial Unique Index "
            "uq_users_normalized_phone — 1 SĐT/1 TK và khóa cứng role tenant).\n\n"
            "Lưu ý dự phòng: Nếu app trục trặc, thuyết minh trực tiếp trên ảnh MH01_MHDatGiuCho.png."
        )
    )

    # D2 (1:30 | TV1) – MH03
    build_demo_slide(
        "D2", "Đặt phòng 4 bước và cô lập dữ liệu chặt theo tầng",
        "MH03_MHLapHopDong.png", "staff1 (P103) → khach_chot3 (P303) → landlord (P403)", "1:30", TV1,
        left_calls=[
            (0.09, 0.18, "Menu theo vai trò", "Badge việc cần làm tự giảm sau mỗi bước.", C_NAVY),
            (0.28, 0.72, "Lịch xem P103 / P303", "NV đúng tầng chốt; khách điền hồ sơ CCCD.", C_TEAL),
        ],
        right_calls=[
            (0.80, 0.25, "Đóng dấu kích hoạt P403", "Chỉ Chủ trọ đóng dấu → phòng Đang thuê.", C_AMBER),
            (0.75, 0.69, "Chặn NV sai tầng", "staff1 chỉ thấy Tầng 1, không thấy HĐ/lương.", C_HCMUE_BLUE),
        ],
        crop_box=(0, 0, 1920, 1340),
        notes_text=(
            "Chặng D2 (1:00–2:30) | Người demo: Nguyễn Văn Tuấn (TV1) | Tài khoản: staff1 → khach_chot3 → landlord\n\n"
            "Thao tác trực tiếp:\n"
            "1. Đăng nhập staff1 (Tầng 1): chỉ rõ menu chỉ còn 5 mục, chỉ hiện phòng Tầng 1 → xác nhận dẫn xem & chốt P103 (Bước 2).\n"
            "2. Đăng nhập khach_chot3: mở phiếu P303, điền CCCD/địa chỉ/ngày thuê & gửi (Bước 3).\n"
            "3. Đăng nhập landlord: vào Hợp đồng & Đóng dấu, bấm Đóng dấu kích hoạt P403 (Bước 4) → phòng đổi sang Đang thuê, badge giảm ngay."
        )
    )

    # D3 (1:30 | TV1) – MH08
    build_demo_slide(
        "D3", "Chốt điện nước, thu tiền và nhắc nợ trực tiếp",
        "MH08_MHDoiSoatThuNgan.png", "staff3 (P302) → staff1 (P101, P102) → staff2 (P201)", "1:30", TV1,
        left_calls=[
            (0.08, 0.24, "Menu NV đúng tầng", "Cô lập managed_floor, chỉ thấy 5 mục.", C_NAVY),
            (0.28, 0.42, "Chờ đóng & Quá hạn", "Nhắc đóng tiền P201, quét quá hạn.", C_AMBER),
        ],
        right_calls=[
            (0.58, 0.50, "Xác nhận Tiền mặt", "Thu P102 trực tiếp, badge giảm tức thời.", C_TEAL),
            (0.84, 0.46, "Đã thu & Biên lai VietQR", "Phóng to biên lai P101 đối soát minh bạch.", C_HCMUE_BLUE),
        ],
        notes_text=(
            "Chặng D3 (2:30–4:00) | Người demo: Nguyễn Văn Tuấn (TV1) | Tài khoản: staff3 → staff1 → staff2\n\n"
            "Thao tác trực tiếp:\n"
            "1. Đăng nhập staff3: Ghi điện nước P302 (12/2026), nhập thử số mới < cũ → báo lỗi (rollback xóa ảnh MinIO); "
            "sau đó nhập đúng kèm ảnh công tơ để phát hành hóa đơn.\n"
            "2. Đăng nhập staff1: Thu tiền & Nhắc nợ → phóng to biên lai VietQR P101, bấm Đã nhận đủ; "
            "xác nhận thu Tiền mặt P102 → badge giảm ngay.\n"
            "3. Đăng nhập staff2: bấm Nhắc đóng tiền hóa đơn quá hạn P201 → bộ đếm nhắc nợ tăng."
        )
    )

    # D4 (1:30 | TV2) – MH12
    build_demo_slide(
        "D4", "Bảo trì 4 vai trò: duyệt giá 320.000đ, nghiệm thu ảnh",
        "MH12_MHDuyetChiPhiBaoTri.png", "landlord (320.000đ) → tech1 → staff2 (BT-P201-003)", "1:30", TV2,
        left_calls=[
            (0.26, 0.36, "Ảnh sự cố phòng P301", "Hiện trường rõ ràng ngay trên thẻ báo giá.", C_NAVY),
            (0.45, 0.70, "3 nút chọn bên chịu phí", "Chủ trả | Khách chịu (cộng HĐ) | Từ chối.", C_TEAL),
        ],
        right_calls=[
            (0.88, 0.36, "Tổng dự toán 320.000 đ", "Cộng tự động từ bảng vật tư KTV lập.", C_AMBER),
            (0.75, 0.56, "Liên thông sang UC06", "Nếu khách chịu, tự cộng vào hóa đơn sau.", C_HCMUE_BLUE),
        ],
        notes_text=(
            "Chặng D4 (4:00–5:30) | Người demo: Võ Tấn Thiện (TV2) | Tài khoản: landlord → tech1 → staff2\n\n"
            "Thao tác trực tiếp:\n"
            "1. Trên landlord: vào Duyệt chi phí sửa → mở thẻ báo giá 320.000đ → bấm Đồng ý (Khách chịu phí) hoặc (Chủ trọ trả).\n"
            "2. Đăng nhập tech1: vào Việc sửa chữa → tải ảnh hoàn thành cho phiếu được giao.\n"
            "3. Đăng nhập staff2: vào Điều phối & Duyệt sửa (Kanban 4 cột) → xem ảnh & bấm Duyệt hoàn thành phiếu BT-P201-003."
        )
    )

    # D5 (1:15 | TV2) – MH05
    build_demo_slide(
        "D5", "Gia hạn, thanh lý trừ cọc và quản trị vận hành",
        "MH05_MHThanhLyTraPhong.png", "landlord (P301, P401, staff1, khach_moi2)", "1:15", TV2,
        left_calls=[
            (0.32, 0.25, "Duyệt gia hạn P301", "Cập nhật ngày hết hạn mới tức thời.", C_NAVY),
            (0.38, 0.65, "Thanh lý trừ nợ vào cọc", "Tự tính tiền hoàn cọc (ca P401 còn nợ).", C_AMBER),
        ],
        right_calls=[
            (0.78, 0.56, "Xác nhận dọn phòng", "Ảnh vệ sinh bắt buộc trước khi mở trống.", C_TEAL),
        ],
        crop_box=(0, 0, 1920, 1650),
        notes_text=(
            "Chặng D5 (5:30–6:45) | Người demo: Võ Tấn Thiện (TV2) | Tài khoản: landlord\n\n"
            "Thao tác trực tiếp:\n"
            "1. Gia hạn & Trả phòng: duyệt gia hạn P301; mở thanh lý P401 (đang nợ hóa đơn) → chỉ rõ tự trừ công nợ vào cọc.\n"
            "2. Giao việc nhân viên (UC14): kéo–thả 1 thẻ việc trên Kanban 4 cột hoặc sang nhân viên khác.\n"
            "3. Lương nhân viên: thanh toán lương tháng 12/2026 cho staff1.\n"
            "4. Tài khoản & Nhân sự: xóa thử khach_moi2 (được phép); giải thích chặn xóa NV/khách đang thuê & khóa role."
        )
    )

    # D6 (1:15 | TV2) – MH15_Unified_Inspector_3Kho
    build_demo_slide(
        "D6", "Hồ sơ hợp nhất 3 kho và tìm kiếm từ khóa \"R32\"",
        "MH15_Unified_Inspector_3Kho.png", "landlord (Hôm nay cần làm) + Terminal", "1:15", TV2,
        left_calls=[
            (0.24, 0.20, "Hợp nhất không JSON thô", "Hiển thị thẻ tiếng Việt trực quan cho Chủ trọ.", C_NAVY),
            (0.30, 0.85, "Chi tiết khoản thu", "Tách phòng, điện, nước từ InvoiceItem.", C_TEAL),
        ],
        right_calls=[
            (0.84, 0.20, "Số liệu lõi PostgreSQL", "Đồng bộ hóa đơn đã thu phòng P101 (4.398.000đ).", C_HCMUE_BLUE),
            (0.75, 0.62, "Mongo Text Index \"R32\"", "Tìm lịch sử vật tư & ảnh MinIO hết hạn 600s.", C_AMBER),
        ],
        notes_text=(
            "Chặng D6 (6:45–8:00) | Người demo: Võ Tấn Thiện (TV2) | Tài khoản: landlord + Terminal\n\n"
            "Thao tác trực tiếp:\n"
            "1. Mở đầu menu Hôm nay cần làm: doanh thu, chi phí sửa, lương, biểu đồ SVG & cảnh báo P203 chờ dọn > 48h.\n"
            "2. Mở Hồ sơ chi tiết hợp nhất 3 kho (P101 hoặc BT-P201-003): ghép live PG + dòng thời gian Mongo + ảnh MinIO.\n"
            "3. Gõ \"R32\" vào ô tìm kiếm phi cấu trúc → trả kết quả từ MongoDB Text Index.\n"
            "4. (15s cuối) Mở terminal (hoặc test_results.png) chốt 11/11 Pass → quay lại Slide 13."
        )
    )

    # =========================================================================
    # SLIDE 13: KẾT LUẬN (0:40 | TV2, SAU DEMO) – K2 (3 cards + Q&A banner)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "05 | KẾT LUẬN",
                 "Tổng kết kết quả đạt được, hạn chế thực tế và hướng phát triển",
                 "13/13", f"{TV2} • 0:40")
    c_cards = [
        ("Kết quả đạt được", "HOÀN THÀNH", C_TEAL, C_TEAL_TINT, [
            "• Đủ UML 3 tầng, 12 bảng, 6 RBTV",
            "• Web 4 vai trò, 16 phòng, 3 kho",
            "• 11/11 tự động & 10/10 UX",
        ]),
        ("Hạn chế hiện tại", "MINH BẠCH", C_AMBER, C_AMBER_TINT, [
            "• Đối soát biên lai CK thủ công",
            "• Chưa đẩy tin Zalo / Email",
            "• Mới hỗ trợ 1 cơ sở đơn lẻ",
        ]),
        ("Hướng phát triển", "MỞ RỘNG", C_NAVY, C_NAVY_TINT, [
            "• Webhook ngân hàng gạch nợ",
            "• OCR đọc chỉ số công tơ ảnh",
            "• Đa chi nhánh & ký HĐ điện tử",
        ]),
    ]
    cw, gap = 3.84, 0.355
    for i, (ht, sb, acc, tint, lines) in enumerate(c_cards):
        add_k2_card(s, 0.55 + i * (cw + gap), 1.60, cw, 3.80, ht, sb, lines, accent=acc, tint=tint)

    # Thank you & Q&A banner
    add_rect(s, 0.55, 5.68, SW_F - 1.10, 1.08, fill=C_NAVY, rounded=True, radius=0.14)
    # White rounded pill container for HCMUE logo inside banner
    add_rect(s, 0.80, 5.82, 1.72, 0.80, fill=C_WHITE, rounded=True, radius=0.16)
    s.shapes.add_picture(LOGO, Inches(0.88), Inches(5.86), height=Inches(0.72))
    add_rich_text(s, 2.72, 5.76, 9.75, 0.92, [
        [("CẢM ƠN THẦY VÀ CÁC BẠN ĐÃ LẮNG NGHE", 24, True, False, C_WHITE)],
        [("Mời Thầy và các bạn đặt câu hỏi (Q&A) • Dự phòng: tab landlord & MinIO Console", 15, False, False, RGBColor(0xDB, 0xEA, 0xFE))],
    ], align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE, line_spacing=1.18, margin=(0, 0, 0, 0))
    set_notes(s, (
        "Người trình bày: Võ Tấn Thiện (TV2) | Thời lượng: 0:40 (sau khi kết thúc 8 phút Demo)\n\n"
        "Để kết thúc, đề tài đã hoàn thành trọn vẹn từ khảo sát, mô hình hóa UML 3 tầng, thiết kế CSDL 12 bảng "
        "kèm 6 RBTV đến ứng dụng Web đa kho dữ liệu vượt qua 11/11 kiểm thử tự động và 10/10 kịch bản UX. "
        "Ba hạn chế chính: đối soát ảnh chuyển khoản thủ công, chưa gửi Zalo/Email và mới ở quy mô 1 cơ sở. "
        "Hướng phát triển: webhook ngân hàng, OCR đọc đồng hồ điện nước, đa chi nhánh và hợp đồng điện tử.\n\n"
        "Nhóm em xin chân thành cảm ơn Thầy và các bạn đã lắng nghe, rất mong nhận được góp ý và câu hỏi ạ!"
    ))

    # =========================================================================
    # APPENDIX A1: SƠ ĐỒ LỚP PHÂN TÍCH (Hinh_2_15)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "PHỤ LỤC A1 | SƠ ĐỒ LỚP PHÂN TÍCH",
                 "Mô hình lớp phân tích độc lập công nghệ làm gốc cho thiết kế",
                 "A1", "Phụ lục tham khảo", badge_bg=C_MUTED)
    add_picture_fit(s, os.path.join(DIAGS, "Hinh_2_15_SoDoLop_PhanTich.png"),
                    0.55, 1.50, 8.60, 4.95, trim=True, border=C_BORDER, border_pt=1.0)
    add_text(s, 0.55, 6.48, 8.60, 0.34, "Hinh_2_15: Sơ đồ lớp mức phân tích (Analysis Class Diagram)",
             size_pt=14, italic=True, color=C_MUTED, align=PP_ALIGN.CENTER, margin=(0, 0, 0, 0))
    add_k1_item(s, 9.40, 1.80, 3.38, 1.38, "1", "Kế thừa NguoiDung",
                "4 lớp con riêng biệt theo đúng nghiệp vụ nhà trọ.", C_NAVY, body_size=17)
    add_k1_item(s, 9.40, 3.34, 3.38, 1.38, "2", "BangGiaDichVu",
                "Tách đơn giá điện, nước, rác, internet thành lớp.", C_TEAL, body_size=17)
    add_k1_item(s, 9.40, 4.88, 3.38, 1.38, "3", "Cơ sở cho Hinh_3_18",
                "Sau đó tinh chỉnh gộp User + RoleEnum khi thiết kế.", C_AMBER, body_size=17)
    set_notes(s, (
        "Phụ lục A1 – Dùng khi giảng viên hỏi về quá trình chuyển đổi từ mức Phân tích sang Thiết kế.\n"
        "Ở mức phân tích (Hinh_2_15), nhóm giữ nguyên 4 lớp con kế thừa từ NguoiDung để phản ánh đúng "
        "vai trò nghiệp vụ, độc lập với DBMS hay công nghệ lưu trữ."
    ))

    # =========================================================================
    # APPENDIX A2: ĐẶC TẢ UC06 (trích nguyên văn từ tab:uc06 trong báo cáo LaTeX)
    # =========================================================================
    s = prs.slides.add_slide(blank)
    setup_chrome(s, "PHỤ LỤC A2 | ĐẶC TẢ UC06",
                 "Đặc tả ChotDienNuocVaPhatHanhHD (trích báo cáo – Bảng tab:uc06)",
                 "A2", "Phụ lục tham khảo", badge_bg=C_MUTED)
    rows_spec = [
        ("Tên Use-Case", "ChotDienNuocVaPhatHanhHD (UC06 – Chốt chỉ số điện nước & Phát hành hóa đơn)"),
        ("Tác nhân / Liên quan", "Nhân viên vận hành  •  Liên quan: UC07, UC12"),
        ("Tóm tắt", "Ghi chỉ số điện nước kèm ảnh đồng hồ; tự động tính tiền phòng, điện nước, dịch vụ và cộng phí bảo trì người thuê trọ chịu."),
        ("Dòng sự kiện chính", "1. Chọn phòng đang thuê, kỳ hóa đơn, nhập chỉ số mới và đính kèm ảnh đồng hồ.\n2. Hệ thống kiểm tra chỉ số mới không nhỏ hơn chỉ số cũ.\n3. Tính tổng tiền (gồm phụ phí bảo trì khách chịu nếu có) và phát hành hóa đơn."),
        ("Sự kiện phụ (A2.1)", "Chỉ số mới nhỏ hơn cũ hoặc trùng kỳ → thông báo kiểm tra lại, hủy giao dịch và xóa ảnh vừa tải lên."),
        ("Tiền / Hậu điều kiện", "Tiền: Đã đăng nhập NV vận hành; phòng có HĐ hiệu lực.\nHậu: Chỉ số công tơ và hóa đơn kỳ mới được phát hành đầy đủ."),
    ]
    tbl_shape = s.shapes.add_table(len(rows_spec), 2, Inches(0.55), Inches(1.52), Inches(12.23), Inches(5.15))
    tbl = tbl_shape.table
    tbl.columns[0].width = Inches(2.90)
    tbl.columns[1].width = Inches(9.33)
    for ri, (k, v) in enumerate(rows_spec):
        c0, c1 = tbl.cell(ri, 0), tbl.cell(ri, 1)
        c0.fill.solid()
        c0.fill.fore_color.rgb = C_NAVY if ri == 0 else C_NAVY_TINT
        c1.fill.solid()
        c1.fill.fore_color.rgb = C_NAVY if ri == 0 else (C_WHITE if ri % 2 == 1 else C_BG_SOFT)
        for c, txt, is_key in ((c0, k, True), (c1, v, False)):
            c.vertical_anchor = MSO_ANCHOR.MIDDLE
            c.margin_left = Inches(0.14)
            c.margin_right = Inches(0.14)
            c.margin_top = Inches(0.08)
            c.margin_bottom = Inches(0.08)
            tf = c.text_frame
            tf.word_wrap = True
            for li, line in enumerate(txt.split("\n")):
                p = tf.paragraphs[0] if li == 0 else tf.add_paragraph()
                p.line_spacing = 1.15
                r = p.add_run()
                r.text = line
                if ri == 0:
                    set_font(r, 15, bold=True, color=C_WHITE)
                else:
                    set_font(r, 15 if is_key else 15, bold=is_key,
                             color=C_NAVY if is_key else C_TEXT)
    set_notes(s, (
        "Phụ lục A2 – Trích từ bảng đặc tả tab:uc06 trong báo cáo BaoCao_PTTKHDT_QuanLyPhongTroX.tex.\n"
        "Nhánh sự kiện phụ A2.1 ánh xạ trực tiếp sang khung alt rollback xóa tệp MinIO ở Slide 9b (Hinh_3_30) "
        "và Đoạn mã 4.2 trong Chương 4."
    ))

    prs.save(OUT_PPTX)
    print(f"SUCCESS: Generated {OUT_PPTX} ({len(prs.slides)} slides, {os.path.getsize(OUT_PPTX):,} bytes)")


if __name__ == "__main__":
    build_deck()

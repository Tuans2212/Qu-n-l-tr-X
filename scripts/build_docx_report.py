# -*- coding: utf-8 -*-
"""
Biên soạn Báo cáo Tiểu luận học thuật chuẩn HCMUE 2026 (2-pass: tự động lấy số trang thật từ PDF).
Đề tài: PHÂN TÍCH, THIẾT KẾ VÀ XÂY DỰNG HỆ THỐNG QUẢN LÝ PHÒNG TRỌ X
Đầu ra: BaoCao_PTTKHDT_QuanLyPhongTroX.docx + BaoCao_PTTKHDT_QuanLyPhongTroX.pdf
"""

import os
import re
import json
import sys
import subprocess
from docx import Document
from docx.shared import Cm, Pt, Mm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls
from PIL import Image

BASE = "/Users/zitdumb/Downloads/OneDrive_1_10-18-2026/QuanLyPhongTroX_PTTKHDT_2026"
DIAG_DIR = os.path.join(BASE, "report_assets/diagrams")
SHOT_DIR = os.path.join(BASE, "report_assets/screenshots")
LOGO_PATH = os.path.join(BASE, "report_assets/hcmue_logo.png")
OUT_DOCX = os.path.join(BASE, "BaoCao_PTTKHDT_QuanLyPhongTroX.docx")
PAGE_MAP_JSON = os.path.join(BASE, "scripts/page_map.json")

# ============================================================================
# OOXML HELPERS
# ============================================================================
def set_run_font(run, name="Times New Roman", size_pt=13, bold=False, italic=False, underline=False, color_rgb=None):
    run.font.name = name
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    run.underline = underline
    if color_rgb:
        run.font.color.rgb = RGBColor(*color_rgb)
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rFonts.set(qn(attr), name)

def set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, line_spacing=1.3, before=6, after=6, keep_with_next=False):
    p.alignment = align
    pf = p.paragraph_format
    pf.line_spacing = line_spacing
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.keep_with_next = keep_with_next

def add_field(p, field_instr, size_pt=12, bold=False, italic=False, cached_text="1"):
    for kind, val in [("begin", None), ("instr", field_instr), ("separate", None), ("text", str(cached_text)), ("end", None)]:
        r = p.add_run()
        set_run_font(r, size_pt=size_pt, bold=bold, italic=italic)
        if kind in ("begin", "separate", "end"):
            el = OxmlElement("w:fldChar")
            el.set(qn("w:fldCharType"), kind)
            r._r.append(el)
        elif kind == "instr":
            it = OxmlElement("w:instrText")
            it.set(qn("xml:space"), "preserve")
            it.text = f" {val} "
            r._r.append(it)
        else:
            r.text = val

def add_dot_leader_line(doc, label, page_num_str, indent_cm=0.0, bold=False, size_pt=11.5, space_v=1.2, line_spacing=1.18):
    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=line_spacing, before=space_v, after=space_v)
    p.paragraph_format.left_indent = Cm(indent_cm)
    p.paragraph_format.right_indent = Cm(0.8)
    pPr = p._p.get_or_add_pPr()
    tabs = parse_xml(f'<w:tabs {nsdecls("w")}><w:tab w:val="right" w:leader="dot" w:pos="8788"/></w:tabs>')
    pPr.append(tabs)
    rl = p.add_run(label)
    set_run_font(rl, size_pt=size_pt, bold=bold)
    rt = p.add_run("\t")
    set_run_font(rt, size_pt=size_pt, bold=bold)
    rp = p.add_run(str(page_num_str))
    set_run_font(rp, size_pt=size_pt, bold=bold)
    return p

def remove_page_borders(sec):
    sectPr = sec._sectPr
    old = sectPr.find(qn("w:pgBorders"))
    if old is not None:
        sectPr.remove(old)
    sectPr.append(parse_xml(
        f'<w:pgBorders {nsdecls("w")} w:offsetFrom="page">'
        '<w:top w:val="none"/><w:left w:val="none"/>'
        '<w:bottom w:val="none"/><w:right w:val="none"/>'
        '</w:pgBorders>'
    ))

def set_portrait(sec):
    sec.orientation = WD_ORIENT.PORTRAIT
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Cm(3.0)
    sec.bottom_margin = Cm(3.0)
    sec.left_margin = Cm(3.5)
    sec.right_margin = Cm(2.0)
    sec.header_distance = Cm(1.5)
    sec.footer_distance = Cm(1.5)

def set_landscape(sec):
    sec.orientation = WD_ORIENT.LANDSCAPE
    sec.page_width = Mm(297)
    sec.page_height = Mm(210)
    sec.top_margin = Cm(3.5)
    sec.bottom_margin = Cm(2.0)
    sec.left_margin = Cm(3.0)
    sec.right_margin = Cm(3.0)
    sec.header_distance = Cm(1.4)
    sec.footer_distance = Cm(1.2)

def configure_header_page_num(sec, show=True, restart_at_one=False):
    sec.header.is_linked_to_previous = False
    sec.footer.is_linked_to_previous = False
    p = sec.header.paragraphs[0]
    p.text = ""
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, line_spacing=1.0, before=0, after=0)
    if show:
        add_field(p, "PAGE", size_pt=12)
    sectPr = sec._sectPr
    pg = sectPr.find(qn("w:pgNumType"))
    if restart_at_one:
        if pg is None:
            pg = OxmlElement("w:pgNumType")
            sectPr.append(pg)
        pg.set(qn("w:start"), "1")
    elif pg is not None:
        sectPr.remove(pg)

def add_body_p(doc, text, bold_prefix=None, space_after=6, align=WD_ALIGN_PARAGRAPH.JUSTIFY):
    p = doc.add_paragraph()
    set_para_fmt(p, align=align, line_spacing=1.3, before=5, after=space_after)
    if bold_prefix:
        set_run_font(p.add_run(bold_prefix), size_pt=13, bold=True)
    set_run_font(p.add_run(text), size_pt=13)
    return p

def add_bullet(doc, text, bold_prefix=None, size_pt=13, space_v=2.5):
    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, line_spacing=1.28, before=space_v, after=space_v)
    p.paragraph_format.left_indent = Cm(0.75)
    p.paragraph_format.first_line_indent = Cm(-0.35)
    set_run_font(p.add_run("–  "), size_pt=size_pt)
    if bold_prefix:
        set_run_font(p.add_run(bold_prefix), size_pt=size_pt, bold=True)
    set_run_font(p.add_run(text), size_pt=size_pt)
    return p

def add_numbered_step(doc, num_label, text, size_pt=12.5):
    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, line_spacing=1.24, before=1.8, after=1.8)
    p.paragraph_format.left_indent = Cm(0.85)
    p.paragraph_format.first_line_indent = Cm(-0.55)
    set_run_font(p.add_run(f"{num_label} "), size_pt=size_pt, bold=True)
    set_run_font(p.add_run(text), size_pt=size_pt)
    return p

def add_special_title(doc, text, new_page=False):
    if new_page:
        doc.add_page_break()
    p = doc.add_paragraph()
    p.style = doc.styles["Heading 1"]
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, line_spacing=1.3, before=6, after=10, keep_with_next=True)
    set_run_font(p.add_run(text.upper()), size_pt=18, bold=True, color_rgb=(0, 0, 0))
    return p

def add_chapter_heading(doc, num_label, title_text, page_break=True):
    if page_break:
        doc.add_page_break()
    p1 = doc.add_paragraph()
    set_para_fmt(p1, align=WD_ALIGN_PARAGRAPH.CENTER, line_spacing=1.3, before=6, after=3, keep_with_next=True)
    set_run_font(p1.add_run(num_label.upper()), size_pt=16, bold=True, color_rgb=(0, 0, 0))
    p2 = doc.add_paragraph()
    p2.style = doc.styles["Heading 1"]
    set_para_fmt(p2, align=WD_ALIGN_PARAGRAPH.CENTER, line_spacing=1.3, before=2, after=12, keep_with_next=True)
    set_run_font(p2.add_run(title_text.upper()), size_pt=18, bold=True, color_rgb=(0, 0, 0))

def add_h1(doc, text):
    p = doc.add_paragraph()
    p.style = doc.styles["Heading 2"]
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.3, before=10, after=5, keep_with_next=True)
    set_run_font(p.add_run(text.upper()), size_pt=13, bold=True, color_rgb=(0, 0, 0))
    return p

def add_h2(doc, text):
    p = doc.add_paragraph()
    p.style = doc.styles["Heading 3"]
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.3, before=8, after=3, keep_with_next=True)
    set_run_font(p.add_run(text), size_pt=13, bold=True, color_rgb=(0, 0, 0))
    return p

def add_sub_italic(doc, text):
    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.25, before=6, after=3, keep_with_next=True)
    set_run_font(p.add_run(text), size_pt=12.5, bold=True, italic=True, color_rgb=(30, 58, 138))
    return p

def set_cell_bg(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>'))

def set_cell_borders(cell, color="94A3B8", sz="4"):
    tcPr = cell._tc.get_or_add_tcPr()
    tcPr.append(parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        '</w:tcBorders>'
    ))

def set_table_caption(doc, caption_text, align=WD_ALIGN_PARAGRAPH.LEFT):
    pc = doc.add_paragraph()
    set_para_fmt(pc, align=align, line_spacing=1.2, before=8, after=3, keep_with_next=True)
    set_run_font(pc.add_run(caption_text), size_pt=12, bold=True)
    return pc

def set_table_fixed_widths(tbl, col_widths_cm):
    tblPr = tbl._tbl.tblPr
    total_tw = int(sum(col_widths_cm) * 566.929)
    tblW = tblPr.find(qn("w:tblW"))
    if tblW is None:
        tblW = OxmlElement("w:tblW")
        tblPr.append(tblW)
    tblW.set(qn("w:w"), str(total_tw))
    tblW.set(qn("w:type"), "dxa")
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tblPr.append(layout)
    tblGrid = tbl._tbl.tblGrid
    if tblGrid is not None:
        for child in list(tblGrid):
            tblGrid.remove(child)
        for cw in col_widths_cm:
            gc = OxmlElement("w:gridCol")
            gc.set(qn("w:w"), str(int(cw * 566.929)))
            tblGrid.append(gc)

def add_styled_table(doc, caption_text, headers, rows, col_widths_cm=None, font_size=10.5, header_bg="E8EEF5", header_dark=True, caption_align=WD_ALIGN_PARAGRAPH.LEFT, add_spacer=True):
    if caption_text:
        set_table_caption(doc, caption_text, align=caption_align)

    tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
    tbl.style = "Table Grid"
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    if col_widths_cm:
        set_table_fixed_widths(tbl, col_widths_cm)

    hdr_cells = tbl.rows[0].cells
    for i, h in enumerate(headers):
        hdr_cells[i].text = ""
        set_cell_bg(hdr_cells[i], header_bg)
        hdr_cells[i].vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = hdr_cells[i].paragraphs[0]
        set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER if len(h) < 16 else WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.15, before=3, after=3)
        tc = (15, 23, 42) if header_dark else (255, 255, 255)
        set_run_font(p.add_run(h), size_pt=font_size, bold=True, color_rgb=tc)
        if col_widths_cm:
            hdr_cells[i].width = Cm(col_widths_cm[i])
    tbl.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:tblHeader"))

    for ri, row in enumerate(rows):
        cells = tbl.rows[ri + 1].cells
        bg = "F8FAFC" if ri % 2 == 1 else None
        for ci, val in enumerate(row):
            cells[ci].text = ""
            if bg:
                set_cell_bg(cells[ci], bg)
            cells[ci].vertical_alignment = WD_ALIGN_VERTICAL.TOP
            p = cells[ci].paragraphs[0]
            al = WD_ALIGN_PARAGRAPH.CENTER if (ci == 0 and str(val).isdigit()) else WD_ALIGN_PARAGRAPH.LEFT
            set_para_fmt(p, align=al, line_spacing=1.16, before=2.5, after=2.5)
            set_run_font(p.add_run(str(val)), size_pt=font_size, bold=(ci == 0 and len(str(val)) < 24 and not str(val).isdigit()))
            if col_widths_cm:
                cells[ci].width = Cm(col_widths_cm[ci])
        tbl.rows[ri + 1]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))

    if add_spacer:
        sp = doc.add_paragraph()
        set_para_fmt(sp, before=0, after=2, line_spacing=1.0)
    return tbl

def add_spec_table(doc, caption_text, pairs, col_widths_cm=(3.8, 11.7), font_size=10.2, first_bg="EDF2F7", add_spacer=True):
    """Bảng đặc tả Use-Case theo mẫu học thuật: KHÔNG có dòng header thừa 'Trường thông tin | Nội dung'."""
    set_table_caption(doc, caption_text, align=WD_ALIGN_PARAGRAPH.LEFT)
    tbl = doc.add_table(rows=len(pairs), cols=2)
    tbl.style = "Table Grid"
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    set_table_fixed_widths(tbl, list(col_widths_cm))
    for ri, (k, v) in enumerate(pairs):
        c0, c1 = tbl.rows[ri].cells
        c0.width = Cm(col_widths_cm[0])
        c1.width = Cm(col_widths_cm[1])
        c0.vertical_alignment = WD_ALIGN_VERTICAL.TOP
        c1.vertical_alignment = WD_ALIGN_VERTICAL.TOP
        if ri == 0:
            set_cell_bg(c0, first_bg)
            set_cell_bg(c1, first_bg)
            tbl.rows[ri]._tr.get_or_add_trPr().append(OxmlElement("w:tblHeader"))
        p0 = c0.paragraphs[0]
        set_para_fmt(p0, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.16, before=2.5, after=2.5)
        set_run_font(p0.add_run(k), size_pt=font_size, bold=True)
        p1 = c1.paragraphs[0]
        set_para_fmt(p1, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.16, before=2.5, after=2.5)
        set_run_font(p1.add_run(v), size_pt=font_size, bold=(ri == 0))
        tbl.rows[ri]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
    if add_spacer:
        sp = doc.add_paragraph()
        set_para_fmt(sp, before=0, after=2, line_spacing=1.0)
    return tbl

def add_rbtv_table(doc, caption_text, title_bar, statement, context, predicate_lines, impact_rows):
    """Bảng đặc tả RBTV chuẩn học thuật: Phát biểu | Bối cảnh | Nội dung (Biểu thức tân từ) | Bảng tầm ảnh hưởng 4 cột."""
    set_table_caption(doc, caption_text, align=WD_ALIGN_PARAGRAPH.LEFT)
    total_rows = 5 + len(impact_rows)
    widths = [3.6, 1.5, 1.5, 8.9]  # sum = 15.5 cm
    tbl = doc.add_table(rows=total_rows, cols=4)
    tbl.style = "Table Grid"
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    set_table_fixed_widths(tbl, widths)

    # Row 0: Merged title bar
    r0 = tbl.rows[0].cells[0].merge(tbl.rows[0].cells[3])
    set_cell_bg(r0, "E8EEF5")
    p = r0.paragraphs[0]
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.15, before=3, after=3)
    set_run_font(p.add_run(title_bar), size_pt=10.5, bold=True)
    tbl.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:tblHeader"))

    # Row 1: Phát biểu | Row 2: Bối cảnh | Row 3: Nội dung (Biểu thức tân từ)
    for ri, (label, content, is_math) in enumerate([
        ("Phát biểu", statement, False),
        ("Bối cảnh", context, False),
        ("Nội dung\n(Biểu thức tân từ)", predicate_lines, True),
    ], start=1):
        c0 = tbl.rows[ri].cells[0]
        c_val = tbl.rows[ri].cells[1].merge(tbl.rows[ri].cells[3])
        c0.width = Cm(widths[0])
        c_val.width = Cm(sum(widths[1:]))
        c0.vertical_alignment = WD_ALIGN_VERTICAL.CENTER if ri != 3 else WD_ALIGN_VERTICAL.TOP
        c_val.vertical_alignment = WD_ALIGN_VERTICAL.TOP
        p0 = c0.paragraphs[0]
        set_para_fmt(p0, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.15, before=2.5, after=2.5)
        set_run_font(p0.add_run(label), size_pt=10.0, bold=True)
        pv = c_val.paragraphs[0]
        set_para_fmt(pv, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.22, before=3, after=3)
        set_run_font(pv.add_run(content), name="Times New Roman", size_pt=9.6 if is_math else 10.0, italic=False)
        tbl.rows[ri]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))

    # Row 4: Sub-header for Bảng tầm ảnh hưởng (4 columns!)
    hdrs = ["Bảng tầm ảnh hưởng\n(Quan hệ)", "Thêm", "Xóa", "Sửa (Thuộc tính bị tác động)"]
    for ci, h in enumerate(hdrs):
        c = tbl.rows[4].cells[ci]
        set_cell_bg(c, "EDF2F7")
        c.width = Cm(widths[ci])
        c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = c.paragraphs[0]
        set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER if ci in (1, 2) else WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.12, before=2.5, after=2.5)
        set_run_font(p.add_run(h), size_pt=9.6, bold=True)
    tbl.rows[4]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))

    for idx, (rel, ins, dele, upd) in enumerate(impact_rows):
        ri = 5 + idx
        vals = [rel, ins, dele, upd]
        for ci, val in enumerate(vals):
            c = tbl.rows[ri].cells[ci]
            c.width = Cm(widths[ci])
            c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = c.paragraphs[0]
            set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER if ci in (1, 2) else WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.14, before=2.2, after=2.2)
            set_run_font(p.add_run(val), size_pt=9.4, bold=(ci == 0))
        tbl.rows[ri]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))

    sp = doc.add_paragraph()
    set_para_fmt(sp, before=0, after=3, line_spacing=1.0)
    return tbl

def add_relational_schema_line(doc, table_name, cols):
    """In lược đồ quan hệ chuẩn: TENBANG (PK gạch chân in đậm, #FK in nghiêng, thuộc tính thường)."""
    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.22, before=1.5, after=1.5)
    p.paragraph_format.left_indent = Cm(0.55)
    p.paragraph_format.first_line_indent = Cm(-0.3)
    set_run_font(p.add_run("–  "), size_pt=11.0)
    set_run_font(p.add_run(f"{table_name.upper()} ("), size_pt=11.0, bold=True)
    for i, (cname, kind) in enumerate(cols):
        if i > 0:
            set_run_font(p.add_run(", "), size_pt=11.0)
        if kind == "PK":
            set_run_font(p.add_run(cname), size_pt=11.0, bold=True, underline=True)
        elif kind == "FK":
            set_run_font(p.add_run(f"#{cname}"), size_pt=11.0, italic=True)
        else:
            set_run_font(p.add_run(cname), size_pt=11.0)
    set_run_font(p.add_run(")"), size_pt=11.0, bold=True)

def add_figure_caption(doc, chap_num, fig_num, desc, keep_next=False):
    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, line_spacing=1.18, before=3, after=6, keep_with_next=keep_next)
    set_run_font(p.add_run(f"Hình {chap_num}.{fig_num}: {desc}"), size_pt=11.8, bold=True, italic=True)
    return p

def add_portrait_figure(doc, img_path, chap_num, fig_num, desc, width_cm=15.0, max_height_cm=17.5):
    with Image.open(img_path) as im:
        iw, ih = im.size
    ratio = ih / iw
    w = width_cm
    h = w * ratio
    if h > max_height_cm:
        h = max_height_cm
        w = h / ratio
    pi = doc.add_paragraph()
    set_para_fmt(pi, align=WD_ALIGN_PARAGRAPH.CENTER, line_spacing=1.0, before=5, after=2, keep_with_next=True)
    pi.add_run().add_picture(img_path, width=Cm(w))
    add_figure_caption(doc, chap_num, fig_num, desc)

def add_landscape_block(doc, items):
    """Đặt 1 hoặc nhiều sơ đồ lớn liên tiếp trong 1 Landscape Section duy nhất (không có phụ đề thừa dưới tên hình)."""
    sec_land = doc.add_section(WD_SECTION.NEW_PAGE)
    set_landscape(sec_land)
    remove_page_borders(sec_land)
    configure_header_page_num(sec_land, show=True, restart_at_one=False)

    for idx, (img_path, chap_num, fig_num, desc) in enumerate(items):
        if idx > 0:
            doc.add_page_break()
        with Image.open(img_path) as im:
            iw, ih = im.size
        max_w = 23.3
        max_h = 13.7
        ratio = ih / iw
        w = max_w
        h = w * ratio
        if h > max_h:
            h = max_h
            w = h / ratio
        pi = doc.add_paragraph()
        set_para_fmt(pi, align=WD_ALIGN_PARAGRAPH.CENTER, line_spacing=1.0, before=2, after=2, keep_with_next=True)
        pi.add_run().add_picture(img_path, width=Cm(w))
        add_figure_caption(doc, chap_num, fig_num, desc)

    sec_port = doc.add_section(WD_SECTION.NEW_PAGE)
    set_portrait(sec_port)
    remove_page_borders(sec_port)
    configure_header_page_num(sec_port, show=True, restart_at_one=False)

def add_code_block(doc, title, code_text):
    pt = doc.add_paragraph()
    set_para_fmt(pt, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.15, before=6, after=2, keep_with_next=True)
    set_run_font(pt.add_run(title), size_pt=11.8, bold=True, italic=True)
    tbl = doc.add_table(rows=1, cols=1)
    tbl.style = "Table Grid"
    cell = tbl.rows[0].cells[0]
    set_cell_bg(cell, "F1F5F9")
    set_table_fixed_widths(tbl, [15.5])
    cell.width = Cm(15.5)
    p = cell.paragraphs[0]
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.LEFT, line_spacing=1.1, before=4, after=4)
    set_run_font(p.add_run(code_text.strip()), name="Courier New", size_pt=8.7, color_rgb=(15, 23, 42))
    sp = doc.add_paragraph()
    set_para_fmt(sp, before=0, after=3, line_spacing=1.0)

def build(page_map=None):
    pm = page_map or {}
    pg = lambda key, default="1": str(pm.get(key, default))

    doc = Document()
    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(13)
    set_para_fmt(normal, align=WD_ALIGN_PARAGRAPH.JUSTIFY, line_spacing=1.3, before=5, after=5)
    for st_name, sz in [("Heading 1", 18), ("Heading 2", 13), ("Heading 3", 13)]:
        st = doc.styles[st_name]
        st.font.name = "Times New Roman"
        st.font.size = Pt(sz)
        st.font.bold = True
        st.font.color.rgb = RGBColor(0, 0, 0)

    # ========================================================================
    # TRANG BÌA (Logo ĐHSP TP.HCM + đầy đủ thông tin GVHD & SVTH)
    # ========================================================================
    sec0 = doc.sections[0]
    set_portrait(sec0)
    configure_header_page_num(sec0, show=False, restart_at_one=False)
    sec0._sectPr.append(parse_xml(
        f'<w:pgBorders {nsdecls("w")} w:offsetFrom="page" w:display="firstPage">'
        '<w:top w:val="double" w:sz="12" w:space="24" w:color="1E3A8A"/>'
        '<w:left w:val="double" w:sz="12" w:space="24" w:color="1E3A8A"/>'
        '<w:bottom w:val="double" w:sz="12" w:space="24" w:color="1E3A8A"/>'
        '<w:right w:val="double" w:sz="12" w:space="24" w:color="1E3A8A"/>'
        '</w:pgBorders>'
    ))

    def cover_line(text, size=14, bold=True, sb=0, sa=3, color=(0, 0, 0)):
        p = doc.add_paragraph()
        set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, line_spacing=1.22, before=sb, after=sa)
        set_run_font(p.add_run(text), size_pt=size, bold=bold, color_rgb=color)

    cover_line("BỘ GIÁO DỤC VÀ ĐÀO TẠO", 14, True, 6, 2)
    cover_line("TRƯỜNG ĐẠI HỌC SƯ PHẠM TP.HCM", 15, True, 2, 2)
    cover_line("KHOA CÔNG NGHỆ THÔNG TIN", 14, True, 2, 4)
    cover_line("❖  ❖  ❖", 12, False, 4, 18, (30, 58, 138))

    if os.path.exists(LOGO_PATH):
        pl = doc.add_paragraph()
        set_para_fmt(pl, align=WD_ALIGN_PARAGRAPH.CENTER, line_spacing=1.0, before=6, after=22)
        pl.add_run().add_picture(LOGO_PATH, width=Cm(5.6))

    cover_line("TIỂU LUẬN HỌC PHẦN", 18, True, 12, 4)
    cover_line("PHÂN TÍCH THIẾT KẾ HƯỚNG ĐỐI TƯỢNG", 18, True, 2, 28, (30, 58, 138))
    cover_line("ĐỀ TÀI:", 14.5, True, 10, 6)
    cover_line("PHÂN TÍCH, THIẾT KẾ VÀ XÂY DỰNG", 17.5, True, 2, 3, (139, 30, 36))
    cover_line("HỆ THỐNG QUẢN LÝ PHÒNG TRỌ X", 18.5, True, 2, 36, (139, 30, 36))

    info_tbl = doc.add_table(rows=3, cols=2)
    info_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_fixed_widths(info_tbl, [5.6, 8.6])
    for i, (k, v, is_bold_v) in enumerate([
        ("Giảng viên hướng dẫn:", "Th.S Nguyễn Văn Thịnh", False),
        ("Sinh viên thực hiện:", "1. 50.01.104.175 – Nguyễn Văn Tuấn", True),
        ("", "2. 50.01.104.153 – Võ Tấn Thiện", True),
    ]):
        c0, c1 = info_tbl.rows[i].cells
        c0.width = Cm(5.6)
        c1.width = Cm(8.6)
        for c in (c0, c1):
            c._tc.get_or_add_tcPr().append(parse_xml(f'<w:tcBorders {nsdecls("w")}><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/></w:tcBorders>'))
        p0 = c0.paragraphs[0]
        set_para_fmt(p0, WD_ALIGN_PARAGRAPH.LEFT, 1.32, 3, 3)
        set_run_font(p0.add_run(k), size_pt=13, bold=True)
        p1 = c1.paragraphs[0]
        set_para_fmt(p1, WD_ALIGN_PARAGRAPH.LEFT, 1.32, 3, 3)
        set_run_font(p1.add_run(v), size_pt=13, bold=is_bold_v)

    cover_line("", 13, False, 52, 8)
    cover_line("TP. HỒ CHÍ MINH – 2026", 14, True, 12, 4)

    # ========================================================================
    # LỜI CẢM ƠN, MỤC LỤC (ĐỦ CẤP 3), VIẾT TẮT, DANH MỤC BẢNG & HÌNH
    # ========================================================================
    sec_front = doc.add_section(WD_SECTION.NEW_PAGE)
    set_portrait(sec_front)
    remove_page_borders(sec_front)
    configure_header_page_num(sec_front, show=False, restart_at_one=False)

    add_special_title(doc, "LỜI CẢM ƠN")
    add_body_p(doc, "Nhóm thực hiện đề tài xin chân thành cảm ơn Thầy Th.S Nguyễn Văn Thịnh đã tận tình hướng dẫn trong học phần Phân tích Thiết kế Hướng đối tượng tại Khoa Công nghệ Thông tin – Trường Đại học Sư phạm TP.HCM, giúp nhóm hoàn thiện tiểu luận “Hệ thống Quản lý Phòng trọ X”.")
    add_body_p(doc, "Quá trình thực hiện đề tài là cơ hội quý báu để nhóm vận dụng quy trình mô hình hóa hướng đối tượng từ khảo sát thực tế đến thiết kế cơ sở dữ liệu đa mô hình và xây dựng ứng dụng Web hoạt động hoàn chỉnh.")
    add_body_p(doc, "Do thời gian và kinh nghiệm thực tiễn còn hạn chế, báo cáo khó tránh khỏi thiếu sót; nhóm rất mong nhận được ý kiến đóng góp quý báu từ Thầy để hoàn thiện hơn trong các học phần tiếp theo.")
    p_sig = doc.add_paragraph()
    set_para_fmt(p_sig, WD_ALIGN_PARAGRAPH.RIGHT, 1.3, 18, 6)
    set_run_font(p_sig.add_run("TP. Hồ Chí Minh, năm 2026\nNhóm sinh viên thực hiện"), size_pt=13, italic=True, bold=True)

    # MỤC LỤC (Hiển thị đầy đủ tới cấp 3!)
    add_special_title(doc, "MỤC LỤC", new_page=True)
    toc_entries = [
        ("DANH MỤC CÁC KÝ HIỆU VÀ CHỮ VIẾT TẮT", 0.0, True),
        ("DANH MỤC CÁC BẢNG BIỂU VÀ HÌNH VẼ", 0.0, True),
        ("MỞ ĐẦU", 0.0, True),
        ("CHƯƠNG 1. TỔNG QUAN", 0.0, True),
        ("1.1. GIỚI THIỆU", 0.45, False),
        ("1.2. MỤC TIÊU VÀ PHẠM VI ĐỀ TÀI", 0.45, False),
        ("1.2.1. Mục tiêu đề tài", 0.95, False),
        ("1.2.2. Phạm vi giới hạn đề tài", 0.95, False),
        ("1.3. KHẢO SÁT HỆ THỐNG", 0.45, False),
        ("1.3.1. Hiện trạng vận hành tại Nhà trọ X", 0.95, False),
        ("1.3.2. Các biểu mẫu khảo sát thực tế", 0.95, False),
        ("1.3.3. Tổng hợp yêu cầu nghiệp vụ hệ thống mới", 0.95, False),
        ("1.4. KẾT CHƯƠNG", 0.45, False),
        ("CHƯƠNG 2. PHÂN TÍCH HỆ THỐNG", 0.0, True),
        ("2.1. GIỚI THIỆU", 0.45, False),
        ("2.2. MÔ HÌNH HÓA NGHIỆP VỤ", 0.45, False),
        ("2.2.1. Sơ đồ Use-Case nghiệp vụ", 0.95, False),
        ("2.2.2. Mô hình hóa quy trình nghiệp vụ", 0.95, False),
        ("2.3. MÔ HÌNH HÓA CHỨC NĂNG", 0.45, False),
        ("2.3.1. Sơ đồ Use-Case hệ thống", 0.95, False),
        ("2.3.2. Đặc tả Use-Case hệ thống", 0.95, False),
        ("2.4. SƠ ĐỒ LỚP MỨC PHÂN TÍCH", 0.45, False),
        ("2.5. KẾT CHƯƠNG", 0.45, False),
        ("CHƯƠNG 3. THIẾT KẾ HỆ THỐNG", 0.0, True),
        ("3.1. GIỚI THIỆU", 0.45, False),
        ("3.2. THIẾT KẾ CSDL", 0.45, False),
        ("3.2.1. Mô hình dữ liệu quan hệ", 0.95, False),
        ("3.2.2. Ràng buộc toàn vẹn", 0.95, False),
        ("3.3. THIẾT KẾ GIAO DIỆN HỆ THỐNG", 0.45, False),
        ("3.4. SƠ ĐỒ LỚP Ở MỨC THIẾT KẾ", 0.45, False),
        ("3.5. THIẾT KẾ CHỨC NĂNG HỆ THỐNG", 0.45, False),
        ("3.5.1. Duyệt giữ chỗ, lập hợp đồng và Check-in (UC03)", 0.95, False),
        ("3.5.2. Thanh lý Check-out và xác nhận phòng sẵn sàng (UC05)", 0.95, False),
        ("3.5.3. Chốt chỉ số điện nước và phát hành hóa đơn (UC06)", 0.95, False),
        ("3.5.4. Đối soát thanh toán và quản lý công nợ (UC08)", 0.95, False),
        ("3.5.5. Khảo sát, báo giá vật tư và sửa chữa (UC11)", 0.95, False),
        ("3.5.6. Phê duyệt chi phí và phân bổ bên chịu phí (UC12)", 0.95, False),
        ("3.5.7. Dashboard, cảnh báo 48h và tra cứu hợp nhất (UC15)", 0.95, False),
        ("3.6. KẾT CHƯƠNG", 0.45, False),
        ("CHƯƠNG 4. CÀI ĐẶT HỆ THỐNG", 0.0, True),
        ("4.1. KIẾN TRÚC HỆ THỐNG", 0.45, False),
        ("4.2. DỮ LIỆU THỰC NGHIỆM", 0.45, False),
        ("4.3. CÀI ĐẶT CƠ SỞ DỮ LIỆU", 0.45, False),
        ("4.4. CÀI ĐẶT ỨNG DỤNG", 0.45, False),
        ("4.5. MỘT SỐ CHỨC NĂNG XỬ LÝ CHÍNH", 0.45, False),
        ("4.6. KẾT QUẢ THỰC NGHIỆM", 0.45, False),
        ("KẾT LUẬN", 0.0, True),
        ("TÀI LIỆU THAM KHẢO", 0.0, True),
    ]
    for label, ind, is_bold in toc_entries:
        add_dot_leader_line(doc, label, pg(f"TOC::{label}", "1"), indent_cm=ind, bold=is_bold, size_pt=9.6 if ind > 0.6 else 10.1, space_v=0.2, line_spacing=1.06)

    # DANH MỤC CÁC KÝ HIỆU VÀ CHỮ VIẾT TẮT (Bảng 0.1 nằm PHÍA TRÊN bảng!)
    add_special_title(doc, "DANH MỤC CÁC KÝ HIỆU VÀ CHỮ VIẾT TẮT", new_page=True)
    abbr_rows = [
        ("ACID", "Atomicity, Consistency, Isolation, Durability", "Tính nguyên tử, nhất quán, cô lập và bền vững"),
        ("API", "Application Programming Interface", "Giao diện lập trình ứng dụng"),
        ("CCCD", "Citizen Identification Card", "Căn cước công dân"),
        ("CNTT", "Information Technology", "Công nghệ Thông tin"),
        ("CSDL", "Database", "Cơ sở dữ liệu"),
        ("DBMS", "Database Management System", "Hệ quản trị cơ sở dữ liệu"),
        ("FK", "Foreign Key", "Khóa ngoại"),
        ("HCMUE", "Ho Chi Minh City University of Education", "Trường Đại học Sư phạm TP.HCM"),
        ("JWT", "JSON Web Token", "Mã thông báo xác thực dạng JSON"),
        ("KTV", "Technician", "Kỹ thuật viên bảo trì"),
        ("MH", "Screen Form", "Ký hiệu màn hình giao diện hệ thống"),
        ("MIME", "Multipurpose Internet Mail Extensions", "Định danh kiểu nội dung tệp tin"),
        ("OOAD", "Object-Oriented Analysis and Design", "Phương pháp phân tích và thiết kế hướng đối tượng"),
        ("PK", "Primary Key", "Khóa chính"),
        ("PTTKHDT", "Object-Oriented Analysis and Design", "Học phần Phân tích Thiết kế Hướng đối tượng"),
        ("RBAC", "Role-Based Access Control", "Kiểm soát truy cập dựa trên vai trò"),
        ("RBTV", "Integrity Constraint", "Ràng buộc toàn vẹn dữ liệu"),
        ("REST", "Representational State Transfer", "Kiến trúc dịch vụ web phi trạng thái"),
        ("S3", "Simple Storage Service", "Chuẩn giao thức lưu trữ đối tượng"),
        ("SLA", "Service Level Agreement", "Cam kết thời gian xử lý dịch vụ (mốc 48 giờ)"),
        ("SQL", "Structured Query Language", "Ngôn ngữ truy vấn có cấu trúc"),
        ("TTL", "Time To Live", "Thời gian hiệu lực của liên kết tạm thời"),
        ("UC", "Use Case", "Ca sử dụng"),
        ("UML", "Unified Modeling Language", "Ngôn ngữ mô hình hóa thống nhất"),
        ("XMI", "XML Metadata Interchange", "Định dạng trao đổi mô hình UML sang Visual Paradigm"),
    ]
    add_styled_table(doc, "Bảng 0.1: Danh mục các ký hiệu và chữ viết tắt", ["Viết tắt", "Tiếng Anh / Nguyên gốc", "Giải nghĩa Tiếng Việt"], abbr_rows, [2.6, 6.2, 6.7], 9.3, add_spacer=False)

    # DANH MỤC CÁC BẢNG BIỂU VÀ HÌNH VẼ (2 phần rõ ràng: Bảng biểu + Hình vẽ)
    add_special_title(doc, "DANH MỤC CÁC BẢNG BIỂU VÀ HÌNH VẼ", new_page=True)
    add_h2(doc, "DANH MỤC CÁC BẢNG BIỂU")
    all_tbl_defs = [
        ("Bảng 0.1", "Danh mục các ký hiệu và chữ viết tắt"),
        ("Bảng 1.1", "Biểu mẫu BM-01 – Phiếu đăng ký xem phòng / Giữ chỗ"),
        ("Bảng 1.2", "Biểu mẫu BM-02 – Hợp đồng & Biên bản bàn giao Check-in"),
        ("Bảng 1.3", "Biểu mẫu BM-03 – Sổ chốt chỉ số điện nước định kỳ"),
        ("Bảng 1.4", "Biểu mẫu BM-04 – Phiếu thu & Đối soát thanh toán"),
        ("Bảng 1.5", "Biểu mẫu BM-05 – Phiếu bảo trì & Báo giá vật tư"),
        ("Bảng 1.6", "Danh sách vai trò và phạm vi phân quyền hệ thống"),
        ("Bảng 1.7", "Bảng đối chiếu Use-Case hệ thống và màn hình giao diện"),
        ("Bảng 2.1", "Đặc tả Use-Case nghiệp vụ “Đăng ký xem & Giữ chỗ phòng”"),
        ("Bảng 2.2", "Đặc tả Use-Case nghiệp vụ “Thuê phòng & Ký hợp đồng”"),
        ("Bảng 2.3", "Đặc tả Use-Case nghiệp vụ “Gia hạn hợp đồng”"),
        ("Bảng 2.4", "Đặc tả Use-Case nghiệp vụ “Trả phòng & Thanh lý hợp đồng”"),
        ("Bảng 2.5", "Đặc tả Use-Case nghiệp vụ “Chốt điện nước & Lập hóa đơn”"),
        ("Bảng 2.6", "Đặc tả Use-Case nghiệp vụ “Thanh toán tiền phòng & Nhận hóa đơn”"),
        ("Bảng 2.7", "Đặc tả Use-Case nghiệp vụ “Yêu cầu bảo trì & Nghiệm thu sửa chữa”"),
        ("Bảng 2.8", "Đặc tả Use-Case nghiệp vụ “Báo giá & Phê duyệt chi phí vật tư”"),
        ("Bảng 2.9", "Đặc tả Use-Case nghiệp vụ “Quản lý bảng giá, điều phối & báo cáo doanh thu”"),
        ("Bảng 2.10", "Tổng hợp Thừa tác viên và Thực thể nghiệp vụ tại Nhà trọ X"),
        ("Bảng 2.11", "Danh mục các Use-Case hệ thống Quản lý Phòng trọ X"),
        ("Bảng 2.12", "Đặc tả Use-Case hệ thống TimPhongVaDatGiuCho"),
        ("Bảng 2.13", "Đặc tả Use-Case hệ thống DangNhapVaXacThuc"),
        ("Bảng 2.14", "Đặc tả Use-Case hệ thống DuyetGiuChoVaLapHopDong"),
        ("Bảng 2.15", "Đặc tả Use-Case hệ thống XemHopDongVaYeuCau"),
        ("Bảng 2.16", "Đặc tả Use-Case hệ thống ThanhLyVaXacNhanSanSang"),
        ("Bảng 2.17", "Đặc tả Use-Case hệ thống ChotDienNuocVaPhatHanhHD"),
        ("Bảng 2.18", "Đặc tả Use-Case hệ thống XemHoaDonVaNopMinhChung"),
        ("Bảng 2.19", "Đặc tả Use-Case hệ thống DoiSoatVaQuanLyCongNo"),
        ("Bảng 2.20", "Đặc tả Use-Case hệ thống TaoPhieuBaoTriVaNghiemThu"),
        ("Bảng 2.21", "Đặc tả Use-Case hệ thống TiepNhanVaDieuPhoiBaoTri"),
        ("Bảng 2.22", "Đặc tả Use-Case hệ thống KhaoSatBaoGiaVaSuaChua"),
        ("Bảng 2.23", "Đặc tả Use-Case hệ thống PheDuyetChiPhiBaoTri"),
        ("Bảng 2.24", "Đặc tả Use-Case hệ thống QuanTriPhongGiaVaQuyen"),
        ("Bảng 2.25", "Đặc tả Use-Case hệ thống GiaoViecVaCapNhatTienDo"),
        ("Bảng 2.26", "Đặc tả Use-Case hệ thống DashboardVaTraCuuHopNhat"),
        ("Bảng 3.1", "Phân bổ trách nhiệm lưu trữ trên kiến trúc đa mô hình"),
        ("Bảng 3.2", "Đặc tả RBTV RB1 (Miền giá trị, trạng thái và thứ tự hợp lệ nội bộ)"),
        ("Bảng 3.3", "Đặc tả RBTV RB2 (Chống ký trùng hợp đồng hiệu lực trên cùng phòng)"),
        ("Bảng 3.4", "Đặc tả RBTV RB3 (Tính duy nhất kỳ chốt và đơn điệu chỉ số điện nước)"),
        ("Bảng 3.5", "Đặc tả RBTV RB4 (Bất biến lịch sử giao dịch tài chính và chỉ số công tơ)"),
        ("Bảng 3.6", "Đặc tả RBTV RB5 (Phạm vi vai trò hợp lệ của tài khoản người dùng)"),
        ("Bảng 3.7", "Đặc tả RBTV RB6 (Nhất quán đối tượng tệp minh chứng và giao dịch CSDL)"),
        ("Bảng 3.8", "Đặc tả RBTV RB7 (Điều kiện cảnh báo phòng ở trạng thái chờ quá 48 giờ)"),
        ("Bảng 3.9", "Danh mục màn hình giao diện hệ thống Quản lý Phòng trọ X"),
        ("Bảng 4.1", "Tổng hợp dữ liệu thực nghiệm nạp sẵn trong hệ thống"),
    ]
    for code, desc in all_tbl_defs:
        add_dot_leader_line(doc, f"{code}: {desc}", pg(f"TBL::{code}", "1"), indent_cm=0.0, bold=False, size_pt=9.6, space_v=0.45)

    add_h2(doc, "DANH MỤC CÁC HÌNH VẼ VÀ SƠ ĐỒ")
    all_fig_defs = [
        ("Hình 2.1", "Sơ đồ Use-Case nghiệp vụ – Nhà trọ X"),
        ("Hình 2.2", "Sơ đồ hoạt động: Vòng đời lưu trú"),
        ("Hình 2.3", "Sơ đồ hoạt động: Chốt điện nước, lập hóa đơn và thanh toán"),
        ("Hình 2.4", "Sơ đồ hoạt động: Yêu cầu bảo trì, báo giá vật tư và nghiệm thu"),
        ("Hình 2.5", "Sơ đồ hoạt động: Quản lý bảng giá, điều phối và báo cáo doanh thu"),
        ("Hình 2.6", "Sơ đồ hoạt động quy trình “Vòng đời lưu trú”"),
        ("Hình 2.7", "Sơ đồ hoạt động quy trình “Chốt điện nước, lập hóa đơn và thanh toán”"),
        ("Hình 2.8", "Sơ đồ hoạt động quy trình “Yêu cầu bảo trì, báo giá vật tư và nghiệm thu”"),
        ("Hình 2.9", "Sơ đồ hoạt động quy trình “Quản lý bảng giá, điều phối và báo cáo doanh thu”"),
        ("Hình 2.10", "Sơ đồ Use-Case hệ thống Quản lý Phòng trọ X"),
        ("Hình 2.11", "Sơ đồ lớp mức phân tích của Hệ thống Quản lý Phòng trọ X"),
        ("Hình 3.1", "Mô hình dữ liệu quan hệ của Hệ thống Quản lý Phòng trọ X"),
        ("Hình 3.2", "Kiến trúc tổng thể đa mô hình dữ liệu và bảo mật hai lớp"),
        ("Hình 3.3", "Giao diện màn hình MHDatGiuCho (UC01)"),
        ("Hình 3.4", "Giao diện màn hình MHDangNhap (UC02)"),
        ("Hình 3.5", "Giao diện màn hình MHLapHopDong (UC03)"),
        ("Hình 3.6", "Giao diện màn hình MHHopDongCuaToi (UC04)"),
        ("Hình 3.7", "Giao diện màn hình MHThanhLyTraPhong (UC05)"),
        ("Hình 3.8", "Giao diện màn hình MHChotDienNuoc (UC06)"),
        ("Hình 3.9", "Giao diện màn hình MHHoaDonCuaToi (UC07)"),
        ("Hình 3.10", "Giao diện màn hình MHDoiSoatThuNgan (UC08)"),
        ("Hình 3.11", "Giao diện màn hình MHBaoTriKhachThue (UC09)"),
        ("Hình 3.12", "Giao diện màn hình MHDieuPhoiBaoTri (UC10)"),
        ("Hình 3.13", "Giao diện màn hình MHXuLyKyThuat (UC11)"),
        ("Hình 3.14", "Giao diện màn hình MHDuyetChiPhiBaoTri (UC12)"),
        ("Hình 3.15", "Giao diện màn hình MHQuanTriHeThong (UC13)"),
        ("Hình 3.16", "Giao diện màn hình MHCongViecVanHanh (UC14)"),
        ("Hình 3.17", "Giao diện màn hình MHDashboardVaTraCuu (UC15)"),
        ("Hình 3.18", "Sơ đồ lớp ở mức thiết kế của Hệ thống Quản lý Phòng trọ X"),
        ("Hình 3.19", "Sơ đồ lớp thiết kế 3 lớp cho chức năng duyệt giữ chỗ và lập hợp đồng"),
        ("Hình 3.20", "Sơ đồ tuần tự cho chức năng duyệt giữ chỗ và lập hợp đồng"),
        ("Hình 3.21", "Sơ đồ lớp thiết kế 3 lớp cho chức năng thanh lý và xác nhận phòng sẵn sàng"),
        ("Hình 3.22", "Sơ đồ tuần tự cho chức năng thanh lý và xác nhận phòng sẵn sàng"),
        ("Hình 3.23", "Sơ đồ lớp thiết kế 3 lớp cho chức năng chốt điện nước và phát hành hóa đơn"),
        ("Hình 3.24", "Sơ đồ tuần tự cho chức năng chốt điện nước và phát hành hóa đơn"),
        ("Hình 3.25", "Sơ đồ lớp thiết kế 3 lớp cho chức năng đối soát thanh toán và công nợ"),
        ("Hình 3.26", "Sơ đồ tuần tự cho chức năng đối soát thanh toán và công nợ"),
        ("Hình 3.27", "Sơ đồ lớp thiết kế 3 lớp cho chức năng khảo sát, báo giá và sửa chữa"),
        ("Hình 3.28", "Sơ đồ tuần tự cho chức năng khảo sát, báo giá và sửa chữa"),
        ("Hình 3.29", "Sơ đồ lớp thiết kế 3 lớp cho chức năng phê duyệt chi phí bảo trì"),
        ("Hình 3.30", "Sơ đồ tuần tự cho chức năng phê duyệt chi phí bảo trì"),
        ("Hình 3.31", "Sơ đồ lớp thiết kế 3 lớp cho chức năng Dashboard và tra cứu hợp nhất"),
        ("Hình 3.32", "Sơ đồ tuần tự cho chức năng Dashboard và tra cứu hợp nhất"),
        ("Hình 4.1", "Cửa sổ tra cứu hợp nhất 3 kho – Hóa đơn INV-202611-P101"),
        ("Hình 4.2", "Kết quả tìm kiếm phi cấu trúc trên MongoDB (từ khóa “R32”)"),
        ("Hình 4.3", "Cửa sổ tra cứu hợp nhất 3 kho – Phiếu bảo trì BT-P101-001"),
        ("Hình 4.4", "Kết quả chạy bộ kiểm thử tự động hệ thống"),
    ]
    for code, desc in all_fig_defs:
        add_dot_leader_line(doc, f"{code}: {desc}", pg(f"FIG::{code}", "1"), indent_cm=0.0, bold=False, size_pt=9.6, space_v=0.45)

    # ========================================================================
    # MỞ ĐẦU (Bắt đầu đánh số trang 1 ở Header giữa)
    # ========================================================================
    sec_main = doc.add_section(WD_SECTION.NEW_PAGE)
    set_portrait(sec_main)
    remove_page_borders(sec_main)
    configure_header_page_num(sec_main, show=True, restart_at_one=True)

    add_special_title(doc, "MỞ ĐẦU")
    add_body_p(doc, "Hiện nay, mô hình nhà trọ và căn hộ dịch vụ mini phát triển mạnh tại TP.HCM, kéo theo nhu cầu quản lý ngày càng chặt chẽ về lưu trú, chi phí sinh hoạt định kỳ và chất lượng dịch vụ. Tuy nhiên, nhiều chủ trọ vẫn phụ thuộc vào sổ tay ghi chép, bảng tính rời rạc và tin nhắn trao đổi trực tiếp. Cách làm thủ công này dễ phát sinh nhầm lẫn chỉ số điện nước, thất lạc chứng từ thanh toán, khó truy xuất lịch sử sửa chữa và thiếu cơ chế kiểm soát minh bạch khi có tranh chấp tiền cọc.")
    add_body_p(doc, "Tiểu luận này áp dụng phương pháp Phân tích Thiết kế Hướng đối tượng (OOAD) với ngôn ngữ UML để xây dựng giải pháp số hóa khép kín cho “Hệ thống Quản lý Phòng trọ X”, bao gồm: quản lý vòng đời lưu trú, chốt chỉ số điện nước kèm ảnh đồng hồ đối chứng, đối soát thanh toán VietQR, quy trình bảo trì – báo giá vật tư minh bạch và công tác giám sát nội bộ bằng nhật ký kiểm toán bất biến.")
    add_body_p(doc, "Nội dung báo cáo được tổ chức thành bốn chương: Chương 1 trình bày tổng quan, khảo sát hiện trạng và biểu mẫu thực tế tại Nhà trọ X; Chương 2 phân tích hệ thống qua mô hình hóa nghiệp vụ, mô hình hóa chức năng và sơ đồ lớp mức phân tích; Chương 3 thiết kế cơ sở dữ liệu, ràng buộc toàn vẹn, giao diện, sơ đồ lớp thiết kế và thiết kế chi tiết 3 lớp cho các chức năng trọng tâm; Chương 4 trình bày quá trình cài đặt, dữ liệu thực nghiệm và kết quả kiểm thử hệ thống.")

    # ========================================================================
    # CHƯƠNG 1. TỔNG QUAN
    # ========================================================================
    add_chapter_heading(doc, "CHƯƠNG 1.", "TỔNG QUAN")

    add_h1(doc, "1.1. GIỚI THIỆU")
    add_body_p(doc, "Trong hoạt động vận hành nhà trọ cho thuê theo tháng, công tác quản lý không chỉ dừng lại ở thông tin phòng trống hay thu tiền thuê mà còn gắn liền với nhiều bên liên quan gồm người thuê trọ, nhân viên vận hành, kỹ thuật viên bảo trì và chủ trọ. Nếu không có quy trình thống nhất và dấu vết lưu trữ rõ ràng, chi phí vận hành sẽ tăng cao và dễ xảy ra sai sót trong đối soát thu chi cũng như quyết toán tiền cọc.")
    add_body_p(doc, "Đề tài “Phân tích, thiết kế và xây dựng Hệ thống Quản lý Phòng trọ X” hướng tới việc số hóa đồng bộ bốn chu trình trọng yếu: vòng đời lưu trú, chốt điện nước và thu chi định kỳ, bảo trì – quyết toán vật tư, cùng công tác điều phối và kiểm soát nội bộ cho chủ trọ.")

    add_h1(doc, "1.2. MỤC TIÊU VÀ PHẠM VI ĐỀ TÀI")
    add_h2(doc, "1.2.1. Mục tiêu đề tài")
    add_bullet(doc, "Xây dựng bộ tài liệu phân tích thiết kế hướng đối tượng theo chuẩn UML, bảo đảm sự nhất quán giữa đặc tả nghiệp vụ, sơ đồ thiết kế và mã nguồn cài đặt.")
    add_bullet(doc, "Hiện thực hóa ứng dụng Web đáp ứng các nghiệp vụ trọng tâm của bốn vai trò thông qua 15 chức năng (UC01–UC15) và 15 màn hình giao diện tương ứng (MH01–MH15).")
    add_bullet(doc, "Bảo đảm phân quyền hai lớp (theo vai trò và theo quyền sở hữu dữ liệu), lưu trữ minh bạch nhật ký kiểm toán bất biến và bảo vệ tệp minh chứng riêng tư.")
    add_h2(doc, "1.2.2. Phạm vi giới hạn đề tài")
    add_bullet(doc, "Tập trung quản lý một cơ sở nhà trọ đơn lẻ với mô hình thuê theo tháng (dữ liệu thực nghiệm gồm 8 phòng, 4 trạng thái phòng và 4 vai trò người dùng).")
    add_bullet(doc, "Thanh toán thực hiện bằng chuyển khoản VietQR kèm tải ảnh biên lai để nhân viên đối soát; chưa kết nối cổng thanh toán trực tuyến tự động.")
    add_bullet(doc, "Không bao gồm quản lý chuỗi đa chi nhánh, hóa đơn điện tử thuế hay nhận dạng OCR chỉ số đồng hồ.")

    add_h1(doc, "1.3. KHẢO SÁT HỆ THỐNG")
    add_h2(doc, "1.3.1. Hiện trạng vận hành tại Nhà trọ X")
    add_body_p(doc, "Qua khảo sát thực tế quy trình quản lý tại Nhà trọ X, toàn bộ hoạt động hiện tại đang vận hành thủ công và gặp bốn điểm nghẽn chính:")
    add_bullet(doc, "Quản lý phòng trống và đặt lịch giữ chỗ thiếu đồng bộ qua điện thoại, dễ xảy ra tình trạng hứa giữ phòng trùng lặp cho hai người thuê cùng lúc.", "Điểm nghẽn 1 – Đặt giữ chỗ: ")
    add_bullet(doc, "Ghi chỉ số điện nước bằng sổ tay và tính hóa đơn thủ công trên Excel, thiếu ảnh chụp đồng hồ đối chứng nên thường xảy ra thắc mắc khi tiền điện tăng cao.", "Điểm nghẽn 2 – Điện nước và thu chi: ")
    add_bullet(doc, "Báo hỏng và báo giá vật tư sửa chữa trao đổi rời rạc qua tin nhắn, khó theo dõi bên chịu chi phí (chủ trọ hay người thuê trọ) và thiếu ảnh nghiệm thu sau sửa.", "Điểm nghẽn 3 – Bảo trì và quyết toán: ")
    add_bullet(doc, "Chủ trọ không nắm được tức thời phòng nào trả đã lâu nhưng chưa sẵn sàng đón khách mới, cũng không có nhật ký kiểm toán để truy vết khi số liệu thu chi thay đổi.", "Điểm nghẽn 4 – Giám sát nội bộ: ")

    add_h2(doc, "1.3.2. Các biểu mẫu khảo sát thực tế")
    add_body_p(doc, "Dưới đây là 5 biểu mẫu giấy đang sử dụng tại Nhà trọ X thu thập trong quá trình khảo sát, làm cơ sở cho việc mô hình hóa thực thể và thiết kế giao diện:")
    add_styled_table(doc, "Bảng 1.1: Biểu mẫu BM-01 – Phiếu đăng ký xem phòng / Giữ chỗ", ["Mục thông tin", "Nội dung ghi nhận mẫu"], [
        ("Mã phòng quan tâm", "P302 – Căn góc thoáng (Giá thuê niêm yết: 4.400.000 đ/tháng)"),
        ("Họ tên / Số điện thoại / Email", "Ngô Tuấn Kiệt  |  0912345678  |  kiet.ngo@gmail.com"),
        ("Ngày hẹn xem phòng", "23/12/2026 (khung giờ 16h30)"),
        ("Ghi chú nhu cầu", "Dự kiến ở lâu dài 12 tháng, có 1 xe máy"),
    ], [5.2, 10.3], 10.2)

    add_styled_table(doc, "Bảng 1.2: Biểu mẫu BM-02 – Hợp đồng & Biên bản bàn giao Check-in", ["Mục thông tin", "Nội dung ghi nhận mẫu"], [
        ("Mã hợp đồng / Phòng", "HD-P101-2026  |  Phòng P101 – Studio Ban công"),
        ("Người thuê / CCCD", "Võ Minh Anh  |  079201001101"),
        ("Thời hạn / Tiền cọc", "01/10/2026 → 30/09/2027  |  Tiền cọc: 4.200.000 đ"),
        ("Danh mục bàn giao", "Máy lạnh Inverter 1HP (Tốt), Tủ lạnh 180L (Tốt), 02 thẻ từ cư dân"),
    ], [5.2, 10.3], 10.2)

    add_styled_table(doc, "Bảng 1.3: Biểu mẫu BM-03 – Sổ chốt chỉ số điện nước định kỳ", ["Phòng", "Kỳ", "Điện cũ → mới (kWh)", "Nước cũ → mới (m³)", "Ảnh đồng hồ"], [
        ("P101", "2026-11", "120 → 210 (+90)", "15 → 22 (+7)", "Đính kèm ảnh công tơ"),
        ("P101", "2026-12", "210 → 305 (+95)", "22 → 29 (+7)", "Đính kèm ảnh công tơ"),
        ("P102", "2026-12", "410 → 490 (+80)", "33 → 40 (+7)", "Đính kèm ảnh công tơ"),
    ], [2.0, 2.2, 4.1, 3.8, 3.4], 10.2)

    add_styled_table(doc, "Bảng 1.4: Biểu mẫu BM-04 – Phiếu thu & Đối soát thanh toán", ["Mục thông tin", "Nội dung ghi nhận mẫu"], [
        ("Mã hóa đơn / Phòng", "INV-202611-P101  |  Phòng P101 (Võ Minh Anh)"),
        ("Tổng tiền phải thu", "4.798.000 đ (Phòng + Điện + Nước + Rác + Wi-Fi)"),
        ("Mã giao dịch VietQR", "VQR-20261202-P101 (Ngày 02/12/2026)"),
        ("Xác nhận thu ngân", "Đã khớp sao kê ngân hàng – Nhân viên: Trần Thị Lan"),
    ], [5.2, 10.3], 10.2)

    add_styled_table(doc, "Bảng 1.5: Biểu mẫu BM-05 – Phiếu bảo trì & Báo giá vật tư", ["Mục thông tin", "Nội dung ghi nhận mẫu"], [
        ("Mã phiếu / Phòng", "BT-P102-002  |  Phòng P102 (Đặng Thùy Linh)"),
        ("Mô tả sự cố", "Rò rỉ ống xả lavabo chữ P dưới bồn rửa mặt"),
        ("Vật tư đề xuất", "Bộ xi-phông inox 304 (220.000 đ) + Keo silicon Apollo (100.000 đ)"),
        ("Tổng dự toán / Bên chịu", "320.000 đ  |  Đề xuất: Chủ trọ (chờ phê duyệt)"),
    ], [5.2, 10.3], 10.2)

    add_h2(doc, "1.3.3. Tổng hợp yêu cầu nghiệp vụ hệ thống mới")
    add_body_p(doc, "Trên cơ sở khảo sát, hệ thống mới chuẩn hóa bốn vai trò người dùng cùng danh mục các ca sử dụng và màn hình giao diện tương ứng:")
    add_styled_table(doc, "Bảng 1.6: Danh sách vai trò và phạm vi phân quyền hệ thống", ["Vai trò", "Mã quyền", "Phạm vi trách nhiệm và giới hạn"], [
        ("Người thuê trọ", "tenant", "Trước khi đăng nhập: tìm phòng trống và đặt lịch giữ chỗ (UC01). Sau khi đăng nhập: xem hợp đồng và gửi yêu cầu gia hạn/trả phòng (UC04), xem hóa đơn/điện nước và nộp biên lai (UC07), báo sự cố và nghiệm thu sửa chữa (UC09). Chỉ thao tác trên dữ liệu phòng của chính mình."),
        ("Nhân viên vận hành", "staff", "Duyệt giữ chỗ & lập hợp đồng Check-in (UC03), kiểm kê thanh lý Check-out và xác nhận phòng vệ sinh đạt chuẩn (UC05), chốt điện nước & phát hành hóa đơn (UC06), đối soát thu ngân (UC08), điều phối bảo trì (UC10), cập nhật công việc được giao (UC14), tra cứu vận hành giới hạn (UC15). Không được xóa thu chi, không sửa bảng giá gốc, không tự duyệt chi phí bảo trì và không xem lợi nhuận ròng."),
        ("Kỹ thuật viên", "technician", "Chỉ xem và xử lý các phiếu bảo trì được phân công cho mình: khảo sát, lập báo giá vật tư động (đề xuất bên chịu phí) và tải ảnh nghiệm thu hoàn thành (UC11)."),
        ("Chủ trọ", "landlord", "Quản lý danh mục phòng, bảng giá gốc, phân quyền tài khoản (UC13), điều phối bảo trì (UC10), phê duyệt chi phí & chốt bên chịu phí (UC12), giao việc vận hành (UC14), theo dõi Dashboard tài chính, cảnh báo phòng chờ quá 48 giờ và tra cứu hợp nhất 3 kho (UC15)."),
    ], [3.3, 2.2, 10.0], 10.0)

    add_styled_table(doc, "Bảng 1.7: Bảng đối chiếu Use-Case hệ thống và màn hình giao diện", ["Mã UC", "Tên Use-Case hệ thống", "Tác nhân", "Mã màn hình"], [
        ("UC01", "Tìm kiếm phòng trống & Đặt giữ chỗ", "Người thuê trọ (chưa ĐN)", "MHDatGiuCho"),
        ("UC02", "Đăng nhập & Xác thực phân quyền", "Cả 4 vai trò", "MHDangNhap"),
        ("UC03", "Duyệt giữ chỗ, Lập hợp đồng & Check-in", "Nhân viên vận hành", "MHLapHopDong"),
        ("UC04", "Xem hợp đồng & Gửi YC gia hạn/trả phòng", "Người thuê trọ", "MHHopDongCuaToi"),
        ("UC05", "Thanh lý Check-out & Xác nhận sẵn sàng", "Nhân viên vận hành", "MHThanhLyTraPhong"),
        ("UC06", "Chốt chỉ số điện nước & Phát hành hóa đơn", "Nhân viên vận hành", "MHChotDienNuoc"),
        ("UC07", "Xem hóa đơn, Điện nước & Nộp minh chứng", "Người thuê trọ", "MHHoaDonCuaToi"),
        ("UC08", "Đối soát thanh toán & Quản lý công nợ", "Nhân viên vận hành", "MHDoiSoatThuNgan"),
        ("UC09", "Tạo phiếu bảo trì & Nghiệm thu sửa chữa", "Người thuê trọ", "MHBaoTriKhachThue"),
        ("UC10", "Tiếp nhận & Điều phối phiếu bảo trì", "NV vận hành, Chủ trọ", "MHDieuPhoiBaoTri"),
        ("UC11", "Khảo sát, Báo giá vật tư & Sửa chữa", "Kỹ thuật viên", "MHXuLyKyThuat"),
        ("UC12", "Phê duyệt chi phí & Phân bổ bên chịu phí", "Chủ trọ", "MHDuyetChiPhiBaoTri"),
        ("UC13", "Quản lý phòng, Bảng giá & Phân quyền", "Chủ trọ", "MHQuanTriHeThong"),
        ("UC14", "Giao việc vận hành & Cập nhật tiến độ", "Chủ trọ, NV vận hành", "MHCongViecVanHanh"),
        ("UC15", "Dashboard, Cảnh báo 48h & Tra cứu 3 kho", "Chủ trọ, NV vận hành*", "MHDashboardVaTraCuu"),
    ], [1.6, 6.2, 4.1, 3.6], 9.8)

    add_h1(doc, "1.4. KẾT CHƯƠNG")
    add_body_p(doc, "Chương 1 đã làm rõ hiện trạng vận hành thủ công, mục tiêu, phạm vi, 5 biểu mẫu khảo sát thực tế, 4 vai trò người dùng và danh sách 15 chức năng của Hệ thống Quản lý Phòng trọ X, tạo đầu vào trực tiếp cho việc phân tích mô hình UML ở Chương 2.")

    # ========================================================================
    # CHƯƠNG 2. PHÂN TÍCH HỆ THỐNG
    # ========================================================================
    add_chapter_heading(doc, "CHƯƠNG 2.", "PHÂN TÍCH HỆ THỐNG")

    add_h1(doc, "2.1. GIỚI THIỆU")
    add_body_p(doc, "Giai đoạn phân tích chuyển hóa các quy trình nghiệp vụ thực tế tại Nhà trọ X thành các mô hình logic chuẩn UML gồm Use-Case nghiệp vụ, Sơ đồ hoạt động, Use-Case hệ thống và Sơ đồ lớp mức phân tích, bảo đảm hệ thống phần mềm phản ánh chính xác nhu cầu thực tiễn trước khi bước sang giai đoạn thiết kế ở Chương 3.")

    add_h1(doc, "2.2. MÔ HÌNH HÓA NGHIỆP VỤ")
    add_h2(doc, "2.2.1. Sơ đồ Use-Case nghiệp vụ")
    add_body_p(doc, "Ở mức mô hình hóa nghiệp vụ của tổ chức Nhà trọ X (chưa xét đến hệ thống phần mềm), cần phân biệt rõ giữa tác nhân bên ngoài tổ chức (Business Actor) là Người thuê trọ và 3 thừa tác viên nội bộ (Business Worker) là Nhân viên vận hành, Kỹ thuật viên và Chủ trọ cùng tương tác qua 9 Use-Case nghiệp vụ đặt trong khung ranh giới tổ chức (Hình 2.1). Cột bên trái gồm 6 nghiệp vụ tiếp xúc trực tiếp với Người thuê trọ; cột bên phải gồm 3 nghiệp vụ nội bộ hoặc mở rộng.")
    add_landscape_block(doc, [
        (os.path.join(DIAG_DIR, "Hinh_2_1_UC_Nghiep_Vu.png"), 2, 1, "Sơ đồ Use-Case nghiệp vụ – Nhà trọ X"),
    ])

    add_body_p(doc, "Đặc tả chi tiết 9 Use-Case nghiệp vụ kèm Sơ đồ hoạt động thuần tương ứng của từng nhóm quy trình:")

    # Nhóm 1: Vòng đời lưu trú (Bảng 2.1–2.4 -> Hình 2.2)
    buc_g1 = [
        ("Đăng ký xem & Giữ chỗ phòng",
         "Bắt đầu khi Người thuê trọ tìm hiểu phòng trống tại Nhà trọ X và muốn đặt lịch xem hoặc giữ chỗ trước; mô tả quá trình tiếp nhận và xác nhận lịch giữ phòng.",
         "1. Người thuê trọ chọn phòng trống quan tâm và cung cấp thông tin liên hệ, ngày hẹn xem.\n2. Nhân viên vận hành kiểm tra tình trạng thực tế của phòng.\n3. Nhân viên vận hành xác nhận lịch hẹn và ghi nhận phiếu giữ chỗ.",
         "- A2.1 (Bước 2): Phòng đã có người giữ chỗ hoặc đang thuê → thông báo và mời Người thuê trọ chọn phòng trống khác."),
        ("Thuê phòng & Ký hợp đồng",
         "Bắt đầu khi Người thuê trọ đồng ý thuê phòng sau khi xem thực tế; mô tả quá trình lập hợp đồng, thu cọc và bàn giao tài sản phòng.",
         "1. Người thuê trọ cung cấp giấy tờ tùy thân và thống nhất điều khoản thuê.\n2. Nhân viên vận hành lập hợp đồng thuê và biên bản kiểm kê nội thất ban đầu.\n3. Người thuê trọ ký hợp đồng và đặt tiền cọc.\n4. Nhân viên vận hành bàn giao chìa khóa/thẻ từ và chuyển trạng thái phòng sang đang thuê.",
         "- A1.1 (Bước 1): Phòng chưa hoàn tất dọn dẹp hoặc chưa có xác nhận sẵn sàng → dời ngày bàn giao sang khi phòng đạt chuẩn."),
        ("Gia hạn hợp đồng",
         "Use-Case mở rộng (<<extend>>) từ nghiệp vụ Thuê phòng & Ký hợp đồng khi hợp đồng sắp hết hạn; mô tả quá trình thỏa thuận kéo dài thời gian thuê phòng.",
         "1. Người thuê trọ gửi đề nghị gia hạn hợp đồng trước ngày kết thúc.\n2. Nhân viên vận hành kiểm tra lịch sử thanh toán và tình trạng phòng.\n3. Nhân viên vận hành cập nhật phụ lục thời hạn mới và xác nhận cho Người thuê trọ.",
         "- A2.1 (Bước 2): Người thuê còn công nợ quá hạn hoặc vi phạm nội quy → yêu cầu hoàn tất công nợ trước khi gia hạn."),
        ("Trả phòng & Thanh lý hợp đồng",
         "Bắt đầu khi Người thuê trọ thông báo trả phòng khi hết hạn hoặc kết thúc sớm hợp đồng; mô tả việc kiểm kê hoàn cọc và chuẩn bị mở lại phòng trống.",
         "1. Người thuê trọ gửi yêu cầu trả phòng và thống nhất ngày bàn giao.\n2. Nhân viên vận hành kiểm kê nội thất, ghi nhận khấu trừ hư hại/vệ sinh ngoài (nếu có) và lập biên bản thanh lý.\n3. Nhân viên vận hành hoàn trả tiền cọc còn lại cho Người thuê trọ.\n4. Nhân viên vận hành kiểm tra, chụp ảnh xác nhận phòng vệ sinh đạt chuẩn để mở lại trạng thái trống.",
         "- A4.1 (Bước 4): Phòng ở trạng thái đang chuẩn bị quá 48 giờ → hệ thống bật cảnh báo đỏ cho Chủ trọ đôn đốc hoàn tất."),
    ]
    for i, (bn, bd, bm, ba) in enumerate(buc_g1, 1):
        add_spec_table(doc, f"Bảng 2.{i}: Đặc tả Use-Case nghiệp vụ “{bn}”", [
            ("Tên Use Case", bn), ("Mô tả", bd), ("Dòng cơ bản", bm), ("Dòng thay thế", ba)
        ])
    add_portrait_figure(doc, os.path.join(DIAG_DIR, "Hinh_2_2_Activity_LuuTru.png"), 2, 2, "Sơ đồ hoạt động: Vòng đời lưu trú", width_cm=13.6, max_height_cm=13.5)

    # Nhóm 2: Điện nước & Thanh toán (Bảng 2.5–2.6 -> Hình 2.3)
    buc_g2 = [
        ("Chốt điện nước & Lập hóa đơn",
         "Nghiệp vụ nội bộ được bao hàm (<<include>>) bởi Thanh toán tiền phòng & Nhận hóa đơn; mô tả công việc ghi chỉ số công tơ kèm ảnh chụp và phát hành hóa đơn định kỳ.",
         "1. Nhân viên vận hành đến từng phòng đang thuê chụp ảnh đồng hồ điện, nước.\n2. Ghi nhận chỉ số mới và đối chiếu với chỉ số kỳ trước.\n3. Tính tiền phòng, điện nước theo bảng giá, dịch vụ cố định và phí bảo trì khách chịu (nếu có) để lập hóa đơn.",
         "- A2.1 (Bước 2): Chỉ số mới nhỏ hơn chỉ số cũ → từ chối ghi nhận, kiểm tra lại ảnh đồng hồ và nhập lại."),
        ("Thanh toán tiền phòng & Nhận hóa đơn",
         "Bắt đầu khi đến kỳ thu tiền hàng tháng; bao hàm nghiệp vụ Chốt điện nước & Lập hóa đơn để gửi bảng kê, tiếp nhận chuyển khoản và đối soát thu tiền.",
         "1. Thực hiện nghiệp vụ Chốt điện nước & Lập hóa đơn.\n2. Nhân viên vận hành gửi bảng kê hóa đơn kỳ mới cho Người thuê trọ.\n3. Người thuê trọ chuyển khoản và gửi lại ảnh biên lai thanh toán.\n4. Nhân viên vận hành đối soát với sao kê ngân hàng và xác nhận đã thu đủ tiền.",
         "- A4.1 (Bước 4): Biên lai không khớp số tiền hoặc thiếu nội dung → yêu cầu Người thuê trọ kiểm tra và gửi lại chứng từ hợp lệ."),
    ]
    for i, (bn, bd, bm, ba) in enumerate(buc_g2, 5):
        add_spec_table(doc, f"Bảng 2.{i}: Đặc tả Use-Case nghiệp vụ “{bn}”", [
            ("Tên Use Case", bn), ("Mô tả", bd), ("Dòng cơ bản", bm), ("Dòng thay thế", ba)
        ])
    add_portrait_figure(doc, os.path.join(DIAG_DIR, "Hinh_2_3_Activity_DienNuoc.png"), 2, 3, "Sơ đồ hoạt động: Chốt điện nước, lập hóa đơn và thanh toán", width_cm=13.6, max_height_cm=13.5)

    # Nhóm 3: Bảo trì & Báo giá vật tư (Bảng 2.7–2.8 -> Hình 2.4)
    buc_g3 = [
        ("Yêu cầu bảo trì & Nghiệm thu sửa chữa",
         "Bắt đầu khi Người thuê trọ phát hiện hư hỏng thiết bị trong phòng; mô tả quá trình tiếp nhận, điều phối, sửa chữa và nghiệm thu kết quả.",
         "1. Người thuê trọ mô tả sự cố kèm ảnh hiện trường gửi cho Nhà trọ X.\n2. Nhân viên vận hành tiếp nhận và điều phối Kỹ thuật viên đến xử lý.\n3. Kỹ thuật viên khảo sát và tiến hành sửa chữa sự cố.\n4. Kỹ thuật viên chụp ảnh hoàn thành sau sửa chữa.\n5. Người thuê trọ kiểm tra thực tế và xác nhận nghiệm thu.",
         "- A3.1 (Bước 3): Sự cố cần thay vật tư hoặc phát sinh chi phí vượt định mức → thực hiện nghiệp vụ mở rộng Báo giá & Phê duyệt chi phí vật tư trước khi sửa."),
        ("Báo giá & Phê duyệt chi phí vật tư",
         "Nghiệp vụ nội bộ mở rộng (<<extend>>) từ Yêu cầu bảo trì & Nghiệm thu sửa chữa; mô tả việc lập dự toán vật tư và trình Chủ trọ phê duyệt chi phí.",
         "1. Kỹ thuật viên lập danh sách hạng mục vật tư cần thay, đơn giá dự toán và đề xuất bên chịu phí.\n2. Chủ trọ xem xét mức độ hợp lý của báo giá vật tư.\n3. Chủ trọ phê duyệt báo giá và chốt bên chịu phí (Chủ trọ hoặc Người thuê trọ).\n4. Kỹ thuật viên nhận thông báo duyệt để tiếp tục sửa chữa.",
         "- A3.1 (Bước 3): Chủ trọ từ chối báo giá hoặc yêu cầu điều chỉnh → Kỹ thuật viên lập lại báo giá khác trình duyệt lại."),
    ]
    for i, (bn, bd, bm, ba) in enumerate(buc_g3, 7):
        add_spec_table(doc, f"Bảng 2.{i}: Đặc tả Use-Case nghiệp vụ “{bn}”", [
            ("Tên Use Case", bn), ("Mô tả", bd), ("Dòng cơ bản", bm), ("Dòng thay thế", ba)
        ])
    add_portrait_figure(doc, os.path.join(DIAG_DIR, "Hinh_2_4_Activity_BaoTri.png"), 2, 4, "Sơ đồ hoạt động: Yêu cầu bảo trì, báo giá vật tư và nghiệm thu", width_cm=13.6, max_height_cm=13.5)

    # Nhóm 4: Quản trị & Điều phối (Bảng 2.9 -> Hình 2.5)
    add_spec_table(doc, "Bảng 2.9: Đặc tả Use-Case nghiệp vụ “Quản lý bảng giá, điều phối & báo cáo doanh thu”", [
        ("Tên Use Case", "Quản lý bảng giá, điều phối & báo cáo doanh thu"),
        ("Mô tả", "Nghiệp vụ nội bộ do Chủ trọ và Nhân viên vận hành thực hiện nhằm quản trị danh mục phòng, bảng giá gốc, giao việc vận hành và tổng hợp báo cáo tài chính."),
        ("Dòng cơ bản", "1. Chủ trọ thiết lập danh mục phòng, đơn giá dịch vụ gốc và phân quyền nhân sự.\n2. Chủ trọ giao các đầu việc vận hành định kỳ cho Nhân viên vận hành.\n3. Nhân viên vận hành thực hiện công việc và báo cáo tiến độ kèm minh chứng.\n4. Chủ trọ theo dõi báo cáo doanh thu, chi phí, công nợ quá hạn và cảnh báo phòng chờ quá 48 giờ."),
        ("Dòng thay thế", "- A1.1 (Bước 1): Nhân viên vận hành không có quyền chỉnh sửa đơn giá gốc, xóa lịch sử thu chi hay xem chỉ số lợi nhuận ròng."),
    ])
    add_portrait_figure(doc, os.path.join(DIAG_DIR, "Hinh_2_5_Activity_DieuPhoi.png"), 2, 5, "Sơ đồ hoạt động: Quản lý bảng giá, điều phối và báo cáo doanh thu", width_cm=14.0, max_height_cm=12.8)

    # 2.2.2 Mô hình hóa quy trình nghiệp vụ (Bảng 2.10 + Swimlanes Hình 2.6–2.9)
    add_h2(doc, "2.2.2. Mô hình hóa quy trình nghiệp vụ")
    add_sub_italic(doc, "a) Xác định thừa tác viên (Business Worker) và thực thể nghiệp vụ (Business Entity)")
    add_body_p(doc, "Các Tác nhân ngoài, Thừa tác viên nội bộ và Thực thể nghiệp vụ tham gia vào 4 nhóm quy trình của Nhà trọ X được tổng hợp tại Bảng 2.10:")
    add_styled_table(doc, "Bảng 2.10: Tổng hợp Thừa tác viên và Thực thể nghiệp vụ tại Nhà trọ X",
        ["STT", "Tên nhóm quy trình nghiệp vụ", "Tác nhân ngoài", "Thừa tác viên", "Thực thể nghiệp vụ"],
        [
            ("1", "Vòng đời lưu trú (đăng ký giữ chỗ, ký hợp đồng, gia hạn, trả phòng)", "Người thuê trọ", "Nhân viên vận hành, Chủ trọ", "Phiếu giữ chỗ, Phòng trọ, Hợp đồng, Biên bản kiểm kê"),
            ("2", "Chốt điện nước, lập hóa đơn và thanh toán", "Người thuê trọ", "Nhân viên vận hành, Chủ trọ", "Chỉ số điện nước, Hóa đơn, Biên lai thanh toán"),
            ("3", "Yêu cầu bảo trì, báo giá vật tư và nghiệm thu", "Người thuê trọ", "Nhân viên vận hành, Kỹ thuật viên, Chủ trọ", "Phiếu bảo trì, Báo giá vật tư, Nhật ký kiểm toán"),
            ("4", "Quản lý bảng giá, điều phối và báo cáo doanh thu", "—", "Chủ trọ, Nhân viên vận hành", "Công việc vận hành, Nhật ký kiểm toán"),
        ], [1.1, 4.3, 2.5, 3.3, 4.3], 9.6)

    add_sub_italic(doc, "b) Sơ đồ hoạt động quy trình nghiệp vụ kèm thừa tác viên và thực thể")
    add_body_p(doc, "Luồng phân làn trách nhiệm giữa các thừa tác viên nội bộ và các thực thể nghiệp vụ liên quan cho từng quy trình được thể hiện qua các Hình 2.6 đến Hình 2.9:")
    add_landscape_block(doc, [
        (os.path.join(DIAG_DIR, "Hinh_2_6_Swimlane_LuuTru.png"), 2, 6, "Sơ đồ hoạt động quy trình “Vòng đời lưu trú”"),
        (os.path.join(DIAG_DIR, "Hinh_2_7_Swimlane_DienNuoc.png"), 2, 7, "Sơ đồ hoạt động quy trình “Chốt điện nước, lập hóa đơn và thanh toán”"),
        (os.path.join(DIAG_DIR, "Hinh_2_8_Swimlane_BaoTri.png"), 2, 8, "Sơ đồ hoạt động quy trình “Yêu cầu bảo trì, báo giá vật tư và nghiệm thu”"),
        (os.path.join(DIAG_DIR, "Hinh_2_9_Swimlane_DieuPhoi.png"), 2, 9, "Sơ đồ hoạt động quy trình “Quản lý bảng giá, điều phối và báo cáo doanh thu”"),
    ])

    # 2.3 MÔ HÌNH HÓA CHỨC NĂNG
    add_h1(doc, "2.3. MÔ HÌNH HÓA CHỨC NĂNG")
    add_h2(doc, "2.3.1. Sơ đồ Use-Case hệ thống")
    add_body_p(doc, "Khác với Mục 2.2.1 đặt ranh giới theo tổ chức Nhà trọ X, ở Mục 2.3.1 ranh giới được chuyển sang Hệ thống phần mềm Quản lý Phòng trọ X. Do đó, cả bốn vai trò (Người thuê trọ, Nhân viên vận hành, Kỹ thuật viên và Chủ trọ) đều tương tác với ứng dụng Web từ bên ngoài phần mềm nên đều là System Actor (cùng tác nhân hệ thống ngoài là Hệ thống NH / VietQR). Các chức năng nội bộ (UC03–UC15) đều phụ thuộc <<include>> vào UC02 (Đăng nhập & Xác thực), riêng UC01 truy cập công khai như thể hiện ở Hình 2.10 và Bảng 2.11:")
    add_landscape_block(doc, [
        (os.path.join(DIAG_DIR, "Hinh_2_10_UC_He_Thong.png"), 2, 10, "Sơ đồ Use-Case hệ thống Quản lý Phòng trọ X"),
    ])

    uc_catalog = [
        ("1", "UC01", "TimPhongVaDatGiuCho", "Người thuê trọ", "Tra cứu phòng trống công khai và gửi yêu cầu đặt lịch xem hoặc giữ chỗ."),
        ("2", "UC02", "DangNhapVaXacThuc", "Cả 4 vai trò", "Xác thực tài khoản người dùng và phân quyền giao diện theo vai trò."),
        ("3", "UC03", "DuyetGiuChoVaLapHopDong", "Nhân viên vận hành", "Duyệt phiếu giữ chỗ, lập hợp đồng thuê, kiểm kê nội thất và lưu ảnh bàn giao."),
        ("4", "UC04", "XemHopDongVaYeuCau", "Người thuê trọ", "Xem hợp đồng của phòng mình và gửi yêu cầu gia hạn hoặc trả phòng."),
        ("5", "UC05", "ThanhLyVaXacNhanSanSang", "Nhân viên vận hành", "Kiểm kê trả phòng, hoàn cọc và xác nhận vệ sinh đạt chuẩn để mở lại phòng trống."),
        ("6", "UC06", "ChotDienNuocVaPhatHanhHD", "Nhân viên vận hành", "Ghi chỉ số công tơ kèm ảnh đồng hồ, tự động tính tiền và phát hành hóa đơn."),
        ("7", "UC07", "XemHoaDonVaNopMinhChung", "Người thuê trọ", "Xem chi tiết hóa đơn, ảnh đồng hồ phòng mình và gửi biên lai chuyển khoản."),
        ("8", "UC08", "DoiSoatVaQuanLyCongNo", "Nhân viên vận hành", "Đối chiếu biên lai thanh toán, xác nhận thu tiền và cập nhật hóa đơn quá hạn."),
        ("9", "UC09", "TaoPhieuBaoTriVaNghiemThu", "Người thuê trọ", "Báo hỏng thiết bị kèm ảnh hiện trường và xác nhận nghiệm thu sau sửa chữa."),
        ("10", "UC10", "TiepNhanVaDieuPhoiBaoTri", "NV vận hành, Chủ trọ", "Tiếp nhận phiếu sự cố mới và phân công cho kỹ thuật viên phụ trách."),
        ("11", "UC11", "KhaoSatBaoGiaVaSuaChua", "Kỹ thuật viên", "Khảo sát thực tế, lập báo giá vật tư động và tải ảnh nghiệm thu hoàn thành."),
        ("12", "UC12", "PheDuyetChiPhiBaoTri", "Chủ trọ", "Xem xét báo giá vật tư, phê duyệt chi phí và quyết định bên chịu phí."),
        ("13", "UC13", "QuanTriPhongGiaVaQuyen", "Chủ trọ", "Quản lý danh mục phòng, bảng giá dịch vụ gốc và phân quyền tài khoản."),
        ("14", "UC14", "GiaoViecVaCapNhatTienDo", "Chủ trọ, NV vận hành", "Giao công việc vận hành định kỳ và theo dõi tiến độ thực hiện."),
        ("15", "UC15", "DashboardVaTraCuuHopNhat", "Chủ trọ, NV vận hành", "Tổng hợp tài chính, cảnh báo phòng chờ quá 48 giờ và tra cứu hợp nhất 3 kho."),
    ]
    add_styled_table(doc, "Bảng 2.11: Danh mục các Use-Case hệ thống Quản lý Phòng trọ X",
        ["STT", "Mã UC", "Tên Use-Case hệ thống", "Tác nhân chính", "Mục đích tự động hóa cốt lõi"],
        uc_catalog, [1.0, 1.4, 4.3, 3.0, 5.8], 9.2)

    add_h2(doc, "2.3.2. Đặc tả Use-Case hệ thống")
    add_body_p(doc, "Bảng 2.12 đến Bảng 2.26 đặc tả chi tiết cho 15 Use-Case hệ thống:")
    uc_specs = [
        ("UC01", "TimPhongVaDatGiuCho", "Tìm kiếm phòng trống & Đặt giữ chỗ", "Cho phép người thuê trọ chưa đăng nhập xem danh sách phòng trống kèm hình ảnh và gửi yêu cầu đặt lịch xem hoặc giữ chỗ.", "Người thuê trọ", "UC03", "1. Người thuê lọc phòng theo trạng thái và mức giá mong muốn.\n2. Hệ thống hiển thị danh sách phòng trống cùng hình ảnh minh họa.\n3. Người thuê chọn phòng, nhập họ tên, số điện thoại, ngày hẹn xem và gửi yêu cầu.\n4. Hệ thống ghi nhận phiếu giữ chỗ, chuyển phòng sang đang giữ chỗ và thông báo cho nhân viên vận hành.", "- A3.1 (Bước 3): Phòng vừa được người khác giữ chỗ trước đó → thông báo phòng không còn trống và yêu cầu chọn phòng khác.", "Không yêu cầu đăng nhập.", "Phiếu giữ chỗ được ghi nhận chờ duyệt; trạng thái phòng chuyển sang đang giữ chỗ."),
        ("UC02", "DangNhapVaXacThuc", "Đăng nhập & Xác thực phân quyền", "Xác thực tài khoản người dùng nội bộ và hiển thị đúng danh mục chức năng theo vai trò được cấp.", "Cả 4 vai trò", "UC03–UC15", "1. Người dùng nhập tên đăng nhập và mật khẩu.\n2. Hệ thống kiểm tra thông tin xác thực và trạng thái hoạt động của tài khoản.\n3. Hệ thống ghi nhận nhật ký đăng nhập và điều hướng tới màn hình đúng vai trò.", "- A2.1 (Bước 2): Sai mật khẩu hoặc tài khoản bị khóa → từ chối truy cập và yêu cầu nhập lại.", "Tài khoản đã được cấp và đang hoạt động.", "Người dùng được xác thực và chỉ thấy các chức năng thuộc quyền hạn."),
        ("UC03", "DuyetGiuChoVaLapHopDong", "Duyệt giữ chỗ, Lập hợp đồng & Check-in", "Nhân viên vận hành duyệt phiếu giữ chỗ, lập hợp đồng thuê phòng, ghi biên bản kiểm kê nội thất và lưu ảnh bàn giao.", "Nhân viên vận hành", "UC01, UC02", "1. Nhân viên chọn phiếu giữ chỗ đang chờ duyệt.\n2. Nhập thông tin căn cước, thời hạn hợp đồng, tiền cọc, danh mục nội thất bàn giao và đính kèm ảnh biên bản.\n3. Hệ thống tạo hợp đồng mới, chuyển phiếu giữ chỗ sang đã duyệt, đổi phòng sang đang thuê và lưu biên bản kiểm kê.", "- A2.1 (Bước 2): Ngày kết thúc không sau ngày bắt đầu hoặc phòng đang có hợp đồng hiệu lực → hủy giao dịch và xóa ảnh vừa tải lên.", "Đã đăng nhập với vai trò Nhân viên vận hành.", "Hợp đồng có hiệu lực được thiết lập kèm biên bản và ảnh bàn giao."),
        ("UC04", "XemHopDongVaYeuCau", "Xem hợp đồng & Gửi yêu cầu gia hạn/trả phòng", "Người thuê trọ xem hợp đồng phòng của chính mình và gửi yêu cầu gia hạn hoặc báo trả phòng trước hạn.", "Người thuê trọ", "UC02, UC05", "1. Người thuê mở danh sách hợp đồng thuộc sở hữu của mình.\n2. Chọn loại yêu cầu (gia hạn hoặc trả phòng), ngày mong muốn, lý do và gửi.\n3. Hệ thống cập nhật trạng thái yêu cầu và gửi thông báo đến nhân viên vận hành.", "- A1.1 (Bước 1): Cố tình truy cập hợp đồng của phòng khác → hệ thống từ chối quyền truy cập (HTTP 403).", "Đã đăng nhập với vai trò Người thuê trọ có hợp đồng hiệu lực.", "Yêu cầu gia hạn hoặc trả phòng được ghi nhận để nhân viên xử lý."),
        ("UC05", "ThanhLyVaXacNhanSanSang", "Thanh lý Check-out & Xác nhận phòng sẵn sàng", "Nhân viên vận hành kiểm kê trả phòng và trực tiếp kiểm tra, xác nhận phòng vệ sinh đạt chuẩn để mở lại trạng thái trống.", "Nhân viên vận hành", "UC04, UC15", "1. Nhân viên chọn hợp đồng đang thuê, nhập chi phí khấu trừ hư hại/vệ sinh ngoài (nếu có) và tải ảnh kiểm kê trả phòng.\n2. Hệ thống tính tiền hoàn cọc, kết thúc hợp đồng và chuyển phòng sang đang chuẩn bị.\n3. Sau khi hoàn tất dọn dẹp, nhân viên chọn phòng đang chuẩn bị và tải ảnh xác nhận vệ sinh đạt chuẩn để mở lại phòng trống.", "- A1.1 (Bước 1): Thiếu ảnh minh chứng hoặc chi phí khấu trừ âm → từ chối và yêu cầu bổ sung.\n- A3.1 (Bước 3): Thiếu ảnh xác nhận vệ sinh → không cho phép chuyển phòng về trạng thái trống.", "Đã đăng nhập với vai trò Nhân viên vận hành.", "Hợp đồng thanh lý xong; phòng mở lại trạng thái trống khi có ảnh đạt chuẩn."),
        ("UC06", "ChotDienNuocVaPhatHanhHD", "Chốt chỉ số điện nước & Phát hành hóa đơn", "Nhân viên ghi chỉ số điện nước kèm ảnh chụp đồng hồ; hệ thống tự động tính tiền phòng, điện nước, dịch vụ và cộng phí bảo trì khách chịu.", "Nhân viên vận hành", "UC07, UC12", "1. Nhân viên chọn phòng đang thuê, kỳ hóa đơn, nhập chỉ số mới và đính kèm ảnh chụp đồng hồ.\n2. Hệ thống kiểm tra chỉ số mới không nhỏ hơn chỉ số cũ.\n3. Hệ thống tính tổng tiền (bao gồm phí bảo trì người thuê chịu nếu có) và phát hành hóa đơn gửi người thuê.", "- A2.1 (Bước 2): Chỉ số mới nhỏ hơn chỉ số cũ hoặc trùng kỳ hóa đơn → hủy giao dịch và xóa ảnh vừa tải lên trên MinIO.", "Đã đăng nhập Nhân viên vận hành; phòng đang có hợp đồng hiệu lực.", "Chỉ số công tơ và hóa đơn kỳ mới được phát hành đầy đủ."),
        ("UC07", "XemHoaDonVaNopMinhChung", "Xem hóa đơn, Điện nước & Nộp minh chứng thanh toán", "Người thuê trọ xem chi tiết hóa đơn, ảnh đồng hồ của phòng mình và gửi ảnh biên lai chuyển khoản ngân hàng.", "Người thuê trọ", "UC06, UC08", "1. Người thuê mở danh sách hóa đơn của mình, xem chi tiết các khoản thu và ảnh đồng hồ.\n2. Thực hiện chuyển khoản qua ngân hàng/VietQR.\n3. Nhập mã giao dịch, số tiền, đính kèm ảnh biên lai và gửi yêu cầu đối soát.", "- A1.1 (Bước 1): Người thuê cố xem hóa đơn hoặc ảnh đồng hồ của phòng khác → từ chối truy cập (HTTP 403).", "Đã đăng nhập với vai trò Người thuê trọ.", "Chứng từ thanh toán được gửi và hóa đơn chuyển sang chờ đối soát."),
        ("UC08", "DoiSoatVaQuanLyCongNo", "Đối soát thanh toán & Quản lý công nợ", "Nhân viên vận hành kiểm tra ảnh biên lai chuyển khoản, xác nhận thu tiền để ghi nhận doanh thu và cập nhật hóa đơn quá hạn.", "Nhân viên vận hành", "UC07, UC15", "1. Nhân viên lọc danh sách hóa đơn chờ đối soát và mở xem ảnh biên lai.\n2. Đối chiếu với sao kê ngân hàng thực tế.\n3. Chọn xác nhận thu tiền (hóa đơn chuyển đã thanh toán) hoặc từ chối biên lai chưa hợp lệ.\n4. Sử dụng chức năng quét quá hạn để đánh dấu hóa đơn trễ hạn.", "- A3.1 (Bước 3): Nhân viên cố xóa lịch sử hóa đơn hoặc chứng từ thanh toán → hệ thống chặn thao tác.", "Đã đăng nhập với vai trò Nhân viên vận hành.", "Doanh thu được cập nhật đồng bộ; lịch sử đối soát được lưu vết bất biến."),
        ("UC09", "TaoPhieuBaoTriVaNghiemThu", "Tạo phiếu bảo trì & Nghiệm thu sửa chữa", "Người thuê trọ gửi báo cáo sự cố hư hỏng kèm hình ảnh và xác nhận nghiệm thu sau khi kỹ thuật viên hoàn thành sửa chữa.", "Người thuê trọ", "UC10, UC11", "1. Người thuê nhập tiêu đề, mô tả sự cố, mức độ ưu tiên và đính kèm ảnh hiện trường.\n2. Hệ thống tạo phiếu bảo trì mới và gửi thông báo cho nhân viên điều phối.\n3. Khi nhận được ảnh nghiệm thu từ kỹ thuật viên, người thuê kiểm tra và xác nhận hoàn thành.", "- A3.1 (Bước 3): Người thuê cố nghiệm thu phiếu bảo trì của phòng khác → hệ thống từ chối truy cập (HTTP 403).", "Đã đăng nhập Người thuê trọ có hợp đồng hiệu lực.", "Phiếu bảo trì được khởi tạo hoặc đóng hoàn thành đồng bộ quyết toán."),
        ("UC10", "TiepNhanVaDieuPhoiBaoTri", "Tiếp nhận & Điều phối phiếu bảo trì", "Nhân viên vận hành hoặc Chủ trọ tiếp nhận phiếu sự cố mới và phân công cho kỹ thuật viên phù hợp.", "Nhân viên vận hành, Chủ trọ", "UC09, UC11", "1. Mở danh sách phiếu bảo trì mới tạo.\n2. Chọn kỹ thuật viên phụ trách, ghi chú điều phối và xác nhận phân công.\n3. Hệ thống cập nhật người phụ trách và gửi thông báo tới kỹ thuật viên.", "- A2.1 (Bước 2): Tài khoản được chọn không phải kỹ thuật viên → yêu cầu chọn lại.", "Đã đăng nhập Nhân viên vận hành hoặc Chủ trọ.", "Phiếu chuyển sang đã phân công và xuất hiện trong danh sách công việc của kỹ thuật viên."),
        ("UC11", "KhaoSatBaoGiaVaSuaChua", "Khảo sát, Báo giá vật tư & Cập nhật sửa chữa", "Kỹ thuật viên xử lý các phiếu được phân công: khảo sát, lập báo giá vật tư động (nếu cần), thực hiện sửa chữa và tải ảnh nghiệm thu.", "Kỹ thuật viên", "UC10, UC12", "1. Kỹ thuật viên mở danh sách phiếu được gán cho mình.\n2. Nếu không tốn vật tư, bắt đầu sửa chữa ngay.\n3. Nếu cần thay vật tư, nhập từng dòng vật tư động, đề xuất bên chịu phí và gửi chủ trọ duyệt.\n4. Sau khi sửa xong, tải ảnh nghiệm thu hoàn thành để chờ người thuê xác nhận.", "- A1.1 (Bước 1): Kỹ thuật viên cố thao tác trên phiếu không được gán cho mình → hệ thống từ chối truy cập (HTTP 403).", "Đã đăng nhập Kỹ thuật viên và được phân công phiếu.", "Báo giá vật tư hoặc ảnh nghiệm thu được lưu nhận đầy đủ."),
        ("UC12", "PheDuyetChiPhiBaoTri", "Phê duyệt chi phí & Phân bổ bên chịu phí bảo trì", "Chủ trọ xem xét bảng báo giá vật tư từ kỹ thuật viên, phê duyệt hoặc từ chối và quyết định bên chịu phí (chủ trọ hay người thuê).", "Chủ trọ", "UC11, UC06", "1. Chủ trọ mở danh sách phiếu đang chờ duyệt chi phí.\n2. Xem chi tiết từng hạng mục vật tư kỹ thuật viên đề xuất.\n3. Chọn bên chịu phí cuối cùng và nhấn phê duyệt (hoặc từ chối).\n4. Hệ thống cập nhật quyết định và ghi nhật ký kiểm toán.", "- A1.1 (Bước 1): Nhân viên vận hành cố truy cập chức năng phê duyệt chi phí vượt định mức → bị chặn (HTTP 403).", "Đã đăng nhập với vai trò Chủ trọ.", "Chi phí bảo trì được phê duyệt và phân bổ đúng bên chịu trách nhiệm."),
        ("UC13", "QuanTriPhongGiaVaQuyen", "Quản lý phòng, Bảng giá & Phân quyền nhân sự", "Chủ trọ quản trị danh mục phòng (kèm ảnh công khai), điều chỉnh bảng giá dịch vụ gốc và phân quyền 4 vai trò tài khoản.", "Chủ trọ", "UC01, UC06", "1. Chủ trọ thêm/cập nhật thông tin phòng và tải ảnh minh họa công khai.\n2. Điều chỉnh đơn giá điện, nước, rác, internet và gửi xe.\n3. Quản lý vai trò tài khoản người dùng trong hệ thống.", "- A2.1 (Bước 2): Nhân viên vận hành cố sửa bảng giá gốc hoặc thay đổi phân quyền → bị chặn (HTTP 403).", "Đã đăng nhập với vai trò Chủ trọ.", "Danh mục phòng, bảng giá và phân quyền được cập nhật nhất quán."),
        ("UC14", "GiaoViecVaCapNhatTienDo", "Giao việc vận hành & Cập nhật tiến độ", "Chủ trọ giao công việc vận hành cho nhân viên; nhân viên thực hiện và cập nhật trạng thái tiến độ kèm minh chứng.", "Chủ trọ, Nhân viên vận hành", "UC02", "1. Chủ trọ tạo đầu việc mới, chọn nhân viên phụ trách và hạn hoàn thành.\n2. Nhân viên xem danh sách việc được giao và cập nhật trạng thái (chưa làm, đang làm, hoàn thành).\n3. Hệ thống lưu lịch sử thay đổi và gửi thông báo.", "- A2.1 (Bước 2): Nhân viên cố cập nhật công việc không được giao cho mình → hệ thống từ chối truy cập.", "Đã đăng nhập Chủ trọ hoặc Nhân viên vận hành.", "Trạng thái tiến độ công việc được theo dõi minh bạch."),
        ("UC15", "DashboardVaTraCuuHopNhat", "Dashboard tài chính, Cảnh báo 48h & Tra cứu hợp nhất", "Cung cấp bảng tổng hợp doanh thu – chi phí – lợi nhuận, cảnh báo đỏ phòng chờ quá 48 giờ, tìm kiếm lịch sử vật tư/sự cố và tra cứu hợp nhất 3 kho dữ liệu.", "Chủ trọ, Nhân viên vận hành*", "Tất cả UC", "1. Mở màn hình tổng quan để theo dõi tỷ lệ lấp đầy và danh sách phòng chờ quá 48 giờ.\n2. Nhập từ khóa sự cố hoặc vật tư để tìm kiếm nhanh.\n3. Mở cửa sổ tra cứu hợp nhất để xem đồng thời dữ liệu lõi, nhật ký kiểm toán và hình ảnh minh chứng.", "- A1.1 (Bước 1): Nhân viên vận hành bị giới hạn quyền, không xem được chỉ số lợi nhuận ròng và tổng chi phí bảo trì.", "Đã đăng nhập Chủ trọ hoặc Nhân viên vận hành.", "Người quản trị nắm bắt kịp thời tình hình tài chính, cảnh báo quá hạn và bằng chứng xác thực."),
    ]
    for idx, (code, camel, vn, summ, act, rel, mf, af, pre, post) in enumerate(uc_specs, 12):
        add_spec_table(doc, f"Bảng 2.{idx}: Đặc tả Use-Case hệ thống {camel}", [
            ("Tên use case", f"{camel} ({code} – {vn})"),
            ("Tóm tắt", summ),
            ("Tác nhân", act),
            ("Use case liên quan", rel),
            ("Dòng sự kiện chính", mf),
            ("Dòng sự kiện phụ", af),
            ("Điều kiện tiên quyết", pre),
            ("Hậu điều kiện", post),
        ], col_widths_cm=(4.1, 11.4), font_size=9.7)

    add_h1(doc, "2.4. SƠ ĐỒ LỚP MỨC PHÂN TÍCH")
    add_body_p(doc, "Sơ đồ lớp mức phân tích biểu diễn cấu trúc tĩnh của các thực thể nghiệp vụ cốt lõi trong Hệ thống Quản lý Phòng trọ X ở mức khái niệm (không gắn kiểu dữ liệu cài đặt hay khóa ngoại vật lý), thể hiện các thuộc tính, hành vi khái quát và mối liên kết kèm bản số (Hình 2.11):")
    add_landscape_block(doc, [
        (os.path.join(DIAG_DIR, "Hinh_2_11_SoDoLop_PhanTich.png"), 2, 11, "Sơ đồ lớp mức phân tích của Hệ thống Quản lý Phòng trọ X"),
    ])

    add_h1(doc, "2.5. KẾT CHƯƠNG")
    add_body_p(doc, "Chương 2 đã hoàn tất phân tích Hệ thống Quản lý Phòng trọ X từ 9 Use-Case nghiệp vụ (Bảng 2.1–2.9, Hình 2.1–2.5), tổng hợp thừa tác viên và thực thể nghiệp vụ (Bảng 2.10, Hình 2.6–2.9), xác định 15 Use-Case hệ thống tự động hóa (Hình 2.10, Bảng 2.11–2.26) đến Sơ đồ lớp mức phân tích (Hình 2.11), làm nền tảng trực tiếp để chuyển sang giai đoạn thiết kế ở Chương 3.")

    # ========================================================================
    # CHƯƠNG 3. THIẾT KẾ HỆ THỐNG
    # ========================================================================
    add_chapter_heading(doc, "CHƯƠNG 3.", "THIẾT KẾ HỆ THỐNG")

    add_h1(doc, "3.1. GIỚI THIỆU")
    add_body_p(doc, "Nếu giai đoạn phân tích (Chương 2) xác định hệ thống cần làm gì ở mức khái niệm, thì giai đoạn thiết kế (Chương 3) giải quyết bài toán hiện thực hóa kỹ thuật trên kiến trúc đa mô hình gồm PostgreSQL 16 (dữ liệu giao dịch ACID), MongoDB 7 (nhật ký bất biến và dữ liệu phi cấu trúc) và MinIO S3 (lưu trữ tệp hình ảnh công khai và riêng tư).")

    add_h1(doc, "3.2. THIẾT KẾ CSDL")
    add_h2(doc, "3.2.1. Mô hình dữ liệu quan hệ")
    add_body_p(doc, "Từ Sơ đồ lớp mức phân tích (Hình 2.11), nhóm chuyển đổi sang Mô hình dữ liệu quan hệ trên PostgreSQL 16 theo 4 quy tắc ánh xạ và tách riêng phần dữ liệu phi cấu trúc / tệp nhị phân sang MongoDB và MinIO:")
    add_numbered_step(doc, "1.", "Ánh xạ lớp thực thể giao dịch: 11 lớp nghiệp vụ có cấu trúc chặt chẽ chuyển thành 11 bảng PostgreSQL với khóa chính tự tăng id (SERIAL) và mã nghiệp vụ duy nhất (room_code, contract_code, invoice_code, ticket_code, task_code).")
    add_numbered_step(doc, "2.", "Ánh xạ quan hệ 1 – n và 1 – 0..1: Đưa khóa chính phía 1 làm khóa ngoại phía nhiều: room_id tại bookings, contracts, utility_readings, invoices, maintenance_tickets, staff_tasks; tenant_id/staff_id/processed_by/assigned_to/technician_id tham chiếu users(id); booking_id (NULL) tại contracts; utility_reading_id (NULL) tại invoices; billed_invoice_id (NULL) tại maintenance_tickets.")
    add_numbered_step(doc, "3.", "Phân tách dữ liệu phi cấu trúc sang MongoDB 7: Ba lớp Biên bản kiểm kê, Tiến trình bảo trì và Nhật ký kiểm toán (cùng collection thông báo notifications) được lưu thành 4 collection trên MongoDB nhằm hỗ trợ danh sách nội thất/vật tư động, Text Index và cơ chế chỉ ghi nối bất biến (append-only audit_logs), gắn tham chiếu ngược pg_ref_type và pg_ref_id về PostgreSQL.")
    add_numbered_step(doc, "4.", "Lưu trữ tệp đa phương tiện trên MinIO S3: Các cột hình ảnh trên PostgreSQL chỉ lưu chuỗi khóa đối tượng (*_key) trỏ tới 2 bucket là public-rooms (ảnh phòng công khai) và private-evidence (ảnh CCCD/bàn giao, ảnh đồng hồ, biên lai chuyển khoản, ảnh bảo trì).")

    add_body_p(doc, "Lược đồ cơ sở dữ liệu quan hệ tổng quát (11 bảng PostgreSQL – PK gạch chân in đậm, FK # in nghiêng):", space_after=3)
    schemas = [
        ("users", [("id", "PK"), ("username", ""), ("password_hash", ""), ("full_name", ""), ("phone", ""), ("email", ""), ("cccd", ""), ("role", ""), ("is_active", ""), ("created_at", "")]),
        ("rooms", [("id", "PK"), ("room_code", ""), ("room_name", ""), ("floor", ""), ("area_m2", ""), ("base_rent", ""), ("status", ""), ("preparing_since", ""), ("public_image_key", ""), ("cleaning_evidence_key", ""), ("description", ""), ("updated_at", "")]),
        ("service_prices", [("id", "PK"), ("service_code", ""), ("service_name", ""), ("unit", ""), ("unit_price", ""), ("is_active", ""), ("updated_by", "FK"), ("updated_at", "")]),
        ("bookings", [("id", "PK"), ("room_id", "FK"), ("guest_name", ""), ("guest_phone", ""), ("guest_email", ""), ("visit_date", ""), ("note", ""), ("status", ""), ("processed_by", "FK"), ("created_at", "")]),
        ("contracts", [("id", "PK"), ("contract_code", ""), ("room_id", "FK"), ("tenant_id", "FK"), ("staff_id", "FK"), ("booking_id", "FK"), ("start_date", ""), ("end_date", ""), ("monthly_rent", ""), ("deposit_amount", ""), ("status", ""), ("requested_date", ""), ("request_reason", ""), ("checkin_evidence_key", ""), ("checkout_evidence_key", ""), ("damage_fee", ""), ("external_cleaning_fee", ""), ("deposit_refund", ""), ("terminated_at", ""), ("created_at", "")]),
        ("utility_readings", [("id", "PK"), ("room_id", "FK"), ("contract_id", "FK"), ("billing_month", ""), ("old_electric", ""), ("new_electric", ""), ("old_water", ""), ("new_water", ""), ("meter_photo_key", ""), ("recorded_by", "FK"), ("recorded_at", "")]),
        ("invoices", [("id", "PK"), ("invoice_code", ""), ("contract_id", "FK"), ("room_id", "FK"), ("tenant_id", "FK"), ("utility_reading_id", "FK"), ("billing_month", ""), ("due_date", ""), ("total_amount", ""), ("status", ""), ("issued_by", "FK"), ("created_at", ""), ("paid_at", "")]),
        ("invoice_items", [("id", "PK"), ("invoice_id", "FK"), ("item_type", ""), ("description", ""), ("quantity", ""), ("unit_price", ""), ("amount", "")]),
        ("payments", [("id", "PK"), ("invoice_id", "FK"), ("tenant_id", "FK"), ("amount", ""), ("transaction_ref", ""), ("receipt_image_key", ""), ("status", ""), ("reconciled_by", "FK"), ("reconcile_note", ""), ("submitted_at", ""), ("reconciled_at", "")]),
        ("maintenance_tickets", [("id", "PK"), ("ticket_code", ""), ("room_id", "FK"), ("contract_id", "FK"), ("tenant_id", "FK"), ("assigned_staff_id", "FK"), ("technician_id", "FK"), ("title", ""), ("description", ""), ("priority", ""), ("status", ""), ("estimated_cost", ""), ("approved_cost", ""), ("cost_bearer", ""), ("billed_invoice_id", "FK"), ("issue_photo_key", ""), ("completion_photo_key", ""), ("completed_at", ""), ("confirmed_at", ""), ("created_at", ""), ("updated_at", "")]),
        ("staff_tasks", [("id", "PK"), ("task_code", ""), ("title", ""), ("description", ""), ("room_id", "FK"), ("assigned_to", "FK"), ("created_by", "FK"), ("due_date", ""), ("status", ""), ("evidence_key", ""), ("created_at", ""), ("updated_at", "")]),
    ]
    for tn, cols in schemas:
        add_relational_schema_line(doc, tn, cols)

    add_body_p(doc, "Cấu trúc chi tiết từng cột (tên cột, kiểu dữ liệu, Nulls) và các mối liên kết khóa ngoại của 11 bảng được thể hiện trực tiếp tại Hình 3.1:")
    add_landscape_block(doc, [
        (os.path.join(DIAG_DIR, "Hinh_3_1_MoHinhDuLieuQuanHe.png"), 3, 1, "Mô hình dữ liệu quan hệ của Hệ thống Quản lý Phòng trọ X"),
    ])

    add_styled_table(doc, "Bảng 3.1: Phân bổ trách nhiệm lưu trữ trên kiến trúc đa mô hình", ["Kho dữ liệu", "Thành phần lưu trữ", "Vai trò và cơ chế bảo vệ"], [
        ("PostgreSQL 16", "11 bảng giao dịch (users, rooms, service_prices, bookings, contracts, utility_readings, invoices, invoice_items, payments, maintenance_tickets, staff_tasks)", "Lưu trữ dữ liệu giao dịch lõi bảo đảm ACID, ràng buộc CHECK, chỉ mục duy nhất có điều kiện và Trigger chặn xóa."),
        ("MongoDB 7", "audit_logs, ticket_timelines, room_inspections, notifications", "Lưu dữ liệu phi cấu trúc, mảng vật tư linh hoạt, Text Index tìm kiếm và nhật ký kiểm toán bất biến tham chiếu ngược pg_ref_type/pg_ref_id."),
        ("MinIO S3", "Bucket public-rooms (công khai đọc) và private-evidence (riêng tư)", "Lưu trữ hình ảnh phòng và minh chứng nhạy cảm. Bucket riêng tư chỉ cấp Presigned URL thời hạn 600 giây qua xác thực quyền."),
    ], [3.0, 6.0, 6.5], 10.0)
    add_portrait_figure(doc, os.path.join(DIAG_DIR, "Hinh_3_2_KienTruc_Polyglot.png"), 3, 2, "Kiến trúc tổng thể đa mô hình dữ liệu và bảo mật hai lớp", width_cm=15.2)

    # 3.2.2 RBTV — 7 bảng độc lập theo chuẩn mẫu (Phát biểu | Bối cảnh | Biểu thức tân từ | Bảng tầm ảnh hưởng 4 cột)
    add_h2(doc, "3.2.2. Ràng buộc toàn vẹn")
    add_body_p(doc, "Tuân thủ nguyên tắc trình bày tinh gọn (không lặp lại khóa chính, khóa ngoại; các ràng buộc miền giá trị cùng dạng chỉ mô tả đại diện một lần ở RB1), hệ thống thiết lập 7 ràng buộc toàn vẹn nghiệp vụ cốt lõi dưới dạng biểu thức tân từ toán học chuẩn xác (Bảng 3.2 – Bảng 3.8):")

    add_rbtv_table(doc,
        "Bảng 3.2: Đặc tả RBTV RB1 (Miền giá trị, trạng thái và thứ tự hợp lệ nội bộ)",
        "RB1: Ràng buộc miền giá trị, tập trạng thái nghiệp vụ và thứ tự liên thuộc tính nội bộ",
        "Các thuộc tính số lượng, diện tích, tiền thuê phải dương hoặc không âm; trạng thái thuộc đúng danh mục quy định (mẫu đại diện trên rooms). Trên cùng một bộ dữ liệu, ngày kết thúc hợp đồng phải lớn hơn ngày bắt đầu và chỉ số đồng hồ mới không được nhỏ hơn chỉ số cũ.",
        "rooms, contracts, utility_readings (mẫu đại diện)",
        "(1) ∀r ∈ rooms: (r.floor ≥ 1) ∧ (r.area_m2 > 0) ∧ (r.base_rent > 0)\n    ∧ (r.status ∈ {'TRONG', 'DANG_GIU_CHO', 'DANG_THUE', 'DANG_CHUAN_BI'})\n(2) ∀c ∈ contracts: (c.end_date > c.start_date) ∧ (c.monthly_rent > 0) ∧ (c.deposit_amount ≥ 0)\n(3) ∀u ∈ utility_readings: (u.new_electric ≥ u.old_electric ≥ 0) ∧ (u.new_water ≥ u.old_water ≥ 0)",
        [
            ("rooms", "+", "−", "+ (floor, area_m2, base_rent, status)"),
            ("contracts", "+", "−", "+ (start_date, end_date, monthly_rent, deposit_amount)"),
            ("utility_readings", "+", "−", "+ (old_electric, new_electric, old_water, new_water)"),
        ])

    add_rbtv_table(doc,
        "Bảng 3.3: Đặc tả RBTV RB2 (Chống ký trùng hợp đồng hiệu lực trên cùng phòng)",
        "RB2: Ràng buộc liên bộ bảo đảm mỗi phòng có tối đa một hợp đồng đang hiệu lực",
        "Hai hợp đồng phân biệt bất kỳ của cùng một phòng không được đồng thời nằm trong tập trạng thái đang hiệu lực {'ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED'}.",
        "contracts",
        "∀c1, c2 ∈ contracts:\n  (c1.id ≠ c2.id ∧ c1.room_id = c2.room_id\n   ∧ c1.status ∈ {'ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED'})\n  ⇒ c2.status = 'TERMINATED'",
        [
            ("contracts", "+", "−", "+ (room_id, status)"),
        ])

    add_rbtv_table(doc,
        "Bảng 3.4: Đặc tả RBTV RB3 (Tính duy nhất kỳ chốt và đơn điệu chỉ số điện nước)",
        "RB3: Ràng buộc liên bộ về tính duy nhất kỳ chốt và tổng tiền hóa đơn",
        "Mỗi phòng chỉ được chốt tối đa một bản ghi chỉ số trong cùng một kỳ billing_month. Tổng tiền của mỗi hóa đơn phải bằng tổng thành tiền các dòng chi tiết invoice_items thuộc hóa đơn đó.",
        "utility_readings, invoices, invoice_items",
        "(1) ∀u1, u2 ∈ utility_readings:\n    (u1.id ≠ u2.id ∧ u1.room_id = u2.room_id) ⇒ (u1.billing_month ≠ u2.billing_month)\n(2) ∀inv ∈ invoices:\n    inv.total_amount = ∑ (it.amount)  với it ∈ invoice_items ∧ it.invoice_id = inv.id",
        [
            ("utility_readings", "+", "−", "+ (room_id, billing_month)"),
            ("invoices", "+", "−", "+ (total_amount)"),
            ("invoice_items", "+", "+", "+ (invoice_id, amount)"),
        ])

    add_rbtv_table(doc,
        "Bảng 3.5: Đặc tả RBTV RB4 (Bất biến lịch sử giao dịch tài chính và chỉ số công tơ)",
        "RB4: Ràng buộc bảo toàn lịch sử bất biến đối với chứng từ tài chính",
        "Không cho phép xóa vật lý bất kỳ bản ghi nào đã phát sinh trong các bảng hóa đơn, giao dịch thanh toán và chỉ số điện nước đã chốt.",
        "invoices, payments, utility_readings",
        "∀t ∈ {invoices, payments, utility_readings}, ∀x ∈ t(trước thao tác):\n  x ∈ t(sau thao tác)",
        [
            ("invoices", "−", "+", "−"),
            ("payments", "−", "+", "−"),
            ("utility_readings", "−", "+", "−"),
        ])

    add_rbtv_table(doc,
        "Bảng 3.6: Đặc tả RBTV RB5 (Phạm vi vai trò hợp lệ của tài khoản người dùng)",
        "RB5: Ràng buộc miền giá trị vai trò và phân quyền kỹ thuật viên bảo trì",
        "Mỗi tài khoản người dùng chỉ thuộc đúng một trong bốn vai trò quy định của hệ thống; tài khoản được phân công xử lý kỹ thuật trên phiếu bảo trì bắt buộc mang vai trò 'technician'.",
        "users, maintenance_tickets",
        "(1) ∀u ∈ users: u.role ∈ {'tenant', 'staff', 'technician', 'landlord'}\n(2) ∀mt ∈ maintenance_tickets (mt.technician_id ≠ NULL):\n    ∃u ∈ users (u.id = mt.technician_id ∧ u.role = 'technician')",
        [
            ("users", "+", "−", "+ (role)"),
            ("maintenance_tickets", "+", "−", "+ (technician_id)"),
        ])

    add_rbtv_table(doc,
        "Bảng 3.7: Đặc tả RBTV RB6 (Nhất quán đối tượng tệp minh chứng và giao dịch CSDL)",
        "RB6: Ràng buộc liên kho bảo đảm không tồn tại tệp minh chứng mồ côi",
        "Mọi khóa đối tượng tệp minh chứng k lưu trong bucket private-evidence thuộc nhóm chỉ số công tơ, bàn giao hoặc biên lai thanh toán phải tồn tại đúng một bản ghi tham chiếu hợp lệ trong PostgreSQL.",
        "utility_readings, contracts, payments",
        "∀k ∈ MinIO(private-evidence):\n  (∃u ∈ utility_readings: u.meter_photo_key = k)\n  ∨ (∃c ∈ contracts: c.checkin_evidence_key = k ∨ c.checkout_evidence_key = k)\n  ∨ (∃p ∈ payments: p.receipt_image_key = k)\n  ∨ (∃mt ∈ maintenance_tickets: mt.issue_photo_key = k ∨ mt.completion_photo_key = k)\n  ∨ (∃r ∈ rooms: r.cleaning_evidence_key = k)",
        [
            ("utility_readings", "+", "+", "+ (meter_photo_key)"),
            ("contracts", "+", "+", "+ (checkin_evidence_key, checkout_evidence_key)"),
            ("payments", "+", "+", "+ (receipt_image_key)"),
            ("rooms", "−", "−", "+ (cleaning_evidence_key)"),
        ])

    add_rbtv_table(doc,
        "Bảng 3.8: Đặc tả RBTV RB7 (Điều kiện cảnh báo phòng ở trạng thái chờ quá 48 giờ)",
        "RB7: Ràng buộc giám sát thời gian chuẩn bị phòng và đối soát thanh toán",
        "Mọi phòng ở trạng thái 'DANG_CHUAN_BI' có thời gian chờ vượt quá 48 giờ tính từ mốc preparing_since phải được đánh dấu cảnh báo trên Dashboard. Khi có giao dịch thanh toán 'DA_XAC_NHAN' đủ tổng tiền, hóa đơn chuyển sang 'DA_THANH_TOAN'.",
        "rooms, invoices, payments",
        "(1) ∀r ∈ rooms: (r.status = 'DANG_CHUAN_BI' ∧ r.preparing_since ≠ NULL\n    ∧ (t_hiện_tại − r.preparing_since) > 48 giờ) ⇒ CảnhBáoQuáHạn(r) = TRUE\n(2) ∀inv ∈ invoices:\n    (∑ (p.amount) với p ∈ payments ∧ p.invoice_id = inv.id ∧ p.status = 'DA_XAC_NHAN' ≥ inv.total_amount)\n    ⇔ inv.status = 'DA_THANH_TOAN'",
        [
            ("rooms", "−", "−", "+ (status, preparing_since)"),
            ("invoices", "−", "−", "+ (status, total_amount)"),
            ("payments", "+", "−", "+ (amount, status)"),
        ])

    # 3.3 THIẾT KẾ GIAO DIỆN HỆ THỐNG
    add_h1(doc, "3.3. THIẾT KẾ GIAO DIỆN HỆ THỐNG")
    ui_items = [
        ("UC01", "MHDatGiuCho", "MH01_MHDatGiuCho.png", "Bộ lọc phòng trống, lưới thẻ phòng kèm ảnh công khai và phiếu đặt lịch giữ chỗ."),
        ("UC02", "MHDangNhap", "MH02_MHDangNhap.png", "Đăng nhập JWT/bcrypt và khung chuyển nhanh 4 vai trò kiểm thử phân quyền."),
        ("UC03", "MHLapHopDong", "MH03_MHLapHopDong.png", "Bảng phiếu giữ chỗ, biểu mẫu lập hợp đồng Check-in kèm biên bản kiểm kê và ảnh bàn giao."),
        ("UC04", "MHHopDongCuaToi", "MH04_MHHopDongCuaToi.png", "Danh sách hợp đồng của người thuê và biểu mẫu gửi yêu cầu gia hạn hoặc trả phòng."),
        ("UC05", "MHThanhLyTraPhong", "MH05_MHThanhLyTraPhong.png", "Thanh lý Check-out, danh sách phòng đang chuẩn bị (P203, P204) và xác nhận vệ sinh đạt chuẩn."),
        ("UC06", "MHChotDienNuoc", "MH06_MHChotDienNuoc.png", "Chốt chỉ số điện nước kèm ảnh đồng hồ bắt buộc và bảng lịch sử đã chốt."),
        ("UC07", "MHHoaDonCuaToi", "MH07_MHHoaDonCuaToi.png", "Xem chi tiết hóa đơn, ảnh đồng hồ qua Presigned URL và nộp ảnh biên lai chuyển khoản."),
        ("UC08", "MHDoiSoatThuNgan", "MH08_MHDoiSoatThuNgan.png", "Đối soát ảnh biên lai, xác nhận thu tiền và quét cập nhật hóa đơn quá hạn."),
        ("UC09", "MHBaoTriKhachThue", "MH09_MHBaoTriKhachThue.png", "Tạo phiếu báo sự cố kèm ảnh và xác nhận nghiệm thu hoàn thành sau sửa chữa."),
        ("UC10", "MHDieuPhoiBaoTri", "MH10_MHDieuPhoiBaoTri.png", "Lọc phiếu mới tạo và phân công cho kỹ thuật viên phù hợp."),
        ("UC11", "MHXuLyKyThuat", "MH11_MHXuLyKyThuat.png", "Kỹ thuật viên xử lý phiếu được gán, lập bảng vật tư động và tải ảnh nghiệm thu."),
        ("UC12", "MHDuyetChiPhiBaoTri", "MH12_MHDuyetChiPhiBaoTri.png", "Chủ trọ xem báo giá vật tư từ MongoDB, phê duyệt và chốt bên chịu phí."),
        ("UC13", "MHQuanTriHeThong", "MH13_MHQuanTriHeThong.png", "Quản lý danh mục phòng, bảng giá dịch vụ gốc và phân quyền 4 vai trò."),
        ("UC14", "MHCongViecVanHanh", "MH14_MHCongViecVanHanh.png", "Chủ trọ giao việc vận hành; nhân viên cập nhật tiến độ thực hiện."),
        ("UC15", "MHDashboardVaTraCuu", "MH15_MHDashboardVaTraCuu.png", "Dashboard tài chính, cảnh báo phòng P203 chờ quá 48 giờ, tìm kiếm MongoDB và mở cửa sổ tra cứu hợp nhất."),
    ]
    add_styled_table(doc, "Bảng 3.9: Danh mục màn hình giao diện hệ thống Quản lý Phòng trọ X",
        ["Mã UC", "Mã màn hình", "Ảnh minh họa", "Mô tả chức năng chính"],
        [[r[0], r[1], f"Hình 3.{3+i}", r[3]] for i, r in enumerate(ui_items)], [1.5, 3.6, 2.2, 8.2], 9.6)

    for i, (uc, mh, fname, desc) in enumerate(ui_items):
        add_h2(doc, f"3.3.{i+1}. {uc} – Màn hình {mh}")
        add_body_p(doc, desc, space_after=2)
        add_portrait_figure(doc, os.path.join(SHOT_DIR, fname), 3, 3 + i, f"Giao diện màn hình {mh} ({uc})", width_cm=15.0, max_height_cm=15.8)

    # 3.4 SƠ ĐỒ LỚP MỨC THIẾT KẾ (Bổ sung 5 nguyên tắc chuyển đổi OOP!)
    add_h1(doc, "3.4. SƠ ĐỒ LỚP Ở MỨC THIẾT KẾ")
    add_body_p(doc, "Từ Sơ đồ lớp mức phân tích (Hình 2.11) và Mô hình dữ liệu quan hệ (Mục 3.2), nhóm tinh chỉnh thành Sơ đồ lớp ở mức thiết kế (Hình 3.18) theo 5 nguyên tắc hướng đối tượng:")
    add_numbered_step(doc, "1.", "Đóng gói dữ liệu: Chuyển toàn bộ thuộc tính sang phạm vi riêng tư (private ‘−’) và công khai hóa các phương thức giao tiếp (public ‘+’).")
    add_numbered_step(doc, "2.", "Chuẩn hóa kiểu dữ liệu: Ánh xạ từng thuộc tính sang kiểu dữ liệu lập trình tường minh (int, String, Decimal, boolean, Date, DateTime, List<T>, enum) và tách riêng mỗi thuộc tính trên một dòng.")
    add_numbered_step(doc, "3.", "Dẫn hướng liên kết và tham chiếu đối tượng: Xác định mũi tên dẫn hướng kèm bản số ở cả hai đầu, hiện thực hóa bằng thuộc tính tham chiếu đối tượng trực tiếp (room : Room, contract : Contract, tenant : User, invoice : Invoice, servicePrice : ServicePrice...).")
    add_numbered_step(doc, "4.", "Phân rã chi tiết khoản thu và kho lưu trữ: Bổ sung lớp ServicePrice và InvoiceItem gắn kết qua thuộc tính items : List<InvoiceItem> trong Invoice; đồng thời định nghĩa rõ các lớp truy cập dữ liệu MinIOStorage, AuditLogMongoDB, TicketTimelineMongoDB và InspectionMongoDB.")
    add_numbered_step(doc, "5.", "Hoàn thiện chữ ký phương thức: Bổ sung đầy đủ các phương thức nghiệp vụ và truy cập dữ liệu kèm danh sách tham số và kiểu trả về làm cơ sở trực tiếp cho giai đoạn cài đặt.")
    add_landscape_block(doc, [
        (os.path.join(DIAG_DIR, "Hinh_3_18_SoDoLop_ThietKe.png"), 3, 18, "Sơ đồ lớp ở mức thiết kế của Hệ thống Quản lý Phòng trọ X"),
    ])

    # 3.5 THIẾT KẾ CHỨC NĂNG HỆ THỐNG (Đủ 4 phần cho mỗi chức năng 3.5.1–3.5.7!)
    add_h1(doc, "3.5. THIẾT KẾ CHỨC NĂNG HỆ THỐNG")
    add_body_p(doc, "Bảy chức năng nghiệp vụ trọng tâm của hệ thống được thiết kế chi tiết theo kiến trúc 3 tầng (Giao diện – Nghiệp vụ – Truy cập dữ liệu). Mỗi mục trình bày đầy đủ phân rã 3 tầng, sơ đồ lớp thiết kế 3 lớp, sơ đồ tuần tự và diễn giải luồng tương tác từng bước:")

    design_sections = [
        {
            "title": "3.5.1. Duyệt giữ chỗ, lập hợp đồng và Check-in (UC03)",
            "layers": "Tầng giao diện gồm lớp biên MHLapHopDong (tiếp nhận lựa chọn phiếu giữ chỗ, thông tin hợp đồng và ảnh bàn giao) cùng MHThongBao (hiển thị kết quả thao tác). Tầng nghiệp vụ là ContractService điều phối giao dịch nguyên tử Check-in. Tầng truy cập dữ liệu gồm ContractDB, RoomDB, MinIOStorage, InspectionMongoDB và AuditLogMongoDB.",
            "c_img": "Hinh_3_19_UC03_Class3Lop.png", "c_num": 19, "c_desc": "Sơ đồ lớp thiết kế 3 lớp cho chức năng duyệt giữ chỗ và lập hợp đồng",
            "s_img": "Hinh_3_20_UC03_Sequence.png", "s_num": 20, "s_desc": "Sơ đồ tuần tự cho chức năng duyệt giữ chỗ và lập hợp đồng",
            "steps": [
                ("Bước 1:", "Nhân viên vận hành (nv: NhanVienVanHanh) nhập thông tin hợp đồng, chọn ảnh biên bản bàn giao và nhấn nút lập hợp đồng trên MHLapHopDong."),
                ("Bước 2:", "MHLapHopDong gọi phương thức checkIn(nv, payload, file) của ContractService."),
                ("Bước 3–4:", "ContractService tải ảnh bàn giao lên bucket riêng tư qua MinIOStorage.putUploadFile() và nhận lại khóa uploadedKey."),
                ("Bước 5–6:", "ContractService gọi ContractDB.create(contractData, txClient) để khởi tạo hợp đồng mới trong giao dịch PostgreSQL và nhận lại bản ghi contract."),
                ("Bước 7–9:", "ContractService cập nhật trạng thái phòng sang ‘DANG_THUE’ qua RoomDB.updateStatus(), lưu biên bản kiểm kê nội thất qua InspectionMongoDB.insertInspection() và ghi nhật ký bất biến qua AuditLogMongoDB.insertLog()."),
                ("Bước 10–11:", "ContractService trả kết quả về MHLapHopDong; lớp biên gọi MHThongBao.CapNhatThongBao() để thông báo lập hợp đồng thành công."),
            ],
        },
        {
            "title": "3.5.2. Thanh lý Check-out và xác nhận phòng sẵn sàng (UC05)",
            "layers": "Tầng giao diện là MHThanhLyTraPhong cung cấp hai cụm thao tác tách biệt: thanh lý hợp đồng đang thuê và xác nhận phòng đã vệ sinh đạt chuẩn. Tầng nghiệp vụ là ContractService gồm hai phương thức checkOut() và confirmRoomReady(). Tầng truy cập dữ liệu gồm MinIOStorage, ContractDB, RoomDB, InspectionMongoDB và AuditLogMongoDB.",
            "c_img": "Hinh_3_21_UC05_Class3Lop.png", "c_num": 21, "c_desc": "Sơ đồ lớp thiết kế 3 lớp cho chức năng thanh lý và xác nhận phòng sẵn sàng",
            "s_img": "Hinh_3_22_UC05_Sequence.png", "s_num": 22, "s_desc": "Sơ đồ tuần tự cho chức năng thanh lý và xác nhận phòng sẵn sàng",
            "steps": [
                ("Bước 1–4:", "Giai đoạn Check-out: Nhân viên chọn hợp đồng, nhập chi phí khấu trừ, đính kèm ảnh kiểm kê và nhấn thanh lý. MHThanhLyTraPhong gọi ContractService.checkOut(); ảnh được tải lên MinIOStorage và nhận về checkoutEvidenceKey."),
                ("Bước 5–9:", "ContractService kết thúc hợp đồng qua ContractDB.terminate(), đổi trạng thái phòng sang ‘DANG_CHUAN_BI’ qua RoomDB.updateStatus(), lưu biên bản kiểm kê trả phòng vào InspectionMongoDB, ghi AuditLogMongoDB và trả kết quả hoàn cọc về màn hình."),
                ("Bước 10–13:", "Giai đoạn xác nhận phòng sẵn sàng: Sau khi dọn dẹp xong, nhân viên chọn phòng đang chuẩn bị, tải ảnh vệ sinh đạt chuẩn và nhấn xác nhận. MHThanhLyTraPhong gọi ContractService.confirmRoomReady(); tệp ảnh được lưu lên MinIOStorage và trả về cleaningEvidenceKey."),
                ("Bước 14–17:", "ContractService mở lại trạng thái phòng ‘TRONG’ qua RoomDB.updateStatus(), lưu biên bản nghiệm thu vệ sinh vào InspectionMongoDB, ghi nhật ký ROOM_READY_CONFIRMED vào AuditLogMongoDB và phản hồi hoàn tất về MHThanhLyTraPhong."),
            ],
        },
        {
            "title": "3.5.3. Chốt chỉ số điện nước và phát hành hóa đơn (UC06)",
            "layers": "Tầng giao diện gồm MHChotDienNuoc (nhập chỉ số, đính kèm ảnh đồng hồ) và MHThongBao (cảnh báo lỗi hoặc xác nhận thành công). Tầng nghiệp vụ là BillingService thực thi nghiệp vụ phát hành hóa đơn kèm cơ chế hoàn tác tệp rác. Tầng truy cập dữ liệu gồm MinIOStorage, UtilityReadingDB, InvoiceDB và AuditLogMongoDB.",
            "c_img": "Hinh_3_23_UC06_Class3Lop.png", "c_num": 23, "c_desc": "Sơ đồ lớp thiết kế 3 lớp cho chức năng chốt điện nước và phát hành hóa đơn",
            "s_img": "Hinh_3_24_UC06_Sequence.png", "s_num": 24, "s_desc": "Sơ đồ tuần tự cho chức năng chốt điện nước và phát hành hóa đơn",
            "steps": [
                ("Bước 1–4:", "Nhân viên nhập chỉ số điện nước, chọn ảnh đồng hồ và nhấn phát hành. MHChotDienNuoc gọi BillingService.recordReadingAndIssueInvoice(), tải ảnh lên MinIOStorage và nhận uploadedKey."),
                ("Bước 5:", "BillingService ghi bản ghi chỉ số qua UtilityReadingDB.create() chịu ràng buộc CHECK (new >= old) và duy nhất kỳ hóa đơn."),
                ("Bước 6–8:", "Nhánh lỗi (vi phạm ràng buộc PostgreSQL): BillingService tự động gọi MinIOStorage.removeObject(uploadedKey) để xóa tệp vừa tải, ném lỗi 400 về MHChotDienNuoc và hiển thị cảnh báo qua MHThongBao."),
                ("Bước 9–12:", "Nhánh hợp lệ: BillingService tạo hóa đơn kèm các dòng chi tiết (gồm cả phụ phí bảo trì người thuê chịu nếu có) qua InvoiceDB, ghi nhật ký UTILITY_AND_INVOICE_ISSUED vào AuditLogMongoDB, trả hóa đơn mới về MHChotDienNuoc và gọi MHThongBao thông báo thành công."),
            ],
        },
        {
            "title": "3.5.4. Đối soát thanh toán và quản lý công nợ (UC08)",
            "layers": "Tầng giao diện là MHDoiSoatThuNgan (lọc hóa đơn chờ đối soát, xem ảnh biên lai và xác nhận/từ chối). Tầng nghiệp vụ là BillingService với phương thức reconcilePayment(). Tầng truy cập dữ liệu gồm MinIOStorage, PaymentDB, InvoiceDB và AuditLogMongoDB.",
            "c_img": "Hinh_3_25_UC08_Class3Lop.png", "c_num": 25, "c_desc": "Sơ đồ lớp thiết kế 3 lớp cho chức năng đối soát thanh toán và công nợ",
            "s_img": "Hinh_3_26_UC08_Sequence.png", "s_num": 26, "s_desc": "Sơ đồ tuần tự cho chức năng đối soát thanh toán và công nợ",
            "steps": [
                ("Bước 1–4:", "Nhân viên mở MHDoiSoatThuNgan; giao diện gọi BillingService.getReceiptUrls() để lấy Presigned URL ngắn hạn (600 giây) từ MinIOStorage hiển thị ảnh biên lai chuyển khoản."),
                ("Bước 5–6:", "Sau khi đối chiếu sao kê ngân hàng, nhân viên nhấn xác nhận thu tiền; màn hình gọi BillingService.reconcilePayment(nv, paymentId, true, note)."),
                ("Bước 7–9:", "BillingService cập nhật chứng từ sang ‘DA_XAC_NHAN’ qua PaymentDB.reconcile(), đổi hóa đơn sang ‘DA_THANH_TOAN’ qua InvoiceDB.updateStatus() và ghi dấu vết bất biến vào AuditLogMongoDB."),
                ("Bước 10:", "BillingService trả kết quả đồng bộ doanh thu về MHDoiSoatThuNgan."),
            ],
        },
        {
            "title": "3.5.5. Khảo sát, báo giá vật tư và sửa chữa (UC11)",
            "layers": "Tầng giao diện là MHXuLyKyThuat hiển thị danh sách phiếu được phân công cho kỹ thuật viên, bảng vật tư động và nút tải ảnh nghiệm thu. Tầng nghiệp vụ là MaintenanceService. Tầng truy cập dữ liệu gồm MaintenanceTicketDB, TicketTimelineMongoDB, AuditLogMongoDB và MinIOStorage.",
            "c_img": "Hinh_3_27_UC11_Class3Lop.png", "c_num": 27, "c_desc": "Sơ đồ lớp thiết kế 3 lớp cho chức năng khảo sát, báo giá và sửa chữa",
            "s_img": "Hinh_3_28_UC11_Sequence.png", "s_num": 28, "s_desc": "Sơ đồ tuần tự cho chức năng khảo sát, báo giá và sửa chữa",
            "steps": [
                ("Bước 1–2:", "Kỹ thuật viên (ktv: KyThuatVien) nhập danh sách vật tư động, đề xuất bên chịu phí và nhấn gửi báo giá trên MHXuLyKyThuat; giao diện gọi MaintenanceService.technicianQuote()."),
                ("Bước 3–6:", "MaintenanceService chuyển phiếu sang ‘CHO_DUYET_CHI_PHI’ qua MaintenanceTicketDB.submitQuote(), lưu mảng vật tư vào TicketTimelineMongoDB.insertEvent(), ghi AuditLogMongoDB và phản hồi về giao diện."),
                ("Bước 7–10:", "Sau khi hoàn thành sửa chữa, kỹ thuật viên chọn ảnh nghiệm thu và nhấn hoàn thành; MaintenanceService.technicianComplete() tải ảnh lên MinIOStorage và nhận completionPhotoKey."),
                ("Bước 11–12:", "MaintenanceService cập nhật hoàn thành kèm khóa ảnh qua MaintenanceTicketDB.complete() và trả trạng thái chờ người thuê nghiệm thu về MHXuLyKyThuat."),
            ],
        },
        {
            "title": "3.5.6. Phê duyệt chi phí và phân bổ bên chịu phí (UC12)",
            "layers": "Tầng giao diện là MHDuyetChiPhiBaoTri cho phép chủ trọ xem dự toán vật tư và chốt bên chịu phí. Tầng nghiệp vụ là MaintenanceService với phương thức landlordApprove(). Tầng truy cập dữ liệu gồm MaintenanceTicketDB, TicketTimelineMongoDB và AuditLogMongoDB.",
            "c_img": "Hinh_3_29_UC12_Class3Lop.png", "c_num": 29, "c_desc": "Sơ đồ lớp thiết kế 3 lớp cho chức năng phê duyệt chi phí bảo trì",
            "s_img": "Hinh_3_30_UC12_Sequence.png", "s_num": 30, "s_desc": "Sơ đồ tuần tự cho chức năng phê duyệt chi phí bảo trì",
            "steps": [
                ("Bước 1–3:", "Chủ trọ (ct: ChuTro) xem báo giá vật tư, chọn bên chịu phí cuối cùng và nhấn phê duyệt; MHDuyetChiPhiBaoTri gọi MaintenanceService.landlordApprove(ct, ticketId, true, bearer)."),
                ("Bước 4–5:", "MaintenanceService cập nhật trạng thái ‘DANG_XU_LY’ cùng bên chịu phí và chi phí duyệt qua MaintenanceTicketDB.approveCost(), nhận lại bản ghi updatedTicket."),
                ("Bước 6–8:", "MaintenanceService thêm mốc COST_APPROVED vào TicketTimelineMongoDB, ghi nhật ký kiểm toán TICKET_COST_APPROVED vào AuditLogMongoDB và trả kết quả phê duyệt về MHDuyetChiPhiBaoTri."),
            ],
        },
        {
            "title": "3.5.7. Dashboard, cảnh báo 48h và tra cứu hợp nhất (UC15)",
            "layers": "Tầng giao diện là MHDashboardVaTraCuu tích hợp bảng cảnh báo phòng quá hạn 48 giờ, thanh tìm kiếm phi cấu trúc MongoDB và cửa sổ tra cứu hợp nhất. Tầng nghiệp vụ là DashboardService. Tầng truy cập dữ liệu gồm RoomDB, InvoiceDB, TicketTimelineMongoDB, AuditLogMongoDB và MinIOStorage.",
            "c_img": "Hinh_3_31_UC15_Class3Lop.png", "c_num": 31, "c_desc": "Sơ đồ lớp thiết kế 3 lớp cho chức năng Dashboard và tra cứu hợp nhất",
            "s_img": "Hinh_3_32_UC15_Sequence.png", "s_num": 32, "s_desc": "Sơ đồ tuần tự cho chức năng Dashboard và tra cứu hợp nhất",
            "steps": [
                ("Bước 1–4:", "Khi Chủ trọ mở MHDashboardVaTraCuu, giao diện gọi DashboardService.getSummary() truy vấn RoomDB.getOverduePreparing(48) để liệt kê các phòng đang chuẩn bị vượt ngưỡng 48 giờ (như phòng P203)."),
                ("Bước 5–8:", "Chủ trọ nhập từ khóa (ví dụ ‘R32’) và nhấn tìm kiếm; DashboardService.searchUnified() truy vấn chỉ mục văn bản TicketTimelineMongoDB.textSearch() và trả về danh sách sự kiện bảo trì khớp từ khóa."),
                ("Bước 9–13:", "Chủ trọ mở cửa sổ tra cứu hợp nhất; DashboardService.inspectEntity() truy vấn đồng thời bản ghi gốc từ InvoiceDB.findById() và lịch sử thay đổi từ AuditLogMongoDB.queryLogs()."),
                ("Bước 14–16:", "DashboardService xin Presigned URL thời hạn 600 giây từ MinIOStorage.getPresignedUrl(), gộp dữ liệu từ cả 3 kho { postgresql, mongodb, minio } và trả về hiển thị song song trên MHDashboardVaTraCuu."),
            ],
        },
    ]
    for sec in design_sections:
        add_h2(doc, sec["title"])
        add_body_p(doc, sec["layers"], bold_prefix="Phân rã 3 tầng: ", space_after=3)
        add_portrait_figure(doc, os.path.join(DIAG_DIR, sec["c_img"]), 3, sec["c_num"], sec["c_desc"], width_cm=15.0, max_height_cm=15.5)
        add_landscape_block(doc, [(os.path.join(DIAG_DIR, sec["s_img"]), 3, sec["s_num"], sec["s_desc"])])
        add_sub_italic(doc, "Diễn giải luồng tương tác tuần tự:")
        for st_lbl, st_txt in sec["steps"]:
            add_numbered_step(doc, st_lbl, st_txt, size_pt=12.0)

    add_h1(doc, "3.6. KẾT CHƯƠNG")
    add_body_p(doc, "Chương 3 đã hoàn tất thiết kế CSDL đa mô hình (11 bảng PostgreSQL kèm lược đồ quan hệ, 4 collection MongoDB và 2 bucket MinIO), 7 ràng buộc toàn vẹn biểu diễn bằng tân từ toán học, 15 giao diện thực tế, sơ đồ lớp mức thiết kế và thiết kế chi tiết 3 tầng kèm diễn giải tuần tự cho 7 chức năng trọng tâm.")

    # ========================================================================
    # CHƯƠNG 4. CÀI ĐẶT HỆ THỐNG
    # ========================================================================
    add_chapter_heading(doc, "CHƯƠNG 4.", "CÀI ĐẶT HỆ THỐNG")

    add_h1(doc, "4.1. KIẾN TRÚC HỆ THỐNG")
    add_body_p(doc, "Hệ thống triển khai bằng Docker Compose gồm 4 container đồng bộ: phongtrox-postgres (PostgreSQL 16, ánh xạ cổng 5433:5432), phongtrox-mongodb (MongoDB 7, cổng 27018:27017), phongtrox-minio (MinIO S3, API 9000 và Console 9001) và phongtrox-backend (Node.js 20 Alpine phục vụ REST API /api/... cùng giao diện tĩnh tại http://localhost:8080).")

    add_h1(doc, "4.2. DỮ LIỆU THỰC NGHIỆM")
    add_styled_table(doc, "Bảng 4.1: Tổng hợp dữ liệu thực nghiệm nạp sẵn trong hệ thống", ["Nhóm dữ liệu", "Chi tiết dữ liệu mẫu"], [
        ("Tài khoản (7)", "1 Chủ trọ (landlord), 1 Nhân viên vận hành (staff), 2 Kỹ thuật viên (tech1, tech2), 3 Người thuê trọ (tenant101, tenant102, tenant202). Mật khẩu mẫu: 123456 (băm bcrypt)."),
        ("Phòng trọ (8)", "P101, P102, P202 (DANG_THUE); P201, P301 (TRONG); P302 (DANG_GIU_CHO); P203 (DANG_CHUAN_BI đã chờ hơn 52 giờ – kích hoạt cảnh báo đỏ); P204 (DANG_CHUAN_BI 10 giờ)."),
        ("Điện nước và Hóa đơn", "5 đơn giá dịch vụ; 2 kỳ chốt chỉ số (2026-11, 2026-12) kèm ảnh đồng hồ trên MinIO; 4 hóa đơn đủ 4 trạng thái."),
        ("Bảo trì và MongoDB", "4 phiếu bảo trì; 3 biên bản room_inspections; 5 sự kiện ticket_timelines (Text Index tìm vật tư R32/lavabo/khóa); 9 bản ghi audit_logs bất biến; 21 ảnh PNG minh họa."),
    ], [3.8, 11.7], 10.2)

    add_h1(doc, "4.3. CÀI ĐẶT CƠ SỞ DỮ LIỆU")
    sql_snippet = (
        "CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_contract_per_room\n"
        "ON contracts(room_id)\n"
        "WHERE status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED');\n\n"
        "ALTER TABLE utility_readings\n"
        "  ADD CONSTRAINT chk_meter_monotonic\n"
        "  CHECK (new_electric >= old_electric AND new_water >= old_water);\n\n"
        "CREATE OR REPLACE FUNCTION prevent_delete_financial_records()\n"
        "RETURNS TRIGGER AS $$\n"
        "BEGIN\n"
        "  RAISE EXCEPTION 'KHONG_DUOC_XOA_LICH_SU_TAI_CHINH: %', TG_TABLE_NAME;\n"
        "END;\n"
        "$$ LANGUAGE plpgsql;\n\n"
        "CREATE TRIGGER trg_no_delete_invoices\n"
        "BEFORE DELETE ON invoices\n"
        "FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();"
    )
    add_code_block(doc, "Đoạn mã 4.1: Ràng buộc Partial Unique Index, CHECK và Trigger trên PostgreSQL (db/init.sql)", sql_snippet)

    add_h1(doc, "4.4. CÀI ĐẶT ỨNG DỤNG")
    add_body_p(doc, "Ứng dụng kiểm tra định dạng MIME (JPEG, PNG, WEBP, PDF) và dung lượng tối đa 5MB trước khi lưu tệp lên MinIO. Bucket private-evidence đặt chế độ riêng tư hoàn toàn; mọi yêu cầu xem ảnh đều đi qua middleware xác thực quyền sở hữu trước khi ký Presigned URL thời hạn 600 giây.")
    js_snippet = (
        "const uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, prefix, file);\n"
        "try {\n"
        "  const result = await withPgTransaction(async (client) => {\n"
        "    const reading = await UtilityReadingDB.create({ ...data, meter_photo_key: uploadedKey }, client);\n"
        "    const invoice = await InvoiceDB.create(invoicePayload, client);\n"
        "    return { reading, invoice };\n"
        "  });\n"
        "  await AuditLogMongoDB.insertLog({ action: 'UTILITY_AND_INVOICE_ISSUED', media_keys: [uploadedKey] });\n"
        "  return result;\n"
        "} catch (err) {\n"
        "  await MinIOStorage.removeObject(uploadedKey);\n"
        "  throw err;\n"
        "}"
    )
    add_code_block(doc, "Đoạn mã 4.2: Cơ chế hoàn tác xóa ảnh MinIO khi giao dịch PostgreSQL thất bại", js_snippet)

    add_h1(doc, "4.5. MỘT SỐ CHỨC NĂNG XỬ LÝ CHÍNH")
    add_bullet(doc, "Quản lý vòng đời Check-out và sẵn sàng đón khách (UC05): điểm cuối GET /api/contracts/active-and-preparing cung cấp đồng thời danh sách hợp đồng đang thuê và các phòng đang chuẩn bị sau trả phòng; API kiểm tra định danh nguyên dương chặt chẽ trước khi truy vấn.")
    add_bullet(doc, "Đồng bộ quyết toán bảo trì: khi phiếu hoàn thành (HOAN_THANH), chi phí chủ trọ chịu tự cộng vào chi phí vận hành trên Dashboard; chi phí người thuê chịu tự động cộng vào hóa đơn kỳ kế tiếp khi chốt điện nước.")
    add_bullet(doc, "Tra cứu hợp nhất 3 kho dữ liệu: truy vấn song song PostgreSQL (dữ liệu lõi), MongoDB (nhật ký kiểm toán bất biến, tiến trình bảo trì, biên bản kiểm kê) và MinIO (ảnh minh chứng qua Presigned URL thời hạn 10 phút).")

    add_h1(doc, "4.6. KẾT QUẢ THỰC NGHIỆM")
    add_body_p(doc, "Dưới đây là hình ảnh cửa sổ tra cứu hợp nhất 3 kho, kết quả tìm kiếm phi cấu trúc trên MongoDB và nhật ký chạy bộ kiểm thử tự động các kịch bản phân quyền, bảo mật kho tệp và toàn vẹn dữ liệu:")
    add_portrait_figure(doc, os.path.join(SHOT_DIR, "MH15_Unified_Inspector_3Kho.png"), 4, 1, "Cửa sổ tra cứu hợp nhất 3 kho – Hóa đơn INV-202611-P101", width_cm=15.2)
    add_portrait_figure(doc, os.path.join(SHOT_DIR, "MH15_Mongo_Unstructured_Search.png"), 4, 2, "Kết quả tìm kiếm phi cấu trúc trên MongoDB (từ khóa “R32”)", width_cm=15.2)
    add_portrait_figure(doc, os.path.join(SHOT_DIR, "MH15_Unified_Inspector_Ticket.png"), 4, 3, "Cửa sổ tra cứu hợp nhất 3 kho – Phiếu bảo trì BT-P101-001", width_cm=15.2)
    add_portrait_figure(doc, os.path.join(SHOT_DIR, "test_results.png"), 4, 4, "Kết quả chạy bộ kiểm thử tự động hệ thống", width_cm=15.2)

    # ========================================================================
    # KẾT LUẬN
    # ========================================================================
    add_special_title(doc, "KẾT LUẬN", new_page=True)
    add_h2(doc, "1. Tóm tắt kết quả đạt được")
    add_body_p(doc, "Đề tài đã hoàn thành đồng bộ hai sản phẩm: (1) Ứng dụng Web đóng gói Docker chạy ổn định với kiến trúc đa mô hình dữ liệu (PostgreSQL 16, MongoDB 7 và MinIO S3), phân quyền hai lớp chặt chẽ và 15 màn hình hoạt động đầy đủ chức năng; (2) Báo cáo tiểu luận học thuật chuẩn trình bày của Khoa CNTT – Trường Đại học Sư phạm TP.HCM kèm bộ nguồn sơ đồ Visual Paradigm (XMI 2.1 và PlantUML).")
    add_h2(doc, "2. Ưu điểm và hạn chế")
    add_bullet(doc, "Mô hình hóa nhất quán 4 vai trò xuyên suốt tài liệu và phần mềm; phân bổ đúng bản chất từng loại dữ liệu trên 3 kho; các kịch bản kiểm thử tự động về phân quyền (401/403), quyền sở hữu dữ liệu, Presigned URL, hoàn tác tệp rác MinIO và Trigger cấm xóa tài chính đều đạt yêu cầu.", "Ưu điểm: ")
    add_bullet(doc, "Đối soát thanh toán VietQR hiện vẫn cần nhân viên kiểm tra thủ công ảnh biên lai; chưa gửi thông báo đẩy qua Zalo/Email thật; phạm vi mới dừng ở một cơ sở nhà trọ đơn lẻ.", "Hạn chế: ")
    add_h2(doc, "3. Hướng phát triển trong tương lai")
    add_bullet(doc, "Tích hợp webhook ngân hàng/VietQR để tự động đối soát gạch nợ tức thời.")
    add_bullet(doc, "Ứng dụng AI OCR đọc tự động chỉ số công tơ điện nước từ ảnh chụp.")
    add_bullet(doc, "Mở rộng mô hình đa cơ sở và ký hợp đồng điện tử.")

    # ========================================================================
    # TÀI LIỆU THAM KHẢO (Xếp ABC theo TÊN tác giả Việt, HỌ tác giả nước ngoài)
    # ========================================================================
    add_special_title(doc, "TÀI LIỆU THAM KHẢO", new_page=True)

    def ref_cat(t):
        p = doc.add_paragraph()
        set_para_fmt(p, WD_ALIGN_PARAGRAPH.LEFT, 1.3, 10, 4, keep_with_next=True)
        set_run_font(p.add_run(t), size_pt=13, bold=True)

    def ref_item(idx, t):
        p = doc.add_paragraph()
        set_para_fmt(p, WD_ALIGN_PARAGRAPH.JUSTIFY, 1.3, 3, 4)
        p.paragraph_format.left_indent = Cm(1.0)
        p.paragraph_format.first_line_indent = Cm(-1.0)
        set_run_font(p.add_run(f"[{idx}] {t}"), size_pt=13)

    ref_cat("Tiếng Việt")
    ref_item(1, "Nguyễn Văn Ba, Phân tích và thiết kế hệ thống thông tin, Nhà xuất bản Đại học Quốc gia Hà Nội, 2005.")
    ref_item(2, "Dương Anh Đức, Giáo trình Phân tích và thiết kế hướng đối tượng với UML, Nhà xuất bản Đại học Quốc gia TP.HCM, 2010.")
    ref_item(3, "Nguyễn Xuân Huy, Lê Hoài Bắc, Bài tập cơ sở dữ liệu, Nhà xuất bản Thống kê, 2003.")
    ref_item(4, "Hồ Thuần, Hồ Cẩm Hà, Các hệ cơ sở dữ liệu: Lý thuyết và thực hành, Nhà xuất bản Giáo dục, 2007.")

    ref_cat("Tiếng Anh")
    ref_item(5, "Ramez Elmasri, Shamkant B. Navathe, Fundamentals of Database Systems (7th Edition), Pearson, 2016.")
    ref_item(6, "Martin Fowler, UML Distilled: A Brief Guide to the Standard Object Modeling Language (3rd Edition), Addison-Wesley, 2004.")
    ref_item(7, "Craig Larman, Applying UML and Patterns: An Introduction to Object-Oriented Analysis and Design and Iterative Development (3rd Edition), Prentice Hall, 2005.")
    ref_item(8, "Ian Sommerville, Software Engineering (10th Edition), Pearson, 2016.")

    ref_cat("Website")
    ref_item(9, "https://www.postgresql.org/docs/16/")
    ref_item(10, "https://www.mongodb.com/docs/manual/")
    ref_item(11, "https://min.io/docs/minio/container/index.html")
    ref_item(12, "https://www.visual-paradigm.com/guide/uml-unified-modeling-language/")

    doc.save(OUT_DOCX)
    print(f"Saved {OUT_DOCX} ({os.path.getsize(OUT_DOCX):,} bytes)")

def convert_pdf():
    subprocess.run([
        "docker", "run", "--rm",
        "-v", f"{BASE}:/work",
        "-v", "/System/Library/Fonts/Supplemental:/usr/share/fonts/truetype/mac-supp:ro",
        "phongtrox-pdf-tools:latest",
        "bash", "-c",
        "fc-cache -f >/dev/null 2>&1 || true; "
        "rm -f /work/BaoCao_PTTKHDT_QuanLyPhongTroX.pdf /work/report_assets/pdf_preview/*.png; "
        "libreoffice --headless --convert-to pdf /work/BaoCao_PTTKHDT_QuanLyPhongTroX.docx --outdir /work; "
        "pdftoppm -png -r 96 /work/BaoCao_PTTKHDT_QuanLyPhongTroX.pdf /work/report_assets/pdf_preview/page; "
        "pdftotext /work/BaoCao_PTTKHDT_QuanLyPhongTroX.pdf /work/scripts/extracted_pdf.txt"
    ], check=True)

def extract_page_map():
    txt = open(os.path.join(BASE, "scripts/extracted_pdf.txt"), encoding="utf-8", errors="ignore").read()
    pages = txt.split("\f")
    # Locate PDF page where MỞ ĐẦU body starts (logical page = 1)
    mo_dau_idx = None
    for i, ptxt in enumerate(pages):
        if "MỞ ĐẦU" in ptxt and "CHƯƠNG 1." not in ptxt and "Bảng 0.1" not in ptxt and len(ptxt.strip()) > 300:
            mo_dau_idx = i + 1
            break
    if mo_dau_idx is None:
        mo_dau_idx = 8
    print(f"Detected MỞ ĐẦU starts at PDF page {mo_dau_idx} (logical page 1)")

    pm = {}
    # Front-matter headings (start AFTER page 3 MỤC LỤC!)
    for key, pat in [
        ("DANH MỤC CÁC KÝ HIỆU VÀ CHỮ VIẾT TẮT", r"^\s*DANH MỤC CÁC KÝ HIỆU VÀ CHỮ VIẾT TẮT\s*$"),
        ("DANH MỤC CÁC BẢNG BIỂU VÀ HÌNH VẼ", r"^\s*DANH MỤC CÁC BẢNG BIỂU VÀ HÌNH VẼ\s*$"),
    ]:
        for i in range(3, mo_dau_idx - 1):
            if re.search(pat, pages[i], re.MULTILINE):
                pm[f"TOC::{key}"] = i + 1
                break
    # Also Bảng 0.1
    for i in range(3, mo_dau_idx - 1):
        if re.search(r"^\s*Bảng\s+0\.1:", pages[i], re.MULTILINE):
            pm["TBL::Bảng 0.1"] = i + 1
            break

    toc_targets = [
        ("MỞ ĐẦU", r"^\s*MỞ ĐẦU\s*$"),
        ("CHƯƠNG 1. TỔNG QUAN", r"CHƯƠNG 1\.\s*\n?\s*TỔNG QUAN"),
        ("1.1. GIỚI THIỆU", r"1\.1\. GIỚI THIỆU"),
        ("1.2. MỤC TIÊU VÀ PHẠM VI ĐỀ TÀI", r"1\.2\. MỤC TIÊU VÀ PHẠM VI ĐỀ TÀI"),
        ("1.2.1. Mục tiêu đề tài", r"1\.2\.1\. Mục tiêu đề tài"),
        ("1.2.2. Phạm vi giới hạn đề tài", r"1\.2\.2\. Phạm vi giới hạn đề tài"),
        ("1.3. KHẢO SÁT HỆ THỐNG", r"1\.3\. KHẢO SÁT HỆ THỐNG"),
        ("1.3.1. Hiện trạng vận hành tại Nhà trọ X", r"1\.3\.1\. Hiện trạng vận hành tại Nhà trọ X"),
        ("1.3.2. Các biểu mẫu khảo sát thực tế", r"1\.3\.2\. Các biểu mẫu khảo sát thực tế"),
        ("1.3.3. Tổng hợp yêu cầu nghiệp vụ hệ thống mới", r"1\.3\.3\. Tổng hợp yêu cầu nghiệp vụ hệ thống mới"),
        ("1.4. KẾT CHƯƠNG", r"1\.4\. KẾT CHƯƠNG"),
        ("CHƯƠNG 2. PHÂN TÍCH HỆ THỐNG", r"CHƯƠNG 2\.\s*\n?\s*PHÂN TÍCH HỆ THỐNG"),
        ("2.1. GIỚI THIỆU", r"2\.1\. GIỚI THIỆU"),
        ("2.2. MÔ HÌNH HÓA NGHIỆP VỤ", r"2\.2\. MÔ HÌNH HÓA NGHIỆP VỤ"),
        ("2.2.1. Sơ đồ Use-Case nghiệp vụ", r"2\.2\.1\. Sơ đồ Use-Case nghiệp vụ"),
        ("2.2.2. Mô hình hóa quy trình nghiệp vụ", r"2\.2\.2\. Mô hình hóa quy trình nghiệp vụ"),
        ("2.3. MÔ HÌNH HÓA CHỨC NĂNG", r"2\.3\. MÔ HÌNH HÓA CHỨC NĂNG"),
        ("2.3.1. Sơ đồ Use-Case hệ thống", r"2\.3\.1\. Sơ đồ Use-Case hệ thống"),
        ("2.3.2. Đặc tả Use-Case hệ thống", r"2\.3\.2\. Đặc tả Use-Case hệ thống"),
        ("2.4. SƠ ĐỒ LỚP MỨC PHÂN TÍCH", r"2\.4\. SƠ ĐỒ LỚP MỨC PHÂN TÍCH"),
        ("2.5. KẾT CHƯƠNG", r"2\.5\. KẾT CHƯƠNG"),
        ("CHƯƠNG 3. THIẾT KẾ HỆ THỐNG", r"CHƯƠNG 3\.\s*\n?\s*THIẾT KẾ HỆ THỐNG"),
        ("3.1. GIỚI THIỆU", r"3\.1\. GIỚI THIỆU"),
        ("3.2. THIẾT KẾ CSDL", r"3\.2\. THIẾT KẾ CSDL"),
        ("3.2.1. Mô hình dữ liệu quan hệ", r"3\.2\.1\. Mô hình dữ liệu quan hệ"),
        ("3.2.2. Ràng buộc toàn vẹn", r"3\.2\.2\. Ràng buộc toàn vẹn"),
        ("3.3. THIẾT KẾ GIAO DIỆN HỆ THỐNG", r"3\.3\. THIẾT KẾ GIAO DIỆN HỆ THỐNG"),
        ("3.4. SƠ ĐỒ LỚP Ở MỨC THIẾT KẾ", r"3\.4\. SƠ ĐỒ LỚP Ở MỨC THIẾT KẾ"),
        ("3.5. THIẾT KẾ CHỨC NĂNG HỆ THỐNG", r"3\.5\. THIẾT KẾ CHỨC NĂNG HỆ THỐNG"),
        ("3.5.1. Duyệt giữ chỗ, lập hợp đồng và Check-in (UC03)", r"3\.5\.1\. Duyệt giữ chỗ"),
        ("3.5.2. Thanh lý Check-out và xác nhận phòng sẵn sàng (UC05)", r"3\.5\.2\. Thanh lý Check-out"),
        ("3.5.3. Chốt chỉ số điện nước và phát hành hóa đơn (UC06)", r"3\.5\.3\. Chốt chỉ số điện nước"),
        ("3.5.4. Đối soát thanh toán và quản lý công nợ (UC08)", r"3\.5\.4\. Đối soát thanh toán"),
        ("3.5.5. Khảo sát, báo giá vật tư và sửa chữa (UC11)", r"3\.5\.5\. Khảo sát, báo giá"),
        ("3.5.6. Phê duyệt chi phí và phân bổ bên chịu phí (UC12)", r"3\.5\.6\. Phê duyệt chi phí"),
        ("3.5.7. Dashboard, cảnh báo 48h và tra cứu hợp nhất (UC15)", r"3\.5\.7\. Dashboard, cảnh báo"),
        ("3.6. KẾT CHƯƠNG", r"3\.6\. KẾT CHƯƠNG"),
        ("CHƯƠNG 4. CÀI ĐẶT HỆ THỐNG", r"CHƯƠNG 4\.\s*\n?\s*CÀI ĐẶT HỆ THỐNG"),
        ("4.1. KIẾN TRÚC HỆ THỐNG", r"4\.1\. KIẾN TRÚC HỆ THỐNG"),
        ("4.2. DỮ LIỆU THỰC NGHIỆM", r"4\.2\. DỮ LIỆU THỰC NGHIỆM"),
        ("4.3. CÀI ĐẶT CƠ SỞ DỮ LIỆU", r"4\.3\. CÀI ĐẶT CƠ SỞ DỮ LIỆU"),
        ("4.4. CÀI ĐẶT ỨNG DỤNG", r"4\.4\. CÀI ĐẶT ỨNG DỤNG"),
        ("4.5. MỘT SỐ CHỨC NĂNG XỬ LÝ CHÍNH", r"4\.5\. MỘT SỐ CHỨC NĂNG XỬ LÝ CHÍNH"),
        ("4.6. KẾT QUẢ THỰC NGHIỆM", r"4\.6\. KẾT QUẢ THỰC NGHIỆM"),
        ("KẾT LUẬN", r"^\s*KẾT LUẬN\s*$"),
        ("TÀI LIỆU THAM KHẢO", r"^\s*TÀI LIỆU THAM KHẢO\s*$"),
    ]
    for key, pat in toc_targets:
        for i in range(mo_dau_idx - 1, len(pages)):
            if re.search(pat, pages[i], re.MULTILINE):
                pm[f"TOC::{key}"] = (i + 1) - mo_dau_idx + 1
                break

    # Body Tables (anchor line-start so prose references never match!)
    for chap, max_t in [(1, 7), (2, 26), (3, 9), (4, 1)]:
        for tn in range(1, max_t + 1):
            code = f"Bảng {chap}.{tn}"
            pat = re.compile(rf"^\s*Bảng\s+{chap}\.{tn}:", re.MULTILINE)
            for i in range(mo_dau_idx - 1, len(pages)):
                if pat.search(pages[i]):
                    pm[f"TBL::{code}"] = (i + 1) - mo_dau_idx + 1
                    break

    # Body Figures (anchor line-start so prose references never match!)
    for chap, max_f in [(2, 11), (3, 32), (4, 4)]:
        for fn in range(1, max_f + 1):
            code = f"Hình {chap}.{fn}"
            pat = re.compile(rf"^\s*Hình\s+{chap}\.{fn}:", re.MULTILINE)
            for i in range(mo_dau_idx - 1, len(pages)):
                if pat.search(pages[i]):
                    pm[f"FIG::{code}"] = (i + 1) - mo_dau_idx + 1
                    break

    with open(PAGE_MAP_JSON, "w", encoding="utf-8") as f:
        json.dump(pm, f, ensure_ascii=False, indent=2)
    print(f"Extracted {len(pm)} real page numbers into {PAGE_MAP_JSON}")
    return pm

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "2pass"
    if mode == "2pass":
        print("=== PASS 1: Build initial DOCX ===")
        build({})
        print("=== PASS 1: Convert to PDF & extract real page numbers ===")
        convert_pdf()
        pm = extract_page_map()
        print("=== PASS 2: Rebuild DOCX with exact real page numbers ===")
        build(pm)
        print("=== PASS 2: Re-export final PDF & PNG previews ===")
        convert_pdf()
        print("DONE 2-PASS BUILD!")
    else:
        pm = json.load(open(PAGE_MAP_JSON)) if os.path.exists(PAGE_MAP_JSON) else {}
        build(pm)

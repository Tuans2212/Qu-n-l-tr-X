# -*- coding: utf-8 -*-
"""
Chuyen doi truc tiep BaoCao_PTTKHDT_QuanLyPhongTroX.tex sang Word (.docx) chuan HCMUE.
Dong bo 100% noi dung (bao gom FR-01..FR-15, NFR-01..NFR-08, Node.js 24, AES-256-GCM,
test_security.mjs 12/12, toan bo bang bieu, doan ma SQL/JS, so do UML/ERD va 20 anh UI).
Output: ../1_BaoCao/BaoCao_PTTKHDT_QuanLyPhongTroX.docx
"""
import os
import re
from PIL import Image
from docx import Document
from docx.shared import Cm, Pt, Mm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_DIR = os.path.join(BASE, "report_latex")
TEX_PATH = os.path.join(TEX_DIR, "BaoCao_PTTKHDT_QuanLyPhongTroX.tex")
LOGO_PATH = os.path.join(BASE, "report_assets/hcmue_logo.png")
OUT_DOCX = os.path.abspath(os.path.join(BASE, "..", "1_BaoCao", "BaoCao_PTTKHDT_QuanLyPhongTroX.docx"))

NAVY_HEX = "1F4E79"
TBL_HDR_HEX = "D9E2F3"
SPEC_BG_HEX = "F2F5FA"
CODE_BG_HEX = "F4F6F9"


def set_run_font(run, name="Times New Roman", size_pt=13, bold=False, italic=False, color=None):
    run.font.name = name
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    if color is not None:
        run.font.color.rgb = RGBColor(*color)
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rFonts.set(qn(attr), name)


def set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, ls=1.3, before=3, after=5, keep_with_next=False):
    p.alignment = align
    pf = p.paragraph_format
    pf.line_spacing = ls
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.keep_with_next = keep_with_next


def set_cell_shading(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.findall(qn("w:shd")):
        tcPr.remove(old)
    tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>'))


def set_table_borders(table, color="94A3B8", sz="4"):
    tblPr = table._tbl.tblPr
    for old in tblPr.findall(qn("w:tblBorders")):
        tblPr.remove(old)
    tblPr.append(parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'</w:tblBorders>'
    ))


def set_cell_margins(cell, top=60, bottom=60, left=90, right=90):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.findall(qn("w:tcMar")):
        tcPr.remove(old)
    tcPr.append(parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    ))


def set_portrait(sec):
    sec.orientation = WD_ORIENT.PORTRAIT
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Cm(2.8)
    sec.bottom_margin = Cm(2.5)
    sec.left_margin = Cm(3.2)
    sec.right_margin = Cm(2.0)


def set_landscape(sec):
    sec.orientation = WD_ORIENT.LANDSCAPE
    sec.page_width = Mm(297)
    sec.page_height = Mm(210)
    sec.top_margin = Cm(2.0)
    sec.bottom_margin = Cm(1.8)
    sec.left_margin = Cm(2.2)
    sec.right_margin = Cm(2.2)


def add_page_number_header(sec):
    sec.header.is_linked_to_previous = False
    sec.footer.is_linked_to_previous = False
    p = sec.header.paragraphs[0]
    p.text = ""
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.0, before=0, after=0)
    for kind, val in [("begin", None), ("instr", "PAGE"), ("separate", None), ("text", "1"), ("end", None)]:
        r = p.add_run()
        set_run_font(r, size_pt=11)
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


def add_cover_border(sec):
    sectPr = sec._sectPr
    for old in sectPr.findall(qn("w:pgBorders")):
        sectPr.remove(old)
    sectPr.append(parse_xml(
        f'<w:pgBorders {nsdecls("w")} w:offsetFrom="page">'
        f'<w:top w:val="double" w:sz="18" w:space="24" w:color="{NAVY_HEX}"/>'
        f'<w:left w:val="double" w:sz="18" w:space="24" w:color="{NAVY_HEX}"/>'
        f'<w:bottom w:val="double" w:sz="18" w:space="24" w:color="{NAVY_HEX}"/>'
        f'<w:right w:val="double" w:sz="18" w:space="24" w:color="{NAVY_HEX}"/>'
        f'</w:pgBorders>'
    ))


def remove_page_borders(sec):
    sectPr = sec._sectPr
    for old in sectPr.findall(qn("w:pgBorders")):
        sectPr.remove(old)


def clean_tex(s: str) -> str:
    """Chuyen ma LaTeX inline thanh chuoi plain-text sach co dau tieng Viet."""
    if not s:
        return ""
    s = re.sub(r"\\(?:pdfpagewidth|pdfpageheight|paperwidth|paperheight)\s*=\s*[\d.]+\s*(?:mm|cm|pt|in)", "", s)
    s = re.sub(r"\\setlength\s*\{[^{}]*\}\s*\{[^{}]*\}", "", s)
    s = re.sub(r"\\renewcommand\s*\{[^{}]*\}\s*\{(?:[^{}]|\{[^{}]*\})*\}", "", s)
    s = re.sub(r"\\setcounter\s*\{[^{}]*\}\s*\{[^{}]*\}", "", s)
    s = re.sub(r"\\(?:newgeometry|restoregeometry|needspace|vspace\*?|pagenumbering|thispagestyle|pagestyle)\s*(?:\{[^{}]*\})?", "", s)
    s = re.sub(r"\\addcontentsline\s*\{[^{}]*\}\s*\{[^{}]*\}\s*\{[^{}]*\}", "", s)
    s = re.sub(r"\\(?:phantomsection|clearpage|begingroup|endgroup|noindent|par)\b", "", s)
    s = re.sub(r"\\(?:begin|end)\{(?:minipage|flushright)\}(?:\[[^\]]*\])*(?:\{[^{}]*\})*", "", s)
    # Unwrap common formatting macros iteratively
    for _ in range(4):
        s = re.sub(r"\\(?:textbf|textit|texttt|emph|underline|textsc)\{([^{}]*)\}", r"\1", s)
        s = re.sub(r"\\(?:small|footnotesize|scriptsize|normalsize|large|arraybackslash|raggedright|centering)\b", "", s)
        s = re.sub(r"\\cellcolor\{[^{}]*\}", "", s)
        s = re.sub(r"\\rowcolor\{[^{}]*\}", "", s)
        s = re.sub(r"\\label\{[^{}]*\}", "", s)
        s = re.sub(r"\\url\{([^{}]*)\}", r"\1", s)
    s = re.sub(r"\\ref\{([^{}]*)\}", lambda m: ref_map.get(m.group(1), m.group(1)), s)
    s = s.replace("~", " ")
    s = s.replace(r"\newline", "\n")
    s = s.replace(r"\allowbreak{}", "").replace(r"\allowbreak", "")
    s = s.replace(r"\textbackslash{}", "\\").replace(r"\textasciitilde{}", "~").replace(r"\textasciicircum{}", "^")
    s = s.replace(r"\&", "&").replace(r"\%", "%").replace(r"\$", "$").replace(r"\#", "#").replace(r"\_", "_")
    s = s.replace(r"\{", "{").replace(r"\}", "}")
    s = s.replace(r"$\rightarrow$", "→").replace(r"$\leftarrow$", "←").replace(r"$\leftrightarrow$", "↔")
    s = s.replace(r"$\ge$", "≥").replace(r"$\le$", "≤").replace(r"$\neq$", "≠").replace(r"$\times$", "×")
    s = s.replace(r"$\blacklozenge$", "◆").replace(r"$\lozenge$", "◇")
    s = s.replace(r"$\langle\!\langle$", "«").replace(r"$\rangle\!\rangle$", "»")
    s = s.replace("$-$", "−").replace("$+$", "+")
    s = re.sub(r"\$([^$]+)\$", r"\1", s)
    s = s.replace("--", "–").replace("``", "“").replace("''", "”")
    s = s.replace("{", "").replace("}", "")
    s = re.sub(r"\\[a-zA-Z]+\*?", "", s)
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r" *\n *", "\n", s)
    return s.strip()


def split_row_cells(row_str: str):
    """Tach cac o bang theo ky tu '&' khong bi escape '\\&'."""
    cells, cur, i = [], [], 0
    while i < len(row_str):
        if row_str[i] == "\\" and i + 1 < len(row_str):
            cur.append(row_str[i:i+2])
            i += 2
            continue
        if row_str[i] == "&":
            cells.append("".join(cur))
            cur = []
        else:
            cur.append(row_str[i])
        i += 1
    cells.append("".join(cur))
    return cells


def add_toc_field(doc):
    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.LEFT, ls=1.2, before=6, after=6)
    for kind, val in [("begin", None), ("instr", 'TOC \\o "1-3" \\h \\z \\u'), ("separate", None),
                      ("text", "[Mở bằng Microsoft Word → chuột phải → Update Field để cập nhật số trang mục lục tự động]"),
                      ("end", None)]:
        r = p.add_run()
        set_run_font(r, size_pt=11, italic=(kind == "text"), color=(71, 85, 105) if kind == "text" else None)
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


ref_map = {}


def build_ref_map(tex_body: str):
    """Gan so thu tu Bảng / Hình cho \\label{...} de thay \\ref{...} trong Word."""
    global ref_map
    ref_map = {}
    ch, fig_n, tbl_n = 0, 0, 0
    for m in re.finditer(r"\\chapter\{|\\begin\{figure\}|\\begin\{longtable\}|\\label\{([^}]+)\}", tex_body):
        tok = m.group(0)
        if tok.startswith(r"\chapter{"):
            ch += 1
            fig_n = 0
            tbl_n = 0
        elif tok.startswith(r"\begin{figure}"):
            fig_n += 1
            last = ("fig", ch, fig_n)
            ref_map["_last_fig"] = f"{ch}.{fig_n}"
        elif tok.startswith(r"\begin{longtable}"):
            tbl_n += 1
            ref_map["_last_tbl"] = f"{ch}.{tbl_n}"
        elif m.group(1):
            lbl = m.group(1)
            if lbl.startswith("fig:") or lbl.startswith("uc"):
                ref_map[lbl] = ref_map.get("_last_fig", lbl)
            elif lbl.startswith("tab:"):
                ref_map[lbl] = ref_map.get("_last_tbl", lbl)
            else:
                ref_map[lbl] = lbl


def build_docx():
    with open(TEX_PATH, encoding="utf-8") as f:
        full_tex = f.read()

    # Extract body starting from MỞ ĐẦU (after TOC/Lists)
    start_m = re.search(r"\\chapter\*\{MỞ ĐẦU\}", full_tex)
    end_m = re.search(r"\\end\{document\}", full_tex)
    body = full_tex[start_m.start():end_m.start()]
    build_ref_map(body)

    doc = Document()
    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(13)

    # ===== TRANG BÌA CHUẨN HCMUE =====
    sec0 = doc.sections[0]
    set_portrait(sec0)
    add_cover_border(sec0)
    sec0.header.paragraphs[0].text = ""

    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.2, before=12, after=2)
    set_run_font(p.add_run("BỘ GIÁO DỤC VÀ ĐÀO TẠO"), size_pt=13)

    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.2, before=0, after=2)
    set_run_font(p.add_run("TRƯỜNG ĐẠI HỌC SƯ PHẠM THÀNH PHỐ HỒ CHÍ MINH"), size_pt=14, bold=True, color=(31, 78, 121))

    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.2, before=0, after=18)
    set_run_font(p.add_run("KHOA CÔNG NGHỆ THÔNG TIN"), size_pt=13, bold=True)

    if os.path.exists(LOGO_PATH):
        pl = doc.add_paragraph()
        set_para_fmt(pl, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.0, before=10, after=18)
        pl.add_run().add_picture(LOGO_PATH, width=Cm(5.2))

    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.25, before=18, after=12)
    set_run_font(p.add_run("TIỂU LUẬN HỌC PHẦN\nPHÂN TÍCH THIẾT KẾ HƯỚNG ĐỐI TƯỢNG"), size_pt=16, bold=True)

    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.3, before=18, after=8)
    set_run_font(p.add_run("ĐỀ TÀI:"), size_pt=14, bold=True, color=(15, 118, 110))

    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.3, before=4, after=42)
    set_run_font(p.add_run("PHÂN TÍCH, THIẾT KẾ VÀ XÂY DỰNG\nHỆ THỐNG QUẢN LÝ PHÒNG TRỌ X"), size_pt=20, bold=True, color=(31, 78, 121))

    info = doc.add_table(rows=3, cols=2)
    info.alignment = WD_TABLE_ALIGNMENT.CENTER
    info_data = [
        ("Giảng viên hướng dẫn:", "ThS. Nguyễn Văn Thịnh"),
        ("Sinh viên thực hiện:", "1. 50.01.104.175 – Nguyễn Văn Tuấn"),
        ("", "2. 50.01.104.153 – Võ Tấn Thiện"),
    ]
    for ri, (k, v) in enumerate(info_data):
        c0, c1 = info.cell(ri, 0), info.cell(ri, 1)
        c0.width, c1.width = Cm(5.5), Cm(9.2)
        p0, p1 = c0.paragraphs[0], c1.paragraphs[0]
        set_para_fmt(p0, align=WD_ALIGN_PARAGRAPH.LEFT, ls=1.25, before=3, after=3)
        set_para_fmt(p1, align=WD_ALIGN_PARAGRAPH.LEFT, ls=1.25, before=3, after=3)
        set_run_font(p0.add_run(k), size_pt=13, bold=True)
        set_run_font(p1.add_run(v), size_pt=13, bold=(ri > 0))
    # Clear borders on cover info table
    tblPr = info._tbl.tblPr
    tblPr.append(parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        '<w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/>'
        '<w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/>'
        '</w:tblBorders>'
    ))

    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.2, before=95, after=0)
    set_run_font(p.add_run("TP. Hồ Chí Minh, tháng 12 năm 2026"), size_pt=13, italic=True)

    # ===== FRONT MATTER (NO BORDER) =====
    sec_fm = doc.add_section(WD_SECTION.NEW_PAGE)
    set_portrait(sec_fm)
    remove_page_borders(sec_fm)
    add_page_number_header(sec_fm)

    # Lời cảm ơn
    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.2, before=4, after=12)
    set_run_font(p.add_run("LỜI CẢM ƠN"), size_pt=16, bold=True, color=(31, 78, 121))
    thanks = (
        "Nhóm chúng em xin gửi lời cảm ơn chân thành đến ThS. Nguyễn Văn Thịnh đã tận tình hướng dẫn, "
        "góp ý chuyên môn và định hướng phương pháp luận Phân tích Thiết kế Hướng đối tượng trong suốt "
        "quá trình thực hiện đề tài “Phân tích, thiết kế và xây dựng Hệ thống Quản lý Phòng trọ X”. "
        "Nhóm cũng xin cảm ơn Khoa Công nghệ Thông tin – Trường Đại học Sư phạm TP.HCM đã tạo điều kiện "
        "thuận lợi để nhóm hoàn thành báo cáo và ứng dụng thực nghiệm này."
    )
    pt = doc.add_paragraph()
    set_para_fmt(pt, align=WD_ALIGN_PARAGRAPH.JUSTIFY, ls=1.35, before=4, after=14)
    set_run_font(pt.add_run(thanks), size_pt=13)
    ps = doc.add_paragraph()
    set_para_fmt(ps, align=WD_ALIGN_PARAGRAPH.RIGHT, ls=1.3, before=12, after=0)
    set_run_font(ps.add_run("TP. Hồ Chí Minh, tháng 12 năm 2026\nNhóm sinh viên thực hiện\nNguyễn Văn Tuấn – Võ Tấn Thiện"), size_pt=13, italic=True)

    # Mục lục (tự động)
    doc.add_page_break()
    p = doc.add_paragraph()
    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.2, before=4, after=10)
    set_run_font(p.add_run("MỤC LỤC"), size_pt=16, bold=True, color=(31, 78, 121))
    add_toc_field(doc)

    # Bảng ký hiệu & chữ viết tắt (trích từ tex)
    abbr_m = re.search(r"\\chapter\*\{DANH MỤC CÁC KÝ HIỆU.*?\n(.*?)\\clearpage", full_tex, re.S)
    if abbr_m:
        doc.add_page_break()
        p = doc.add_paragraph()
        set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.2, before=4, after=10)
        set_run_font(p.add_run("DANH MỤC CÁC KÝ HIỆU VÀ CHỮ VIẾT TẮT"), size_pt=15, bold=True, color=(31, 78, 121))
        rows_txt = re.findall(r"([^\n]+?&[^\n]+?)\\\\", abbr_m.group(1))
        if rows_txt:
            tb = doc.add_table(rows=len(rows_txt), cols=2)
            tb.alignment = WD_TABLE_ALIGNMENT.CENTER
            set_table_borders(tb)
            for ri, rt in enumerate(rows_txt):
                parts = split_row_cells(rt)
                for ci in range(2):
                    c = tb.cell(ri, ci)
                    c.width = Cm(3.5 if ci == 0 else 11.8)
                    set_cell_margins(c, 50, 50, 80, 80)
                    if ri == 0:
                        set_cell_shading(c, TBL_HDR_HEX)
                    cp = c.paragraphs[0]
                    set_para_fmt(cp, align=WD_ALIGN_PARAGRAPH.LEFT, ls=1.15, before=1, after=1)
                    set_run_font(cp.add_run(clean_tex(parts[ci]) if ci < len(parts) else ""),
                                 size_pt=11.5, bold=(ri == 0 or ci == 0))

    # ===== MAIN BODY SECTION =====
    sec_body = doc.add_section(WD_SECTION.NEW_PAGE)
    set_portrait(sec_body)
    remove_page_borders(sec_body)
    add_page_number_header(sec_body)
    # Restart page numbering at 1 for main body
    pgNum = OxmlElement("w:pgNumType")
    pgNum.set(qn("w:start"), "1")
    sec_body._sectPr.append(pgNum)

    # Parse body into structured blocks in exact document order
    ch_n, sec_n, sub_n, fig_n, tbl_n = 0, 0, 0, 0, 0
    in_landscape = False

    def ensure_orientation(want_land):
        nonlocal in_landscape
        if want_land == in_landscape:
            return
        ns = doc.add_section(WD_SECTION.NEW_PAGE)
        if want_land:
            set_landscape(ns)
        else:
            set_portrait(ns)
        remove_page_borders(ns)
        add_page_number_header(ns)
        in_landscape = want_land

    def emit_figure(block: str, land=False):
        nonlocal fig_n
        img_m = re.search(r"\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}", block)
        cap_m = re.search(r"\\caption\{((?:[^{}]|\{[^{}]*\})*)\}", block)
        if not img_m:
            return
        img_rel = img_m.group(1)
        img_path = os.path.normpath(os.path.join(TEX_DIR, img_rel))
        if not os.path.exists(img_path):
            print("MISSING IMG:", img_path)
            return
        fig_n += 1
        ensure_orientation(land)
        im = Image.open(img_path)
        iw, ih = im.size
        max_w_cm = 24.5 if land else 15.2
        max_h_cm = 14.5 if land else 11.2
        scale = min(max_w_cm / iw, max_h_cm / ih)
        dw, dh = iw * scale, ih * scale

        pi = doc.add_paragraph()
        set_para_fmt(pi, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.0, before=6, after=2, keep_with_next=True)
        pi.add_run().add_picture(img_path, width=Cm(dw), height=Cm(dh))
        cap_txt = clean_tex(cap_m.group(1)) if cap_m else ""
        pc = doc.add_paragraph()
        set_para_fmt(pc, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.15, before=1, after=8)
        set_run_font(pc.add_run(f"Hình {ch_n}.{fig_n}: {cap_txt}"), size_pt=11, italic=True, color=(31, 78, 121))
        if land:
            ensure_orientation(False)

    def emit_longtable(block: str):
        nonlocal tbl_n
        cap_m = re.search(r"\\caption\{((?:[^{}]|\{[^{}]*\})*)\}", block)
        tbl_n += 1
        if cap_m:
            pc = doc.add_paragraph()
            set_para_fmt(pc, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.15, before=8, after=3, keep_with_next=True)
            set_run_font(pc.add_run(f"Bảng {ch_n}.{tbl_n}: {clean_tex(cap_m.group(1))}"),
                         size_pt=11.5, bold=True, color=(31, 78, 121))
        # Parse header + body rows cleanly (after \endfirsthead ... \endlastfoot, plus firsthead row)
        hdr_block_m = re.search(r"\\hline\s*\n(.*?)\\endfirsthead", block, re.S)
        body_block_m = re.search(r"\\endlastfoot\s*(.*?)\\end\{longtable\}", block, re.S)
        raw_rows = []
        if hdr_block_m:
            for rm in re.findall(r"((?:\\rowcolor\{[^}]*\}\s*)?[^\\]*?(?:\\(?:textbf|textit|texttt|small|footnotesize|cellcolor|allowbreak|ref|times|rightarrow|leftarrow|leftrightarrow|ge|le|neq|blacklozenge|lozenge|newline|\{|\}|&|%|_|\$|#|textbackslash|textasciitilde|textasciicircum)[^\\]*?)*)\\\\", hdr_block_m.group(1)):
                if "&" in rm and "multicolumn" not in rm:
                    raw_rows.append((True, rm))
        if body_block_m:
            btxt = body_block_m.group(1)
            for line in re.split(r"\\\\\s*(?:\\hline)?", btxt):
                line = line.strip()
                if not line or "&" not in line or line.startswith(r"\hline"):
                    continue
                if "multicolumn" in line:
                    continue
                raw_rows.append((False, line))
        if not raw_rows:
            return
        parsed = [(is_h, [clean_tex(c) for c in split_row_cells(r)]) for is_h, r in raw_rows]
        ncols = max(len(r[1]) for r in parsed)
        tb = doc.add_table(rows=len(parsed), cols=ncols)
        tb.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(tb)
        # Try reading explicit p{...cm} column widths from longtable header
        spec_m = re.search(r"\\begin\{longtable\}\{([^}]+)\}", block)
        widths = []
        if spec_m:
            widths = [float(x) for x in re.findall(r"p\{([\d.]+)cm\}", spec_m.group(1))]
        total_w = 15.6
        if len(widths) == ncols and sum(widths) > 0:
            s = sum(widths)
            widths = [w / s * total_w for w in widths]
        else:
            widths = [total_w / ncols] * ncols
        for ri, (is_h, cells) in enumerate(parsed):
            is_spec_col0 = (ncols == 2 and not is_h and ri > 0 and "specbg" in raw_rows[ri][1])
            for ci in range(ncols):
                c = tb.cell(ri, ci)
                c.width = Cm(widths[ci])
                c.vertical_anchor = WD_ALIGN_VERTICAL.CENTER
                set_cell_margins(c, 50, 50, 75, 75)
                if is_h:
                    set_cell_shading(c, TBL_HDR_HEX)
                elif is_spec_col0 and ci == 0:
                    set_cell_shading(c, SPEC_BG_HEX)
                txt = cells[ci] if ci < len(cells) else ""
                p0 = c.paragraphs[0]
                set_para_fmt(p0, align=WD_ALIGN_PARAGRAPH.LEFT, ls=1.12, before=1, after=1)
                for li, ln in enumerate(txt.split("\n")):
                    lp = p0 if li == 0 else c.add_paragraph()
                    if li > 0:
                        set_para_fmt(lp, align=WD_ALIGN_PARAGRAPH.LEFT, ls=1.12, before=1, after=1)
                    set_run_font(lp.add_run(ln), size_pt=10.5, bold=(is_h or (is_spec_col0 and ci == 0)))
        # Small spacer after table
        sp = doc.add_paragraph()
        set_para_fmt(sp, ls=1.0, before=0, after=3)

    def emit_code(code_txt: str):
        tb = doc.add_table(rows=1, cols=1)
        tb.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(tb, color="CBD5E1", sz="6")
        c = tb.cell(0, 0)
        c.width = Cm(15.6)
        set_cell_shading(c, CODE_BG_HEX)
        set_cell_margins(c, 80, 80, 110, 110)
        p0 = c.paragraphs[0]
        set_para_fmt(p0, align=WD_ALIGN_PARAGRAPH.LEFT, ls=1.08, before=0, after=0)
        set_run_font(p0.add_run(code_txt.strip("\n")), name="Courier New", size_pt=9.5, color=(15, 23, 42))
        sp = doc.add_paragraph()
        set_para_fmt(sp, ls=1.0, before=0, after=4)

    def emit_text_chunk(chunk: str):
        nonlocal ch_n, sec_n, sub_n, fig_n, tbl_n
        # Extract nested blocks cleanly via sequential token scan
        pat = re.compile(
            r"(\\pdfpagewidth=297mm.*?\\pdfpagewidth=210mm\\pdfpageheight=297mm"
            r"|\\begin\{figure\}.*?\\end\{figure\}"
            r"|\\begin\{longtable\}.*?\\end\{longtable\}"
            r"|\\begin\{lstlisting\}(?:\[[^\]]*\])?(.*?)\\end\{lstlisting\}"
            r"|\\chapter\*?\{([^}]+)\}"
            r"|\\section\*?\{([^}]+)\}"
            r"|\\subsection\*?\{([^}]+)\}"
            r"|\\subsubsection\*?\{([^}]+)\}"
            r"|\\begin\{itemize\}(.*?)\\end\{itemize\}"
            r"|\\begin\{enumerate\}(?:\[[^\]]*\])?(.*?)\\end\{enumerate\})",
            re.S
        )
        pos = 0
        for m in pat.finditer(chunk):
            # Flush plain prose before match
            pre = chunk[pos:m.start()].strip()
            for para in re.split(r"\n\s*\n", pre):
                t = clean_tex(para)
                if t and not t.startswith("pdfpage") and t not in ("\\clearpage",):
                    # Skip leftover standalone minipage/vspace tokens
                    p = doc.add_paragraph()
                    set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, ls=1.28, before=2, after=5)
                    set_run_font(p.add_run(t), size_pt=12.5)
            tok = m.group(0)
            if tok.startswith(r"\pdfpagewidth=297mm"):
                emit_figure(tok, land=True)
            elif tok.startswith(r"\begin{figure}"):
                emit_figure(tok, land=False)
            elif tok.startswith(r"\begin{longtable}"):
                emit_longtable(tok)
            elif tok.startswith(r"\begin{lstlisting}"):
                emit_code(m.group(2))
            elif tok.startswith(r"\chapter"):
                ensure_orientation(False)
                is_star = tok.startswith(r"\chapter*")
                title = clean_tex(m.group(3))
                if not is_star:
                    ch_n += 1
                    sec_n = sub_n = fig_n = tbl_n = 0
                    doc.add_page_break()
                    h = doc.add_heading(level=1)
                    set_para_fmt(h, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.2, before=4, after=10, keep_with_next=True)
                    set_run_font(h.add_run(f"CHƯƠNG {ch_n}. {title.upper()}"), size_pt=16, bold=True, color=(31, 78, 121))
                else:
                    if title != "MỞ ĐẦU":
                        doc.add_page_break()
                    h = doc.add_heading(level=1)
                    set_para_fmt(h, align=WD_ALIGN_PARAGRAPH.CENTER, ls=1.2, before=4, after=10, keep_with_next=True)
                    set_run_font(h.add_run(title.upper()), size_pt=16, bold=True, color=(31, 78, 121))
            elif tok.startswith(r"\section"):
                ensure_orientation(False)
                is_star = tok.startswith(r"\section*")
                title = clean_tex(m.group(4))
                h = doc.add_heading(level=2)
                set_para_fmt(h, align=WD_ALIGN_PARAGRAPH.LEFT, ls=1.2, before=10, after=4, keep_with_next=True)
                if not is_star:
                    sec_n += 1
                    sub_n = 0
                    set_run_font(h.add_run(f"{ch_n}.{sec_n}. {title}"), size_pt=13.5, bold=True, color=(31, 78, 121))
                else:
                    set_run_font(h.add_run(title), size_pt=13.5, bold=True, color=(31, 78, 121))
            elif tok.startswith(r"\subsection"):
                ensure_orientation(False)
                sub_n += 1
                title = clean_tex(m.group(5))
                h = doc.add_heading(level=3)
                set_para_fmt(h, align=WD_ALIGN_PARAGRAPH.LEFT, ls=1.2, before=7, after=3, keep_with_next=True)
                set_run_font(h.add_run(f"{ch_n}.{sec_n}.{sub_n}. {title}"), size_pt=13, bold=True, color=(15, 118, 110))
            elif tok.startswith(r"\subsubsection"):
                title = clean_tex(m.group(6))
                p = doc.add_paragraph()
                set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.LEFT, ls=1.2, before=5, after=2, keep_with_next=True)
                set_run_font(p.add_run(title), size_pt=12.5, bold=True, italic=True)
            elif tok.startswith(r"\begin{itemize}"):
                items = re.split(r"\\item\s+", m.group(7))
                for it in items[1:]:
                    txt = clean_tex(it)
                    if txt:
                        p = doc.add_paragraph()
                        p.paragraph_format.left_indent = Cm(0.75)
                        p.paragraph_format.first_line_indent = Cm(-0.35)
                        set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, ls=1.22, before=1.5, after=2.5)
                        set_run_font(p.add_run("•  " + txt), size_pt=12.5)
            elif tok.startswith(r"\begin{enumerate}"):
                items = re.split(r"\\item\s+", m.group(8))
                for idx_i, it in enumerate(items[1:], 1):
                    txt = clean_tex(it)
                    if txt:
                        p = doc.add_paragraph()
                        p.paragraph_format.left_indent = Cm(0.80)
                        p.paragraph_format.first_line_indent = Cm(-0.45)
                        set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, ls=1.22, before=1.5, after=2.5)
                        set_run_font(p.add_run(f"{idx_i}. {txt}"), size_pt=12.5)
            pos = m.end()

        tail = clean_tex(chunk[pos:])
        if tail:
            p = doc.add_paragraph()
            set_para_fmt(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, ls=1.28, before=2, after=5)
            set_run_font(p.add_run(tail), size_pt=12.5)

    emit_text_chunk(body)
    doc.save(OUT_DOCX)
    print(f"SUCCESS: Generated {OUT_DOCX} ({os.path.getsize(OUT_DOCX):,} bytes)")


if __name__ == "__main__":
    build_docx()

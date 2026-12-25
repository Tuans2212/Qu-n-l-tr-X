# -*- coding: utf-8 -*-
"""
Chuyen doi BaoCao_PTTKHDT_QuanLyPhongTroX.tex -> HTML chuan in an HCMUE (A4 portrait + landscape)
va dung Playwright Chromium xuat ../1_BaoCao/BaoCao_PTTKHDT_QuanLyPhongTroX.pdf
(Dong bo 100% voi .tex va .docx moi nhat, gom tat ca so do VP BCE, Swimlane co VietQR va ERD 13 bang).
"""
import html
import os
import re
import subprocess
import sys

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_DIR = os.path.join(BASE, "report_latex")
TEX_PATH = os.path.join(TEX_DIR, "BaoCao_PTTKHDT_QuanLyPhongTroX.tex")
LOGO_PATH = os.path.join(BASE, "report_assets", "hcmue_logo.png")
OUT_HTML = os.path.join(TEX_DIR, "_report_print.html")
OUT_PDF = os.path.abspath(os.path.join(BASE, "..", "1_BaoCao", "BaoCao_PTTKHDT_QuanLyPhongTroX.pdf"))

ref_map = {}


def build_ref_map(body: str):
    global ref_map
    ref_map = {}
    ch, fn, tn = 0, 0, 0
    for m in re.finditer(r"\\chapter\{|\\begin\{figure\}|\\begin\{longtable\}|\\label\{([^}]+)\}", body):
        tok = m.group(0)
        if tok.startswith(r"\chapter{"):
            ch += 1
            fn = 0
            tn = 0
        elif tok.startswith(r"\begin{figure}"):
            fn += 1
            ref_map["_f"] = f"{ch}.{fn}"
        elif tok.startswith(r"\begin{longtable}"):
            tn += 1
            ref_map["_t"] = f"{ch}.{tn}"
        elif m.group(1):
            lbl = m.group(1)
            if lbl.startswith(("fig:", "uc")):
                ref_map[lbl] = ref_map.get("_f", "?")
            elif lbl.startswith("tab:"):
                ref_map[lbl] = ref_map.get("_t", "?")


def tex_to_html_inline(s: str) -> str:
    if not s:
        return ""
    s = s.replace(r"\allowbreak{}", "").replace(r"\allowbreak", "")
    s = s.replace("~", " ")
    s = s.replace("``", "“").replace("''", "”").replace("--", "–")
    s = s.replace(r"\textbackslash{}", "\\").replace(r"\textasciitilde{}", "~").replace(r"\textasciicircum{}", "^")
    s = s.replace(r"\&", "&").replace(r"\%", "%").replace(r"\$", "$").replace(r"\#", "#").replace(r"\_", "_")
    s = s.replace(r"\{", "{").replace(r"\}", "}")
    s = s.replace(r"$\rightarrow$", "→").replace(r"$\leftarrow$", "←").replace(r"$\leftrightarrow$", "↔")
    s = s.replace(r"$\ge$", "≥").replace(r"$\le$", "≤").replace(r"$\neq$", "≠").replace(r"$\times$", "×")
    s = s.replace(r"$\blacklozenge$", "◆").replace(r"$\lozenge$", "◇").replace("$-$", "−").replace("$+$", "+")
    s = re.sub(r"\\ref\{([^{}]+)\}", lambda m: ref_map.get(m.group(1), "?"), s)
    s = re.sub(r"\\url\{([^{}]+)\}", lambda m: f"<u>{html.escape(m.group(1))}</u>", s)

    # Escape raw HTML outside our placeholders
    tokens = []
    def save(h):
        tokens.append(h)
        return f"\x00{len(tokens)-1}\x00"

    s = re.sub(r"\\newline\b", lambda _: save("<br>"), s)

    # Extract formatted macros
    for _ in range(4):
        s = re.sub(r"\\textbf\{([^{}]*)\}", lambda m: save(f"<strong>{html.escape(m.group(1))}</strong>"), s)
        s = re.sub(r"\\textit\{([^{}]*)\}", lambda m: save(f"<em>{html.escape(m.group(1))}</em>"), s)
        s = re.sub(r"\\underline\{([^{}]*)\}", lambda m: save(f"<u>{html.escape(m.group(1))}</u>"), s)
        s = re.sub(r"\\texttt\{([^{}]*)\}", lambda m: save(f"<code>{html.escape(m.group(1))}</code>"), s)

    s = re.sub(r"\\(?:pdfpagewidth|pdfpageheight|paperwidth|paperheight)\s*=\s*[\d.]+\s*(?:mm|cm|pt|in)", "", s)
    s = re.sub(r"\\(?:newgeometry|restoregeometry|thispagestyle|pagestyle)\s*(?:\{[^{}]*\})?", "", s)
    s = re.sub(r"\\(?:begin|end)\{minipage\}(?:\[[^\]]*\])*(?:\{[^{}]*\})*", "", s)
    s = re.sub(r"\\(?:small|footnotesize|scriptsize|normalsize|large|arraybackslash|raggedright|centering)\b", "", s)
    s = re.sub(r"\\cellcolor\{[^{}]*\}", "", s)
    s = re.sub(r"\\rowcolor\{[^{}]*\}", "", s)
    s = re.sub(r"\\label\{[^{}]*\}", "", s)
    s = re.sub(r"\$([^$]+)\$", r"\1", s)
    s = re.sub(r"\\[a-zA-Z]+\*?", "", s)
    s = s.replace("{", "").replace("}", "")
    s = re.sub(r"\s*\[[\d.]+(?:cm|mm|pt)\](?:\[[^\]]*\])*\s*", " ", s)
    s = html.escape(s)
    # Restore saved tags
    for _ in range(5):
        s = re.sub(r"\x00(\d+)\x00", lambda m: tokens[int(m.group(1))], s)
    return s.strip()


def split_cells(row_str: str):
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


def resolve_img(rel: str) -> str:
    full = os.path.abspath(os.path.join(TEX_DIR, rel.strip()))
    return "file:///" + full.replace("\\", "/")


def build_html():
    tex = open(TEX_PATH, encoding="utf-8").read()
    m_doc = re.search(r"\\begin\{document\}(.*)\\end\{document\}", tex, re.S)
    body = m_doc.group(1) if m_doc else tex
    build_ref_map(body)

    out = ["""<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>Báo cáo PTTKHDT - Hệ thống Quản lý Phòng trọ X</title>
<style>
  @page { size: A4 portrait; margin: 22mm 18mm 20mm 25mm; @top-center { content: counter(page); font-family: 'Times New Roman', serif; font-size: 11pt; } }
  @page cover { margin: 0; @top-center { content: ""; } }
  @page land { size: A4 landscape; margin: 14mm 15mm 14mm 15mm; @top-center { content: counter(page); font-family: 'Times New Roman', serif; font-size: 11pt; } }
  * { box-sizing: border-box; }
  body { font-family: 'Times New Roman', Georgia, serif; font-size: 12.2pt; line-height: 1.42; color: #111827; margin: 0; }
  .cover { page: cover; page-break-after: always; width: 210mm; height: 297mm; padding: 14mm; display: flex; }
  .cover-outer { flex: 1; border: 2.5pt solid #1F4E79; padding: 3mm; display: flex; }
  .cover-inner { flex: 1; border: 0.9pt solid #1F4E79; padding: 16mm 14mm; text-align: center; display: flex; flex-direction: column; justify-content: space-between; }
  .cover h1 { font-size: 18pt; color: #0B436E; margin: 4pt 0; }
  .cover h2 { font-size: 15pt; margin: 4pt 0; }
  .cover img.logo { width: 52mm; margin: 8mm auto; }
  .chapter-title { page-break-before: always; text-align: center; margin: 6pt 0 12pt; }
  .chapter-title .chnum { font-size: 14.5pt; font-weight: bold; }
  .chapter-title .chname { font-size: 16.5pt; font-weight: bold; text-transform: uppercase; margin-top: 3pt; }
  h2.sec { font-size: 13pt; font-weight: bold; margin: 12pt 0 5pt; color: #0B436E; }
  h3.sub { font-size: 12.3pt; font-weight: bold; margin: 9pt 0 4pt; }
  h4.ssub { font-size: 11.8pt; font-weight: bold; font-style: italic; margin: 7pt 0 3pt; }
  p { margin: 3pt 0 5pt; text-align: justify; text-indent: 7mm; }
  p.noindent { text-indent: 0; }
  ul, ol { margin: 3pt 0 6pt 7mm; padding-left: 4mm; }
  li { margin-bottom: 2.5pt; text-align: justify; }
  table.rpt { width: 100%; border-collapse: collapse; margin: 6pt 0 10pt; font-size: 9.2pt; page-break-inside: auto; }
  table.rpt caption { caption-side: top; text-align: left; font-weight: bold; font-size: 10pt; margin-bottom: 4pt; color: #0F172A; }
  table.rpt th, table.rpt td { border: 0.6pt solid #64748B; padding: 4pt 5.5pt; vertical-align: top; text-align: left; }
  table.rpt thead th { background: #E9EEF3; font-weight: bold; }
  table.rpt tr { page-break-inside: avoid; }
  .fig-box { text-align: center; margin: 8pt 0 10pt; page-break-inside: avoid; }
  .fig-box img { max-width: 100%; max-height: 118mm; height: auto; border: 0.4pt solid #E2E8F0; }
  .fig-cap { font-size: 9.8pt; font-weight: bold; margin-top: 4pt; color: #0F172A; }
  .fig-land { page: land; page-break-before: always; page-break-after: always; text-align: center; display: flex; flex-direction: column; justify-content: center; height: 175mm; }
  .fig-land img { max-width: 100%; max-height: 158mm; object-fit: contain; margin: 0 auto; }
  pre.code { background: #F8FAFC; border: 0.7pt solid #94A3B8; padding: 7pt 9pt; font-family: 'Courier New', monospace; font-size: 8.2pt; line-height: 1.32; white-space: pre-wrap; word-break: break-word; margin: 6pt 0 9pt; page-break-inside: avoid; }
  code { font-family: 'Courier New', monospace; font-size: 92%; background: #F1F5F9; padding: 0 2pt; border-radius: 2pt; }
  .front-list { margin: 4pt 0 10pt; font-size: 11pt; line-height: 1.55; }
  .front-list .fl-item { display: flex; justify-content: space-between; border-bottom: 0.5pt dotted #CBD5E1; padding: 1.5pt 0; }
  .front-list .fl-ch { font-weight: bold; margin-top: 5pt; color: #0B436E; }
  .front-list .fl-sec { padding-left: 6mm; }
  .front-list .fl-sub { padding-left: 12mm; font-size: 10.2pt; color: #334155; }
  .page-break { page-break-before: always; }
</style>
</head>
<body>
"""]

    # Cover Page
    logo_uri = "file:///" + LOGO_PATH.replace("\\", "/")
    out.append(f"""
<div class="cover"><div class="cover-outer"><div class="cover-inner">
  <div>
    <div style="font-size:13pt;font-weight:bold;">BỘ GIÁO DỤC VÀ ĐÀO TẠO</div>
    <div style="font-size:14pt;font-weight:bold;color:#0B436E;">TRƯỜNG ĐẠI HỌC SƯ PHẠM TP.HCM</div>
    <div style="font-size:13pt;font-weight:bold;">KHOA CÔNG NGHỆ THÔNG TIN</div>
    <div style="margin-top:4pt;">♦ &nbsp; ♦ &nbsp; ♦</div>
  </div>
  <div><img class="logo" src="{logo_uri}" alt="HCMUE Logo"></div>
  <div>
    <div style="font-size:16pt;font-weight:bold;">TIỂU LUẬN HỌC PHẦN</div>
    <div style="font-size:16pt;font-weight:bold;margin-top:3pt;">PHÂN TÍCH THIẾT KẾ HƯỚNG ĐỐI TƯỢNG</div>
    <div style="font-size:13pt;font-weight:bold;margin-top:14mm;">ĐỀ TÀI:</div>
    <h1 style="font-size:16pt;">PHÂN TÍCH, THIẾT KẾ VÀ XÂY DỰNG</h1>
    <h1 style="font-size:19pt;">HỆ THỐNG QUẢN LÝ PHÒNG TRỌ X</h1>
  </div>
  <div style="font-size:12.5pt;text-align:left;width:130mm;margin:0 auto;line-height:1.8;">
    <div><strong>Giảng viên hướng dẫn:</strong> &nbsp;ThS. Nguyễn Văn Thịnh</div>
    <div><strong>Sinh viên thực hiện:</strong> &nbsp;&nbsp;1. 50.01.104.175 – Nguyễn Văn Tuấn</div>
    <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;2. 50.01.104.153 – Võ Tấn Thiện</div>
  </div>
  <div style="font-size:12.5pt;font-weight:bold;">TP. HỒ CHÍ MINH – 2026</div>
</div></div></div>
""")

    # Strip cover/frontmatter latex boilerplate before \chapter*{LỜI CẢM ƠN}
    start_m = re.search(r"\\chapter\*\{LỜI CẢM ƠN\}", body)
    content = body[start_m.start():] if start_m else body

    # Normalize fig_landscape blocks (\begingroup ... \pdfpagewidth=297mm ... \begin{figure}...\end{figure} ... \endgroup)
    # into clean \begin{landscape}...\end{landscape} wrappers so zero geometry/minipage LaTeX leaks into PDF text.
    content = re.sub(
        r"\\begingroup\s*\\pdfpagewidth=297mm.*?(\\begin\{figure\}.*?\\end\{figure\}).*?\\endgroup",
        r"\n\\begin{landscape}\n\1\n\\end{landscape}\n",
        content,
        flags=re.S,
    )
    # Strip any remaining stray landscape/page-geometry boilerplate lines
    content = re.sub(r"\\(?:pdfpagewidth|pdfpageheight|paperwidth|paperheight)\s*=\s*[\d.]+\s*(?:mm|cm|pt|in)", "", content)
    content = re.sub(r"\\(?:newgeometry|restoregeometry|thispagestyle|pagestyle)\s*(?:\{[^{}]*\})?", "", content)
    content = re.sub(r"\\noindent\\makebox\[[^\]]*\]\[[^\]]*\]\{.*?\}\\par", "", content)
    content = re.sub(r"\\(?:begingroup|endgroup|par|noindent)\b", "", content)
    content = re.sub(r"\\vspace\*?\{[^}]*\}", "", content)
    content = re.sub(r"\\(?:begin|end)\{minipage\}(?:\[[^\]]*\])*(?:\{[^{}]*\})*", "", content)
    content = re.sub(r"\\setlength\s*\{[^{}]*\}\s*\{[^{}]*\}", "", content)
    content = re.sub(r"\\renewcommand\s*\{[^{}]*\}\s*\{(?:[^{}]|\{[^{}]*\})*\}", "", content)
    content = re.sub(r"\\setcounter\s*\{[^{}]*\}\s*\{[^{}]*\}", "", content)
    content = re.sub(r"\\pagenumbering\s*\{[^{}]*\}", "", content)
    content = re.sub(r"\\needspace\s*\{[^{}]*\}", "", content)
    content = re.sub(r"\\addcontentsline\s*\{[^{}]*\}\s*\{[^{}]*\}\s*\{[^{}]*\}", "", content)
    content = re.sub(r"\\phantomsection\b", "", content)

    # Tokenize block elements
    ch_idx = 0
    sec_idx = 0
    sub_idx = 0
    fig_idx = 0
    tbl_idx = 0
    is_land = False
    toc_entries = []
    lof_entries = []
    lot_entries = []
    toc_inserted = False

    # Parse sequentially using regex for major blocks
    pattern = re.compile(
        r"(\\begin\{landscape\}|\\end\{landscape\}|\\begin\{flushright\}.*?\\end\{flushright\}|\\begin\{figure\}.*?\\end\{figure\}|\\begin\{longtable\}.*?\\end\{longtable\}|\\begin\{lstlisting\}.*?\\end\{lstlisting\}|\\begin\{itemize\}.*?\\end\{itemize\}|\\begin\{enumerate\}.*?\\end\{enumerate\}|\\chapter\*?\{[^}]+\}|\\section\*?\{[^}]+\}|\\subsection\*?\{[^}]+\}|\\subsubsection\*?\{[^}]+\})",
        re.S
    )
    pos = 0
    for m in pattern.finditer(content):
        plain = content[pos:m.start()].strip()
        if plain:
            for line in re.split(r"\n\s*\n", plain):
                if not toc_inserted and r"\tableofcontents" in line:
                    out.append("<!--FRONT_TOC_PLACEHOLDER-->\n")
                    toc_inserted = True
                t = line.strip()
                if not t:
                    continue
                t = re.sub(r"\\(?:tableofcontents|listoffigures|listoftables|clearpage|phantomsection)", "", t)
                t = re.sub(r"\\(?:pagenumbering|setcounter|renewcommand|needspace|addcontentsline|vspace)\s*(?:\{[^{}]*\})*(?:\{[^{}]*\})?", "", t)
                t = t.strip()
                if not t:
                    continue
                cls = "noindent" if r"\noindent" in t or t.startswith(r"\textbf{") else ""
                txt = tex_to_html_inline(t)
                if txt and len(txt) > 1:
                    out.append(f'<p class="{cls}">{txt}</p>\n')

        tok = m.group(0)
        pos = m.end()

        if tok == r"\begin{landscape}":
            is_land = True
        elif tok == r"\end{landscape}":
            is_land = False
        elif tok.startswith(r"\begin{flushright}"):
            inner_fr = re.sub(r"^\\begin\{flushright\}|\\end\{flushright\}$", "", tok).strip()
            fr_lines = [tex_to_html_inline(ln) for ln in re.split(r"\\\\", inner_fr) if ln.strip()]
            out.append('<div style="text-align:right;margin-top:18pt;line-height:1.55;">' + "<br>".join(fr_lines) + "</div>\n")
        elif tok.startswith(r"\chapter"):
            star = "*" in tok[:10]
            title = re.search(r"\{([^}]+)\}", tok).group(1)
            title_h = tex_to_html_inline(title)
            if not star:
                ch_idx += 1
                sec_idx = sub_idx = fig_idx = tbl_idx = 0
                toc_entries.append(("ch", f"CHƯƠNG {ch_idx}. {title_h}"))
                out.append(f'<div class="chapter-title"><div class="chnum">CHƯƠNG {ch_idx}.</div><div class="chname">{title_h}</div></div>\n')
            else:
                toc_entries.append(("ch", title_h))
                out.append(f'<div class="chapter-title"><div class="chname">{title_h}</div></div>\n')
        elif tok.startswith(r"\section"):
            star = "*" in tok[:10]
            title = re.search(r"\{([^}]+)\}", tok).group(1)
            title_h = tex_to_html_inline(title)
            if not star:
                sec_idx += 1
                sub_idx = 0
                toc_entries.append(("sec", f"{ch_idx}.{sec_idx}. {title_h}"))
                out.append(f'<h2 class="sec">{ch_idx}.{sec_idx}. {title_h}</h2>\n')
            else:
                out.append(f'<h2 class="sec">{title_h}</h2>\n')
        elif tok.startswith(r"\subsection"):
            title = re.search(r"\{([^}]+)\}", tok).group(1)
            title_h = tex_to_html_inline(title)
            sub_idx += 1
            toc_entries.append(("sub", f"{ch_idx}.{sec_idx}.{sub_idx}. {title_h}"))
            out.append(f'<h3 class="sub">{ch_idx}.{sec_idx}.{sub_idx}. {title_h}</h3>\n')
        elif tok.startswith(r"\subsubsection"):
            title = re.search(r"\{([^}]+)\}", tok).group(1)
            out.append(f'<h4 class="ssub">{tex_to_html_inline(title)}</h4>\n')
        elif tok.startswith(r"\begin{figure}"):
            fig_idx += 1
            im = re.search(r"\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}", tok)
            cm = re.search(r"\\caption\{((?:[^{}]|\{[^{}]*\})*)\}", tok)
            if im:
                uri = resolve_img(im.group(1))
                cap = tex_to_html_inline(cm.group(1)) if cm else ""
                lof_entries.append(f"Hình {ch_idx}.{fig_idx}: {cap}")
                cls = "fig-land" if is_land else "fig-box"
                out.append(f'<div class="{cls}"><img src="{uri}" alt="{html.escape(cap)}"><div class="fig-cap">Hình {ch_idx}.{fig_idx}: {cap}</div></div>\n')
        elif tok.startswith(r"\begin{longtable}"):
            tbl_idx += 1
            cm = re.search(r"\\caption\{((?:[^{}]|\{[^{}]*\})*)\}", tok)
            cap = tex_to_html_inline(cm.group(1)) if cm else ""
            lot_entries.append(f"Bảng {ch_idx}.{tbl_idx}: {cap}")
            # Strip \begin{longtable}{...nested braces...} cleanly
            inner = re.sub(r"^\\begin\{longtable\}\s*", "", tok)
            if inner.startswith("{"):
                depth, idx = 0, 0
                for idx, ch in enumerate(inner):
                    if ch == "{":
                        depth += 1
                    elif ch == "}":
                        depth -= 1
                        if depth == 0:
                            inner = inner[idx + 1:]
                            break
            inner = inner.replace(r"\end{longtable}", "")
            inner = re.sub(r"\\caption\{.*?\}\\label\{[^}]*\}\s*\\\\", "", inner, flags=re.S)
            if r"\endfirsthead" in inner and r"\endlastfoot" in inner:
                head_part = inner.split(r"\endfirsthead", 1)[0]
                body_part = inner.split(r"\endlastfoot", 1)[1]
                inner = head_part + "\\\\\n" + body_part
            else:
                inner = re.sub(r"\\endhead.*?\\endlastfoot", "", inner, flags=re.S)
                inner = inner.replace(r"\endfirsthead", "")
            # Ignore stray column-spec remnant lines if any
            if not inner or inner.startswith("|p{"):
                pass
            rows_raw = [r.strip() for r in re.split(r"\\\\\s*(?:\\hline)?", inner) if r.strip()]
            tbl_html = [f'<table class="rpt"><caption>Bảng {ch_idx}.{tbl_idx}: {cap}</caption>']
            for ri, rr in enumerate(rows_raw):
                rr_clean = re.sub(r"\\hline", "", rr).strip()
                if not rr_clean or rr_clean.startswith(r"\multicolumn") and "Tiếp theo" in rr_clean:
                    continue
                is_hdr = r"\rowcolor{tblhdr}" in rr_clean or ri == 0
                cells = split_cells(rr_clean)
                tag = "th" if is_hdr else "td"
                row_tds = []
                for c in cells:
                    mc = re.search(r"\\multicolumn\{(\d+)\}\{[^}]*\}\{((?:[^{}]|\{[^{}]*\})*)\}", c, re.S)
                    if mc:
                        colspan = mc.group(1)
                        row_tds.append(f'<{tag} colspan="{colspan}">{tex_to_html_inline(mc.group(2))}</{tag}>')
                    else:
                        row_tds.append(f"<{tag}>{tex_to_html_inline(c)}</{tag}>")
                if is_hdr and ri == 0:
                    tbl_html.append("<thead><tr>" + "".join(row_tds) + "</tr></thead><tbody>")
                else:
                    tbl_html.append("<tr>" + "".join(row_tds) + "</tr>")
            tbl_html.append("</tbody></table>\n")
            out.append("".join(tbl_html))
        elif tok.startswith(r"\begin{lstlisting}"):
            code = re.sub(r"^\\begin\{lstlisting\}(?:\[[^\]]*\])?\n?", "", tok)
            code = re.sub(r"\\end\{lstlisting\}$", "", code)
            out.append(f'<pre class="code">{html.escape(code.strip())}</pre>\n')
        elif tok.startswith((r"\begin{itemize}", r"\begin{enumerate}")):
            tag = "ul" if "itemize" in tok[:20] else "ol"
            items = re.split(r"\\item\s+", tok)
            li_html = []
            for it in items[1:]:
                it = re.sub(r"\\end\{(?:itemize|enumerate)\}", "", it).strip()
                if it:
                    li_html.append(f"<li>{tex_to_html_inline(it)}</li>")
            out.append(f"<{tag}>" + "".join(li_html) + f"</{tag}>\n")

    out.append("</body></html>")
    toc_html = ['<div class="chapter-title"><div class="chname">MỤC LỤC</div></div><div class="front-list">']
    for kind, label in toc_entries:
        if label in ("LỜI CẢM ƠN",):
            continue
        cls = "fl-ch" if kind == "ch" else ("fl-sec" if kind == "sec" else "fl-sub")
        toc_html.append(f'<div class="{cls}">{label}</div>')
    toc_html.append("</div>")

    toc_html.append('<div class="chapter-title"><div class="chname">DANH MỤC CÁC HÌNH VẼ VÀ SƠ ĐỒ</div></div><div class="front-list">')
    for lbl in lof_entries:
        toc_html.append(f'<div class="fl-item"><span>{lbl}</span></div>')
    toc_html.append("</div>")

    toc_html.append('<div class="chapter-title"><div class="chname">DANH MỤC CÁC BẢNG BIỂU</div></div><div class="front-list">')
    for lbl in lot_entries:
        toc_html.append(f'<div class="fl-item"><span>{lbl}</span></div>')
    toc_html.append("</div>")

    final_html = "".join(out).replace("<!--FRONT_TOC_PLACEHOLDER-->", "".join(toc_html))
    with open(OUT_HTML, "w", encoding="utf-8") as f:
        f.write(final_html)
    print(f"Wrote {OUT_HTML} ({os.path.getsize(OUT_HTML):,} bytes)")

    # Render PDF with Playwright Chromium
    js_runner = os.path.join(TEX_DIR, "_render_pdf.mjs")
    html_url = "file:///" + OUT_HTML.replace("\\", "/")
    with open(js_runner, "w", encoding="utf-8") as f:
        f.write(f"""
import fs from 'fs';
import {{ chromium }} from '../tests/node_modules/playwright-core/index.mjs';
const CHROME = ['C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe','C:\\\\Program Files (x86)\\\\Microsoft\\\\Edge\\\\Application\\\\msedge.exe'].find(p => fs.existsSync(p));
const browser = await chromium.launch({{ executablePath: CHROME, args: ['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'] }});
const page = await browser.newPage();
await page.goto({html_url!r}, {{ waitUntil: 'load', timeout: 120000 }});
await page.waitForTimeout(400);
await page.pdf({{ path: {OUT_PDF!r}, preferCSSPageSize: true, printBackground: true }});
await browser.close();
console.log('PDF_OK');
""")
    subprocess.run(["node", js_runner], check=True)
    os.remove(js_runner)
    print(f"SUCCESS: Generated {OUT_PDF} ({os.path.getsize(OUT_PDF):,} bytes)")


if __name__ == "__main__":
    build_html()

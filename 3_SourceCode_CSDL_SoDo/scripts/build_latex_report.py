# -*- coding: utf-8 -*-
"""
Sinh báo cáo tiểu luận PTTKHDT chuẩn hóa theo mẫu ĐH Sư phạm TP.HCM (v5).
Đáp ứng toàn bộ 28 hạng mục phản biện + sử dụng Hình 2.1 mới + đủ 15/15 cặp UC ở Mục 3.5.
Output:
  report_latex/BaoCao_PTTKHDT_QuanLyPhongTroX.tex
  BaoCao_PTTKHDT_QuanLyPhongTroX.pdf
"""
import os
import re
import shutil
import subprocess

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.abspath(os.path.join(BASE, "..", "1_BaoCao"))
TEX_DIR = os.path.join(BASE, "report_latex")
TEX_PATH = os.path.join(TEX_DIR, "BaoCao_PTTKHDT_QuanLyPhongTroX.tex")
DIAG_DIR = os.path.join(BASE, "SoDo_PhanMem/diagrams")
SHOT_DIR = os.path.join(BASE, "report_assets/screenshots")
LOGO_PATH = os.path.join(BASE, "report_assets/hcmue_logo.png")
os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)


def tex_esc(s: str) -> str:
    s = str(s)
    repl = [
        ("\\", r"\textbackslash{}"),
        ("&", r"\&"),
        ("%", r"\%"),
        ("$", r"\$"),
        ("#", r"\#"),
        ("_", r"\_"),
        ("{", r"\{"),
        ("}", r"\}"),
        ("~", r"\textasciitilde{}"),
        ("^", r"\textasciicircum{}"),
        ("→", r"$\rightarrow$"),
        ("←", r"$\leftarrow$"),
        ("↔", r"$\leftrightarrow$"),
        ("≥", r"$\ge$"),
        ("≤", r"$\le$"),
        ("≠", r"$\neq$"),
        ("−", r"$-$"),
        ("×", r"$\times$"),
        ("◆", r"$\blacklozenge$"),
        ("◇", r"$\lozenge$"),
        ("<<", r"$\langle\!\langle$"),
        (">>", r"$\rangle\!\rangle$"),
    ]
    for a, b in repl:
        s = s.replace(a, b)
    return s


# Regex matching technical identifiers (Service.method(...), SNAKE_CASE, snake_case, CamelCase+DB/Service/MH)
_IDENT_RE = re.compile(
    r"(?<!\w)("
    r"[A-Za-z][A-Za-z0-9_]*\.[A-Za-z_][A-Za-z0-9_]*\([^)]*\)"
    r"|[A-Za-z][A-Za-z0-9_]*\([^)]*\)"
    r"|[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+"
    r"|[a-z][a-z0-9]*(?:_[a-z0-9]+)+"
    r"|(?:MH|UC)[A-Za-z0-9]+"
    r"|[A-Za-z]+(?:Service|DB|Storage|MongoDB)"
    r")(?!\w)"
)


def _format_ident_tex(token: str) -> str:
    """Wrap technical token in small monospace with safe break points so lines never overflow."""
    # Escape special LaTeX chars AND insert \allowbreak{} after ., _, (, , /
    out = []
    for ch in token:
        if ch == "_":
            out.append(r"\_\allowbreak{}")
        elif ch == ".":
            out.append(r".\allowbreak{}")
        elif ch == "(":
            out.append(r"(\allowbreak{}")
        elif ch == ",":
            out.append(r",\allowbreak{}")
        elif ch == "/":
            out.append(r"/\allowbreak{}")
        elif ch == "&":
            out.append(r"\&")
        elif ch == "%":
            out.append(r"\%")
        elif ch == "$":
            out.append(r"\$")
        elif ch == "#":
            out.append(r"\#")
        elif ch == "{":
            out.append(r"\{")
        elif ch == "}":
            out.append(r"\}")
        else:
            out.append(ch)
    return r"{\small\texttt{" + "".join(out) + r"}}"


def fmt_prose(s: str) -> str:
    """Escape prose and format technical identifiers with safe line breaks."""
    parts = []
    pos = 0
    for m in _IDENT_RE.finditer(s):
        tok = m.group(0)
        # Skip short plain UC codes like UC01..UC15 to keep Vietnamese prose readable
        if re.fullmatch(r"UC\d{2}", tok):
            continue
        if m.start() > pos:
            parts.append(tex_esc(s[pos:m.start()]))
        parts.append(_format_ident_tex(tok))
        pos = m.end()
    if pos < len(s):
        parts.append(tex_esc(s[pos:]))
    return "".join(parts)


def nl_to_tex(s: str, use_fmt: bool = False) -> str:
    fn = fmt_prose if use_fmt else tex_esc
    return r" \newline ".join(fn(line) for line in s.split("\n"))


def rel_path(abs_p: str) -> str:
    return os.path.relpath(abs_p, TEX_DIR).replace("\\", "/")


def fig_portrait(img_abs: str, caption: str, label: str = "", width="0.96\\textwidth", max_h="0.66\\textheight", float_spec="H", source="Nguồn: Nhóm thực hiện xây dựng.") -> str:
    rp = rel_path(img_abs)
    lbl = f"\n  \\label{{{label}}}" if label else ""
    src = f"\n  \\vspace{{2pt}}{{\\footnotesize\\textit{{{tex_esc(source)}}}}}" if source else ""
    return (
        f"\\begin{{figure}}[{float_spec}]\n"
        "  \\centering\n"
        f"  \\includegraphics[width={width},height={max_h},keepaspectratio]{{{rp}}}\n"
        f"  \\caption{{{tex_esc(caption)}}}{lbl}{src}\n"
        "\\end{figure}\n"
    )


def fig_landscape(img_abs: str, caption: str, label: str = "", width="26.2cm", max_h="16.2cm", source="Nguồn: Nhóm thực hiện xây dựng.") -> str:
    """Trang A4 nằm ngang thực thụ: số trang thẳng đứng chính giữa trên cùng, hình phóng tối đa."""
    rp = rel_path(img_abs)
    lbl = f"\n  \\label{{{label}}}" if label else ""
    src = f"\n  \\vspace{{2pt}}{{\\footnotesize\\textit{{{tex_esc(source)}}}}}" if source else ""
    return (
        "\\clearpage\n"
        "\\begingroup\n"
        "\\pdfpagewidth=297mm\\pdfpageheight=210mm\n"
        "\\paperwidth=297mm\\paperheight=210mm\n"
        "\\newgeometry{top=1.0cm,bottom=1.2cm,left=1.5cm,right=1.5cm,nohead,nofoot}\n"
        "\\thispagestyle{empty}\n"
        "\\noindent\\makebox[26.7cm][c]{\\fontsize{12}{14}\\selectfont\\thepage}\\par\n"
        "\\vspace{0.25cm}\n"
        "\\noindent\\begin{minipage}[c][17.5cm][c]{26.7cm}\n"
        "\\begin{figure}[H]\n"
        "  \\centering\n"
        f"  \\includegraphics[width={width},height={max_h},keepaspectratio]{{{rp}}}\n"
        f"  \\caption{{{tex_esc(caption)}}}{lbl}{src}\n"
        "\\end{figure}\n"
        "\\end{minipage}\n"
        "\\clearpage\n"
        "\\restoregeometry\n"
        "\\pdfpagewidth=210mm\\pdfpageheight=297mm\n"
        "\\paperwidth=210mm\\paperheight=297mm\n"
        "\\endgroup\n"
    )


def make_longtable(caption: str, colspec: str, headers: list, rows: list, font_cmd="\\small", stretch="1.18", label: str = "", use_fmt: bool = False) -> str:
    hdr_line = " & ".join(f"\\textbf{{{tex_esc(h)}}}" for h in headers) + r" \\ \hline"
    lbl = f"\\label{{{label}}}" if label else ""
    body_lines = []
    for row in rows:
        cells = [nl_to_tex(c, use_fmt=use_fmt) for c in row]
        body_lines.append(" & ".join(cells) + r" \\ \hline")
    body = "\n".join(body_lines)
    return (
        "{\n"
        f"{font_cmd}\n"
        f"\\renewcommand{{\\arraystretch}}{{{stretch}}}\n"
        "\\setlength{\\LTpre}{5pt}\\setlength{\\LTpost}{7pt}\n"
        f"\\begin{{longtable}}{{{colspec}}}\n"
        f"  \\caption{{{tex_esc(caption)}}}{lbl} \\\\\n"
        "  \\hline\n"
        f"  \\rowcolor{{tblhdr}} {hdr_line}\n"
        "  \\endfirsthead\n"
        f"  \\multicolumn{{{len(headers)}}}{{l}}{{\\textit{{(Tiếp theo) {tex_esc(caption)}}}}} \\\\\n"
        "  \\hline\n"
        f"  \\rowcolor{{tblhdr}} {hdr_line}\n"
        "  \\endhead\n"
        "  \\hline\n"
        "  \\endfoot\n"
        "  \\hline\n"
        "  \\endlastfoot\n"
        f"{body}\n"
        "\\end{longtable}\n"
        "}\n"
    )


def make_spec_table(caption: str, pairs: list, col1_cm=3.3, font_cmd="\\small", label: str = "") -> str:
    # Safe total width inside 15.5cm: 14.3cm + padding
    col2_cm = round(14.3 - col1_cm, 2)
    lbl = f"\\label{{{label}}}" if label else ""
    rows_tex = []
    for k, v in pairs:
        rows_tex.append(
            f"\\cellcolor{{specbg}}\\textbf{{{tex_esc(k)}}} & {nl_to_tex(v, use_fmt=False)} \\\\ \\hline"
        )
    first_val = tex_esc(pairs[0][1])
    return (
        "{\n"
        f"{font_cmd}\n"
        "\\renewcommand{\\arraystretch}{1.18}\n"
        "\\setlength{\\LTpre}{5pt}\\setlength{\\LTpost}{5pt}\n"
        f"\\begin{{longtable}}{{|p{{{col1_cm}cm}}|p{{{col2_cm}cm}}|}}\n"
        f"  \\caption{{{tex_esc(caption)}}}{lbl} \\\\\n"
        "  \\hline\n"
        f"  \\rowcolor{{tblhdr}} \\textbf{{{tex_esc(pairs[0][0])}}} & \\textbf{{{first_val}}} \\\\ \\hline\n"
        "  \\endfirsthead\n"
        f"  \\rowcolor{{tblhdr}} \\textbf{{{tex_esc(pairs[0][0])}}} & \\textbf{{{first_val} (tiếp theo)}} \\\\ \\hline\n"
        "  \\endhead\n"
        "  \\hline\n"
        "  \\endfoot\n"
        "  \\hline\n"
        "  \\endlastfoot\n"
        + "\n".join(rows_tex[1:])
        + "\n\\end{longtable}\n"
        "}\n"
    )


def make_rbtv_table(caption: str, title_bar: str, statement: str, context: str, math_lines: list, impact_rows: list, label: str = "") -> str:
    # Safe 4-col widths: 3.2 + 1.5 + 1.5 + 7.2 = 13.4cm (well inside 15.5cm)
    lbl = f"\\label{{{label}}}" if label else ""
    math_block = " \\newline ".join(math_lines)
    imp_tex = []
    for rel, ins, dele, upd in impact_rows:
        imp_tex.append(
            f"{fmt_prose(rel)} & \\centering {tex_esc(ins)} & \\centering {tex_esc(dele)} & \\raggedright\\arraybackslash {fmt_prose(upd)} \\\\ \\hline"
        )
    imp_body = "\n".join(imp_tex)
    return (
        "{\\small\n"
        "\\renewcommand{\\arraystretch}{1.24}\n"
        "\\setlength{\\LTpre}{6pt}\\setlength{\\LTpost}{8pt}\n"
        "\\begin{longtable}{|p{3.2cm}|p{1.5cm}|p{1.5cm}|>{\\raggedright\\arraybackslash}p{7.2cm}|}\n"
        f"  \\caption{{{tex_esc(caption)}}}{lbl} \\\\\n"
        "  \\hline\n"
        f"  \\rowcolor{{tblhdr}} \\multicolumn{{4}}{{|p{{\\dimexpr13.4cm+6\\tabcolsep+3\\arrayrulewidth\\relax}}|}}{{\\textbf{{{tex_esc(title_bar)}}}}} \\\\ \\hline\n"
        "  \\endfirsthead\n"
        f"  \\multicolumn{{4}}{{l}}{{\\textit{{(Tiếp theo) {tex_esc(caption)}}}}} \\\\\n"
        "  \\hline\n"
        f"  \\rowcolor{{tblhdr}} \\multicolumn{{4}}{{|p{{\\dimexpr13.4cm+6\\tabcolsep+3\\arrayrulewidth\\relax}}|}}{{\\textbf{{{tex_esc(title_bar)}}}}} \\\\ \\hline\n"
        "  \\endhead\n"
        "  \\hline\n"
        "  \\endfoot\n"
        "  \\hline\n"
        "  \\endlastfoot\n"
        f"  \\cellcolor{{specbg}}\\textbf{{Phát biểu}} & \\multicolumn{{3}}{{p{{\\dimexpr10.2cm+4\\tabcolsep+2\\arrayrulewidth\\relax}}|}}{{\\raggedright\\arraybackslash {fmt_prose(statement)}}} \\\\ \\hline\n"
        f"  \\cellcolor{{specbg}}\\textbf{{Bối cảnh}} & \\multicolumn{{3}}{{p{{\\dimexpr10.2cm+4\\tabcolsep+2\\arrayrulewidth\\relax}}|}}{{\\raggedright\\arraybackslash {fmt_prose(context)}}} \\\\ \\hline\n"
        f"  \\cellcolor{{specbg}}\\textbf{{Nội dung (Biểu thức tân từ)}} & \\multicolumn{{3}}{{p{{\\dimexpr10.2cm+4\\tabcolsep+2\\arrayrulewidth\\relax}}|}}{{\\raggedright\\arraybackslash {math_block}}} \\\\ \\hline\n"
        "  \\rowcolor{tblhdr} \\textbf{Quan hệ} & \\centering \\textbf{Thêm} & \\centering \\textbf{Xóa} & \\raggedright\\arraybackslash \\textbf{Sửa (Thuộc tính bị tác động)} \\\\ \\hline\n"
        f"{imp_body}\n"
        "\\end{longtable}\n"
        "}\n"
    )


def schema_line(table_name: str, cols: list) -> str:
    parts = []
    for cname, tag in cols:
        ec = tex_esc(cname)
        if tag == "PK":
            parts.append(f"\\underline{{\\textbf{{{ec}}}}}")
        elif tag == "FK":
            parts.append(f"\\textit{{\\#{ec}}}")
        else:
            parts.append(ec)
    return f"\\noindent\\hangindent=0.8cm\\hangafter=1\\textbf{{{tex_esc(table_name)}}} ({', '.join(parts)})\\par\\vspace{{2.5pt}}\n"


def build_tex() -> str:
    out = []
    out.append(r"""\documentclass[a4paper,12pt]{report}
\usepackage{fontspec}
\setmainfont{Times New Roman}
\setmonofont[Scale=0.84,HyphenChar=None]{Courier New}

\usepackage[a4paper,top=3cm,bottom=3cm,left=3.5cm,right=2cm]{geometry}
\usepackage{setspace}
\setstretch{1.3}

\makeatletter
\renewcommand\normalsize{\@setfontsize\normalsize{13pt}{16.9pt}}
\makeatother
\normalsize

\usepackage{amsmath,amssymb}
\usepackage{graphicx}
\usepackage{float}
\usepackage{array}
\usepackage{tabularx}
\usepackage{longtable}
\usepackage{colortbl}
\usepackage[table]{xcolor}
\usepackage{booktabs}
\usepackage{caption}
\usepackage{listings}
\usepackage{fancyhdr}
\usepackage{titlesec}
\usepackage{tocloft}
\usepackage{enumitem}
\usepackage{tikz}
\usepackage{needspace}
\usepackage{xurl}
\usepackage[hidelinks,unicode]{hyperref}

% ===== MÀU SẮC CHUẨN BẢN MẪU ĐHSP TP.HCM =====
\definecolor{tblhdr}{HTML}{E9EEF3}
\definecolor{specbg}{HTML}{F5F7FA}
\definecolor{codebg}{HTML}{F8FAFC}
\definecolor{codeborder}{HTML}{94A3B8}
\definecolor{kwblue}{HTML}{1D4ED8}
\definecolor{strgreen}{HTML}{0F766E}
\definecolor{cmtgray}{HTML}{64748B}
\definecolor{hcmueframe}{HTML}{1F4E79}

% ===== CẤP ĐỘ ĐÁNH SỐ & MỤC LỤC =====
\setcounter{secnumdepth}{3}
\setcounter{tocdepth}{3}
\renewcommand{\contentsname}{MỤC LỤC}
\renewcommand{\listtablename}{DANH MỤC CÁC BẢNG BIỂU}
\renewcommand{\listfigurename}{DANH MỤC CÁC HÌNH VẼ VÀ SƠ ĐỒ}
\renewcommand{\tablename}{Bảng}
\renewcommand{\figurename}{Hình}
\renewcommand{\chaptername}{CHƯƠNG}

\captionsetup{labelfont=bf,font=small,labelsep=colon,justification=centering,skip=4pt}
\captionsetup[table]{position=top,justification=raggedright,singlelinecheck=false}
\captionsetup[figure]{position=bottom,justification=centering}

% ===== ĐỊNH DẠNG TIÊU ĐỀ CHƯƠNG CANH GIỮA, 2 DÒNG (CỠ 16/18PT) =====
\titleformat{\chapter}[display]
  {\centering\normalfont\bfseries\color{black}}
  {\fontsize{16}{20}\selectfont CHƯƠNG \thechapter.}
  {4pt}
  {\fontsize{18}{22}\selectfont\MakeUppercase}
\titlespacing*{\chapter}{0pt}{-8pt}{12pt}

\titleformat{name=\chapter,numberless}[block]
  {\centering\normalfont\fontsize{16}{20}\selectfont\bfseries\color{black}}
  {}
  {0pt}
  {\MakeUppercase}
\titlespacing*{name=\chapter,numberless}{0pt}{-8pt}{12pt}

\titleformat{\section}
  {\normalfont\fontsize{13.5}{17}\selectfont\bfseries\color{black}}
  {\thesection.\ }
  {0pt}
  {}
\titlespacing*{\section}{0pt}{10pt}{4pt}

\titleformat{\subsection}
  {\normalfont\fontsize{13}{16.5}\selectfont\bfseries\color{black}}
  {\thesubsection.\ }
  {0pt}
  {}
\titlespacing*{\subsection}{0pt}{8pt}{3pt}

\titleformat{\subsubsection}
  {\normalfont\fontsize{12.5}{16}\selectfont\bfseries\itshape\color{black}}
  {\thesubsubsection.\ }
  {0pt}
  {}
\titlespacing*{\subsubsection}{0pt}{6pt}{2pt}

% ===== MỤC LỤC / DANH MỤC =====
\renewcommand{\cfttoctitlefont}{\hfill\fontsize{16}{20}\selectfont\bfseries\color{black}}
\renewcommand{\cftaftertoctitle}{\hfill}
\renewcommand{\cftlottitlefont}{\hfill\fontsize{16}{20}\selectfont\bfseries\color{black}}
\renewcommand{\cftafterlottitle}{\hfill}
\renewcommand{\cftloftitlefont}{\hfill\fontsize{16}{20}\selectfont\bfseries\color{black}}
\renewcommand{\cftafterloftitle}{\hfill}
\setlength{\cftbeforetoctitleskip}{-8pt}
\setlength{\cftaftertoctitleskip}{10pt}
\setlength{\cftbeforelottitleskip}{-8pt}
\setlength{\cftafterlottitleskip}{10pt}
\setlength{\cftbeforeloftitleskip}{-8pt}
\setlength{\cftafterloftitleskip}{10pt}

\renewcommand{\cftchapfont}{\bfseries}
\renewcommand{\cftchappagefont}{\bfseries}
\renewcommand{\cftchappresnum}{CHƯƠNG }
\renewcommand{\cftchapaftersnum}{.\ }
\setlength{\cftchapnumwidth}{2.75cm}
\renewcommand{\cftchapleader}{\cftdotfill{\cftdotsep}}
\renewcommand{\cftdotsep}{1.2}
\setlength{\cftbeforechapskip}{4pt}
\setlength{\cftbeforesecskip}{1.5pt}
\setlength{\cftbeforesubsecskip}{0.5pt}
\setlength{\cfttabnumwidth}{2.2cm}
\setlength{\cftfignumwidth}{2.2cm}
\renewcommand{\cfttabpresnum}{Bảng }
\renewcommand{\cfttabaftersnum}{:}
\renewcommand{\cftfigpresnum}{Hình }
\renewcommand{\cftfigaftersnum}{:}

% ===== HEADER SỐ TRANG PHÍA TRÊN CANH GIỮA =====
\pagestyle{fancy}
\fancyhf{}
\fancyhead[C]{\thepage}
\renewcommand{\headrulewidth}{0pt}
\renewcommand{\footrulewidth}{0pt}
\setlength{\headheight}{15pt}
\setlength{\headsep}{12pt}
\fancypagestyle{plain}{
  \fancyhf{}
  \fancyhead[C]{\thepage}
  \renewcommand{\headrulewidth}{0pt}
  \renewcommand{\footrulewidth}{0pt}
}

% ===== CẤU HÌNH LISTINGS CHO MÃ NGUỒN CHƯƠNG 4 =====
\lstdefinelanguage{JavaScript}{
  keywords={const,let,var,await,async,try,catch,throw,return,new,function,if,else,true,false,null},
  sensitive=true,
  comment=[l]{//},
  morecomment=[s]{/*}{*/},
  morestring=[b]',
  morestring=[b]"
}
\lstset{
  backgroundcolor=\color{codebg},
  frame=single,
  rulecolor=\color{codeborder},
  basicstyle=\ttfamily\fontsize{8.8}{12.2}\selectfont,
  keywordstyle=\bfseries\color{kwblue},
  stringstyle=\color{strgreen},
  commentstyle=\itshape\color{cmtgray},
  numbers=left,
  numberstyle=\tiny\color{cmtgray},
  numbersep=8pt,
  breaklines=true,
  breakatwhitespace=true,
  showstringspaces=false,
  tabsize=2,
  xleftmargin=12pt,
  xrightmargin=6pt,
  aboveskip=6pt,
  belowskip=8pt
}

\setlist{nosep,leftmargin=0.8cm,itemsep=3pt,topsep=3pt}
\setlength{\parindent}{0.8cm}
\setlength{\parskip}{3.5pt}
\emergencystretch=3em
\sloppy

\begin{document}
""")

    # ================= TRANG BÌA =================
    logo_rel = rel_path(LOGO_PATH)
    out.append(f"""
\\begin{{titlepage}}
  \\thispagestyle{{empty}}
  \\begin{{tikzpicture}}[remember picture,overlay]
    \\draw[hcmueframe,line width=2.0pt]
      ([xshift=1.8cm,yshift=-1.6cm]current page.north west)
      rectangle
      ([xshift=-1.6cm,yshift=1.6cm]current page.south east);
    \\draw[hcmueframe,line width=0.8pt]
      ([xshift=2.0cm,yshift=-1.8cm]current page.north west)
      rectangle
      ([xshift=-1.8cm,yshift=1.8cm]current page.south east);
  \\end{{tikzpicture}}

  \\begin{{center}}
    \\vspace*{{0.4cm}}
    {{\\fontsize{{13.5}}{{17}}\\selectfont\\textbf{{BỘ GIÁO DỤC VÀ ĐÀO TẠO}}\\\\[2pt]}}
    {{\\fontsize{{14.5}}{{18}}\\selectfont\\textbf{{TRƯỜNG ĐẠI HỌC SƯ PHẠM TP.HCM}}\\\\[2pt]}}
    {{\\fontsize{{13.5}}{{17}}\\selectfont\\textbf{{KHOA CÔNG NGHỆ THÔNG TIN}}\\\\[4pt]}}
    {{\\fontsize{{12}}{{15}}\\selectfont $\\diamondsuit\\ \\ \\diamondsuit\\ \\ \\diamondsuit$}}

    \\vspace{{0.9cm}}
    \\includegraphics[width=5.4cm]{{{logo_rel}}}

    \\vspace{{1.6cm}}
    {{\\fontsize{{17}}{{22}}\\selectfont\\textbf{{TIỂU LUẬN HỌC PHẦN}}\\\\[4pt]}}
    {{\\fontsize{{17}}{{22}}\\selectfont\\textbf{{PHÂN TÍCH THIẾT KẾ HƯỚNG ĐỐI TƯỢNG}}}}

    \\vspace{{1.4cm}}
    {{\\fontsize{{14}}{{18}}\\selectfont\\textbf{{ĐỀ TÀI:}}\\\\[6pt]}}
    {{\\fontsize{{16.5}}{{21}}\\selectfont\\textbf{{PHÂN TÍCH, THIẾT KẾ VÀ XÂY DỰNG}}\\\\[4pt]}}
    {{\\fontsize{{18}}{{23}}\\selectfont\\textbf{{HỆ THỐNG QUẢN LÝ PHÒNG TRỌ X}}}}

    \\vspace{{2.4cm}}
    \\begin{{tabular}}{{@{{}}ll@{{}}}}
      \\textbf{{Giảng viên hướng dẫn :}} & ThS. Nguyễn Văn Thịnh \\\\[6pt]
      \\textbf{{Sinh viên thực hiện :}} & \\textbf{{1. 50.01.104.175 -- Nguyễn Văn Tuấn}} \\\\[4pt]
                                         & \\textbf{{2. 50.01.104.153 -- Võ Tấn Thiện}} \\\\
    \\end{{tabular}}

    \\vfill
    {{\\fontsize{{13.5}}{{17}}\\selectfont\\textbf{{TP. HỒ CHÍ MINH -- 2026}}}}
    \\vspace*{{0.5cm}}
  \\end{{center}}
\\end{{titlepage}}
""")

    # ================= PHẦN ĐẦU (THỨ TỰ CHUẨN MẪU: LỜI CẢM ƠN → MỤC LỤC → KÝ HIỆU → HÌNH → BẢNG) =================
    out.append(r"""
\pagenumbering{roman}
\setcounter{page}{1}
\chapter*{LỜI CẢM ƠN}
\phantomsection
\addcontentsline{toc}{chapter}{LỜI CẢM ƠN}
Nhóm thực hiện đề tài xin chân thành cảm ơn ThS. Nguyễn Văn Thịnh đã tận tình hướng dẫn trong học phần Phân tích Thiết kế Hướng đối tượng tại Khoa Công nghệ Thông tin -- Trường Đại học Sư phạm TP.HCM, giúp nhóm hoàn thiện tiểu luận “Hệ thống Quản lý Phòng trọ X”.

Quá trình thực hiện đề tài là cơ hội quý báu để nhóm vận dụng quy trình mô hình hóa hướng đối tượng từ khảo sát nghiệp vụ thực tế tại Nhà trọ X đến thiết kế cơ sở dữ liệu, xây dựng giao diện và cài đặt ứng dụng Web hoạt động hoàn chỉnh.

Do thời gian và kinh nghiệm thực tiễn còn hạn chế, báo cáo khó tránh khỏi thiếu sót; nhóm rất mong nhận được ý kiến đóng góp quý báu từ Thầy để hoàn thiện hơn trong các học phần tiếp theo.

\vspace{1.2cm}
\begin{flushright}
  \textit{\textbf{TP. Hồ Chí Minh, năm 2026}}\\
  \textit{\textbf{Nhóm sinh viên thực hiện}}\\
  Nguyễn Văn Tuấn\\
  Võ Tấn Thiện
\end{flushright}

\clearpage
\tableofcontents

\clearpage
\chapter*{DANH MỤC CÁC KÝ HIỆU VÀ CHỮ VIẾT TẮT}
\phantomsection
\addcontentsline{toc}{chapter}{DANH MỤC CÁC KÝ HIỆU VÀ CHỮ VIẾT TẮT}
\renewcommand{\thetable}{0.\arabic{table}}
\setcounter{table}{0}
Các ký hiệu và chữ viết tắt sử dụng trong báo cáo được giải nghĩa tại Bảng~\ref{tab:abbr}.
""")
    abbr_rows = [
        ("ACID", "Atomicity, Consistency, Isolation, Durability", "Tính nguyên tử, nhất quán, cô lập và bền vững"),
        ("API", "Application Programming Interface", "Giao diện lập trình ứng dụng"),
        ("BUC", "Business Use Case", "Ca sử dụng nghiệp vụ"),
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
        ("OOAD", "Object-Oriented Analysis and Design", "Phân tích và thiết kế hướng đối tượng"),
        ("PK", "Primary Key", "Khóa chính"),
        ("RBAC", "Role-Based Access Control", "Kiểm soát truy cập dựa trên vai trò"),
        ("RBTV", "Integrity Constraint", "Ràng buộc toàn vẹn dữ liệu"),
        ("SQL", "Structured Query Language", "Ngôn ngữ truy vấn có cấu trúc"),
        ("UC", "Use Case", "Ca sử dụng"),
        ("UML", "Unified Modeling Language", "Ngôn ngữ mô hình hóa thống nhất"),
    ]
    out.append(make_longtable(
        "Danh mục các ký hiệu và chữ viết tắt",
        "|p{2.2cm}|p{6.0cm}|p{5.8cm}|",
        ["Viết tắt", "Tiếng Anh / Nguyên gốc", "Giải nghĩa Tiếng Việt"],
        abbr_rows, font_cmd="\\footnotesize", stretch="1.08", label="tab:abbr"
    ))

    out.append(r"""
\clearpage
\phantomsection
\addcontentsline{toc}{chapter}{DANH MỤC CÁC HÌNH VẼ VÀ SƠ ĐỒ}
\listoffigures

\clearpage
\phantomsection
\addcontentsline{toc}{chapter}{DANH MỤC CÁC BẢNG BIỂU}
\listoftables
\clearpage
""")

    # ================= MỞ ĐẦU =================
    out.append(r"""\pagenumbering{arabic}
\setcounter{page}{1}
\renewcommand{\thetable}{\thechapter.\arabic{table}}
\chapter*{MỞ ĐẦU}
\phantomsection
\addcontentsline{toc}{chapter}{MỞ ĐẦU}
Hiện nay, mô hình nhà trọ và căn hộ dịch vụ mini phát triển mạnh tại TP.HCM, kéo theo nhu cầu quản lý chặt chẽ về lưu trú, chi phí sinh hoạt định kỳ và chất lượng dịch vụ. Tuy nhiên, nhiều cơ sở vẫn phụ thuộc vào sổ tay ghi chép, bảng tính rời rạc và tin nhắn trao đổi trực tiếp. Cách làm thủ công này dễ phát sinh nhầm lẫn chỉ số điện nước, thất lạc chứng từ thanh toán, khó truy xuất lịch sử sửa chữa và thiếu cơ sở minh bạch khi đối chiếu tiền cọc.

Tiểu luận áp dụng phương pháp Phân tích Thiết kế Hướng đối tượng (OOAD) với ngôn ngữ mô hình hóa thống nhất UML [1], [2], [6], [7] để phân tích, thiết kế và xây dựng \textbf{Hệ thống Quản lý Phòng trọ X}, phục vụ hoạt động quản lý của tổ chức khảo sát là \textbf{Nhà trọ X}. Trong toàn bộ báo cáo, tên gọi “Nhà trọ X” dùng để chỉ đơn vị vận hành thực tế, còn “Hệ thống Quản lý Phòng trọ X” dùng để chỉ phần mềm được xây dựng.

Nội dung báo cáo gồm bốn chương: Chương 1 trình bày tổng quan, khảo sát hiện trạng, quy trình nghiệp vụ chi tiết, cơ cấu tổ chức, các biểu mẫu khảo sát và \textbf{đặc tả yêu cầu chức năng (FR-01--FR-15) cùng yêu cầu phi chức năng (NFR-01--NFR-08)} của Hệ thống Quản lý Phòng trọ X; Chương 2 phân tích hệ thống qua mô hình hóa nghiệp vụ, mô hình hóa chức năng và sơ đồ lớp mức phân tích; Chương 3 thiết kế cơ sở dữ liệu quan hệ, ràng buộc toàn vẹn, giao diện Web, sơ đồ lớp mức thiết kế và thiết kế chi tiết 3 tầng cho toàn bộ 15 ca sử dụng hệ thống; Chương 4 trình bày kiến trúc triển khai, cấu trúc mã nguồn, dữ liệu thực nghiệm và kết quả kiểm thử.
""")

    # ================= CHƯƠNG 1 =================
    out.append(r"""\chapter{TỔNG QUAN}

\section{GIỚI THIỆU}
Trong hoạt động vận hành nhà trọ cho thuê theo tháng tại Nhà trọ X, công tác quản lý gắn liền với bốn bên liên quan gồm \textbf{Người thuê trọ}, \textbf{Nhân viên vận hành}, \textbf{Kỹ thuật viên} và \textbf{Chủ trọ}. Khi thiếu quy trình thống nhất và chứng từ lưu trữ tập trung, chi phí quản lý tăng cao và dễ xảy ra sai sót trong đối soát thu chi cũng như quyết toán tiền cọc.

Đề tài hướng tới số hóa khép kín các nhóm nghiệp vụ cốt lõi tại Nhà trọ X: vòng đời lưu trú (giữ chỗ, hợp đồng, gia hạn, trả phòng), chốt chỉ số điện nước và thu chi định kỳ, bảo trì -- quyết toán vật tư, cùng công tác quản trị và giám sát công việc nội bộ.

\section{MỤC TIÊU VÀ PHẠM VI ĐỀ TÀI}
\subsection{Mục tiêu đề tài}
\begin{itemize}
  \item Xây dựng bộ tài liệu phân tích và thiết kế hướng đối tượng theo chuẩn UML [6], [7], bảo đảm tính nhất quán từ khảo sát nghiệp vụ đến mô hình thiết kế và mã nguồn cài đặt.
  \item Phát triển ứng dụng Web hỗ trợ nghiệp vụ của bốn nhóm người dùng thông qua các chức năng trọng tâm và giao diện tương ứng.
  \item Kiểm soát quyền sử dụng chức năng theo vai trò và phạm vi dữ liệu sở hữu của từng người dùng, lưu giữ lịch sử thay đổi và bảo vệ các chứng từ riêng tư.
\end{itemize}

\subsection{Phạm vi giới hạn đề tài}
\begin{itemize}
  \item Quản lý một cơ sở nhà trọ đơn lẻ gồm \textbf{4 tầng $\times$ 4 phòng (16 phòng)} với hình thức thuê theo tháng; bố trí 4 nhân viên vận hành (mỗi nhân viên phụ trách cố định 1 tầng riêng biệt), 2 kỹ thuật viên bảo trì và 1 Chủ trọ; dữ liệu thực nghiệm bảo vệ chừa sẵn 1 phòng trống mỗi tầng ({\small\texttt{P104}}, {\small\texttt{P204}}, {\small\texttt{P304}}, {\small\texttt{P404}}).
  \item Thanh toán hỗ trợ hai phương thức: chuyển khoản \textbf{Online (VietQR)} kèm ảnh biên lai và thanh toán \textbf{Tiền mặt} do nhân viên phụ trách tầng xác nhận đã thu đủ; chưa kết nối webhook cổng thanh toán ngân hàng tự động.
  \item Không bao gồm quản lý chuỗi đa chi nhánh, hóa đơn điện tử thuế hay nhận dạng OCR tự động chỉ số đồng hồ.
\end{itemize}

\section{KHẢO SÁT HỆ THỐNG}
\subsection{Phương pháp khảo sát và cơ cấu tổ chức Nhà trọ X}
Nhóm thực hiện khảo sát theo quy trình thu thập yêu cầu thực tế [1], [8], bao gồm: quan sát trực tiếp hoạt động tiếp nhận người thuê trọ và chốt chỉ số định kỳ, phỏng vấn Chủ trọ cùng Nhân viên vận hành về các vướng mắc thường gặp, và thu thập các mẫu biểu giấy đang sử dụng. Nhằm bảo đảm quyền riêng tư, thông tin cá nhân và mã chứng từ trong các biểu mẫu minh họa dưới đây đã được ẩn danh và chuẩn hóa theo dạng biểu mẫu giấy.

Cơ cấu tổ chức vận hành tại Nhà trọ X gồm ba vị trí nội bộ (Hình~\ref{fig:hinh11}): \textbf{Chủ trọ} điều hành chung và phê duyệt các quyết định tài chính, \textbf{Nhân viên vận hành} phụ trách lưu trú và thu chi hằng ngày, và \textbf{Kỹ thuật viên} xử lý sự cố thiết bị.
""")
    out.append(fig_portrait(
        os.path.join(DIAG_DIR, "Hinh_1_1_CoCauToChuc.png"),
        "Sơ đồ cơ cấu tổ chức vận hành tại Nhà trọ X",
        label="fig:hinh11", width="0.92\\textwidth", max_h="0.38\\textheight"
    ))

    out.append(r"""\subsection{Quy trình nghiệp vụ chi tiết tại Nhà trọ X}
Qua khảo sát thực tế, hoạt động quản lý thủ công tại Nhà trọ X vận hành theo sáu quy trình chính:
\begin{enumerate}
  \item \textbf{Đăng ký xem và thuê phòng:} Khi có người muốn thuê phòng, khách tự đăng ký tài khoản (ràng buộc mỗi số điện thoại chỉ dùng cho 1 tài khoản duy nhất) và đặt lịch hẹn xem phòng trống. Nhân viên phụ trách tầng dẫn khách đi xem rồi cập nhật trạng thái khách đồng ý chốt phòng; tiếp đó khách điền đầy đủ thông tin cá nhân (CCCD, địa chỉ thường trú, thời hạn thuê) để trình Chủ trọ đóng dấu xác nhận hợp đồng và bàn giao phòng.
  \item \textbf{Chốt điện nước và lập hóa đơn:} Cuối mỗi tháng, Nhân viên vận hành đến từng phòng ghi chỉ số điện nước vào sổ tay, tự đối chiếu với số cũ của tháng trước, nhân đơn giá để tính tổng tiền phải thu rồi gửi thông báo tiền phòng cho từng người thuê trọ.
  \item \textbf{Thanh toán và đối soát công nợ:} Người thuê trọ chọn thanh toán chuyển khoản ngân hàng (kèm ảnh biên lai) hoặc tiền mặt. Nhân viên phụ trách tầng kiểm tra thực tế và xác nhận đã thu đủ (hoặc chưa nhận được) ngay trên hệ thống, đồng thời có thể gửi nhắc đóng tiền trực tiếp cho từng hóa đơn chờ đóng hoặc quá hạn.
  \item \textbf{Yêu cầu bảo trì, báo giá và nghiệm thu:} Khi thiết bị hư hỏng, người thuê trọ gửi báo cáo kèm ảnh hiện trường. Nhân viên phụ trách tầng tiếp nhận và phân công Kỹ thuật viên tới khảo sát (Chủ trọ không cần trực tiếp điều phối). Nếu cần thay vật tư, Kỹ thuật viên lập báo giá trình Chủ trọ phê duyệt chi phí và chốt bên chịu phí. Sau khi Kỹ thuật viên sửa xong và tải ảnh hoàn thành, Nhân viên phụ trách tầng kiểm tra duyệt kết quả trước khi hoàn tất.
  \item \textbf{Trả phòng, gia hạn và thanh lý hợp đồng:} Trước khi hết hạn hợp đồng, người thuê trọ gửi yêu cầu gia hạn hoặc trả phòng. Chủ trọ là người duy nhất (ngoài khách thuê) quản lý và quyết định hợp đồng: duyệt gia hạn, kiểm kê tài sản, khấu trừ công nợ hóa đơn còn tồn đọng và phí hư hại để hoàn cọc (hoặc thu thêm phần thiếu). Sau thanh lý, Nhân viên phụ trách tầng dọn vệ sinh và cập nhật trạng thái phòng sẵn sàng mở lại trống.
  \item \textbf{Quản trị vận hành, nhân sự và trả lương:} Chủ trọ cập nhật bảng giá dịch vụ, sắp xếp nhân viên quản lý từng tầng, thanh toán lương hàng tháng cho từng nhân viên, có quyền xóa tài khoản khách thuê không còn giao dịch, giao công việc định kỳ theo tầng và theo dõi tình hình vận hành qua mục \textit{Hôm nay cần làm}.
\end{enumerate}

\subsection{Hạn chế của quy trình thủ công hiện hành}
Quy trình vận hành thủ công bộc lộ năm hạn chế chính:
\begin{itemize}
  \item \textbf{Đặt xem và giữ chỗ:} Tình trạng phòng trống và lịch hẹn trao đổi rời rạc qua điện thoại, dễ hứa giữ cùng một phòng cho hai người thuê khác nhau.
  \item \textbf{Điện nước và thu chi:} Ghi chỉ số công tơ bằng sổ tay và tính hóa đơn thủ công trên bảng tính, thiếu ảnh chụp đồng hồ đối chứng nên dễ phát sinh thắc mắc khi tiền điện nước tăng cao.
  \item \textbf{Bảo trì và quyết toán:} Báo hỏng, báo giá vật tư và thống nhất bên chịu chi phí trao đổi qua tin nhắn, thiếu ảnh nghiệm thu sau sửa chữa nên khó truy xuất lịch sử chi phí.
  \item \textbf{Gia hạn và trả phòng:} Thông báo gia hạn hoặc trả phòng trước hạn không được lưu vết tập trung, gây khó khăn khi theo dõi thời hạn, kiểm kê tài sản và quyết toán tiền cọc.
  \item \textbf{Quản trị và giám sát nội bộ:} Việc cập nhật bảng giá dịch vụ, giao công việc định kỳ cho Nhân viên vận hành, theo dõi phòng đã trả lâu ngày chưa dọn xong và tổng hợp doanh thu -- công nợ còn rời rạc.
\end{itemize}

\subsection{Các biểu mẫu khảo sát thực tế (dữ liệu minh họa ẩn danh)}
Năm biểu mẫu giấy đang sử dụng tại Nhà trọ X được tổng hợp tại Bảng~\ref{tab:bm01}--\ref{tab:bm05}. Các số phiếu, họ tên và thông tin cá nhân dưới đây là dữ liệu minh họa dạng chứng từ giấy đã được ẩn danh (tách biệt với bộ dữ liệu thử nghiệm phần mềm ở Chương~4).
""")
    out.append(make_longtable("Biểu mẫu BM-01 -- Phiếu đăng ký xem phòng / Giữ chỗ", "|p{4.6cm}|p{9.4cm}|",
        ["Mục thông tin", "Nội dung ghi nhận mẫu"], [
            ("Số phiếu / Phòng quan tâm", "Phiếu hẹn số 08/2026 | Phòng 304 (Giá thuê niêm yết: 4.300.000 đ/tháng)"),
            ("Người thuê trọ / SĐT", "Người thuê trọ A | 091x.xxx.215"),
            ("Ngày hẹn xem phòng", "18/11/2026 (khung giờ 16h30)"),
            ("Ghi chú nhu cầu", "Dự kiến ở lâu dài 12 tháng, có 1 xe máy"),
        ], font_cmd="\\small", label="tab:bm01"))
    out.append(make_longtable("Biểu mẫu BM-02 -- Hợp đồng và Biên bản bàn giao giấy", "|p{4.6cm}|p{9.4cm}|",
        ["Mục thông tin", "Nội dung ghi nhận mẫu"], [
            ("Số hợp đồng / Phòng", "HĐ số 01/2026 | Phòng 101"),
            ("Người thuê trọ / CCCD", "Người thuê trọ B | 0792xxxxxx01"),
            ("Thời hạn / Tiền cọc", "01/03/2026 → 28/02/2027 | Tiền cọc: 4.200.000 đ"),
            ("Danh mục bàn giao", "Máy lạnh 1HP (Tốt), Tủ lạnh 180L (Tốt), 02 thẻ từ cư dân"),
        ], font_cmd="\\small", label="tab:bm02"))
    out.append(make_longtable("Biểu mẫu BM-03 -- Sổ ghi chỉ số điện nước định kỳ", "|p{1.6cm}|p{1.9cm}|p{3.1cm}|p{2.9cm}|p{3.3cm}|",
        ["Phòng", "Kỳ", "Điện cũ → mới (kWh)", "Nước cũ → mới (m³)", "Ghi chú xác nhận"], [
            ("101", "10/2026", "105 → 188 (+83)", "12 → 18 (+6)", "Ghi sổ tay, chưa có ảnh công tơ"),
            ("101", "11/2026", "188 → 274 (+86)", "18 → 25 (+7)", "Ghi sổ tay, chưa có ảnh công tơ"),
            ("102", "11/2026", "340 → 418 (+78)", "28 → 34 (+6)", "Ghi sổ tay, chưa có ảnh công tơ"),
        ], font_cmd="\\small", label="tab:bm03"))
    out.append(make_longtable("Biểu mẫu BM-04 -- Phiếu thu và Đối soát thanh toán", "|p{4.6cm}|p{9.4cm}|",
        ["Mục thông tin", "Nội dung ghi nhận mẫu"], [
            ("Số phiếu thu / Phòng", "Phiếu thu số 11/2026 | Phòng 101 (Người thuê trọ B)"),
            ("Tổng tiền phải thu", "4.756.000 đ (Phòng + Điện + Nước + Rác + Internet)"),
            ("Thông tin chuyển khoản", "Chuyển khoản ngân hàng ngày 03/11/2026 (đính kèm ảnh chụp màn hình qua tin nhắn)"),
            ("Xác nhận thu ngân", "Đã đối chiếu sổ phụ -- Nhân viên vận hành"),
        ], font_cmd="\\small", label="tab:bm04"))
    out.append(make_longtable("Biểu mẫu BM-05 -- Phiếu bảo trì và Báo giá giấy", "|p{4.6cm}|p{9.4cm}|",
        ["Mục thông tin", "Nội dung ghi nhận mẫu"], [
            ("Số phiếu / Phòng", "Phiếu sửa chữa số 04/2026 | Phòng 102 (Người thuê trọ C)"),
            ("Mô tả sự cố", "Rò rỉ ống xả lavabo chữ P dưới bồn rửa mặt"),
            ("Báo giá vật tư viết tay", "Bộ xi-phông inox (220.000 đ) + Keo silicon (100.000 đ)"),
            ("Hiện trạng lưu trữ", "Tổng 320.000 đ | Trao đổi duyệt qua tin nhắn, chưa có ảnh nghiệm thu sau sửa"),
        ], font_cmd="\\small", label="tab:bm05"))

    out.append(r"""\subsection{Tổng hợp trách nhiệm nghiệp vụ các vai trò}
Trên cơ sở khảo sát, bốn vai trò tham gia vào hoạt động Nhà trọ X có phạm vi trách nhiệm và giới hạn nghiệp vụ như trình bày tại Bảng~\ref{tab:roles}.
""")
    out.append(make_longtable("Danh sách vai trò và phạm vi trách nhiệm nghiệp vụ tại Nhà trọ X", "|p{3.4cm}|p{10.8cm}|",
        ["Vai trò", "Phạm vi trách nhiệm và giới hạn nghiệp vụ"], [
            ("Người thuê trọ", "Khi chưa ký hợp đồng: tự đăng ký tài khoản (khóa vai trò người thuê, mỗi số điện thoại 1 tài khoản), tìm hiểu phòng trống và đặt lịch xem phòng; sau khi nhân viên chốt xem phòng thì điền đầy đủ CCCD, địa chỉ, thời hạn thuê chờ Chủ trọ đóng dấu. Khi đang thuê: xem hợp đồng, gửi yêu cầu gia hạn hoặc trả phòng, thanh toán hóa đơn Online (VietQR) hoặc Tiền mặt, báo hỏng thiết bị."),
            ("Nhân viên vận hành (theo tầng)", "Chỉ xem dữ liệu và xử lý yêu cầu thuộc đúng tầng được Chủ trọ phân công (tầng 1 đến tầng 4): có mục Cần làm hôm nay riêng; dẫn khách xem và đánh dấu khách chốt phòng; cập nhật trạng thái sau khi dọn dẹp xong phòng trả; ghi chỉ số điện nước; xác nhận thu tiền Online hoặc Tiền mặt và gửi nhắc đóng tiền trực tiếp; phân công Kỹ thuật viên và duyệt kết quả sau khi sửa chữa xong. Không quản lý hợp đồng, không sửa bảng giá gốc, không xem lợi nhuận ròng hay tự duyệt chi phí bảo trì."),
            ("Kỹ thuật viên", "Có mục Cần làm hôm nay riêng; chỉ xem và xử lý các phiếu bảo trì được Nhân viên phân công: khảo sát sự cố thực tế tại phòng, lập báo giá vật tư (nếu cần thay thế) trình Chủ trọ duyệt, thực hiện sửa chữa và tải ảnh hoàn thành chờ Nhân viên duyệt."),
            ("Chủ trọ", "Có mục Hôm nay cần làm đứng đầu menu; xem toàn bộ 16 phòng trên 4 tầng và là người duy nhất (ngoài khách thuê) quản lý hợp đồng (đóng dấu xác nhận hợp đồng mới, duyệt gia hạn, thanh lý trả phòng trừ nợ và hoàn cọc); phê duyệt chi phí vật tư bảo trì; thanh toán lương cho từng nhân viên; sắp xếp tầng quản lý cho nhân viên; xóa tài khoản khách thuê và theo dõi thu chi -- lợi nhuận ròng."),
        ], font_cmd="\\small", label="tab:roles"))

    out.append(r"""\section{YÊU CẦU HỆ THỐNG}
Trên cơ sở khảo sát hiện trạng, năm biểu mẫu giấy (Bảng~\ref{tab:bm01}--\ref{tab:bm05}) và phân trách nhiệm bốn vai trò (Bảng~\ref{tab:roles}), nhóm đặc tả đầy đủ các yêu cầu chức năng và yêu cầu phi chức năng của \textbf{Hệ thống Quản lý Phòng trọ X}. Các yêu cầu chức năng (\textit{FR-01} đến \textit{FR-15}) ánh xạ nhất quán \textbf{1--1} với 15 Use-Case hệ thống ({\small\texttt{UC01}}--{\small\texttt{UC15}}) trình bày tại Hình~\ref{fig:hinh214} và Bảng~\ref{tab:uccat}.

\subsection{Yêu cầu chức năng}
Các yêu cầu chức năng được tổ chức theo năm phân hệ chính: (1) Xác thực \& Quản trị, (2) Lưu trú \& Hợp đồng, (3) Điện nước \& Thu chi, (4) Bảo trì \& Quyết toán, và (5) Điều hành \& Tra cứu hợp nhất 3 kho dữ liệu (Bảng~\ref{tab:fr}).
""")
    fr_rows = [
        ("FR-01", "UC01", "Người thuê trọ (chưa đăng nhập)", "Xem phòng trống công khai (chừa 1 phòng trống/tầng: P104--P404), lọc theo trạng thái/giá tối đa và gửi yêu cầu đặt lịch xem hoặc giữ chỗ phòng."),
        ("FR-02", "UC02", "Cả 4 vai trò", "Tự đăng ký tài khoản công khai (khóa cứng vai trò tenant, ràng buộc duy nhất 1 SĐT/1 tài khoản), đăng nhập JWT 8 giờ và hiển thị menu động theo đúng vai trò."),
        ("FR-03", "UC03", "NV tầng, Người thuê trọ, Chủ trọ", "Thực hiện quy trình đặt phòng 4 bước chống giữ trùng: khách đặt xem → NV đúng tầng dẫn xem & chốt phòng → khách điền CCCD/địa chỉ/ngày thuê → duy nhất Chủ trọ đóng dấu kích hoạt hợp đồng."),
        ("FR-04", "UC04", "Người thuê trọ", "Xem chi tiết hợp đồng phòng thuộc sở hữu của mình (gồm ảnh biên bản bàn giao) và gửi yêu cầu gia hạn hoặc báo trả phòng trước hạn."),
        ("FR-05", "UC05", "Chủ trọ, Nhân viên tầng", "Chủ trọ duyệt/từ chối gia hạn và thanh lý Check-out tự động khấu trừ công nợ hóa đơn vào tiền cọc (hoặc ghi nhận phần khách cần nộp thêm); NV đúng tầng dọn phòng kèm ảnh vệ sinh để mở lại phòng trống."),
        ("FR-06", "UC06", "Nhân viên tầng", "Chốt chỉ số điện nước đúng tầng phụ trách kèm ảnh chụp công tơ bắt buộc; chặn chỉ số mới < chỉ số cũ hoặc trùng kỳ; tự động tính tiền phòng, điện nước, dịch vụ và cộng phụ phí bảo trì khách chịu."),
        ("FR-07", "UC07", "Người thuê trọ", "Xem chi tiết hóa đơn, phóng to ảnh đồng hồ của phòng mình; thanh toán Online (VietQR kèm ảnh biên lai) hoặc báo nộp Tiền mặt."),
        ("FR-08", "UC08", "Nhân viên tầng", "Xác nhận đã thu đủ/từ chối cho cả Online và Tiền mặt thuộc tầng phụ trách; gửi nhắc đóng tiền trực tiếp trong ứng dụng (tăng bộ đếm nhắc nợ); quét quá hạn và hủy hóa đơn lập sai theo trạng thái DA_HUY (không xóa cứng)."),
        ("FR-09", "UC09", "Người thuê trọ", "Tạo phiếu báo hỏng thiết bị kèm ảnh hiện trường và theo dõi tiến độ xử lý, báo giá được duyệt cùng ảnh hoàn thành."),
        ("FR-10", "UC10", "Nhân viên tầng", "Tiếp nhận phiếu bảo trì đúng tầng phụ trách, phân công Kỹ thuật viên xử lý (Chủ trọ không trực tiếp điều phối) và kiểm tra duyệt hoàn thành khi thợ tải ảnh sau sửa."),
        ("FR-11", "UC11", "Kỹ thuật viên", "Chỉ xem và xử lý phiếu được phân công: khảo sát, sửa ngay nếu không tốn vật tư hoặc lập bảng báo giá vật tư động trình Chủ trọ duyệt; tải ảnh hoàn thành chờ NV tầng nghiệm thu."),
        ("FR-12", "UC12", "Chủ trọ", "Xem thẻ báo giá vật tư lớn kèm ảnh sự cố; phê duyệt/từ chối (quay vòng báo lại) và chốt bên chịu chi phí (Chủ trọ trả hoặc Khách chịu phí tự cộng sang hóa đơn UC06)."),
        ("FR-13", "UC13", "Chủ trọ", "Quản lý sơ đồ 16 phòng (4 tầng × 4 phòng), bảng giá gốc, phân tầng phụ trách nhân viên (managed_floor), khóa/mở khóa tài khoản (cấm đổi role), xóa tài khoản khách chưa ràng buộc và chi trả lương nhân viên (staff_salaries)."),
        ("FR-14", "UC14", "Chủ trọ, Nhân viên tầng", "Giao công việc vận hành theo tầng trên bảng Kanban 4 cột kéo–thả và chế độ Theo nhân viên (kèm thanh mức tải và nút bấm dự phòng), cập nhật tiến độ và tự động giảm badge việc cần làm."),
        ("FR-15", "UC15", "Chủ trọ, NV tầng, KTV", "Mục Hôm nay cần làm / Cần làm hôm nay đứng đầu menu kèm badge tự giảm; tổng quan doanh thu/chi phí/lương, cảnh báo phòng chờ dọn > 48h (P203), tra cứu hợp nhất 3 kho trực quan và tìm kiếm phi cấu trúc MongoDB (từ khóa “R32”)."),
    ]
    out.append(make_longtable("Danh mục yêu cầu chức năng của Hệ thống Quản lý Phòng trọ X (FR-01--FR-15)",
        "|p{1.2cm}|p{1.2cm}|p{3.0cm}|p{8.4cm}|",
        ["Mã FR", "Mã UC", "Tác nhân chính", "Mô tả yêu cầu chức năng"],
        fr_rows, font_cmd="\\footnotesize", stretch="1.15", label="tab:fr"))

    out.append(r"""\subsection{Yêu cầu phi chức năng}
Các yêu cầu phi chức năng xác định chuẩn chất lượng vận hành, bảo mật, toàn vẹn dữ liệu và trải nghiệm người dùng của hệ thống (Bảng~\ref{tab:nfr}).
""")
    nfr_rows = [
        ("NFR-01", "Bảo mật & Phân quyền", "Kiểm soát RBAC 4 vai trò và cô lập tầng (managed_floor) trên mọi API; khóa cứng users.role bằng Trigger; JWT 8h (thu hồi tức thì khi khóa tài khoản); mã hóa CCCD AES-256-GCM và che còn 3 ký tự cuối trên API; kiểm tra magic bytes tệp upload (≤ 5MB); proxy media riêng tư HMAC-SHA256 thời hạn 600s; Helmet CSP, express-rate-limit (xử lý an toàn CF-Connecting-IP); bind 5 cổng Docker vào 127.0.0.1; PostgreSQL dùng role ít đặc quyền phongtrox_app và MongoDB bật --auth."),
        ("NFR-02", "Toàn vẹn & Bất biến dữ liệu", "Thực thi 6 ràng buộc toàn vẹn (RB1--RB6) trực tiếp tại DBMS PostgreSQL 16 (Partial Unique Index, CHECK, Trigger chặn DELETE trên invoices, payments, utility_readings). Mọi luồng tải tệp lên MinIO có cơ chế Compensating Rollback xóa ảnh mồ côi khi giao dịch PostgreSQL thất bại."),
        ("NFR-03", "Hiệu năng & Đồng bộ", "Toàn bộ endpoint API trả header Cache-Control: no-store để dữ liệu và huy hiệu (badge) việc cần làm đồng bộ tức thời; sử dụng Text Index trên MongoDB (ticket_timelines) tìm kiếm văn bản nhanh (ví dụ “R32”); giới hạn kích thước JSON 2MB và tệp 5MB."),
        ("NFR-04", "Khả năng sử dụng & Tiếp cận", "Giao diện 100% tiếng Việt đời thường, ẩn mã UC/mã màn hình/JSON thô; hỗ trợ chỉnh cỡ chữ A−/A/A+ (4 mức) và chế độ tương phản cao; thao tác kéo–thả luôn kèm nút bấm dự phòng và hộp thoại xác nhận cho nghiệp vụ tài chính."),
        ("NFR-05", "Kiến trúc & Bảo trì", "Tuân thủ mô hình thiết kế 3 tầng (Boundary--Control--Entity/DAO) nhất quán cho toàn bộ 15/15 UC; áp dụng Polyglot Persistence tách bạch dữ liệu giao dịch (PostgreSQL), phi cấu trúc/log (MongoDB) và tệp đa phương tiện (MinIO S3)."),
        ("NFR-06", "Triển khai & Sẵn sàng", "Đóng gói trọn bộ 4 container bằng Docker Compose kèm healthcheck và tự nạp seed data khi CSDL trống; hỗ trợ công bố demo HTTPS qua Cloudflare Tunnel (deploy/start_cloudflare_tunnel.sh)."),
        ("NFR-07", "Kiểm toán & Truy vết", "Lưu vết bất biến mọi thao tác quan trọng vào MongoDB (audit_logs, ticket_timelines, room_inspections) có tham chiếu ngược pg_ref_type/pg_ref_id; che thông tin nhạy cảm (mật khẩu, token, chữ ký, CCCD) trong nhật ký lỗi (sanitizeForLog)."),
        ("NFR-08", "Khả năng kiểm thử", "Cung cấp bộ kiểm thử tự động bao phủ nghiệp vụ/DBMS (tests/test_system.mjs -- 11/11 đạt) và bảo mật (tests/test_security.mjs -- 12/12 đạt), cùng 10 kịch bản kiểm chứng UX giao diện (K1--K10)."),
    ]
    out.append(make_longtable("Danh mục yêu cầu phi chức năng của Hệ thống Quản lý Phòng trọ X (NFR-01--NFR-08)",
        "|p{1.5cm}|p{2.9cm}|p{9.4cm}|",
        ["Mã NFR", "Nhóm chất lượng", "Tiêu chí yêu cầu và cơ chế đáp ứng"],
        nfr_rows, font_cmd="\\footnotesize", stretch="1.15", label="tab:nfr"))

    out.append(r"""\section{KẾT CHƯƠNG}
Chương 1 đã xác định mục tiêu, phạm vi, cơ cấu tổ chức (Hình~\ref{fig:hinh11}), sáu quy trình thủ công, các biểu mẫu khảo sát (Bảng~\ref{tab:bm01}--\ref{tab:bm05}), trách nhiệm của từng vai trò (Bảng~\ref{tab:roles}), cùng danh mục 15 yêu cầu chức năng (Bảng~\ref{tab:fr}) và 8 yêu cầu phi chức năng (Bảng~\ref{tab:nfr}). Đây là đầu vào trực tiếp để xây dựng các mô hình phân tích ở Chương 2.
""")

    # ================= CHƯƠNG 2 =================
    out.append(r"""\chapter{PHÂN TÍCH HỆ THỐNG}

\section{GIỚI THIỆU}
Giai đoạn phân tích chuyển hóa các quy trình nghiệp vụ thực tế tại Nhà trọ X thành các mô hình logic chuẩn UML [2], [6], [12] gồm: Use-Case nghiệp vụ, Sơ đồ hoạt động, Use-Case hệ thống và Sơ đồ lớp mức phân tích, làm cơ sở cho thiết kế kỹ thuật ở Chương 3.

\section{MÔ HÌNH HÓA NGHIỆP VỤ}
\subsection{Sơ đồ Use-Case nghiệp vụ}
Ở mức mô hình hóa nghiệp vụ của tổ chức Nhà trọ X (chưa xét đến phần mềm), Hình~\ref{fig:hinh21} phân biệt tác nhân ngoài tổ chức (\textit{Business Actor}) là \textbf{Người thuê trọ} và ba thừa tác viên nội bộ (\textit{Business Worker}) gồm \textbf{Nhân viên vận hành}, \textbf{Kỹ thuật viên} và \textbf{Chủ trọ}.

Trong sơ đồ, \textit{Thanh toán \& Đối soát công nợ} có quan hệ \textit{include} tới \textit{Chốt điện nước \& Lập hóa đơn} vì mỗi kỳ thu tiền đều phải bắt đầu bằng việc chốt chỉ số và lập hóa đơn; khi chỉ số bất thường, Nhân viên vận hành phối hợp Người thuê trọ kiểm tra lại đồng hồ (thể hiện rõ ở sơ đồ Swimlane Hình~\ref{fig:hinh29}).
""")
    out.append(fig_landscape(
        os.path.join(DIAG_DIR, "Hinh_2_1_UC_Nghiep_Vu.png"),
        "Sơ đồ Use-Case nghiệp vụ của tổ chức Nhà trọ X",
        label="fig:hinh21", source="Nguồn: Sơ đồ nghiệp vụ Nhà trọ X do nhóm thực hiện."
    ))

    out.append("Đặc tả chi tiết các Use-Case nghiệp vụ kèm sơ đồ hoạt động thuần tương ứng được trình bày tại Bảng~\\ref{tab:buc1}--\\ref{tab:buc6} và Hình~\\ref{fig:hinh22}--\\ref{fig:hinh27}:\n\n")

    pure_bucs = [
        ("Đăng ký xem & Thuê phòng",
         "Bắt đầu khi Người thuê trọ tìm hiểu phòng trống tại Nhà trọ X; bao gồm tư vấn xem phòng, đặt giữ chỗ, thống nhất giá, thu tiền cọc, lập hợp đồng và bàn giao phòng.",
         "1. Nhân viên vận hành tiếp nhận nhu cầu, kiểm tra phòng trống và dẫn đi xem phòng.\n2. Hai bên thống nhất giá thuê, đơn giá điện nước, phí dịch vụ và lập phiếu giữ chỗ.\n3. Người thuê trọ đóng tiền đặt cọc theo quy định.\n4. Nhân viên vận hành lập hợp đồng thuê phòng và biên bản bàn giao tài sản.\n5. Hai bên ký hợp đồng và bàn giao chìa khóa nhận phòng.",
         "- A1 (Bước 1): Người thuê trọ không chọn được phòng phù hợp → kết thúc giao dịch.\n- A3 (Bước 3): Người thuê trọ không đóng đủ tiền đặt cọc đúng hạn → hủy phiếu giữ chỗ và mở lại phòng trống.",
         "Hinh_2_2_Activity_DangKyThuePhong.png",
         "Sơ đồ hoạt động thuần cho quy trình “Đăng ký xem & Thuê phòng”", "tab:buc1", "fig:hinh22"),
        ("Chốt điện nước & Lập hóa đơn",
         "Thực hiện định kỳ cuối tháng để chụp ảnh và ghi chỉ số công tơ điện, nước thực tế của từng phòng đang thuê, tính chi phí và lập hóa đơn gửi Người thuê trọ.",
         "1. Nhân viên vận hành chụp ảnh và ghi nhận chỉ số điện, nước mới tại từng phòng.\n2. Đối chiếu chỉ số mới với chỉ số kỳ trước để kiểm tra hợp lệ.\n3. Tính tiền phòng, điện nước theo đơn giá hợp đồng, phí dịch vụ cố định và phụ phí bảo trì người thuê trọ chịu (nếu có).\n4. Lập hóa đơn tháng và gửi đến Người thuê trọ.",
         "- A2 (Bước 2): Chỉ số mới nhỏ hơn chỉ số cũ hoặc tăng bất thường → phối hợp cùng Người thuê trọ kiểm tra lại đồng hồ, cập nhật lại chỉ số rồi tiếp tục bước 3.",
         "Hinh_2_3_Activity_ChotDienNuoc.png",
         "Sơ đồ hoạt động thuần cho quy trình “Chốt điện nước & Lập hóa đơn”", "tab:buc2", "fig:hinh23"),
        ("Thanh toán & Đối soát công nợ",
         "Bắt đầu vào kỳ thu tiền hàng tháng; mô tả việc Người thuê trọ thanh toán hóa đơn qua chuyển khoản ngân hàng và Nhân viên vận hành đối chiếu sao kê để gạch nợ.",
         "1. Thực hiện nghiệp vụ “Chốt điện nước & Lập hóa đơn”.\n2. Người thuê trọ kiểm tra hóa đơn, chuyển khoản ngân hàng và gửi ảnh biên lai.\n3. Nhân viên vận hành đối chiếu giao dịch với sao kê ngân hàng.\n4. Xác nhận thu tiền, gạch nợ hóa đơn và gửi xác nhận hoàn tất cho Người thuê trọ.",
         "- A3 (Bước 3): Giao dịch chưa khớp sao kê hoặc chuyển thiếu → yêu cầu Người thuê trọ gửi lại biên lai hoặc đóng bổ sung phần thiếu rồi đối chiếu lại.",
         "Hinh_2_4_Activity_ThanhToan.png",
         "Sơ đồ hoạt động thuần cho quy trình “Thanh toán & Đối soát công nợ”", "tab:buc3", "fig:hinh24"),
        ("Yêu cầu bảo trì, Báo giá & Nghiệm thu",
         "Bắt đầu khi Người thuê trọ báo hỏng thiết bị trong phòng; mô tả việc tiếp nhận, điều phối Kỹ thuật viên khảo sát, báo giá vật tư (nếu cần), phê duyệt chi phí, sửa chữa và nghiệm thu.",
         "1. Người thuê trọ báo hỏng thiết bị kèm hình ảnh hiện trường.\n2. Nhân viên vận hành tiếp nhận và điều phối Kỹ thuật viên khảo sát.\n3. Kỹ thuật viên sửa chữa và chụp ảnh hoàn thành.\n4. Người thuê trọ kiểm tra thực tế và xác nhận nghiệm thu.\n5. Quyết toán chi phí bảo trì theo bên chịu trách nhiệm.",
         "- A2.1 (Bước 2): Sự cố cần thay vật tư → Kỹ thuật viên lập báo giá vật tư và trình Chủ trọ phê duyệt chi phí, chốt bên chịu phí trước khi sửa chữa.\n- A2.2 (Sau A2.1): Chủ trọ không đồng ý báo giá → yêu cầu Kỹ thuật viên khảo sát lại và gửi báo giá mới.",
         "Hinh_2_5_Activity_BaoTri.png",
         "Sơ đồ hoạt động thuần cho quy trình “Yêu cầu bảo trì, Báo giá & Nghiệm thu”", "tab:buc4", "fig:hinh25"),
        ("Trả phòng, Gia hạn & Thanh lý hợp đồng",
         "Bắt đầu khi hợp đồng sắp hết hạn hoặc Người thuê trọ thông báo gia hạn/trả phòng; mô tả xử lý gia hạn hoặc kiểm kê tài sản, hoàn cọc, ký thanh lý và vệ sinh mở lại phòng trống.",
         "1. Người thuê trọ thông báo gia hạn hoặc trả phòng và bàn giao mặt bằng.\n2. Nhân viên vận hành đối chiếu thời hạn và điều khoản hợp đồng.\n3. Nhân viên vận hành kiểm kê tài sản, chốt điện nước cuối và tính khấu trừ hư hỏng/vệ sinh ngoài (nếu có).\n4. Hoàn trả tiền cọc dư (hoặc thu thêm phần thiếu), hai bên ký biên bản thanh lý và thu hồi chìa khóa.\n5. Nhân viên vận hành kiểm tra vệ sinh đạt chuẩn, chụp ảnh và mở lại phòng trống.",
         "- A1 (Bước 1): Người thuê trọ yêu cầu gia hạn → thỏa thuận thời hạn mới, ký phụ lục gia hạn và kết thúc quy trình.\n- A3 (Bước 3): Tổng chi phí khấu trừ lớn hơn tiền đặt cọc hoặc vi phạm hạn báo trước → giữ tiền cọc và thu thêm khoản chênh lệch trước khi ký biên bản thanh lý.",
         "Hinh_2_6_Activity_TraPhong.png",
         "Sơ đồ hoạt động thuần cho quy trình “Trả phòng, Gia hạn & Thanh lý hợp đồng”", "tab:buc5", "fig:hinh26"),
        ("Quản trị vận hành & Giám sát",
         "Mô tả hoạt động quản trị nội bộ của Nhà trọ X do Chủ trọ chủ trì: cập nhật danh mục phòng, bảng giá dịch vụ, phân công nhân sự, giao việc định kỳ và theo dõi tình hình vận hành.",
         "1. Chủ trọ cập nhật danh mục phòng, bảng giá dịch vụ và phân công nhân sự phụ trách.\n2. Chủ trọ lập danh sách công việc vận hành định kỳ và giao cho Nhân viên vận hành.\n3. Nhân viên vận hành thực hiện công việc và cập nhật tiến độ kèm minh chứng.\n4. Chủ trọ theo dõi tình trạng phòng chờ dọn, công nợ và tổng hợp doanh thu -- chi phí định kỳ.",
         "- A3 (Bước 3): Công việc chưa đạt yêu cầu hoặc trễ hạn → Chủ trọ yêu cầu Nhân viên vận hành thực hiện lại và báo cáo bổ sung.",
         "Hinh_2_7_Activity_QuanTriVanHanh.png",
         "Sơ đồ hoạt động thuần cho quy trình “Quản trị vận hành & Giám sát”", "tab:buc6", "fig:hinh27"),
    ]
    for name, desc, mainf, altf, img, fig_cap, tlbl, flbl in pure_bucs:
        out.append(make_spec_table(f"Đặc tả Use-Case nghiệp vụ “{name}”", [
            ("Tên Use Case", name),
            ("Mô tả", desc),
            ("Dòng cơ bản", mainf),
            ("Dòng thay thế", altf),
        ], col1_cm=3.3, font_cmd="\\small", label=tlbl))
        out.append(fig_portrait(os.path.join(DIAG_DIR, img), fig_cap, label=flbl, width="0.90\\textwidth", max_h="0.50\\textheight"))
        out.append("\\clearpage\n")

    out.append(r"""\subsection{Mô hình hóa quy trình nghiệp vụ}
\subsubsection{Xác định thừa tác viên (Business Worker) và thực thể nghiệp vụ (Business Entity)}
Tác nhân ngoài, thừa tác viên nội bộ và thực thể nghiệp vụ tham gia vào các quy trình tại Nhà trọ X được tổng hợp tại Bảng~\ref{tab:bw}.
""")
    out.append(make_longtable("Tổng hợp Thừa tác viên và Thực thể nghiệp vụ tại Nhà trọ X",
        "|p{0.8cm}|p{3.4cm}|p{2.2cm}|p{2.8cm}|p{3.8cm}|",
        ["STT", "Tên quy trình", "Tác nhân ngoài", "Thừa tác viên", "Thực thể nghiệp vụ"], [
            ("1", "Đăng ký xem & Thuê phòng", "Người thuê trọ", "Nhân viên vận hành", "Danh sách phòng, Phiếu giữ chỗ, Hợp đồng thuê phòng, Biên bản bàn giao"),
            ("2", "Chốt điện nước & Lập hóa đơn", "Người thuê trọ", "Nhân viên vận hành", "Sổ chỉ số điện nước, Hợp đồng thuê phòng, Hóa đơn tháng"),
            ("3", "Thanh toán & Đối soát công nợ", "Người thuê trọ", "Nhân viên vận hành", "Hóa đơn tháng, Sao kê ngân hàng, Biên lai thanh toán"),
            ("4", "Yêu cầu bảo trì, Báo giá & Nghiệm thu", "Người thuê trọ", "Nhân viên vận hành, Kỹ thuật viên, Chủ trọ", "Phiếu bảo trì, Báo giá vật tư, Hóa đơn / Chi phí bảo trì"),
            ("5", "Trả phòng, Gia hạn & Thanh lý HĐ", "Người thuê trọ", "Nhân viên vận hành", "Hợp đồng thuê phòng, Biên bản kiểm kê thanh lý, Danh sách phòng"),
            ("6", "Quản trị vận hành & Giám sát", "—", "Chủ trọ, Nhân viên vận hành", "Danh mục phòng & Bảng giá, Phiếu giao việc, Báo cáo thu chi & Công nợ"),
        ], font_cmd="\\footnotesize", label="tab:bw"))

    out.append(r"""\subsubsection{Biểu diễn hoạt động từng quy trình bằng sơ đồ Swimlane}
Các sơ đồ Swimlane thống nhất đặt làn \textbf{Người thuê trọ} (đối với các quy trình có sự tham gia từ bên ngoài tổ chức) ở cột trái cùng, tiếp theo là các thừa tác viên nội bộ và cột \textbf{Thực thể nghiệp vụ} ở bên phải. Mũi tên nét đứt phân biệt chiều đọc thông tin và chiều tạo/cập nhật chứng từ (Hình~\ref{fig:hinh28}--\ref{fig:hinh213}).
""")
    swimlanes = [
        ("Hinh_2_8_Swimlane_DangKyThuePhong.png", "Sơ đồ Swimlane quy trình “Đăng ký xem & Thuê phòng”", "fig:hinh28"),
        ("Hinh_2_9_Swimlane_ChotDienNuoc.png", "Sơ đồ Swimlane quy trình “Chốt điện nước & Lập hóa đơn”", "fig:hinh29"),
        ("Hinh_2_10_Swimlane_ThanhToan.png", "Sơ đồ Swimlane quy trình “Thanh toán & Đối soát công nợ”", "fig:hinh210"),
        ("Hinh_2_11_Swimlane_BaoTri.png", "Sơ đồ Swimlane quy trình “Yêu cầu bảo trì, Báo giá & Nghiệm thu”", "fig:hinh211"),
        ("Hinh_2_12_Swimlane_TraPhong.png", "Sơ đồ Swimlane quy trình “Trả phòng, Gia hạn & Thanh lý hợp đồng”", "fig:hinh212"),
        ("Hinh_2_13_Swimlane_QuanTriVanHanh.png", "Sơ đồ Swimlane quy trình “Quản trị vận hành & Giám sát”", "fig:hinh213"),
    ]
    for fn, cap, lbl in swimlanes:
        out.append(fig_landscape(os.path.join(DIAG_DIR, fn), cap, label=lbl))

    # ================= 2.3 MÔ HÌNH HÓA CHỨC NĂNG =================
    out.append(r"""\section{MÔ HÌNH HÓA CHỨC NĂNG}
\subsection{Sơ đồ Use-Case hệ thống}
Ở góc độ phần mềm, bốn tác nhân người dùng (\textbf{Người thuê trọ}, \textbf{Nhân viên vận hành}, \textbf{Kỹ thuật viên} và \textbf{Chủ trọ}) tương tác với ứng dụng Web thông qua các Use-Case hệ thống UC01--UC15 (Hình~\ref{fig:hinh214} và Bảng~\ref{tab:uccat}). Việc chuyển khoản ngân hàng diễn ra bên ngoài hệ thống nên không mô hình hóa tác nhân ngân hàng độc lập.
""")
    out.append(fig_landscape(
        os.path.join(DIAG_DIR, "Hinh_2_14_UC_He_Thong.png"),
        "Sơ đồ Use-Case hệ thống Quản lý Phòng trọ X",
        label="fig:hinh214"
    ))

    uc_catalog = [
        ("1", "UC01", "TimPhongVaDatGiuCho", "Người thuê trọ", "Tra cứu phòng trống công khai (chừa 1 phòng/tầng) và gửi yêu cầu đặt lịch xem phòng."),
        ("2", "UC02", "DangNhapVaXacThuc", "Cả 4 vai trò", "Đăng ký công khai (khóa vai trò thuê, 1 SĐT/1 TK), đăng nhập và phân quyền menu động."),
        ("3", "UC03", "DuyetGiuChoVaLapHopDong", "Nhân viên tầng, Chủ trọ", "Quy trình 4 bước: NV tầng dẫn xem & chốt phòng; khách điền hồ sơ; Chủ trọ đóng dấu hợp đồng."),
        ("4", "UC04", "XemHopDongVaYeuCau", "Người thuê trọ", "Xem hợp đồng của phòng mình và gửi yêu cầu gia hạn hoặc trả phòng."),
        ("5", "UC05", "GiaHanThanhLyVaSanSang", "Chủ trọ, Nhân viên tầng", "Chủ trọ duyệt gia hạn & thanh lý trừ nợ/hoàn cọc; NV tầng dọn dẹp và mở lại phòng trống."),
        ("6", "UC06", "ChotDienNuocVaPhatHanhHD", "Nhân viên tầng", "Ghi chỉ số công tơ kèm ảnh đồng hồ đúng tầng phụ trách, tính tiền và phát hành hóa đơn."),
        ("7", "UC07", "XemHoaDonVaNopMinhChung", "Người thuê trọ", "Xem hóa đơn, ảnh đồng hồ phòng mình; chọn thanh toán Online (VietQR) hoặc Tiền mặt."),
        ("8", "UC08", "DoiSoatVaQuanLyCongNo", "Nhân viên tầng", "Xác nhận đã thu đủ Online/Tiền mặt, gửi nhắc đóng tiền trực tiếp, hủy hóa đơn sai và quét quá hạn."),
        ("9", "UC09", "TaoPhieuBaoTriVaNghiemThu", "Người thuê trọ", "Báo hỏng thiết bị kèm ảnh hiện trường và theo dõi tiến độ sửa chữa."),
        ("10", "UC10", "TiepNhanVaDieuPhoiBaoTri", "Nhân viên tầng", "Tiếp nhận phiếu sự cố tầng mình, phân công KTV và duyệt kết quả sau khi KTV sửa xong."),
        ("11", "UC11", "KhaoSatBaoGiaVaSuaChua", "Kỹ thuật viên", "Khảo sát thực tế, sửa ngay nếu không tốn vật tư hoặc lập báo giá và tải ảnh chờ NV duyệt."),
        ("12", "UC12", "PheDuyetChiPhiBaoTri", "Chủ trọ", "Xem xét báo giá vật tư, phê duyệt hoặc từ chối yêu cầu báo giá lại và chốt bên chịu phí."),
        ("13", "UC13", "QuanTriPhongGiaVaQuyen", "Chủ trọ", "Quản lý 16 phòng (4 tầng), bảng giá gốc, phân tầng nhân viên, trả lương và xóa TK khách."),
        ("14", "UC14", "GiaoViecVaCapNhatTienDo", "Chủ trọ, Nhân viên tầng", "Giao công việc vận hành theo tầng, cập nhật tiến độ và tự động giảm badge việc cần làm."),
        ("15", "UC15", "DashboardVaTraCuuHopNhat", "Chủ trọ, NV, KTV", "Mục Hôm nay cần làm/Cần làm hôm nay đầu menu, chi phí lương, cảnh báo 48h và tra cứu hợp nhất."),
    ]
    out.append(make_longtable("Danh mục các Use-Case hệ thống Quản lý Phòng trọ X",
        "|p{0.8cm}|p{1.2cm}|p{3.9cm}|p{2.9cm}|p{4.3cm}|",
        ["STT", "Mã UC", "Tên Use-Case", "Tác nhân chính", "Mục đích cốt lõi"],
        uc_catalog, font_cmd="\\footnotesize", stretch="1.16", label="tab:uccat"))

    out.append(r"""\subsection{Đặc tả Use-Case hệ thống}
Bảng~\ref{tab:uc01} đến Bảng~\ref{tab:uc15} đặc tả chi tiết các Use-Case hệ thống theo góc nhìn nghiệp vụ và chức năng:
""")
    uc_specs = [
        ("UC01", "TimPhongVaDatGiuCho", "Tìm kiếm phòng trống & Đặt giữ chỗ",
         "Cho phép Người thuê trọ chưa đăng nhập xem danh sách phòng trống kèm hình ảnh và gửi yêu cầu đặt lịch xem hoặc giữ chỗ.",
         "Người thuê trọ", "UC03",
         "1. Người thuê trọ lọc phòng theo trạng thái và mức giá mong muốn.\n2. Hệ thống hiển thị danh sách phòng trống cùng hình ảnh minh họa.\n3. Người thuê trọ chọn phòng, nhập họ tên, số điện thoại, ngày hẹn xem và gửi yêu cầu.\n4. Hệ thống ghi nhận phiếu giữ chỗ, chuyển phòng sang đang giữ chỗ và thông báo cho Nhân viên vận hành.",
         "- A3.1 (Bước 3): Phòng vừa được người khác giữ chỗ trước đó → thông báo phòng không còn trống và yêu cầu chọn phòng khác.\n- A3.2 (Bước 3): Thiếu thông tin liên hệ hoặc ngày hẹn xem không hợp lệ → yêu cầu bổ sung trước khi gửi.",
         "Không yêu cầu đăng nhập.", "Phiếu giữ chỗ được ghi nhận chờ duyệt; trạng thái phòng chuyển sang đang giữ chỗ."),
        ("UC02", "DangNhapVaXacThuc", "Đăng ký, Đăng nhập & Xác thực phân quyền",
         "Hỗ trợ người thuê tự đăng ký tài khoản (khóa cứng vai trò tenant, mỗi số điện thoại 1 tài khoản) và xác thực đăng nhập phân quyền cho cả 4 vai trò.",
         "Cả 4 vai trò", "UC03--UC15",
         "1. Khách mới nhập họ tên, SĐT duy nhất, tên đăng nhập và mật khẩu để đăng ký (mặc định vai trò Người thuê trọ).\n2. Người dùng nhập tên đăng nhập và mật khẩu để đăng nhập.\n3. Hệ thống kiểm tra xác thực, khóa vai trò theo tài khoản, tải số lượng việc cần làm theo thời gian thực và điều hướng tới màn hình mặc định.",
         "- A1.1 (Bước 1): SĐT đã tồn tại trên tài khoản đang hoạt động → từ chối đăng ký trùng.\n- A2.1 (Bước 2): Sai mật khẩu hoặc tài khoản đã bị xóa/khóa → từ chối đăng nhập.",
         "Tài khoản đã được cấp và đang hoạt động (hoặc khách mới đăng ký công khai).", "Người dùng được xác thực và chỉ thấy các chức năng thuộc đúng vai trò và tầng phụ trách."),
        ("UC03", "DuyetGiuChoVaLapHopDong", "Quy trình 4 bước: Dẫn xem, Chốt phòng & Đóng dấu HĐ",
         "Khách hẹn xem phòng trống; Nhân viên phụ trách tầng dẫn xem và đánh dấu khách đồng ý chốt; khách điền đầy đủ hồ sơ (CCCD, địa chỉ, ngày thuê); Chủ trọ đóng dấu xác nhận hợp đồng.",
         "Nhân viên tầng, Người thuê trọ, Chủ trọ", "UC01, UC02",
         "1. Bước 1 (Khách): Chọn phòng trống và gửi phiếu hẹn xem.\n2. Bước 2 (NV tầng): Dẫn khách xem phòng đúng tầng mình và bấm xác nhận khách đồng ý chốt phòng.\n3. Bước 3 (Khách): Thấy phiếu đã chốt, điền CCCD, địa chỉ thường trú và thời hạn thuê rồi gửi hồ sơ.\n4. Bước 4 (Chủ trọ): Kiểm tra hồ sơ, nhập tiền cọc và bấm Đóng dấu xác nhận để kích hoạt hợp đồng và chuyển phòng sang đang thuê.",
         "- A2.1 (Bước 2): Nhân viên thao tác phòng không thuộc tầng phụ trách → hệ thống từ chối truy cập.\n- A4.1 (Bước 4): Nhân viên cố tự đóng dấu hợp đồng → hệ thống chặn quyền (chỉ Chủ trọ có quyền quản lý hợp đồng).",
         "Đã có phiếu hẹn xem phòng hợp lệ ở trạng thái chờ duyệt.", "Hợp đồng được Chủ trọ đóng dấu kích hoạt kèm biên bản bàn giao, hoặc phiếu bị từ chối và mở lại phòng trống."),
        ("UC04", "XemHopDongVaYeuCau", "Xem hợp đồng & Gửi yêu cầu gia hạn/trả phòng",
         "Người thuê trọ xem hợp đồng phòng của chính mình và gửi yêu cầu gia hạn hoặc báo trả phòng trước hạn.",
         "Người thuê trọ", "UC02, UC05",
         "1. Người thuê trọ mở danh sách hợp đồng thuộc sở hữu của mình.\n2. Chọn hợp đồng còn hiệu lực, chọn loại yêu cầu (gia hạn hoặc báo trả phòng), ngày mong muốn, lý do và gửi.\n3. Hệ thống cập nhật trạng thái yêu cầu và gửi thông báo đến Chủ trọ.",
         "- A2.1 (Bước 2): Hợp đồng đã thanh lý hoặc ngày mong muốn chưa hợp lệ → hệ thống thông báo không thể gửi yêu cầu và giữ nguyên trạng thái hiện tại.",
         "Đã đăng nhập với vai trò Người thuê trọ có hợp đồng hiệu lực.", "Yêu cầu gia hạn hoặc trả phòng được ghi nhận để Chủ trọ xử lý tại UC05."),
        ("UC05", "GiaHanThanhLyVaSanSang", "Xử lý gia hạn, Thanh lý Check-out & Dọn phòng sẵn sàng",
         "Chủ trọ là người duy nhất xử lý gia hạn và thanh lý hợp đồng (tự động trừ công nợ hóa đơn và hoàn cọc); Nhân viên phụ trách tầng dọn dẹp phòng sau trả và cập nhật trạng thái sẵn sàng mở lại trống.",
         "Chủ trọ, Nhân viên tầng", "UC04, UC15",
         "1. Gia hạn (Chủ trọ): xem ngày đề xuất, lý do và nhấn duyệt gia hạn hoặc từ chối.\n2. Thanh lý Check-out (Chủ trọ): nhập phí hư hại/vệ sinh ngoài, hệ thống tự động trừ công nợ hóa đơn chưa đóng, tính tiền hoàn cọc (hoặc số tiền khách cần nộp thêm), kết thúc hợp đồng và chuyển phòng sang đang chuẩn bị.\n3. Dọn phòng (NV tầng): sau khi dọn sạch phòng thuộc tầng mình, tải ảnh vệ sinh đạt chuẩn để mở lại phòng trống.",
         "- A2.1 (Bước 2): Tổng khấu trừ lớn hơn tiền đặt cọc → ghi nhận số tiền khách cần đóng thêm (tenant_owe_more) và hoàn cọc bằng 0.\n- A3.1 (Bước 3): Thiếu ảnh vệ sinh hoặc sai tầng phụ trách → từ chối cập nhật.",
         "Chủ trọ xử lý hợp đồng; Nhân viên xử lý dọn phòng đúng tầng phụ trách.", "Hợp đồng gia hạn/thanh lý rõ ràng; phòng mở lại trống sau khi nhân viên cập nhật dọn xong."),
        ("UC06", "ChotDienNuocVaPhatHanhHD", "Chốt chỉ số điện nước & Phát hành hóa đơn",
         "Nhân viên vận hành ghi chỉ số điện nước kèm ảnh chụp đồng hồ; hệ thống tự động tính tiền phòng, điện nước, dịch vụ và cộng phí bảo trì người thuê trọ chịu.",
         "Nhân viên vận hành", "UC07, UC12",
         "1. Nhân viên vận hành chọn phòng đang thuê, kỳ hóa đơn, nhập chỉ số mới và đính kèm ảnh chụp đồng hồ.\n2. Hệ thống kiểm tra chỉ số mới không nhỏ hơn chỉ số cũ.\n3. Hệ thống tính tổng tiền (gồm phụ phí bảo trì người thuê trọ chịu nếu có) và phát hành hóa đơn gửi Người thuê trọ.",
         "- A2.1 (Bước 2): Chỉ số mới nhỏ hơn chỉ số cũ hoặc trùng kỳ hóa đơn → thông báo phối hợp kiểm tra lại đồng hồ, hủy giao dịch và xóa ảnh vừa tải lên.",
         "Đã đăng nhập Nhân viên vận hành; phòng đang có hợp đồng hiệu lực.", "Chỉ số công tơ và hóa đơn kỳ mới được phát hành đầy đủ."),
        ("UC07", "XemHoaDonVaNopMinhChung", "Xem hóa đơn, Điện nước & Thanh toán Online/Tiền mặt",
         "Người thuê trọ xem chi tiết hóa đơn, ảnh đồng hồ của phòng mình và chọn thanh toán Online (chuyển khoản VietQR kèm biên lai) hoặc báo thanh toán Tiền mặt.",
         "Người thuê trọ", "UC06, UC08",
         "1. Người thuê trọ mở danh sách hóa đơn của mình, xem chi tiết các khoản thu và ảnh đồng hồ.\n2. Chọn phương thức Online (VietQR) và tải ảnh biên lai, hoặc chọn Tiền mặt (không bắt buộc ảnh).\n3. Hệ thống ghi nhận giao dịch chờ nhân viên tầng xác nhận và chuyển hóa đơn sang chờ đối soát.",
         "- A3.1 (Bước 3): Hóa đơn đã thanh toán/đã hủy hoặc Online thiếu ảnh biên lai → yêu cầu kiểm tra lại.",
         "Đã đăng nhập với vai trò Người thuê trọ.", "Yêu cầu thanh toán Online/Tiền mặt được gửi tới nhân viên phụ trách tầng."),
        ("UC08", "DoiSoatVaQuanLyCongNo", "Xác nhận thu tiền (Online/Tiền mặt), Nhắc nợ & Hủy HĐ sai",
         "Nhân viên phụ trách tầng xác nhận đã nhận đủ hoặc chưa nhận cho cả đơn Online và Tiền mặt, xác nhận thu trực tiếp, gửi nhắc đóng tiền ngay trong ứng dụng, hủy hóa đơn sai (DA_HUY) và quét quá hạn.",
         "Nhân viên tầng", "UC07, UC15",
         "1. Nhân viên lọc hóa đơn thuộc đúng tầng mình quản lý.\n2. Với hóa đơn chờ đối soát (Online hoặc Tiền mặt): bấm Đã nhận đủ hoặc Chưa đủ / Từ chối.\n3. Với hóa đơn chờ đóng hoặc quá hạn: có thể bấm Nhắc đóng tiền (gửi thông báo trực tiếp cho khách và đếm số lần nhắc) hoặc xác nhận thu trực tiếp bằng Thu tiền mặt / Đã nhận CK.\n4. Sử dụng nút quét quá hạn để đánh dấu hóa đơn trễ hạn; nếu lập sai thì hủy hóa đơn kèm lý do.",
         "- A2.1 (Bước 2): Hóa đơn thuộc tầng khác → từ chối thao tác.\n- A4.1 (Bước 4): Không cho phép xóa vật lý chứng từ tài chính; chỉ hủy trạng thái sang DA_HUY.",
         "Đã đăng nhập với vai trò Nhân viên tầng.", "Trạng thái thanh toán cập nhật tức thời kèm làm mới số đếm trên menu; lịch sử đối soát và nhắc nợ lưu vết đầy đủ."),
        ("UC09", "TaoPhieuBaoTriVaNghiemThu", "Tạo phiếu bảo trì & Theo dõi sửa chữa",
         "Người thuê trọ gửi báo cáo sự cố hư hỏng kèm hình ảnh hiện trường và theo dõi tiến độ cùng ảnh hoàn thành sau khi Kỹ thuật viên sửa chữa (việc duyệt hoàn thành do Nhân viên phụ trách tầng thực hiện tại UC10).",
         "Người thuê trọ", "UC10, UC11",
         "1. Người thuê trọ nhập tiêu đề, mô tả sự cố, mức độ ưu tiên và đính kèm ảnh hiện trường.\n2. Hệ thống tạo phiếu bảo trì mới và gửi thông báo cho Nhân viên phụ trách tầng.\n3. Người thuê trọ theo dõi trạng thái xử lý, báo giá được duyệt (nếu có) và ảnh hoàn thành trên giao diện.",
         "- A1.1 (Bước 1): Thiếu tiêu đề/mô tả sự cố hoặc chưa có hợp đồng hiệu lực → thông báo bổ sung và không tạo phiếu.\n- A3.1 (Bước 3): Phiếu đang chờ Nhân viên phụ trách tầng duyệt hoàn thành → hiển thị trạng thái chờ duyệt để khách nắm tiến độ.",
         "Đã đăng nhập Người thuê trọ có hợp đồng hiệu lực.", "Phiếu bảo trì được khởi tạo và cập nhật tiến độ xuyên suốt đến khi hoàn thành."),
        ("UC10", "TiepNhanVaDieuPhoiBaoTri", "Tiếp nhận, Điều phối KTV & Duyệt kết quả sửa chữa",
         "Chỉ Nhân viên phụ trách tầng tiếp nhận phiếu sự cố mới của tầng mình, phân công Kỹ thuật viên và kiểm tra duyệt hoàn thành sau khi Kỹ thuật viên sửa xong (Chủ trọ không cần trực tiếp điều phối).",
         "Nhân viên tầng", "UC09, UC11",
         "1. Mở danh sách phiếu bảo trì thuộc đúng tầng phụ trách.\n2. Với phiếu mới tạo: chọn Kỹ thuật viên và phân công xử lý.\n3. Sau khi Kỹ thuật viên tải ảnh sửa xong (trạng thái chờ nhân viên duyệt), Nhân viên xem ảnh nghiệm thu và bấm Duyệt hoàn thành (hoặc yêu cầu làm lại).",
         "- A2.1 (Bước 2): Chủ trọ hoặc nhân viên tầng khác cố điều phối phiếu → hệ thống từ chối.\n- A3.1 (Bước 3): Kết quả chưa đạt → chuyển lại trạng thái đang xử lý để Kỹ thuật viên sửa bổ sung.",
         "Đã đăng nhập Nhân viên phụ trách tầng.", "Phiếu được điều phối đúng KTV và được nhân viên duyệt đóng hoàn thành."),
        ("UC11", "KhaoSatBaoGiaVaSuaChua", "Khảo sát, Báo giá vật tư & Cập nhật sửa chữa",
         "Kỹ thuật viên xử lý các phiếu được phân công: khảo sát, bắt đầu sửa ngay nếu không tốn vật tư hoặc lập báo giá gửi Chủ trọ duyệt, sau đó tải ảnh hoàn thành chờ Nhân viên duyệt.",
         "Kỹ thuật viên", "UC10, UC12",
         "1. Kỹ thuật viên mở mục Cần làm hôm nay hoặc danh sách phiếu được gán cho mình.\n2. Nếu không tốn vật tư, nhấn bắt đầu sửa chữa ngay.\n3. Nếu cần thay vật tư, nhập từng dòng vật tư, đề xuất bên chịu phí và gửi Chủ trọ duyệt.\n4. Sau khi sửa xong, đính kèm ảnh hoàn thành để chuyển sang chờ Nhân viên duyệt.",
         "- A3.1 (Bước 3): Danh sách vật tư để trống khi gửi báo giá → yêu cầu thêm ít nhất một hạng mục vật tư/nhân công.\n- A4.1 (Bước 4): Chưa đính kèm ảnh hoàn thành → yêu cầu bổ sung ảnh.",
         "Đã đăng nhập Kỹ thuật viên và được phân công phiếu.", "Báo giá vật tư trình Chủ trọ hoặc ảnh sửa xong chuyển chờ Nhân viên duyệt."),
        ("UC12", "PheDuyetChiPhiBaoTri", "Phê duyệt chi phí & Phân bổ bên chịu phí bảo trì",
         "Chủ trọ xem xét bảng báo giá vật tư từ Kỹ thuật viên, phê duyệt hoặc từ chối yêu cầu khảo sát lại và quyết định bên chịu phí.",
         "Chủ trọ", "UC11, UC06",
         "1. Chủ trọ mở danh sách phiếu đang chờ duyệt chi phí.\n2. Xem chi tiết từng hạng mục vật tư Kỹ thuật viên đề xuất.\n3. Chọn bên chịu phí cuối cùng (Chủ trọ hoặc Người thuê trọ) và nhấn phê duyệt (hoặc từ chối để yêu cầu khảo sát lại).\n4. Hệ thống cập nhật quyết định và lưu vết lịch sử thay đổi.",
         "- A3.1 (Bước 3): Báo giá chưa hợp lý → Chủ trọ từ chối kèm ghi chú để Kỹ thuật viên khảo sát và gửi báo giá lại.\n- A3.2 (Bước 3): Phiếu không ở trạng thái chờ duyệt chi phí → không cho phép thao tác duyệt lặp lại.",
         "Đã đăng nhập với vai trò Chủ trọ.", "Chi phí bảo trì được phê duyệt và phân bổ bên chịu phí, hoặc bị từ chối yêu cầu báo giá lại."),
        ("UC13", "QuanTriPhongGiaVaQuyen", "Quản lý 16 phòng, Bảng giá, Phân tầng, Lương & TK khách",
         "Chủ trọ quản trị 16 phòng (4 tầng), bảng giá gốc, sắp xếp tầng phụ trách cho nhân viên, thanh toán lương hàng tháng cho từng nhân viên và xóa tài khoản khách thuê không còn giao dịch.",
         "Chủ trọ", "UC01, UC06",
         "1. Quản lý danh mục phòng theo 4 tầng và điều chỉnh đơn giá điện, nước, rác, internet, gửi xe.\n2. Tạo tài khoản mới (vai trò khóa cứng sau khi tạo) và phân công tầng quản lý (1--4) cho từng nhân viên.\n3. Thanh toán lương tháng (lương cơ bản, thưởng, khấu trừ, thực lĩnh) cho từng nhân viên.\n4. Xóa tài khoản khách thuê (chặn xóa nhân sự nội bộ hoặc khách còn hợp đồng hiệu lực).",
         "- A2.1 (Bước 2): Cố đổi vai trò tài khoản đã tạo → bị chặn bởi tầng API và Trigger SQL.\n- A4.1 (Bước 4): Cố xóa tài khoản nhân viên hoặc khách còn hợp đồng đang thuê → hệ thống từ chối.",
         "Đã đăng nhập với vai trò Chủ trọ.", "Dữ liệu phòng, giá, phân tầng, bảng lương và tài khoản khách được quản trị nhất quán."),
        ("UC14", "GiaoViecVaCapNhatTienDo", "Giao việc vận hành & Cập nhật tiến độ",
         "Chủ trọ giao công việc vận hành cho nhân viên đúng tầng; nhân viên thực hiện và cập nhật tiến độ. Mỗi khi hoàn tất một việc, mục tương ứng tự động tắt khỏi danh sách Cần làm hôm nay.",
         "Chủ trọ, Nhân viên tầng", "UC02",
         "1. Chủ trọ tạo đầu việc mới, chọn Nhân viên phụ trách và hạn hoàn thành.\n2. Nhân viên xem danh sách việc được giao và cập nhật trạng thái (chưa làm, đang làm, hoàn thành).\n3. Nếu công việc chưa đạt hoặc trễ hạn, Chủ trọ chuyển trạng thái sang yêu cầu làm lại.",
         "- A1.1 (Bước 1): Thiếu tiêu đề, người phụ trách hoặc hạn hoàn thành → yêu cầu bổ sung đủ thông tin.\n- A3.1 (Bước 3): Kết quả chưa đạt yêu cầu → đánh dấu yêu cầu làm lại và thông báo cho nhân viên.",
         "Đã đăng nhập Chủ trọ hoặc Nhân viên tầng.", "Tiến độ công việc và số đếm trên menu cập nhật tức thời."),
        ("UC15", "DashboardVaTraCuuHopNhat", "Hôm nay cần làm, Báo cáo thu chi-lương & Tra cứu hợp nhất",
         "Mục Hôm nay cần làm đứng đầu menu Chủ trọ và Cần làm hôm nay đứng đầu menu Nhân viên/KTV kèm badge số việc tự giảm khi hoàn tất; tổng hợp doanh thu, chi phí sửa chữa, chi phí lương, cảnh báo phòng chờ 48 giờ và tra cứu hợp nhất.",
         "Chủ trọ, Nhân viên tầng, Kỹ thuật viên", "Tất cả UC",
         "1. Chủ trọ mở mục Hôm nay cần làm xem hồ sơ chờ đóng dấu, báo giá chờ duyệt, yêu cầu gia hạn/trả phòng, chi phí lương, lợi nhuận ròng và cảnh báo phòng chờ quá 48 giờ.\n2. Nhân viên/KTV mở mục Cần làm hôm nay xem đúng việc thuộc tầng/được phân công.\n3. Khi hoàn thành từng thao tác, hệ thống tải mới không dùng bộ nhớ đệm (no-store) và tự tắt mục đã xong.",
         "- A1.1 (Bước 1): Nhân viên và KTV không thấy doanh thu, lợi nhuận ròng hay chi phí lương tổng của Chủ trọ.\n- A2.1 (Bước 2): Từ khóa không có kết quả → hiển thị thông báo rõ ràng.",
         "Đã đăng nhập tài khoản nội bộ.", "Mọi vai trò nắm bắt tức thời đúng việc cần xử lý của mình mà không nhiễu dữ liệu tầng khác."),
    ]
    for idx, (code, camel, vn, summ, act, rel, mf, af, pre, post) in enumerate(uc_specs, start=1):
        out.append(make_spec_table(f"Đặc tả Use-Case hệ thống {camel}", [
            ("Tên use case", f"{camel} ({code} -- {vn})"),
            ("Tóm tắt", summ),
            ("Tác nhân", act),
            ("Use case liên quan", rel),
            ("Dòng sự kiện chính", mf),
            ("Dòng sự kiện phụ", af),
            ("Điều kiện tiên quyết", pre),
            ("Hậu điều kiện", post),
        ], col1_cm=3.3, font_cmd="\\footnotesize", label=f"tab:uc{idx:02d}"))

    out.append(r"""\section{SƠ ĐỒ LỚP MỨC PHÂN TÍCH}
Sơ đồ lớp mức phân tích biểu diễn cấu trúc tĩnh các khái niệm nghiệp vụ cốt lõi của Hệ thống Quản lý Phòng trọ X ở mức độc lập công nghệ (chưa gắn kiểu dữ liệu lập trình, khóa ngoại hay lớp lưu trữ kỹ thuật). Sơ đồ thể hiện quan hệ kế thừa bốn vai trò từ lớp cơ sở \textit{NguoiDung}, bổ sung lớp \textit{BangGiaDichVu}, cùng tên quan hệ và bản số ở các đầu liên kết (Hình~\ref{fig:hinh215}).
""")
    out.append(fig_landscape(
        os.path.join(DIAG_DIR, "Hinh_2_15_SoDoLop_PhanTich.png"),
        "Sơ đồ lớp mức phân tích của Hệ thống Quản lý Phòng trọ X",
        label="fig:hinh215"
    ))

    out.append(r"""\section{KẾT CHƯƠNG}
Chương 2 đã mô hình hóa nghiệp vụ và chức năng Hệ thống Quản lý Phòng trọ X từ sơ đồ Use-Case nghiệp vụ (Hình~\ref{fig:hinh21}), các bảng đặc tả và sơ đồ hoạt động (Bảng~\ref{tab:buc1}--\ref{tab:buc6}, Hình~\ref{fig:hinh22}--\ref{fig:hinh213}) đến mô hình Use-Case hệ thống (Hình~\ref{fig:hinh214}, Bảng~\ref{tab:uccat}--\ref{tab:uc15}) và sơ đồ lớp mức phân tích (Hình~\ref{fig:hinh215}). Các mô hình này là cơ sở cho giai đoạn thiết kế kỹ thuật ở Chương 3.
""")

    # ================= CHƯƠNG 3 =================
    out.append(r"""\chapter{THIẾT KẾ HỆ THỐNG}

\section{GIỚI THIỆU}
Từ các mô hình phân tích ở Chương 2, Chương 3 trình bày thiết kế kỹ thuật gồm mô hình dữ liệu quan hệ, các ràng buộc toàn vẹn, thiết kế giao diện Web, sơ đồ lớp ở mức thiết kế và thiết kế chi tiết theo kiến trúc 3 tầng cho toàn bộ 15 ca sử dụng hệ thống.

\section{THIẾT KẾ CSDL}
\subsection{Mô hình dữ liệu quan hệ}
Dựa trên lý thuyết cơ sở dữ liệu quan hệ [3], [4], [5], nhóm chuyển đổi Sơ đồ lớp mức phân tích (Hình~\ref{fig:hinh215}) sang lược đồ dữ liệu quan hệ trên PostgreSQL 16 [9] theo hai quy tắc chính:
\begin{enumerate}
  \item \textbf{Chuyển đổi lớp thực thể sang quan hệ:} Mỗi lớp nghiệp vụ có cấu trúc cố định được thiết kế thành một bảng quan hệ với khóa chính tự tăng {\small\texttt{id}} và các mã nghiệp vụ duy nhất (như {\small\texttt{room\_\allowbreak{}code}}, {\small\texttt{contract\_\allowbreak{}code}}, {\small\texttt{invoice\_\allowbreak{}code}}, {\small\texttt{ticket\_\allowbreak{}code}}, {\small\texttt{task\_\allowbreak{}code}}).
  \item \textbf{Chuyển đổi quan hệ liên kết:} Đưa khóa chính phía 1 làm khóa ngoại phía nhiều ({\small\texttt{room\_\allowbreak{}id}}, {\small\texttt{contract\_\allowbreak{}id}}, {\small\texttt{tenant\_\allowbreak{}id}}, {\small\texttt{staff\_\allowbreak{}id}}, {\small\texttt{technician\_\allowbreak{}id}}, {\small\texttt{booking\_\allowbreak{}id}}, {\small\texttt{utility\_\allowbreak{}reading\_\allowbreak{}id}}, {\small\texttt{billed\_\allowbreak{}invoice\_\allowbreak{}id}}). Các cột có hậu tố {\small\texttt{*\_\allowbreak{}key}} chỉ lưu định danh tệp hình ảnh, tách khỏi bảng giao dịch; kiến trúc lưu trữ mở rộng cho tệp nhị phân và nhật ký phi cấu trúc được trình bày tại Mục~4.1.
\end{enumerate}

\noindent\textbf{Lược đồ cơ sở dữ liệu quan hệ tổng quát (PK gạch chân in đậm, FK \textit{\#} in nghiêng):}\\[4pt]
""")
    schemas = [
        ("users", [("id", "PK"), ("username", ""), ("password_hash", ""), ("full_name", ""), ("phone", ""), ("email", ""), ("cccd", ""), ("role", ""), ("managed_floor", ""), ("base_salary", ""), ("is_active", ""), ("is_deleted", ""), ("deleted_at", ""), ("created_at", "")]),
        ("rooms", [("id", "PK"), ("room_code", ""), ("room_name", ""), ("floor", ""), ("area_m2", ""), ("base_rent", ""), ("status", ""), ("preparing_since", ""), ("public_image_key", ""), ("cleaning_evidence_key", ""), ("description", ""), ("updated_at", "")]),
        ("service_prices", [("id", "PK"), ("service_code", ""), ("service_name", ""), ("unit", ""), ("unit_price", ""), ("is_active", ""), ("updated_by", "FK"), ("updated_at", "")]),
        ("bookings", [("id", "PK"), ("room_id", "FK"), ("tenant_id", "FK"), ("assigned_staff_id", "FK"), ("guest_name", ""), ("guest_phone", ""), ("guest_email", ""), ("visit_date", ""), ("note", ""), ("status", ""), ("viewing_note", ""), ("viewed_at", ""), ("tenant_info_json", ""), ("submitted_info_at", ""), ("processed_by", "FK"), ("expires_at", ""), ("cancel_reason", ""), ("created_at", "")]),
        ("contracts", [("id", "PK"), ("contract_code", ""), ("room_id", "FK"), ("tenant_id", "FK"), ("staff_id", "FK"), ("booking_id", "FK"), ("start_date", ""), ("end_date", ""), ("monthly_rent", ""), ("deposit_amount", ""), ("status", ""), ("requested_date", ""), ("request_reason", ""), ("checkin_evidence_key", ""), ("checkout_evidence_key", ""), ("damage_fee", ""), ("external_cleaning_fee", ""), ("unpaid_debt", ""), ("deposit_refund", ""), ("tenant_owe_more", ""), ("checkout_requested_by", "FK"), ("checkout_note", ""), ("stamped_by", "FK"), ("stamped_at", ""), ("terminated_at", ""), ("created_at", "")]),
        ("utility_readings", [("id", "PK"), ("room_id", "FK"), ("contract_id", "FK"), ("billing_month", ""), ("old_electric", ""), ("new_electric", ""), ("old_water", ""), ("new_water", ""), ("meter_photo_key", ""), ("recorded_by", "FK"), ("recorded_at", "")]),
        ("invoices", [("id", "PK"), ("invoice_code", ""), ("contract_id", "FK"), ("room_id", "FK"), ("tenant_id", "FK"), ("utility_reading_id", "FK"), ("billing_month", ""), ("due_date", ""), ("total_amount", ""), ("status", ""), ("void_reason", ""), ("voided_by", "FK"), ("voided_at", ""), ("remind_count", ""), ("last_reminded_at", ""), ("payment_method", ""), ("issued_by", "FK"), ("created_at", ""), ("paid_at", "")]),
        ("invoice_items", [("id", "PK"), ("invoice_id", "FK"), ("item_type", ""), ("description", ""), ("quantity", ""), ("unit_price", ""), ("amount", "")]),
        ("payments", [("id", "PK"), ("invoice_id", "FK"), ("tenant_id", "FK"), ("amount", ""), ("payment_method", ""), ("transaction_ref", ""), ("receipt_image_key", ""), ("status", ""), ("reconciled_by", "FK"), ("reconcile_note", ""), ("submitted_at", ""), ("reconciled_at", "")]),
        ("maintenance_tickets", [("id", "PK"), ("ticket_code", ""), ("room_id", "FK"), ("contract_id", "FK"), ("tenant_id", "FK"), ("assigned_staff_id", "FK"), ("technician_id", "FK"), ("title", ""), ("description", ""), ("priority", ""), ("status", ""), ("estimated_cost", ""), ("approved_cost", ""), ("cost_bearer", ""), ("billed_invoice_id", "FK"), ("issue_photo_key", ""), ("completion_photo_key", ""), ("approved_completion_by", "FK"), ("approved_completion_note", ""), ("completed_at", ""), ("confirmed_at", ""), ("created_at", ""), ("updated_at", "")]),
        ("staff_tasks", [("id", "PK"), ("task_code", ""), ("title", ""), ("description", ""), ("room_id", "FK"), ("assigned_to", "FK"), ("created_by", "FK"), ("due_date", ""), ("status", ""), ("evidence_key", ""), ("created_at", ""), ("updated_at", "")]),
        ("staff_salaries", [("id", "PK"), ("staff_id", "FK"), ("salary_month", ""), ("base_salary", ""), ("bonus", ""), ("deduction", ""), ("net_salary", ""), ("payment_method", ""), ("status", ""), ("note", ""), ("paid_by", "FK"), ("paid_at", ""), ("created_at", "")]),
    ]
    out.append("{\\small\n")
    for tn, cols in schemas:
        out.append(schema_line(tn, cols))
    out.append("}\n")

    out.append(r"""Để dễ đọc tên cột và từng đường khóa ngoại, mô hình dữ liệu quan hệ PostgreSQL 16 được tách thành hai sơ đồ: nhóm bảng Lưu trú, Phòng và Quản trị (Hình~\ref{fig:hinh31}) và nhóm bảng Điện nước, Thanh toán và Bảo trì (Hình~\ref{fig:hinh32}).
""")
    out.append(fig_landscape(
        os.path.join(DIAG_DIR, "Hinh_3_1_MoHinhDuLieuQuanHe_Phan1.png"),
        "Mô hình dữ liệu quan hệ PostgreSQL 16 -- Phần 1: Nhóm Lưu trú, Phòng và Quản trị",
        label="fig:hinh31"
    ))
    out.append(fig_landscape(
        os.path.join(DIAG_DIR, "Hinh_3_2_MoHinhDuLieuQuanHe_Phan2.png"),
        "Mô hình dữ liệu quan hệ PostgreSQL 16 -- Phần 2: Nhóm Điện nước, Thanh toán và Bảo trì",
        label="fig:hinh32"
    ))

    # ================= 3.2.2 RÀNG BUỘC TOÀN VẸN (6 RBTV thuần quan hệ, dấu nháy đúng chiều!) =================
    out.append(r"""\subsection{Ràng buộc toàn vẹn}
Theo nguyên tắc đặc tả ràng buộc toàn vẹn [3], [4] (không lặp lại khóa chính, khóa ngoại; các ràng buộc miền giá trị cùng dạng được gộp mô tả đại diện tại RB1), cơ sở dữ liệu quan hệ xác định các ràng buộc toàn vẹn nghiệp vụ cốt lõi tại Bảng~\ref{tab:rb1}--\ref{tab:rb6}. Quy tắc nhất quán tệp đính kèm với kho đối tượng và quy tắc cảnh báo thời gian chờ phòng được trình bày ở Chương~4 vì thuộc tầng ứng dụng và hiển thị.
""")

    out.append(make_rbtv_table(
        "Đặc tả RBTV RB1 (Miền giá trị, trạng thái, khóa cứng vai trò và duy nhất SĐT)",
        "RB1: Ràng buộc miền giá trị, tập trạng thái nghiệp vụ, duy nhất số điện thoại và thứ tự nội bộ",
        "Các thuộc tính số lượng, diện tích, tiền thuê, lương phải dương hoặc không âm; vai trò tài khoản khóa cứng sau khi tạo; mỗi số điện thoại chuẩn hóa chỉ thuộc tối đa một tài khoản đang tồn tại; nhân viên chỉ được gán tầng từ 1 đến 4; trạng thái các bảng thuộc đúng tập giá trị quy định; ngày kết thúc hợp đồng lớn hơn ngày bắt đầu và chỉ số mới không nhỏ hơn chỉ số cũ.",
        "users, rooms, bookings, contracts, invoices, payments, utility_readings, staff_tasks, staff_salaries",
        [
            r"(1) $\forall u \in \mathrm{users}:\ u.\mathrm{role} \in \{\text{‘tenant’}, \text{‘staff’}, \text{‘technician’}, \text{‘landlord’}\}$ (bất biến qua trigger)",
            r"$\quad \wedge\ (u.\mathrm{managed\_floor} = \mathrm{NULL} \vee u.\mathrm{managed\_floor} \in \{1, 2, 3, 4\})$",
            r"(2) $\forall u_1, u_2 \in \mathrm{users}\ (\neg\mathrm{is\_deleted}):\ \mathrm{digits}(u_1.\mathrm{phone}) = \mathrm{digits}(u_2.\mathrm{phone}) \Rightarrow u_1.\mathrm{id} = u_2.\mathrm{id}$",
            r"(3) $\forall r \in \mathrm{rooms}:\ (r.\mathrm{floor} \ge 1) \wedge (r.\mathrm{area\_m2} > 0) \wedge (r.\mathrm{base\_rent} > 0)$",
            r"$\quad \wedge\ (r.\mathrm{status} \in \{\text{‘TRONG’}, \text{‘DANG\_GIU\_CHO’},$",
            r"$\qquad \text{‘DANG\_THUE’}, \text{‘DANG\_CHUAN\_BI’}\})$",
            r"(4) $\forall b \in \mathrm{bookings}:\ b.\mathrm{status} \in \{\text{‘CHO\_DUYET’}, \text{‘KHACH\_CHOT\_PHONG’},$",
            r"$\qquad \text{‘CHO\_CHU\_DONG\_DAU’}, \text{‘DA\_DUYET’}, \text{‘TU\_CHOI’}, \text{‘HUY’}\}$",
            r"(5) $\forall p \in \mathrm{payments}:\ p.\mathrm{payment\_method} \in \{\text{‘ONLINE’}, \text{‘CASH’}\}$",
            r"(6) $\forall c \in \mathrm{contracts}:\ (c.\mathrm{end\_date} > c.\mathrm{start\_date}) \wedge (c.\mathrm{monthly\_rent} > 0) \wedge (c.\mathrm{deposit\_amount} \ge 0)$",
            r"(7) $\forall m \in \mathrm{utility\_readings}:\ (m.\mathrm{new\_electric} \ge m.\mathrm{old\_electric} \ge 0) \wedge (m.\mathrm{new\_water} \ge m.\mathrm{old\_water} \ge 0)$",
            r"(8) $\forall s \in \mathrm{staff\_salaries}:\ s.\mathrm{base\_salary} \ge 0 \wedge s.\mathrm{bonus} \ge 0 \wedge s.\mathrm{deduction} \ge 0 \wedge s.\mathrm{net\_salary} \ge 0$",
        ],
        [
            ("users", "+", "−", "+ (phone, managed_floor, is_deleted; khóa role)"),
            ("rooms", "+", "−", "+ (floor, area_m2, base_rent, status)"),
            ("bookings", "+", "−", "+ (status)"),
            ("contracts", "+", "−", "+ (start_date, end_date, monthly_rent, deposit_amount)"),
            ("utility_readings", "+", "−", "+ (old_electric, new_electric, old_water, new_water)"),
            ("payments", "+", "−", "+ (payment_method, amount)"),
            ("staff_salaries", "+", "−", "+ (base_salary, bonus, deduction, net_salary)"),
        ], label="tab:rb1"
    ))

    out.append(make_rbtv_table(
        "Đặc tả RBTV RB2 (Chống ký trùng hợp đồng hiệu lực trên cùng phòng)",
        "RB2: Ràng buộc liên bộ bảo đảm mỗi phòng có tối đa một hợp đồng đang hiệu lực",
        "Hai hợp đồng phân biệt bất kỳ của cùng một phòng không được đồng thời nằm trong tập trạng thái đang hiệu lực {‘ACTIVE’, ‘EXTEND_REQUESTED’, ‘CHECKOUT_REQUESTED’, ‘CHECKOUT_PENDING_APPROVAL’}.",
        "contracts",
        [
            r"$\forall c_1, c_2 \in \mathrm{contracts}:\ (c_1.\mathrm{id} \neq c_2.\mathrm{id} \wedge c_1.\mathrm{room\_id} = c_2.\mathrm{room\_id}$",
            r"$\quad \wedge\ c_1.\mathrm{status} \in \{\text{‘ACTIVE’}, \text{‘EXTEND\_REQUESTED’},$",
            r"$\qquad \text{‘CHECKOUT\_REQUESTED’}, \text{‘CHECKOUT\_PENDING\_APPROVAL’}\})$",
            r"$\quad \Rightarrow c_2.\mathrm{status} = \text{‘TERMINATED’}$",
        ],
        [
            ("contracts", "+", "−", "+ (room_id, status)"),
        ], label="tab:rb2"
    ))

    out.append(make_rbtv_table(
        "Đặc tả RBTV RB3 (Tính duy nhất kỳ chốt và tổng tiền hóa đơn)",
        "RB3: Ràng buộc liên bộ về tính duy nhất kỳ chốt và tổng tiền hóa đơn",
        "Mỗi phòng chỉ được chốt tối đa một bản ghi chỉ số trong cùng một kỳ billing_month. Tổng tiền của mỗi hóa đơn phải bằng tổng thành tiền các dòng chi tiết invoice_items thuộc hóa đơn đó.",
        "utility_readings, invoices, invoice_items",
        [
            r"(1) $\forall u_1, u_2 \in \mathrm{utility\_readings}:\ (u_1.\mathrm{id} \neq u_2.\mathrm{id} \wedge u_1.\mathrm{room\_id} = u_2.\mathrm{room\_id})$",
            r"$\quad \Rightarrow (u_1.\mathrm{billing\_month} \neq u_2.\mathrm{billing\_month})$",
            r"(2) $\forall \mathrm{inv} \in \mathrm{invoices}:\ \mathrm{inv}.\mathrm{total\_amount} = \sum\limits_{\substack{\mathrm{it} \in \mathrm{invoice\_items} \\ \mathrm{it}.\mathrm{invoice\_id} = \mathrm{inv}.\mathrm{id}}} \mathrm{it}.\mathrm{amount}$",
        ],
        [
            ("utility_readings", "+", "−", "+ (room_id, billing_month)"),
            ("invoices", "+", "−", "+ (total_amount)"),
            ("invoice_items", "+", "+", "+ (invoice_id, amount)"),
        ], label="tab:rb3"
    ))

    out.append(make_rbtv_table(
        "Đặc tả RBTV RB4 (Bất biến lịch sử giao dịch tài chính và chỉ số công tơ)",
        "RB4: Ràng buộc bảo toàn lịch sử bất biến đối với chứng từ tài chính",
        "Không cho phép xóa vật lý bất kỳ bản ghi nào đã phát sinh trong các bảng hóa đơn, giao dịch thanh toán và chỉ số điện nước đã chốt.",
        "invoices, payments, utility_readings",
        [
            r"$\forall t \in \{\mathrm{invoices}, \mathrm{payments}, \mathrm{utility\_readings}\},\ \forall x \in t_{\text{trước}}:\ x \in t_{\text{sau}}$",
        ],
        [
            ("invoices", "−", "+", "−"),
            ("payments", "−", "+", "−"),
            ("utility_readings", "−", "+", "−"),
        ], label="tab:rb4"
    ))

    out.append(make_rbtv_table(
        "Đặc tả RBTV RB5 (Liên quan hệ về vai trò Kỹ thuật viên trên phiếu bảo trì)",
        "RB5: Ràng buộc liên quan hệ bảo đảm người được giao sửa chữa là Kỹ thuật viên",
        "Mọi phiếu bảo trì khi đã được gán technician_id khác rỗng phải tham chiếu đến một tài khoản người dùng đang có vai trò là ‘technician’.",
        "users, maintenance_tickets",
        [
            r"$\forall mt \in \mathrm{maintenance\_tickets}\ (mt.\mathrm{technician\_id} \neq \mathrm{NULL}):$",
            r"$\quad \exists u \in \mathrm{users}\ (u.\mathrm{id} = mt.\mathrm{technician\_id} \wedge u.\mathrm{role} = \text{‘technician’})$",
        ],
        [
            ("users", "−", "+", "+ (role)"),
            ("maintenance_tickets", "+", "−", "+ (technician_id)"),
        ], label="tab:rb5"
    ))

    out.append(make_rbtv_table(
        "Đặc tả RBTV RB6 (Điều kiện gạch nợ hóa đơn theo tổng thanh toán đã xác nhận)",
        "RB6: Ràng buộc liên quan hệ về đối soát thanh toán và trạng thái hóa đơn",
        "Một hóa đơn được đặt trạng thái ‘DA_THANH_TOAN’ khi và chỉ khi tổng số tiền của các giao dịch thanh toán mang trạng thái ‘DA_XAC_NHAN’ thuộc hóa đơn đó đạt tối thiểu tổng tiền hóa đơn.",
        "invoices, payments",
        [
            r"$\forall \mathrm{inv} \in \mathrm{invoices}:\ \Big(\sum\limits_{\substack{p \in \mathrm{payments},\ p.\mathrm{invoice\_id}=\mathrm{inv}.\mathrm{id} \\ p.\mathrm{status}=\text{‘DA\_XAC\_NHAN’}}} p.\mathrm{amount} \ge \mathrm{inv}.\mathrm{total\_amount}\Big) \Leftrightarrow \mathrm{inv}.\mathrm{status} = \text{‘DA\_THANH\_TOAN’}$",
        ],
        [
            ("invoices", "+", "−", "+ (status, total_amount)"),
            ("payments", "+", "+", "+ (amount, status)"),
        ], label="tab:rb6"
    ))

    # ================= 3.3 THIẾT KẾ GIAO DIỆN =================
    out.append(r"""\section{THIẾT KẾ GIAO DIỆN HỆ THỐNG}
Giao diện Web được thiết kế lại hướng tới Chủ trọ và người dùng không chuyên theo năm nguyên tắc chính:
\begin{enumerate}
  \item \textbf{Giao diện cân đối, dễ đọc:} Nội dung chính mặc định 15~px, nhãn phụ 13~px, nút bấm và ô nhập tối thiểu cao 40~px, thanh menu trái gọn 236~px; tích hợp thanh chỉnh cỡ chữ {\small\texttt{A− / A / A+}} (4 mức) và chế độ tương phản cao trên thanh tiêu đề.
  \item \textbf{Không lộ thuật ngữ kỹ thuật:} Toàn bộ mã ca sử dụng, mã màn hình, tên cơ sở dữ liệu và dữ liệu JSON thô đều được ẩn khỏi giao diện người dùng; mọi trạng thái, nhật ký và thông báo lỗi được diễn đạt bằng tiếng Việt đời thường kèm biểu tượng trực quan.
  \item \textbf{Kéo--thả trực quan kèm phương án bấm chuột:} Hỗ trợ kéo--thả ở sắp xếp công việc nhân viên, điều phối thợ sửa chữa, xác nhận biên lai thu tiền, gán khách giữ chỗ, sắp xếp tầng phụ trách nhân viên và tải ảnh. Mọi thao tác kéo--thả đều có nút bấm dự phòng trên ngăn kéo chi tiết.
  \item \textbf{An toàn khi thao tác:} Các thao tác ảnh hưởng tài chính hoặc quyền hạn đều có hộp thoại xác nhận rõ ràng (hiển thị giá cũ--mới, tiền hoàn cọc hoặc ảnh biên lai phóng to) và hỗ trợ hoàn tác khi kéo nhầm thẻ công việc.
  \item \textbf{Điều hướng cố định theo vai trò kèm số đếm tự động:} Thanh menu trái chỉ hiển thị đúng chức năng từng vai trò, trong đó mục việc cần làm luôn đặt ở \textbf{vị trí đầu tiên} kèm huy hiệu (badge) tự giảm sau mỗi thao tác hoàn tất: Chủ trọ gồm 7 mục (\textit{Hôm nay cần làm, Phòng \& Bảng giá, Hợp đồng \& Đóng dấu, Duyệt chi phí sửa, Lương nhân viên, Tài khoản \& Nhân sự, Giao việc nhân viên}), Nhân viên vận hành gồm 5 mục (\textit{Cần làm hôm nay, Dẫn xem \& Dọn phòng, Điện nước \& Thu tiền, Điều phối \& Duyệt sửa, Việc được giao}), Kỹ thuật viên gồm 2 mục (\textit{Cần làm hôm nay, Việc sửa chữa}), Người thuê trọ gồm 4 mục (\textit{Hóa đơn của tôi, Hợp đồng của tôi, Báo sửa chữa, Tìm phòng \& Giữ chỗ}) và khách công khai dùng giao diện cửa hàng phòng trống không hiển thị thanh menu trái.
\end{enumerate}

Danh mục màn hình giao diện Web tương ứng các Use-Case hệ thống (UC01--UC15) được tổng hợp tại Bảng~\ref{tab:ui} (giữ mã học thuật {\small\texttt{MH...}} để đối chiếu thiết kế và bổ sung tên hiển thị thân thiện trên ứng dụng). Các giao diện được trình bày từ Mục~3.3.1 đến Mục~3.3.15 (Hình~\ref{fig:ui01}--\ref{fig:ui15c}).
""")
    ui_items = [
        ("UC01", "MHDatGiuCho", "Xem phòng trống", ["MH01_MHDatGiuCho.png"],
         "Xem 4 phòng trống (mỗi tầng 1 phòng) và đặt lịch xem.",
         "Giao diện công khai không có thanh menu trái; lọc phòng theo trạng thái hoặc giá tối đa, hiển thị 4 ảnh phòng minh họa sạch không chữ đè và đặt lịch hẹn xem phòng trực tiếp."),
        ("UC02", "MHDangNhap", "Đăng nhập / Đăng ký", ["MH02_MHDangNhap.png"],
         "Đăng nhập phân quyền và đăng ký 1 SĐT/1 tài khoản.",
         "Giao diện chữ lớn có nút hiện/ẩn mật khẩu, gỡ bỏ hoàn toàn nút chuyển nhanh tài khoản thử nghiệm; tích hợp trang đăng ký khóa cứng vai trò Người thuê trọ."),
        ("UC03", "MHLapHopDong", "Hợp đồng \\& Đóng dấu", ["MH03_MHLapHopDong.png"],
         "Chủ trọ đóng dấu hồ sơ khách đã chốt và điền đủ.",
         "Hiển thị danh sách hồ sơ khách đã được nhân viên tầng dẫn xem, khách đã điền đủ CCCD/địa chỉ/ngày thuê chờ Chủ trọ bấm Đóng dấu xác nhận kích hoạt hợp đồng."),
        ("UC04", "MHHopDongCuaToi", "Hợp đồng của tôi", ["MH04_MHHopDongCuaToi.png"],
         "Xem hợp đồng và gửi yêu cầu gia hạn/trả phòng.",
         "Người thuê trọ xem thẻ hợp đồng của riêng mình, phóng to ảnh bàn giao và gửi yêu cầu gia hạn hoặc báo trả phòng."),
        ("UC05", "MHThanhLyTraPhong", "Gia hạn \\& Trả phòng", ["MH05_MHThanhLyTraPhong.png"],
         "Chủ trọ duyệt gia hạn và thanh lý trừ công nợ.",
         "Chủ trọ duyệt gia hạn và thanh lý trả phòng tự động khấu trừ công nợ hóa đơn còn tồn đọng để tính hoàn cọc (hoặc phần khách cần nộp thêm)."),
        ("UC06", "MHChotDienNuoc", "Ghi điện nước", ["MH06_MHChotDienNuoc.png"],
         "NV tầng chọn phòng, tự tính tiền và chụp ảnh đồng hồ.",
         "Nhân viên chỉ thấy các phòng thuộc tầng phụ trách; nhập chỉ số mới tự động tính tiêu thụ, thành tiền và bắt buộc tải ảnh công tơ qua vùng kéo--thả."),
        ("UC07", "MHHoaDonCuaToi", "Hóa đơn của tôi", ["MH07_MHHoaDonCuaToi.png"],
         "Thanh toán Online (VietQR) hoặc báo Tiền mặt.",
         "Người thuê xem chi tiết từng khoản thu, phóng to ảnh đồng hồ, chọn thanh toán chuyển khoản VietQR (tải ảnh biên lai) hoặc báo nộp Tiền mặt."),
        ("UC08", "MHDoiSoatThuNgan", "Thu tiền \\& Nhắc nợ", ["MH08_MHDoiSoatThuNgan.png"],
         "Xác nhận Online/Tiền mặt và nhắc đóng tiền trực tiếp.",
         "Bảng 3 cột theo tầng phụ trách: Chờ đóng tiền/Quá hạn (có nút Nhắc đóng tiền trực tiếp, Thu tiền mặt và Đã nhận CK), Đã nộp biên lai (xác nhận Online và Tiền mặt) và Đã thu tiền."),
        ("UC09", "MHBaoTriKhachThue", "Báo sửa chữa", ["MH09_MHBaoTriKhachThue.png"],
         "Gửi báo sự cố kèm ảnh và theo dõi tiến độ.",
         "Người thuê gửi ảnh sự cố qua vùng kéo--thả và theo dõi trạng thái xử lý theo thời gian thực."),
        ("UC10", "MHDieuPhoiBaoTri", "Điều phối \\& Duyệt sửa", ["MH10_MHDieuPhoiBaoTri.png"],
         "NV tầng giao thợ và duyệt kết quả sau sửa.",
         "Thanh phân công Kỹ thuật viên bố trí gọn phía trên 4 cột Kanban không tràn ngang; nhân viên tầng điều phối thợ và bấm duyệt hoàn thành khi thợ tải ảnh xong."),
        ("UC11", "MHXuLyKyThuat", "Việc sửa chữa", ["MH11_MHXuLyKyThuat.png"],
         "Khảo sát, lập báo giá vật tư và tải ảnh xong.",
         "Kỹ thuật viên chỉ thấy phiếu được giao cho mình, lập bảng vật tư động có tổng tiền rõ ràng và tải ảnh hoàn thành chờ nhân viên duyệt."),
        ("UC12", "MHDuyetChiPhiBaoTri", "Duyệt chi phí sửa", ["MH12_MHDuyetChiPhiBaoTri.png"],
         "Thẻ báo giá lớn và chọn bên chịu phí.",
         "Mỗi báo giá hiển thị thành một thẻ lớn gồm ảnh sự cố, bảng vật tư, tổng dự toán nổi bật và 3 nút lớn: Đồng ý (Chủ trọ trả), Đồng ý (Khách chịu phí) và Từ chối."),
        ("UC13", "MHQuanTriHeThong", "Phòng, Giá, Lương \\& NS", ["MH13a_DanhMucPhong.png", "MH13b_BangGiaPhanQuyen.png", "MH13c_LuongNhanVien.png"],
         "Sơ đồ 4 tầng × 4 phòng, phân tầng, xóa TK, trả lương.",
         "Gồm sơ đồ 16 phòng chia theo 4 tầng (Hình~\\ref{fig:ui13a}), màn hình Tài khoản \\& Nhân sự cho phép sắp xếp tầng quản lý và xóa tài khoản khách (Hình~\\ref{fig:ui13b}), cùng màn hình thanh toán lương nhân viên dạng thẻ gọn (Hình~\\ref{fig:ui13c})."),
        ("UC14", "MHCongViecVanHanh", "Giao việc nhân viên", ["MH14_MHCongViecVanHanh.png", "MH14b_TheoNhanVien.png"],
         "Bảng Kanban 4 cột và chế độ Theo nhân viên.",
         "Chủ trọ kéo mẫu việc hay làm hoặc bấm Giao việc mới theo tầng; có 2 chế độ: kéo thẻ đổi trạng thái trên 4 cột (Hình~\\ref{fig:ui14a}) và xem theo nhân viên kèm thanh mức tải (Hình~\\ref{fig:ui14b})."),
        ("UC15", "MHDashboardVaTraCuu", "Hôm nay cần làm", ["MH15a_TongQuanCanhBao.png", "MH15b_TraCuuNhatKy.png", "MH_CanLamHomNay_Staff.png"],
         "Đầu menu Chủ trọ/NV/KTV kèm badge tự động.",
         "Chủ trọ xem mục Hôm nay cần làm, doanh thu, chi phí lương, cảnh báo 48 giờ và biểu đồ SVG (Hình~\\ref{fig:ui15a}); tìm kiếm hồ sơ hợp nhất (Hình~\\ref{fig:ui15b}); Nhân viên và Kỹ thuật viên có màn hình Cần làm hôm nay riêng (Hình~\\ref{fig:ui15c})."),
    ]
    # Use dynamic \ref labels for exact figure numbers in Bảng 3.7
    ui_table_rows = []
    for i, r in enumerate(ui_items):
        if len(r[3]) == 1:
            img_ref = f"Hình~\\ref{{fig:ui{i+1:02d}}}"
        elif len(r[3]) == 2:
            img_ref = f"Hình~\\ref{{fig:ui{i+1:02d}a}}--\\ref{{fig:ui{i+1:02d}b}}"
        else:
            img_ref = f"Hình~\\ref{{fig:ui{i+1:02d}a}}--\\ref{{fig:ui{i+1:02d}c}}"
        ui_table_rows.append(
            f"{tex_esc(r[0])} & {tex_esc(r[1])} & {r[2]} & {img_ref} & {tex_esc(r[4])} \\\\ \\hline"
        )
    out.append(
        "{\\footnotesize\n"
        "\\renewcommand{\\arraystretch}{1.15}\n"
        "\\setlength{\\LTpre}{5pt}\\setlength{\\LTpost}{7pt}\n"
        "\\begin{longtable}{|p{1.05cm}|p{2.95cm}|p{2.4cm}|p{2.2cm}|p{4.6cm}|}\n"
        "  \\caption{Danh mục màn hình giao diện Hệ thống Quản lý Phòng trọ X}\\label{tab:ui} \\\\\n"
        "  \\hline\n"
        "  \\rowcolor{tblhdr} \\textbf{UC} & \\textbf{Mã thiết kế} & \\textbf{Tên hiển thị} & \\textbf{Ảnh} & \\textbf{Chức năng chính} \\\\ \\hline\n"
        "  \\endfirsthead\n"
        "  \\multicolumn{5}{l}{\\textit{(Tiếp theo) Danh mục màn hình giao diện Hệ thống Quản lý Phòng trọ X}} \\\\\n"
        "  \\hline\n"
        "  \\rowcolor{tblhdr} \\textbf{UC} & \\textbf{Mã thiết kế} & \\textbf{Tên hiển thị} & \\textbf{Ảnh} & \\textbf{Chức năng chính} \\\\ \\hline\n"
        "  \\endhead\n"
        "  \\hline\n\\endfoot\n\\hline\n\\endlastfoot\n"
        + "\n".join(ui_table_rows)
        + "\n\\end{longtable}\n}\n"
    )

    for i, (uc, mh, disp_name, fnames, short_desc, detail_desc) in enumerate(ui_items):
        out.append("\\needspace{7.8cm}\n")
        out.append(f"\\subsection{{{uc} -- Màn hình {tex_esc(mh)} ({disp_name})}}\n")
        detail_tex = detail_desc.replace("~\\\\ref", "~\\ref") if "\\\\ref" in detail_desc else detail_desc
        out.append(f"{detail_tex}\\par\\vspace{{3pt}}\n")
        if len(fnames) == 1:
            rp = rel_path(os.path.join(SHOT_DIR, fnames[0]))
            out.append(
                "\\begin{figure}[H]\n"
                "  \\centering\n"
                f"  \\includegraphics[width=0.96\\textwidth,height=0.38\\textheight,keepaspectratio]{{{rp}}}\n"
                f"  \\caption{{Giao diện màn hình {tex_esc(mh)} ({uc} -- {disp_name})}}\\label{{fig:ui{i+1:02d}}}\n"
                "\\end{figure}\n"
            )
        else:
            if uc == "UC13":
                sub_labels = [
                    ("a", "Phần 1 -- Sơ đồ 16 phòng (4 tầng × 4 phòng)"),
                    ("b", "Phần 2 -- Phân tầng nhân viên và xóa tài khoản khách"),
                    ("c", "Phần 3 -- Thanh toán lương nhân viên (MHLuongNhanVien)"),
                ]
            elif uc == "UC14":
                sub_labels = [("a", "Chế độ 1 -- Bảng Kanban 4 cột kéo--thả"), ("b", "Chế độ 2 -- Xem theo nhân viên và thanh mức tải")]
            else:
                sub_labels = [
                    ("a", "Phần 1 -- Hôm nay cần làm (Chủ trọ), chi phí lương và cảnh báo"),
                    ("b", "Phần 2 -- Tìm kiếm hồ sơ trực quan"),
                    ("c", "Phần 3 -- Màn hình Cần làm hôm nay (Nhân viên tầng 1)"),
                ]
            for (suffix, sdesc), fn in zip(sub_labels, fnames):
                rp = rel_path(os.path.join(SHOT_DIR, fn))
                out.append(
                    "\\begin{figure}[H]\n"
                    "  \\centering\n"
                    f"  \\includegraphics[width=0.96\\textwidth,height=0.39\\textheight,keepaspectratio]{{{rp}}}\n"
                    f"  \\caption{{Giao diện màn hình {tex_esc(mh)} ({uc}) -- {tex_esc(sdesc)}}}\\label{{fig:ui{i+1:02d}{suffix}}}\n"
                    "\\end{figure}\n"
                )

    # ================= 3.4 SƠ ĐỒ LỚP MỨC THIẾT KẾ =================
    out.append(r"""\section{SƠ ĐỒ LỚP Ở MỨC THIẾT KẾ}
Từ Sơ đồ lớp mức phân tích (Hình~\ref{fig:hinh215}) và Mô hình dữ liệu quan hệ (Hình~\ref{fig:hinh31}--\ref{fig:hinh32}), nhóm tinh chỉnh thành Sơ đồ lớp ở mức thiết kế (Hình~\ref{fig:hinh318}) theo các nguyên tắc hướng đối tượng [6], [7]:
\begin{enumerate}
  \item \textbf{Đóng gói dữ liệu:} Chuyển toàn bộ thuộc tính sang phạm vi riêng tư ({\small\texttt{private}} `$-$') và công khai hóa các phương thức giao tiếp ({\small\texttt{public}} `$+$').
  \item \textbf{Gộp lớp kế thừa người dùng:} Bốn lớp con của \textit{NguoiDung} ở mức phân tích (\textit{NguoiThueTro}, \textit{NhanVienVanHanh}, \textit{KyThuatVien}, \textit{ChuTro}) được gộp thành một lớp {\small\texttt{User}} duy nhất với thuộc tính {\small\texttt{role : RoleEnum}}. Thiết kế này tương thích trực tiếp với bảng {\small\texttt{users}} trong cơ sở dữ liệu quan hệ và giúp đơn giản hóa việc xác thực, cấp quyền cũng như phân tầng phụ trách và quản trị tài khoản tại UC13 (vai trò được khóa cứng bằng Trigger).
  \item \textbf{Chuẩn hóa kiểu dữ liệu và tham chiếu:} Chuyển thuộc tính sang kiểu dữ liệu tường minh ({\small\texttt{int}}, {\small\texttt{String}}, {\small\texttt{Decimal}}, {\small\texttt{boolean}}, {\small\texttt{Date}}, {\small\texttt{DateTime}}, {\small\texttt{List<T>}}), hiện thực hóa liên kết bằng tham chiếu đối tượng và tách chi tiết khoản thu {\small\texttt{InvoiceItem}} bằng quan hệ hợp thành Composition ($\blacklozenge$) với {\small\texttt{Invoice}}.
  \item \textbf{Bổ sung các lớp truy cập dữ liệu mở rộng:} Đặt năm lớp truy cập kho dữ liệu phi cấu trúc và lưu trữ tệp ở hàng đáy kèm đường phụ thuộc đi trong hành lang giữa các hàng lớp nhằm tránh chồng cắt.
\end{enumerate}
""")
    out.append(fig_landscape(
        os.path.join(DIAG_DIR, "Hinh_3_18_SoDoLop_ThietKe.png"),
        "Sơ đồ lớp ở mức thiết kế của Hệ thống Quản lý Phòng trọ X",
        label="fig:hinh318"
    ))

    # ================= 3.5 THIẾT KẾ CHỨC NĂNG HỆ THỐNG (ĐỦ 15/15 UC — HÌNH 3.19 → 3.48) =================
    out.append(r"""\section{THIẾT KẾ CHỨC NĂNG HỆ THỐNG}
Toàn bộ 15 ca sử dụng hệ thống (UC01--UC15) đều được thiết kế theo kiến trúc 3 tầng (Giao diện -- Nghiệp vụ -- Truy cập dữ liệu), lần lượt trình bày tại các mục từ 3.5.1 đến 3.5.15 qua các cặp sơ đồ lớp 3 lớp và sơ đồ tuần tự (Hình~\ref{fig:uc01c}--\ref{fig:uc15s}).
""")

    def add_35_pair(uc_num, title, layers_txt, c_img, c_cap, s_img, s_cap, steps):
        code = f"uc{uc_num:02d}"
        out.append(f"\\subsection{{{title}}}\n")
        out.append(f"\\noindent\\textbf{{Phân rã 3 tầng:}} {fmt_prose(layers_txt)}\n\n")
        out.append(fig_portrait(os.path.join(DIAG_DIR, c_img), c_cap, label=f"fig:{code}c", width="0.98\\textwidth", max_h="0.54\\textheight", float_spec="H"))
        out.append(fig_landscape(os.path.join(DIAG_DIR, s_img), s_cap, label=f"fig:{code}s"))
        out.append("\\noindent\\textit{\\textbf{Diễn giải luồng tương tác tuần tự:}}\n\\begin{enumerate}\n")
        for lbl, txt in steps:
            out.append(f"  \\item \\textbf{{{tex_esc(lbl)}}} {fmt_prose(txt)}\n")
        out.append("\\end{enumerate}\n")

    pairs_35 = [
        (1, "Tìm phòng trống và đặt giữ chỗ (UC01 -- Người thuê trọ)",
         "Tầng giao diện gồm lớp biên MHDatGiuCho và MHThongBao. Tầng nghiệp vụ là BookingService gồm listPublicRooms(status, maxPrice) và createBooking(payload). Tầng truy cập dữ liệu gồm RoomDB, BookingDB, MinIOStorage, AuditLogMongoDB và NotificationMongoDB.",
         "Hinh_3_19_UC01_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Tìm phòng trống và đặt giữ chỗ (UC01)",
         "Hinh_3_20_UC01_Sequence.png", "Sơ đồ tuần tự -- Tìm phòng trống và đặt giữ chỗ (UC01)",
         [
             ("Bước 1--8:", "Người thuê trọ lọc phòng trên MHDatGiuCho; BookingService.listPublicRooms(status, maxPrice) truy vấn RoomDB.listAll(), lấy URL ảnh công khai qua MinIOStorage.getPublicUrl() và hiển thị danh sách phòng trống."),
             ("Bước 9--12:", "Người thuê trọ gửi yêu cầu giữ chỗ; BookingService.createBooking(payload) kiểm tra trạng thái phòng qua RoomDB.findById(id, client)."),
             ("Bước 13--14 (nhánh lỗi):", "Nếu phòng không còn ở trạng thái TRONG, hệ thống báo lỗi và MHThongBao hiển thị cảnh báo phòng đã được giữ."),
             ("Bước 15--25 (nhánh thành công):", "Tạo phiếu qua BookingDB.create(), đổi phòng sang DANG_GIU_CHO qua RoomDB.updateStatus(), ghi AuditLogMongoDB, gửi thông báo qua NotificationMongoDB và phản hồi trên MHThongBao."),
         ]),
        (2, "Đăng ký, đăng nhập và xác thực phân quyền (UC02 -- Cả 4 vai trò)",
         "Tầng giao diện gồm MHDangNhap, MHDangKy và MHThongBao. Tầng nghiệp vụ là AuthService với phương thức registerTenant(payload) và login(username, password). Tầng truy cập dữ liệu gồm UserDB và AuditLogMongoDB.",
         "Hinh_3_21_UC02_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Đăng nhập và xác thực phân quyền (UC02)",
         "Hinh_3_22_UC02_Sequence.png", "Sơ đồ tuần tự -- Đăng nhập và xác thực phân quyền (UC02)",
         [
             ("Bước 1--5:", "Khách mới có thể tự đăng ký qua AuthService.registerTenant() với vai trò khóa cứng là tenant và ràng buộc 1 số điện thoại duy nhất (uq_users_normalized_phone). Người dùng đăng nhập qua AuthService.login() gọi UserDB.findByUsername()."),
             ("Bước 6--8 (nhánh lỗi):", "Nếu trùng SĐT, sai mật khẩu hoặc tài khoản bị khóa/đã xóa, hệ thống trả thông báo lỗi tiếng Việt lên MHThongBao."),
             ("Bước 9--13 (nhánh hợp lệ):", "Ghi lượt đăng nhập vào AuditLogMongoDB, cấp JWT, tải số đếm việc cần làm theo thời gian thực và điều hướng tới màn hình đúng vai trò."),
         ]),
        (3, "Quy trình 4 bước: Dẫn xem, chốt phòng và đóng dấu hợp đồng (UC03)",
         "Tầng giao diện gồm MHXuLyYeuCauKhach (NV tầng), MHDatGiuCho (Khách), MHLapHopDong (Chủ trọ) và MHThongBao. Tầng nghiệp vụ là ContractService gồm staffConfirmViewing(), tenantSubmitInfo(), landlordStampContract() và rejectBooking(). Tầng truy cập dữ liệu gồm BookingDB, ContractDB, RoomDB, MinIOStorage, InspectionMongoDB và AuditLogMongoDB.",
         "Hinh_3_23_UC03_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Duyệt/Hủy giữ chỗ và lập hợp đồng (UC03)",
         "Hinh_3_24_UC03_Sequence.png", "Sơ đồ tuần tự -- Duyệt/Hủy giữ chỗ và lập hợp đồng (UC03)",
         [
             ("Bước 1--17 (quy trình 4 bước):", "Sau khi khách hẹn xem phòng trống, NV tầng phụ trách xác nhận khách đồng ý chốt (KHACH_CHOT_PHONG); khách điền đầy đủ CCCD, địa chỉ và ngày thuê (CHO_CHU_DONG_DAU); Chủ trọ kiểm tra và đóng dấu xác nhận kích hoạt hợp đồng (DA_DUYET), chuyển phòng sang DANG_THUE, lưu InspectionMongoDB và ghi AuditLogMongoDB."),
             ("Bước 18--30 (nhánh từ chối / hủy phiếu):", "ContractService.rejectBooking() kiểm tra quyền và tầng phụ trách, cập nhật phiếu sang TU_CHOI, mở lại phòng sang TRONG và ghi nhật ký BOOKING_REJECTED."),
         ]),
        (4, "Xem hợp đồng và gửi yêu cầu gia hạn/trả phòng (UC04 -- Người thuê trọ)",
         "Tầng giao diện gồm MHHopDongCuaToi và MHThongBao. Tầng nghiệp vụ là ContractService gồm listMyContracts(user) và tenantRequestAction(user, id, type, date, reason). Tầng truy cập dữ liệu gồm ContractDB, MinIOStorage, InspectionMongoDB, NotificationMongoDB và AuditLogMongoDB.",
         "Hinh_3_25_UC04_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Xem hợp đồng và gửi yêu cầu (UC04)",
         "Hinh_3_26_UC04_Sequence.png", "Sơ đồ tuần tự -- Xem hợp đồng và gửi yêu cầu (UC04)",
         [
             ("Bước 1--8:", "Người thuê trọ mở MHHopDongCuaToi; hệ thống lấy danh sách hợp đồng qua ContractDB.listByTenant(uid) và lấy liên kết ảnh biên bản bàn giao qua MinIOStorage.getPresignedUrl()."),
             ("Bước 9--14 (nhánh lỗi):", "Khi gửi yêu cầu trên hợp đồng đã thanh lý hoặc không hợp lệ, ContractService.tenantRequestAction() trả cảnh báo về MHThongBao."),
             ("Bước 15--25 (nhánh hợp lệ):", "Cập nhật trạng thái yêu cầu qua ContractDB.updateRequest(), lưu mốc vào InspectionMongoDB, gửi thông báo cho Nhân viên vận hành qua NotificationMongoDB và ghi AuditLogMongoDB."),
         ]),
        (5, "Xử lý gia hạn, thanh lý Check-out và xác nhận sẵn sàng (UC05 -- Chủ trọ, Nhân viên tầng)",
         "Tầng giao diện gồm MHThanhLyTraPhong và MHThongBao. Tầng nghiệp vụ là ContractService gồm approveExtension(nv, id, newEndDate, ok, note), checkOut(nv, id, fees, file) và confirmRoomReady(nv, roomId, note, file). Tầng truy cập dữ liệu gồm MinIOStorage, ContractDB, RoomDB, InspectionMongoDB, NotificationMongoDB và AuditLogMongoDB.",
         "Hinh_3_27_UC05_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Gia hạn, thanh lý và sẵn sàng (UC05)",
         "Hinh_3_28_UC05_Sequence.png", "Sơ đồ tuần tự -- Gia hạn, thanh lý và sẵn sàng (UC05)",
         [
             ("Bước 1--11 (Giai đoạn 1 -- Gia hạn hợp đồng):", "Nhân viên vận hành duyệt hoặc từ chối yêu cầu gia hạn; ContractService.approveExtension() cập nhật thời hạn mới qua ContractDB.extendContract(), thông báo cho Người thuê trọ qua NotificationMongoDB và ghi AuditLogMongoDB."),
             ("Bước 12--28 (Giai đoạn 2 -- Thanh lý Check-out):", "Nếu thiếu ảnh kiểm kê hoặc chi phí khấu trừ âm, hệ thống báo lỗi qua MHThongBao. Khi hợp lệ, hệ thống tải ảnh lên MinIOStorage, gọi ContractDB.terminate(), đổi phòng sang DANG_CHUAN_BI, lưu kiểm kê và ghi nhật ký."),
             ("Bước 29--41 (Giai đoạn 3 -- Xác nhận sẵn sàng):", "Sau khi dọn vệ sinh xong, ContractService.confirmRoomReady() tải ảnh xác nhận, đổi phòng về TRONG, lưu biên bản CLEANING_READY và ghi AuditLogMongoDB."),
         ]),
        (6, "Chốt chỉ số điện nước và phát hành hóa đơn (UC06 -- Nhân viên vận hành)",
         "Tầng giao diện gồm MHChotDienNuoc và MHThongBao. Tầng nghiệp vụ là BillingService với recordReadingAndIssueInvoice(payload, file). Tầng truy cập dữ liệu gồm MinIOStorage, UtilityReadingDB, InvoiceDB và AuditLogMongoDB.",
         "Hinh_3_29_UC06_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Chốt điện nước và phát hành hóa đơn (UC06)",
         "Hinh_3_30_UC06_Sequence.png", "Sơ đồ tuần tự -- Chốt điện nước và phát hành hóa đơn (UC06)",
         [
             ("Bước 1--10:", "Hệ thống tải ảnh đồng hồ lên MinIOStorage, mở giao dịch cơ sở dữ liệu gọi tuần tự UtilityReadingDB.create(), InvoiceDB.create() và InvoiceDB.addItem() (khớp Đoạn mã 4.2)."),
             ("Bước 11--14 (nhánh lỗi giao dịch):", "Nếu phát sinh lỗi ở bước tạo chỉ số hoặc bước lập hóa đơn, hệ thống hoàn tác giao dịch và gọi MinIOStorage.removeObject(uploadedKey) để xóa tệp vừa tải lên, đồng thời báo lỗi trên MHThongBao."),
             ("Bước 15--19 (nhánh thành công):", "Ghi nhật ký UTILITY_AND_INVOICE_ISSUED vào AuditLogMongoDB và thông báo phát hành thành công."),
         ]),
        (7, "Xem hóa đơn và nộp minh chứng thanh toán (UC07 -- Người thuê trọ)",
         "Tầng giao diện gồm MHHoaDonCuaToi và MHThongBao. Tầng nghiệp vụ là BillingService gồm listMyInvoices(user) và submitPaymentProof(user, invId, payload, file). Tầng truy cập dữ liệu gồm MinIOStorage, InvoiceDB, PaymentDB và NotificationMongoDB.",
         "Hinh_3_31_UC07_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Xem hóa đơn và nộp minh chứng (UC07)",
         "Hinh_3_32_UC07_Sequence.png", "Sơ đồ tuần tự -- Xem hóa đơn và nộp minh chứng (UC07)",
         [
             ("Bước 1--8:", "MHHoaDonCuaToi gọi BillingService.listMyInvoices(user) truy vấn InvoiceDB.listByTenant(uid), xin liên kết tạm ảnh đồng hồ từ MinIOStorage.getPresignedUrl() và hiển thị hóa đơn."),
             ("Bước 9--14:", "Người thuê trọ nộp biên lai; hệ thống tải ảnh lên MinIOStorage và kiểm tra hóa đơn qua InvoiceDB.findById(invId, client)."),
             ("Bước 15--18 (nhánh lỗi):", "Nếu sai quyền sở hữu hoặc hóa đơn đã thanh toán, hệ thống gọi MinIOStorage.removeObject(uploadedKey) và cảnh báo trên MHThongBao."),
             ("Bước 19--27 (nhánh hợp lệ):", "Lưu giao dịch qua PaymentDB.create(), đổi hóa đơn sang CHO_DOI_SOAT, gửi thông báo cho Nhân viên vận hành và hiển thị hoàn tất."),
         ]),
        (8, "Đối soát thanh toán và quản lý công nợ (UC08 -- Nhân viên vận hành)",
         "Tầng giao diện gồm MHDoiSoatThuNgan và MHThongBao. Tầng nghiệp vụ là BillingService gồm getReceiptUrls(), reconcilePayment(nv, payId, ok, note) và markOverdueInvoices(). Tầng truy cập dữ liệu gồm MinIOStorage, PaymentDB, InvoiceDB, AuditLogMongoDB và NotificationMongoDB.",
         "Hinh_3_33_UC08_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Đối soát thanh toán và công nợ (UC08)",
         "Hinh_3_34_UC08_Sequence.png", "Sơ đồ tuần tự -- Đối soát thanh toán và công nợ (UC08)",
         [
             ("Bước 1--6:", "Lấy liên kết tạm thời hạn 600 giây cho ảnh biên lai qua MinIOStorage.getPresignedUrl() và hiển thị bảng đối soát."),
             ("Bước 7--18 (nhánh xác nhận thu tiền):", "Cập nhật PaymentDB.reconcile() sang DA_XAC_NHAN, InvoiceDB.updateStatus() sang DA_THANH_TOAN, ghi AuditLogMongoDB và gửi thông báo xác nhận hoàn tất cho Người thuê trọ qua NotificationMongoDB."),
             ("Bước 19--28 (nhánh từ chối biên lai):", "Cập nhật thanh toán sang TU_CHOI, trả hóa đơn về CHO_THANH_TOAN và gửi thông báo yêu cầu nộp lại biên lai."),
             ("Bước 29--34 (quét quá hạn):", "Khi nhấn nút cập nhật quá hạn, BillingService.markOverdueInvoices() gọi InvoiceDB.markOverdue() để đánh dấu các hóa đơn trễ hạn thanh toán."),
         ]),
        (9, "Tạo phiếu bảo trì và nghiệm thu sửa chữa (UC09 -- Người thuê trọ)",
         "Tầng giao diện gồm MHBaoTriKhachThue và MHThongBao. Tầng nghiệp vụ là MaintenanceService gồm createTicket(user, payload, file) và tenantConfirm(user, ticketId, note). Tầng truy cập dữ liệu gồm MinIOStorage, MaintenanceTicketDB, TicketTimelineMongoDB, AuditLogMongoDB và NotificationMongoDB.",
         "Hinh_3_35_UC09_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Tạo phiếu bảo trì và nghiệm thu (UC09)",
         "Hinh_3_36_UC09_Sequence.png", "Sơ đồ tuần tự -- Tạo phiếu bảo trì và nghiệm thu (UC09)",
         [
             ("Bước 1--15 (Phiên 1 -- Tạo phiếu sự cố):", "Tải ảnh hiện trường lên MinIOStorage, tạo phiếu qua MaintenanceTicketDB.create(), thêm mốc CREATED vào TicketTimelineMongoDB, ghi AuditLogMongoDB và gửi thông báo điều phối."),
             ("Bước 16--28 (Phiên 2 -- Nghiệm thu hoàn thành):", "Tách riêng hai bước gọi MaintenanceTicketDB.findById(ticketId) và MaintenanceTicketDB.confirm(ticketId) để chuyển phiếu sang HOAN_THANH, ghi nhận mốc TENANT_CONFIRMED, lưu nhật ký bất biến và phản hồi qua MHThongBao."),
         ]),
        (10, "Tiếp nhận, điều phối KTV và duyệt sửa chữa (UC10 -- Nhân viên tầng)",
         "Tầng giao diện gồm MHDieuPhoiBaoTri và MHThongBao. Tầng nghiệp vụ là MaintenanceService gồm assignTicket() và staffApproveCompletion(). Tầng truy cập dữ liệu gồm UserDB, MaintenanceTicketDB, TicketTimelineMongoDB, AuditLogMongoDB và NotificationMongoDB.",
         "Hinh_3_37_UC10_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Tiếp nhận và điều phối bảo trì (UC10)",
         "Hinh_3_38_UC10_Sequence.png", "Sơ đồ tuần tự -- Tiếp nhận và điều phối bảo trì (UC10)",
         [
             ("Bước 1--6 (kiểm tra quyền & tầng phụ trách):", "Kiểm tra vai trò nhân viên, đối chiếu tầng phòng qua assertStaffFloor() và kiểm tra người nhận là Kỹ thuật viên qua UserDB.findById(techId)."),
             ("Bước 7--19 (điều phối & duyệt sau sửa):", "Gọi MaintenanceTicketDB.assign() chuyển sang DA_PHAN_CONG; khi Kỹ thuật viên sửa xong (CHO_NHAN_VIEN_DUYET), nhân viên tầng gọi staffApproveCompletion() để duyệt HOAN_THANH hoặc yêu cầu làm lại."),
         ]),
        (11, "Khảo sát, báo giá vật tư và hoàn thành sửa chữa (UC11 -- Kỹ thuật viên)",
         "Tầng giao diện gồm MHXuLyKyThuat và MHThongBao. Tầng nghiệp vụ là MaintenanceService gồm technicianStart(ktv, id, note), technicianQuote(ktv, id, items, bearer) và technicianComplete(ktv, id, file). Tầng truy cập dữ liệu gồm MaintenanceTicketDB, TicketTimelineMongoDB, AuditLogMongoDB và MinIOStorage.",
         "Hinh_3_39_UC11_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Khảo sát, báo giá và sửa chữa (UC11)",
         "Hinh_3_40_UC11_Sequence.png", "Sơ đồ tuần tự -- Khảo sát, báo giá và sửa chữa (UC11)",
         [
             ("Bước 1--9 (Tùy chọn A -- Bắt đầu 0đ vật tư):", "Khi sự cố không tốn vật tư, Kỹ thuật viên nhấn bắt đầu sửa ngay; MaintenanceService.technicianStart() gọi MaintenanceTicketDB.startWork(id) chuyển sang DANG_XU_LY và lưu mốc vào TicketTimelineMongoDB."),
             ("Bước 10--20 (Tùy chọn B -- Lập báo giá vật tư):", "Khi cần thay thế vật tư, MaintenanceService.technicianQuote() gọi MaintenanceTicketDB.submitQuote(), lưu mảng vật tư vào TicketTimelineMongoDB và ghi AuditLogMongoDB."),
             ("Bước 21--31 (Hoàn tất sửa chữa):", "Sau khi sửa xong, tải ảnh nghiệm thu qua MinIOStorage.putUploadFile(), gọi MaintenanceTicketDB.complete() và thêm mốc COMPLETED_WAITING_CONFIRM để chờ Người thuê trọ xác nhận."),
         ]),
        (12, "Phê duyệt chi phí và phân bổ bên chịu phí (UC12 -- Chủ trọ)",
         "Tầng giao diện gồm MHDuyetChiPhiBaoTri và MHThongBao. Tầng nghiệp vụ là MaintenanceService với landlordApprove(ct, id, ok, bearer, note). Tầng truy cập dữ liệu gồm MaintenanceTicketDB, TicketTimelineMongoDB và AuditLogMongoDB.",
         "Hinh_3_41_UC12_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Phê duyệt chi phí bảo trì (UC12)",
         "Hinh_3_42_UC12_Sequence.png", "Sơ đồ tuần tự -- Phê duyệt chi phí bảo trì (UC12)",
         [
             ("Bước 1--11 (nhánh phê duyệt):", "Chủ trọ chọn bên chịu phí và nhấn phê duyệt; MaintenanceTicketDB.approveCost() chuyển DANG_XU_LY, ghi mốc COST_APPROVED vào TicketTimelineMongoDB và lưu AuditLogMongoDB."),
             ("Bước 12--22 (nhánh từ chối báo giá):", "Nếu chi phí chưa hợp lý, MaintenanceTicketDB.approveCost() cập nhật trạng thái TU_CHOI (khớp CSDL), lưu mốc COST_REJECTED và nhật ký TICKET_COST_REJECTED để yêu cầu Kỹ thuật viên khảo sát và báo giá lại."),
         ]),
        (13, "Quản lý phòng, bảng giá và phân quyền (UC13 -- Chủ trọ)",
         "Tầng giao diện gồm MHQuanTriHeThong và MHThongBao. Tầng nghiệp vụ là AdminService gồm createRoom(ct, data, file), updateServicePrice(ct, id, price) và updateUserRole(id, role). Tầng truy cập dữ liệu gồm RoomDB, ServicePriceDB, UserDB, MinIOStorage và AuditLogMongoDB.",
         "Hinh_3_43_UC13_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Quản lý phòng, giá và quyền (UC13)",
         "Hinh_3_44_UC13_Sequence.png", "Sơ đồ tuần tự -- Quản lý phòng, giá và quyền (UC13)",
         [
             ("Bước 1--15 (Thêm phòng mới):", "Tải ảnh công khai lên MinIOStorage, gọi RoomDB.create(); nếu trùng mã phòng thì xóa tệp ảnh vừa tải bằng MinIOStorage.removeObject() và cảnh báo trên MHThongBao."),
             ("Bước 16--23 (Cập nhật bảng giá dịch vụ):", "Gọi ServicePriceDB.update() và ghi nhật ký SERVICE_PRICE_UPDATED vào AuditLogMongoDB."),
             ("Bước 24--29 (Cập nhật phân quyền):", "Cập nhật vai trò người dùng qua UserDB.update(id, { role }) và thông báo kết quả trên MHThongBao."),
         ]),
        (14, "Giao việc vận hành và cập nhật tiến độ (UC14 -- Chủ trọ, Nhân viên vận hành)",
         "Tầng giao diện gồm MHCongViecVanHanh và MHThongBao. Tầng nghiệp vụ là AdminService gồm assignTask(ct, payload) và updateTaskStatus(actor, taskId, st, file). Tầng truy cập dữ liệu gồm StaffTaskDB, MinIOStorage, NotificationMongoDB và AuditLogMongoDB.",
         "Hinh_3_45_UC14_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Giao việc vận hành và tiến độ (UC14)",
         "Hinh_3_46_UC14_Sequence.png", "Sơ đồ tuần tự -- Giao việc vận hành và tiến độ (UC14)",
         [
             ("Bước 1--11 (Giai đoạn 1 -- Giao việc):", "Chủ trọ tạo đầu việc mới; StaffTaskDB.create() lưu công việc, gửi thông báo tới Nhân viên vận hành qua NotificationMongoDB và ghi AuditLogMongoDB."),
             ("Bước 12--24 (Giai đoạn 2 -- Cập nhật tiến độ / làm lại):", "Khi cập nhật trạng thái (CHUA_LAM, DANG_LAM, YEU_CAU_LAM_LAI, HOAN_THANH), hệ thống gọi StaffTaskDB.findById(), tùy chọn tải ảnh minh chứng lên MinIOStorage, cập nhật qua StaffTaskDB.updateStatus() và ghi nhật ký."),
         ]),
        (15, "Dashboard tài chính, cảnh báo quá 48 giờ và tra cứu hợp nhất (UC15 -- Chủ trọ)",
         "Tầng giao diện gồm MHDashboardVaTraCuu và MHThongBao. Tầng nghiệp vụ là DashboardService gồm getSummary(user), searchUnified(q, type) và inspectEntity(type, id). Tầng truy cập dữ liệu gồm RoomDB, InvoiceDB, TicketTimelineMongoDB, AuditLogMongoDB và MinIOStorage.",
         "Hinh_3_47_UC15_Class3Lop.png", "Sơ đồ lớp thiết kế 3 lớp -- Dashboard và tra cứu hợp nhất (UC15)",
         "Hinh_3_48_UC15_Sequence.png", "Sơ đồ tuần tự -- Dashboard và tra cứu hợp nhất (UC15)",
         [
             ("Bước 1--7 (Tổng quan & cảnh báo quá 48 giờ):", "DashboardService.getSummary(user) truy vấn RoomDB.getOverduePreparing(48) để liệt kê các phòng đang dọn vượt quá 48 giờ (như phòng P203) và hiển thị cảnh báo qua MHThongBao."),
             ("Bước 8--13 (Tìm kiếm lịch sử vật tư / sự cố):", "DashboardService.searchUnified(q, type) truy vấn chỉ mục văn bản trong TicketTimelineMongoDB.textSearch() để tìm nhanh theo từ khóa (ví dụ ‘R32’)."),
             ("Bước 14--23 (Tra cứu hồ sơ hợp nhất):", "DashboardService.inspectEntity(type, id) truy xuất đồng thời dữ liệu lõi từ InvoiceDB, lịch sử thay đổi từ AuditLogMongoDB và liên kết ảnh tạm từ MinIOStorage.getPresignedUrl()."),
         ]),
    ]
    for p in pairs_35:
        add_35_pair(*p)

    out.append(r"""\section{KẾT CHƯƠNG}
Chương 3 đã trình bày thiết kế cơ sở dữ liệu quan hệ PostgreSQL 16 (Hình~\ref{fig:hinh31}--\ref{fig:hinh32}), các ràng buộc toàn vẹn (Bảng~\ref{tab:rb1}--\ref{tab:rb6}), giao diện Web (Bảng~\ref{tab:ui}, Hình~\ref{fig:ui01}--\ref{fig:ui15c}), sơ đồ lớp mức thiết kế (Hình~\ref{fig:hinh318}) và thiết kế chi tiết 3 tầng cho toàn bộ 15 ca sử dụng hệ thống (Hình~\ref{fig:uc01c}--\ref{fig:uc15s}). Phần cài đặt và thực nghiệm được trình bày ở Chương 4.
""")

    # ================= CHƯƠNG 4 =================
    out.append(r"""\chapter{CÀI ĐẶT HỆ THỐNG}

\section{KIẾN TRÚC HỆ THỐNG VÀ PHÂN BỔ KHO DỮ LIỆU}
Ứng dụng được xây dựng theo kiến trúc Web phân tầng kết hợp ba thành phần lưu trữ chuyên biệt (Hình~\ref{fig:hinh41} và Bảng~\ref{tab:stores}). Bảng~\ref{tab:tech} liệt kê các công nghệ và phiên bản sử dụng trong quá trình cài đặt.
""")
    out.append(make_longtable("Phân bổ trách nhiệm lưu trữ trên kiến trúc đa kho dữ liệu",
        "|p{2.9cm}|p{5.2cm}|p{5.6cm}|",
        ["Kho dữ liệu", "Thành phần lưu trữ", "Vai trò và cơ chế bảo vệ"], [
            ("PostgreSQL 16 [9]", "12 bảng giao dịch (users, rooms, service_prices, bookings, contracts, utility_readings, invoices, invoice_items, payments, maintenance_tickets, staff_tasks, staff_salaries)", "Lưu trữ dữ liệu giao dịch lõi bảo đảm ACID, tài khoản ứng dụng ít đặc quyền phongtrox_app, mã hóa AES-256-GCM cho CCCD, chỉ mục duy nhất theo SĐT, ràng buộc CHECK, khóa cứng vai trò và Trigger chặn xóa."),
            ("MongoDB 7 [10]", "audit_logs, ticket_timelines, room_inspections, notifications", "Bật xác thực --auth (tài khoản phongtrox_mongo_app); lưu dữ liệu phi cấu trúc, mảng vật tư linh hoạt, Text Index tìm kiếm và nhật ký kiểm toán bất biến tham chiếu ngược pg_ref_type/pg_ref_id."),
            ("MinIO S3 [11]", "Bucket public-rooms và private-evidence", "Lưu trữ hình ảnh phòng và minh chứng nhạy cảm. Toàn bộ tệp đi qua proxy Backend (/api/media/private) ký HMAC-SHA256 thời hạn 600 giây (MEDIA_TOKEN_SECRET) sau khi kiểm tra quyền sở hữu, không lộ cổng 9000 hay JWT trên URL."),
        ], font_cmd="\\footnotesize", label="tab:stores", use_fmt=True))

    out.append(make_longtable("Danh mục công nghệ và phiên bản triển khai",
        "|p{3.4cm}|p{3.2cm}|p{6.8cm}|",
        ["Thành phần", "Phiên bản / Nền tảng", "Mục đích sử dụng"], [
            ("Backend API", "Node.js 24, Express 4.19", "Xử lý REST API, xác thực JWT (8 giờ), RBAC, cô lập theo tầng, Helmet, express-rate-limit, proxy media HMAC, mã hóa CCCD AES-256-GCM và trả header no-store."),
            ("Frontend Web", "HTML5, CSS3, JavaScript", "Giao diện SPA phân quyền động theo vai trò, bố cục gọn sắc nét kèm số đếm việc cần làm tự động."),
            ("CSDL quan hệ", "PostgreSQL 16", "Lưu trữ 12 bảng nghiệp vụ, tài khoản phongtrox_app ít đặc quyền, chỉ mục duy nhất có điều kiện và Trigger SQL."),
            ("CSDL tài liệu", "MongoDB 7 (--auth)", "Lưu nhật ký hoạt động bất biến, tiến trình bảo trì, thông báo và biên bản kiểm kê có xác thực."),
            ("Kho lưu trữ tệp", "MinIO / RustFS S3", "Lưu trữ 16 ảnh phòng minh họa sạch và ảnh minh chứng riêng tư (biên lai, đồng hồ, bàn giao)."),
            ("Đóng gói triển khai", "Docker Compose & Cloudflare Tunnel", "4 container ràng buộc nội bộ 127.0.0.1; hỗ trợ công bố HTTPS qua cloudflared (TRUST_CLOUDFLARED_PROXY)."),
        ], font_cmd="\\footnotesize", label="tab:tech"))

    out.append(fig_portrait(
        os.path.join(DIAG_DIR, "Hinh_4_1_KienTruc_HeThong.png"),
        "Kiến trúc tổng thể và luồng xử lý của Hệ thống Quản lý Phòng trọ X",
        label="fig:hinh41", width="0.98\\textwidth", max_h="0.46\\textheight"
    ))

    out.append(r"""\section{CẤU TRÚC MÃ NGUỒN VÀ HƯỚNG DẪN CHẠY}
Mã nguồn dự án được tổ chức thành các thư mục rõ ràng:
\begin{itemize}
  \item {\small\texttt{db/init.sql}}: kịch bản khởi tạo 12 bảng (bổ sung {\small\texttt{staff\_salaries}}), ràng buộc duy nhất số điện thoại, ràng buộc {\small\texttt{CHECK}}, chỉ mục và Trigger bảo vệ dữ liệu tài chính và khóa cứng vai trò trên PostgreSQL.
  \item {\small\texttt{backend/src/}}: chia tách theo lớp {\small\texttt{config/}}, {\small\texttt{middleware/}}, {\small\texttt{repositories/}}, {\small\texttt{services/}}, {\small\texttt{routes/}} và {\small\texttt{seed/}}.
  \item {\small\texttt{frontend/}}: giao diện Web tĩnh gồm {\small\texttt{index.html}}, {\small\texttt{css/styles.css}}, {\small\texttt{css/landlord.css}} (thiết kế chữ lớn, kéo--thả, tương phản cao) và các mô-đun {\small\texttt{js/api.js}}, {\small\texttt{js/ui.js}} (thành phần dùng chung: hộp xác nhận, hoàn tác, tải ảnh kéo--thả, bảng dịch tiếng Việt), {\small\texttt{js/app.js}}, {\small\texttt{js/views/}}.
  \item {\small\texttt{.env.example}}: mẫu cấu hình biến môi trường (thông tin đăng nhập riêng cho PostgreSQL/MongoDB/MinIO, các khóa 64-hex {\small\texttt{JWT\_SECRET}}, {\small\texttt{MEDIA\_TOKEN\_SECRET}}, {\small\texttt{CCCD\_ENCRYPTION\_KEY}} và {\small\texttt{DEMO\_DEFAULT\_PASSWORD}}).
  \item {\small\texttt{deploy/}}: kịch bản {\small\texttt{start\_cloudflare\_tunnel.sh}} và tệp {\small\texttt{docker-compose.tunnel.yml}} công bố ứng dụng qua Cloudflare Tunnel mà không cần mở cổng router.
  \item {\small\texttt{tests/}}: kịch bản kiểm thử nghiệp vụ {\small\texttt{test\_system.mjs}} (11/11), kiểm thử bảo mật {\small\texttt{test\_security.mjs}} (12/12) và kịch bản chụp ảnh giao diện {\small\texttt{capture\_screenshots.mjs}}.
  \item {\small\texttt{docker-compose.yml}}: cấu hình khởi chạy 4 container ràng buộc chặt trên {\small\texttt{127.0.0.1}} gồm PostgreSQL (5433), MongoDB bật {\small\texttt{--auth}} (27018), MinIO (9000/9001) và máy chủ Web Backend Node.js 24 (8080).
\end{itemize}
Để khởi chạy toàn bộ hệ thống trên máy cục bộ có cài đặt Docker, người vận hành sao chép {\small\texttt{.env.example}} thành {\small\texttt{.env}}, điền các mật khẩu mạnh và khóa 64-hex, sau đó chạy {\small\texttt{docker compose up -d --build}}. Khi muốn chia sẻ demo ra Internet qua HTTPS, chạy thêm {\small\texttt{./deploy/start\_cloudflare\_tunnel.sh}} (hoặc {\small\texttt{docker compose -f docker-compose.yml -f deploy/docker-compose.tunnel.yml up -d}}). Khi máy chủ khởi động lần đầu, dữ liệu mẫu và ảnh minh họa sẽ tự động được nạp vào ba kho dữ liệu; để chạy lại bộ kiểm thử, chuyển vào thư mục {\small\texttt{tests}} và thực hiện {\small\texttt{node test\_system.mjs}} cùng {\small\texttt{node test\_security.mjs}}.

\section{DỮ LIỆU THỰC NGHIỆM}
Bộ dữ liệu mẫu dùng để thực nghiệm và minh họa trên các màn hình ở Chương 3 và Chương 4 được thống kê tại Bảng~\ref{tab:seed} (trạng thái và thời gian chờ phòng P203 được đồng bộ khớp với ảnh chụp màn hình UC05 và Dashboard).
""")
    out.append(make_longtable("Tổng hợp dữ liệu thực nghiệm bảo vệ đồ án nạp sẵn trong hệ thống",
        "|p{3.4cm}|p{10.5cm}|",
        ["Nhóm dữ liệu", "Chi tiết dữ liệu mẫu"], [
            ("Tài khoản (20)", "1 Chủ trọ (landlord), 4 Nhân viên phụ trách tầng 1--4 (staff1--staff4), 2 Kỹ thuật viên (tech1, tech2), 8 Khách đang thuê (tenant101--tenant402), 3 Khách trong quy trình đặt phòng 4 bước (khach_xem1, khach_chot3, khach_dongdau4) và 2 Khách mới chưa thuê (khach_moi1, khach_moi2). Mỗi tài khoản dùng 1 SĐT riêng biệt; mật khẩu mẫu cấu hình qua biến DEMO_DEFAULT_PASSWORD trong .env (băm bcrypt, không dùng 123456)."),
            ("Phòng trọ (16)", "Mô hình 4 tầng × 4 phòng, chừa đúng 1 phòng trống mỗi tầng để kiểm thử trực tiếp (P104, P204, P304, P404). Các phòng còn lại phủ đủ trạng thái: 8 phòng Đang thuê (P*01, P*02), 3 phòng Đang giữ chỗ (P103 chờ dẫn xem, P303 chờ điền hồ sơ, P403 chờ Chủ trọ đóng dấu) và 1 phòng Đang chuẩn bị (P203)."),
            ("Hợp đồng (9)", "6 hợp đồng đang hiệu lực (P101, P102, P201, P202, P302, P402), 1 hợp đồng xin gia hạn (P301), 1 hợp đồng xin trả phòng có nợ hóa đơn để kiểm thử trừ cọc (P401) và 1 hợp đồng đã thanh lý (P203)."),
            ("Điện nước & Hóa đơn", "5 đơn giá dịch vụ; 7 bản ghi chỉ số điện nước (riêng P302 có kỳ 11/2026 để kiểm thử ghi mới kỳ 12/2026); 6 hóa đơn đại diện đủ tình huống: đã thu (P101 kỳ 11), chờ đối soát Online (P101 kỳ 12), chờ xác nhận Tiền mặt (P102), quá hạn nhắc nợ (P201), chờ đóng (P202, P401)."),
            ("Bảo trì, Việc & Lương", "6 phiếu bảo trì đủ mọi trạng thái (mới tạo, đã phân công, đang xử lý, chờ duyệt chi phí 320.000 đ, chờ nhân viên duyệt); 4 đầu việc vận hành (1 việc mỗi tầng); 1 bản ghi lịch sử trả lương staff1 tháng 11/2026 (7.500.000 đ); 16 ảnh phòng minh họa sạch cùng đầy đủ biên bản, tiến trình R32 và nhật ký kiểm toán trên MongoDB."),
        ], font_cmd="\\small", label="tab:seed"))

    out.append(r"""\section{CÀI ĐẶT CƠ SỞ DỮ LIỆU}
Các ràng buộc toàn vẹn được hiện thực hóa trực tiếp trên PostgreSQL 16 [9] bằng chỉ mục duy nhất có điều kiện (\textit{Partial Unique Index}), ràng buộc {\small\texttt{CHECK}} và Trigger chặn xóa vật lý trên cả ba bảng tài chính {\small\texttt{invoices}}, {\small\texttt{payments}} và {\small\texttt{utility\_\allowbreak{}readings}} (Đoạn mã 4.1):

\vspace{6pt}
\noindent\begin{minipage}{\textwidth}
\noindent\textbf{Đoạn mã 4.1: Ràng buộc Partial Unique Index, CHECK và Trigger trên PostgreSQL ({\small\texttt{db/init.sql}})}
\begin{lstlisting}[language=SQL]
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_normalized_phone
ON users (regexp_replace(phone, '\D', '', 'g'))
WHERE phone IS NOT NULL AND phone <> '' AND is_deleted = FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_contract_per_room
ON contracts(room_id)
WHERE status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED', 'CHECKOUT_PENDING_APPROVAL');

CREATE TABLE IF NOT EXISTS staff_salaries (
  id SERIAL PRIMARY KEY,
  staff_id INTEGER NOT NULL REFERENCES users(id),
  salary_month VARCHAR(7) NOT NULL,
  net_salary NUMERIC(12,0) NOT NULL CHECK (net_salary >= 0),
  payment_method VARCHAR(20) CHECK (payment_method IN ('ONLINE', 'CASH')),
  CONSTRAINT uq_staff_salary_month UNIQUE (staff_id, salary_month)
);

CREATE OR REPLACE FUNCTION prevent_update_user_role()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'KHONG_DUOC_DOI_VAI_TRO_TAI_KHOAN: %', OLD.username;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_no_update_user_role
BEFORE UPDATE OF role ON users
FOR EACH ROW EXECUTE FUNCTION prevent_update_user_role();

CREATE OR REPLACE FUNCTION prevent_delete_financial_records()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'KHONG_DUOC_XOA_LICH_SU_TAI_CHINH: %', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_no_delete_invoices
BEFORE DELETE ON invoices
FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();
\end{lstlisting}
\end{minipage}

\section{CÀI ĐẶT ỨNG DỤNG}
Tầng ứng dụng kiểm tra cả định dạng khai báo MIME lẫn chữ ký nội dung thực tế (\textit{magic bytes}: JPEG, PNG, WEBP, PDF) và dung lượng tối đa 5MB trước khi lưu tệp lên MinIO [11]. Bucket {\small\texttt{private-\allowbreak{}evidence}} đặt chế độ riêng tư; toàn bộ ảnh nhạy cảm được truyền qua proxy Backend ({\small\texttt{/api/media/private}}) sử dụng chữ ký HMAC-SHA256 ({\small\texttt{MEDIA\_TOKEN\_SECRET}}) có thời hạn 600 giây sau khi kiểm tra quyền sở hữu, không lộ cổng 9000 hoặc JWT trên URL. Dữ liệu CCCD được mã hóa bằng AES-256-GCM (IV ngẫu nhiên mỗi lần mã hóa) khi lưu DB và chỉ trả về 3 chữ số cuối trên API; toàn bộ 5 cổng Docker ràng buộc chặt vào {\small\texttt{127.0.0.1}}. Đoạn mã 4.2 minh họa cơ chế tách riêng giao dịch PostgreSQL và việc ghi nhật ký MongoDB để hoàn tác xóa tệp trên MinIO khi bất kỳ bước nào trong giao dịch PostgreSQL (tạo chỉ số hoặc lập hóa đơn) thất bại, tránh tồn tại tệp mồ côi:

\vspace{6pt}
\noindent\begin{minipage}{\textwidth}
\noindent\textbf{Đoạn mã 4.2: Hoàn tác xóa ảnh MinIO chỉ khi giao dịch PostgreSQL thất bại}
\begin{lstlisting}[language=JavaScript]
const uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, prefix, file);
let result;
try {
  result = await withPgTransaction(async (client) => {
    const reading = await UtilityReadingDB.create(
      { ...data, meter_photo_key: uploadedKey },
      client
    );
    const invoice = await InvoiceDB.create(invoicePayload, client);
    return { reading, invoice };
  });
} catch (err) {
  await MinIOStorage.removeObject(uploadedKey);
  throw err;
}

try {
  await AuditLogMongoDB.insertLog({
    action: 'UTILITY_AND_INVOICE_ISSUED',
    media_keys: [uploadedKey],
  });
} catch (mongoErr) {
  console.error('Non-fatal MongoDB log error after PG commit:', mongoErr.message);
}
return result;
\end{lstlisting}
\end{minipage}

\section{MỘT SỐ CHỨC NĂNG XỬ LÝ CHÍNH}
\begin{itemize}
  \item \textbf{Xử lý gia hạn và vòng đời trả phòng (UC05):} Bổ sung điểm cuối {\small\texttt{POST /\allowbreak{}api/\allowbreak{}contracts/\allowbreak{}:id/\allowbreak{}extend}} cho phép \textbf{Chủ trọ} duyệt gia hạn (cập nhật {\small\texttt{end\_\allowbreak{}date}}, đưa hợp đồng về {\small\texttt{ACTIVE}}) hoặc từ chối gia hạn kèm thông báo cho Người thuê trọ; thanh lý trả phòng tự động khấu trừ công nợ hóa đơn tồn đọng khi tính tiền hoàn cọc (hoặc ghi nhận số tiền khách cần nộp thêm nếu vượt cọc); song song đó, {\small\texttt{GET /\allowbreak{}api/\allowbreak{}contracts/\allowbreak{}active-\allowbreak{}and-\allowbreak{}preparing}} cung cấp dữ liệu kiểm kê trả phòng để Nhân viên phụ trách tầng dọn dẹp và xác nhận mở lại phòng trống.
  \item \textbf{Quy trình đặt phòng 4 bước và cô lập dữ liệu theo tầng (UC01, UC03):} Tách rõ bốn bước xử lý giữa khách hẹn xem, Nhân viên phụ trách tầng ({\small\texttt{managed\_\allowbreak{}floor}}) dẫn xem chốt phòng, khách điền hồ sơ CCCD/địa chỉ/ngày thuê và Chủ trọ đóng dấu kích hoạt hợp đồng; mọi thao tác của nhân viên tầng khác đều được chặn qua hàm kiểm tra tầng phụ trách.
  \item \textbf{Khóa cứng vai trò và duy nhất số điện thoại (UC02, UC13):} Trigger {\small\texttt{trg\_\allowbreak{}no\_\allowbreak{}update\_\allowbreak{}user\_\allowbreak{}role}} kết hợp tầng API cấm tuyệt đối việc thay đổi {\small\texttt{role}} sau khi tạo tài khoản; chỉ mục duy nhất có điều kiện {\small\texttt{uq\_\allowbreak{}users\_\allowbreak{}normalized\_\allowbreak{}phone}} bảo đảm mỗi số điện thoại chuẩn hóa chỉ thuộc một tài khoản người thuê đang tồn tại.
  \item \textbf{Thanh toán Online/Tiền mặt, nhắc nợ và quản lý lương (UC07, UC08, UC13):} Hỗ trợ thanh toán chuyển khoản VietQR kèm biên lai và xác nhận thu Tiền mặt trực tiếp, tăng bộ đếm nhắc đóng tiền gửi thông báo tức thời cho khách, hủy hóa đơn lập sai theo trạng thái {\small\texttt{DA\_\allowbreak{}HUY}} giữ nguyên bản ghi gốc; đồng thời tích hợp bảng {\small\texttt{staff\_\allowbreak{}salaries}} để Chủ trọ tính thưởng, khấu trừ và chi trả lương hàng tháng cho từng nhân viên.
  \item \textbf{Đồng bộ không dùng bộ đệm và huy hiệu việc cần làm (UC15):} Toàn bộ các API đặt tiêu đề {\small\texttt{Cache-\allowbreak{}Control: no-\allowbreak{}store}} để giao diện luôn phản ánh dữ liệu mới nhất, tự động giảm số đếm huy hiệu trên thanh menu trái và tắt các mục đã hoàn tất trong danh sách \textit{Hôm nay cần làm} / \textit{Cần làm hôm nay}.
  \item \textbf{Quy tắc cảnh báo phòng chờ quá 48 giờ (UC15):} Ở tầng truy vấn {\small\texttt{RoomDB.\allowbreak{}getOverduePreparing(48)}}, hệ thống tính hiệu thời gian giữa thời điểm hiện tại và {\small\texttt{preparing\_\allowbreak{}since}} cho các phòng ở trạng thái {\small\texttt{DANG\_\allowbreak{}CHUAN\_\allowbreak{}BI}}; các phòng vượt 48 giờ được đánh dấu cảnh báo trực tiếp trên màn hình UC05 và Dashboard.
  \item \textbf{Đồng bộ quyết toán bảo trì:} Khi phiếu bảo trì hoàn thành ({\small\texttt{HOAN\_\allowbreak{}THANH}}), chi phí Chủ trọ chịu được cộng vào tổng chi phí vận hành trên Dashboard; chi phí Người thuê trọ chịu tự động cộng vào hóa đơn kỳ kế tiếp khi chốt điện nước.
  \item \textbf{Nhất quán tệp đính kèm với kho MinIO:} Mọi luồng tải ảnh (bàn giao, kiểm kê trả phòng, vệ sinh, chỉ số đồng hồ, biên lai, thêm phòng mới) đều thực hiện xóa đối tượng vừa tải lên nếu giao dịch PostgreSQL thất bại.
  \item \textbf{Chuyển giao công việc kéo--thả (UC14):} Bổ sung điểm cuối {\small\texttt{PATCH /\allowbreak{}api/\allowbreak{}admin/\allowbreak{}tasks/\allowbreak{}:id/\allowbreak{}assign}} cho phép Chủ trọ kéo thẻ công việc từ hàng nhân viên này sang nhân viên khác; hệ thống kiểm tra quyền Chủ trọ, xác thực nhân viên nhận còn hoạt động, cập nhật phân công, gửi thông báo mới và ghi nhật ký bất biến.
  \item \textbf{Tra cứu hợp nhất trình bày trực quan (UC15):} Tầng ứng dụng vẫn truy vấn song song dữ liệu giao dịch từ PostgreSQL, nhật ký/tiến trình/biên bản từ MongoDB và liên kết ảnh minh chứng từ MinIO với thời hạn 10 phút, nhưng hiển thị cho Chủ trọ dưới dạng Hồ sơ chi tiết bằng thẻ tiếng Việt, dòng thời gian và lưới ảnh thay vì mã JSON thô.
\end{itemize}

\section{KẾT QUẢ THỰC NGHIỆM}
Hình~\ref{fig:hinh42}--\ref{fig:hinh44} minh họa cửa sổ Hồ sơ chi tiết trực quan (hóa đơn và phiếu bảo trì) cùng kết quả tìm kiếm phi cấu trúc theo từ khóa “R32” trên MongoDB; Hình~\ref{fig:hinh45} ghi nhận kết quả chạy bộ kiểm thử nghiệp vụ tự động {\small\texttt{tests/test\_system.mjs}} gồm 11/11 kịch bản đạt (cô lập 4 tầng, quy trình đặt phòng 4 bước, 1 SĐT/1 tài khoản, thu tiền Online/Tiền mặt, điều phối và duyệt sửa chữa, trả lương nhân viên, phân tầng, xóa tài khoản khách và khóa Trigger SQL). Ngoài ra, bộ kiểm thử bảo mật {\small\texttt{tests/test\_security.mjs}} cũng đạt 12/12 hạng mục (ràng buộc cổng {\small\texttt{127.0.0.1}}, xác thực MongoDB, quyền tối thiểu PostgreSQL, mã hóa CCCD AES-256-GCM, xoay mật khẩu demo, che CCCD trên API, JWT 8 giờ và thu hồi khi khóa TK, Helmet, kiểm tra {\small\texttt{magic bytes}}, proxy media HMAC, giới hạn tốc độ {\small\texttt{CF-Connecting-IP}} và {\small\texttt{npm audit}} trên Node.js 24 không còn lỗ hổng mức cao/nghiêm trọng). Bảng~\ref{tab:ux} tổng hợp 10 kịch bản kiểm chứng thực tế trên giao diện Web.
""")

    out.append(fig_portrait(
        os.path.join(SHOT_DIR, "MH15_Unified_Inspector_3Kho.png"),
        "Cửa sổ Hồ sơ chi tiết trực quan (thay thế JSON thô) -- Hóa đơn phòng P101",
        label="fig:hinh42", width="0.96\\textwidth", max_h="0.50\\textheight", float_spec="H",
        source="Nguồn: Ảnh chụp kết quả chạy thực nghiệm hệ thống."
    ))
    out.append(fig_portrait(
        os.path.join(SHOT_DIR, "MH15_Mongo_Unstructured_Search.png"),
        "Kết quả tìm kiếm phi cấu trúc trên MongoDB (từ khóa “R32”) dạng thẻ dễ đọc",
        label="fig:hinh43", width="0.96\\textwidth", max_h="0.44\\textheight", float_spec="H",
        source="Nguồn: Ảnh chụp kết quả chạy thực nghiệm hệ thống."
    ))
    out.append(fig_portrait(
        os.path.join(SHOT_DIR, "MH15_Unified_Inspector_Ticket.png"),
        "Cửa sổ Hồ sơ chi tiết trực quan -- Phiếu bảo trì BT-P201-003 (rò rỉ ống xả phòng P201)",
        label="fig:hinh44", width="0.96\\textwidth", max_h="0.50\\textheight", float_spec="H",
        source="Nguồn: Ảnh chụp kết quả chạy thực nghiệm hệ thống."
    ))
    out.append(fig_portrait(
        os.path.join(SHOT_DIR, "test_results.png"),
        "Kết quả chạy bộ kiểm thử tự động hệ thống (11/11 kịch bản đạt 100%)",
        label="fig:hinh45", width="0.98\\textwidth", max_h="0.58\\textheight", float_spec="H",
        source="Nguồn: Ảnh chụp kết quả chạy kiểm thử tự động."
    ))

    out.append(make_longtable("Tổng hợp 10 kịch bản kiểm chứng thực tế theo vai trò và tầng quản lý (K1--K10)",
        "|p{1.0cm}|p{5.6cm}|p{5.3cm}|p{1.5cm}|",
        ["Mã", "Kịch bản thao tác", "Kết quả ghi nhận", "Trạng thái"], [
            ("K1", "Mở trang công khai chưa đăng nhập", "Hiện đúng 4 phòng trống (P104--P404), không có thanh menu trái, ảnh sạch", "Đạt"),
            ("K2", "Đăng ký tài khoản mới trùng số điện thoại", "Máy chủ từ chối và báo lỗi trùng số điện thoại", "Đạt"),
            ("K3", "Đặt xem phòng và quy trình 4 bước P103/P303/P403", "Nhân viên tầng chốt, khách điền CCCD, Chủ trọ đóng dấu thành công", "Đạt"),
            ("K4", "Nhân viên tầng 1 thử thao tác phòng tầng 2", "Bị chặn quyền truy cập vì khác tầng phụ trách", "Đạt"),
            ("K5", "Xác nhận thu tiền Online (P101) và Tiền mặt (P102)", "Cập nhật ngay trạng thái đã thu và tự giảm số đếm menu", "Đạt"),
            ("K6", "Gửi nhắc đóng tiền trực tiếp trên hóa đơn quá hạn P201", "Tăng bộ đếm nhắc nợ và gửi thông báo tới khách thuê", "Đạt"),
            ("K7", "Điều phối KTV và duyệt sửa chữa xong BT-P201-003", "Chỉ nhân viên tầng duyệt hoàn thành sau khi thợ tải ảnh", "Đạt"),
            ("K8", "Chủ trọ thanh toán lương tháng 12/2026 cho nhân viên", "Tính thực lĩnh đúng, lưu lịch sử trả lương và cập nhật chi phí", "Đạt"),
            ("K9", "Chủ trọ phân công tầng và xóa tài khoản khách mới", "Đổi tầng ngay; chặn xóa nhân sự nội bộ, cho phép xóa khách chưa thuê", "Đạt"),
            ("K10", "Hoàn thành công việc trong mục Cần làm hôm nay", "Dữ liệu làm mới không dùng bộ đệm; mục đã xong tự tắt khỏi danh sách", "Đạt"),
        ], font_cmd="\\footnotesize", label="tab:ux"))

    out.append(r"""\section{KẾT CHƯƠNG}
Chương 4 đã trình bày kiến trúc triển khai và phân bổ kho dữ liệu (Hình~\ref{fig:hinh41}, Bảng~\ref{tab:stores}--\ref{tab:tech}), cấu trúc mã nguồn, dữ liệu thực nghiệm (Bảng~\ref{tab:seed}), cài đặt ràng buộc PostgreSQL và cơ chế hoàn tác tệp MinIO (Đoạn mã 4.1--4.2) cùng kết quả chạy thực nghiệm và kiểm thử (Hình~\ref{fig:hinh42}--\ref{fig:hinh45}).

\chapter*{KẾT LUẬN}
\phantomsection
\addcontentsline{toc}{chapter}{KẾT LUẬN}

\section*{1. Tóm tắt kết quả đạt được}
Đề tài đã hoàn thành việc phân tích, thiết kế hướng đối tượng theo chuẩn UML và cài đặt ứng dụng Web Quản lý Phòng trọ X phục vụ bốn vai trò theo mô hình nhà trọ \textbf{4 tầng $\times$ 4 phòng (16 phòng)} với dữ liệu mẫu chừa sẵn 1 phòng trống mỗi tầng. Ứng dụng bao quát đầy đủ các quy trình mới: đăng ký công khai ràng buộc 1 số điện thoại/1 tài khoản, quy trình đặt phòng 4 bước (nhân viên tầng dẫn xem và chốt -- khách điền hồ sơ -- Chủ trọ đóng dấu), cô lập quyền truy cập từng tầng cho 4 nhân viên, thu tiền Online (VietQR)/Tiền mặt và nhắc đóng tiền trực tiếp, điều phối kỹ thuật viên và duyệt kết quả sau sửa chữa, thanh toán lương cho từng nhân viên, sắp xếp tầng quản lý, xóa tài khoản khách thuê và danh sách việc cần làm đặt đầu menu tự giảm số đếm khi hoàn tất.

\section*{2. Ưu điểm và hạn chế}
\begin{itemize}
  \item \textbf{Ưu điểm:} Phân tách rõ trách nhiệm giữa dữ liệu giao dịch có cấu trúc, dữ liệu phi cấu trúc/lịch sử và tệp minh chứng riêng tư; bảo đảm kiểm soát quyền truy cập theo vai trò và quyền sở hữu dữ liệu; triển khai đồng bộ các ràng buộc toàn vẹn (chặn xóa lịch sử tài chính, không ký trùng hợp đồng hiệu lực, hoàn tác tệp rác khi lỗi giao dịch).
  \item \textbf{Hạn chế:} Đối soát thanh toán chuyển khoản vẫn cần Nhân viên vận hành kiểm tra ảnh biên lai thủ công; chưa tích hợp gửi thông báo qua Zalo/Email thực tế; phạm vi mới giới hạn ở một cơ sở nhà trọ đơn lẻ.
\end{itemize}

\section*{3. Hướng phát triển trong tương lai}
\begin{itemize}
  \item Tích hợp webhook ngân hàng để tự động đối soát gạch nợ tức thời.
  \item Ứng dụng OCR đọc tự động chỉ số công tơ điện nước từ ảnh chụp.
  \item Mở rộng mô hình quản lý đa cơ sở và ký hợp đồng điện tử.
\end{itemize}

\chapter*{TÀI LIỆU THAM KHẢO}
\phantomsection
\addcontentsline{toc}{chapter}{TÀI LIỆU THAM KHẢO}

\noindent\textbf{Tiếng Việt}
\begin{enumerate}[label={[\arabic*]},leftmargin=1.0cm,itemsep=2pt,topsep=2pt]
  \item Nguyễn Văn Ba, \textit{Phân tích và thiết kế hệ thống thông tin}, Nhà xuất bản Đại học Quốc gia Hà Nội, 2005.
  \item Đặng Văn Đức, \textit{Phân tích thiết kế hướng đối tượng bằng UML}, Nhà xuất bản Giáo dục, 2002.
  \item Nguyễn Xuân Huy, Lê Hoài Bắc, \textit{Bài tập cơ sở dữ liệu}, Nhà xuất bản Thống kê, 2003.
  \item Hồ Thuần, Hồ Cẩm Hà, \textit{Các hệ cơ sở dữ liệu: Lý thuyết và thực hành}, Nhà xuất bản Giáo dục, 2007.
\end{enumerate}

\vspace{4pt}
\noindent\textbf{Tiếng Anh}
\begin{enumerate}[label={[\arabic*]},start=5,leftmargin=1.0cm,itemsep=2pt,topsep=2pt]
  \item Ramez Elmasri, Shamkant B. Navathe, \textit{Fundamentals of Database Systems (7th Edition)}, Pearson, 2016.
  \item Martin Fowler, \textit{UML Distilled: A Brief Guide to the Standard Object Modeling Language (3rd Edition)}, Addison-Wesley, 2004.
  \item Craig Larman, \textit{Applying UML and Patterns: An Introduction to Object-Oriented Analysis and Design and Iterative Development (3rd Edition)}, Prentice Hall, 2005.
  \item Ian Sommerville, \textit{Software Engineering (10th Edition)}, Pearson, 2016.
\end{enumerate}

\vspace{4pt}
\noindent\textbf{Website}
{\small
\begin{enumerate}[label={[\arabic*]},start=9,leftmargin=1.0cm,itemsep=2pt,topsep=2pt]
  \item PostgreSQL 16 Documentation, \url{https://www.postgresql.org/docs/16/} (truy cập ngày 20/12/2026).
  \item MongoDB Manual, \url{https://www.mongodb.com/docs/manual/} (truy cập ngày 20/12/2026).
  \item MinIO Container Documentation, \url{https://min.io/docs/minio/container/index.html} (truy cập ngày 20/12/2026).
  \item Visual Paradigm UML Guide, \url{https://www.visual-paradigm.com/guide/uml-unified-modeling-language/} (truy cập ngày 20/12/2026).
\end{enumerate}
}

\end{document}
""")
    return "".join(out)


if __name__ == "__main__":
    tex = build_tex()
    with open(TEX_PATH, "w", encoding="utf-8") as f:
        f.write(tex)
    print(f"Wrote {TEX_PATH} ({len(tex):,} chars)")

    # Verify JS snippet 4.2 syntax
    m = re.search(r"\\begin\{lstlisting\}\[language=JavaScript\]\n(.*?)\n\\end\{lstlisting\}", tex, re.S)
    assert m, "JS listing missing!"
    js_test = "async function _verify(MinIOStorage, env, prefix, file, withPgTransaction, UtilityReadingDB, data, InvoiceDB, invoicePayload, AuditLogMongoDB) {\n" + m.group(1) + "\n}\n"
    tmp_js = os.path.join(TEX_DIR, "_check_snippet42.js")
    with open(tmp_js, "w", encoding="utf-8") as f:
        f.write(js_test)
    node_bin = shutil.which("node") or (
        r"C:\Users\PC\techcore_local\node\node.exe"
        if os.path.exists(r"C:\Users\PC\techcore_local\node\node.exe")
        else "node"
    )
    subprocess.run([node_bin, "--check", tmp_js], check=True)
    os.remove(tmp_js)
    print("Verified Đoạn mã 4.2 JS syntax: OK!")

    tectonic_candidates = [
        shutil.which("tectonic"),
        r"C:\Users\PC\techcore_local\bin\tectonic.exe",
        "/opt/homebrew/bin/tectonic",
    ]
    tectonic_bin = next((p for p in tectonic_candidates if p and os.path.exists(p)), "tectonic")
    cmd = [tectonic_bin, "--outdir", OUT_DIR, TEX_PATH]
    print("Running:", " ".join(cmd))
    res = subprocess.run(cmd, cwd=TEX_DIR, capture_output=True, text=True)
    print("STDOUT:\n", res.stdout[-2500:])
    if res.returncode != 0:
        print("STDERR:\n", res.stderr[-3500:])
        raise SystemExit(res.returncode)
    if res.stderr:
        warn_lines = [l for l in res.stderr.splitlines() if "Overfull" in l or "Undefined" in l or "multiply" in l or "Warning" in l]
        print(f"WARNINGS ({len(warn_lines)}):")
        for wl in warn_lines[:40]:
            print("  ", wl)
    pdf_path = os.path.join(OUT_DIR, "BaoCao_PTTKHDT_QuanLyPhongTroX.pdf")
    print(f"SUCCESS! Compiled {pdf_path} ({os.path.getsize(pdf_path):,} bytes)")

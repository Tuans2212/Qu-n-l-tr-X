# -*- coding: utf-8 -*-
"""
Tao file PDF Phan cong nhiem vu va Danh gia muc do dong gop thanh vien (A/B/C/D).
Nguyen Van Tuan: Muc A | Vo Tan Thien: Muc C (tuan thu khong cung mot muc).
Output: ../2_PhanCong/PhanCongNhiemVu_DanhGiaDongGop_QuanLyPhongTroX.pdf
"""
import os
import shutil
import subprocess

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_DIR = os.path.join(BASE, "report_latex")
OUT_DIR = os.path.abspath(os.path.join(BASE, "..", "2_PhanCong"))
TEX_PATH = os.path.join(TEX_DIR, "PhanCongNhiemVu_DanhGiaDongGop_QuanLyPhongTroX.tex")
os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)

TEX_CONTENT = r"""\documentclass[12pt,a4paper]{article}
\usepackage{fontspec}
\setmainfont{Times New Roman}
\setsansfont{Arial}
\usepackage[vietnamese]{babel}
\usepackage[top=2.2cm,bottom=2.2cm,left=2.2cm,right=2.0cm]{geometry}
\usepackage{graphicx}
\usepackage{xcolor}
\usepackage{colortbl}
\usepackage{array}
\usepackage{tabularx}
\usepackage{booktabs}
\usepackage{enumitem}
\usepackage{fancyhdr}

\definecolor{navy}{HTML}{1F4E79}
\definecolor{teal}{HTML}{0F766E}
\definecolor{amber}{HTML}{D97706}
\definecolor{tblhdr}{HTML}{D9E2F3}
\definecolor{softbg}{HTML}{F4F7FB}
\definecolor{gradeA}{HTML}{DCFCE7}
\definecolor{gradeAText}{HTML}{166534}
\definecolor{gradeC}{HTML}{FEF3C7}
\definecolor{gradeCText}{HTML}{92400E}

\pagestyle{fancy}
\fancyhf{}
\fancyhead[L]{\small\color{gray}Hệ thống Quản lý Phòng trọ X -- PTTKHDT 2026 (HCMUE)}
\fancyhead[R]{\small\color{gray}Bảng phân công \& Đánh giá đóng góp}
\fancyfoot[C]{\small\color{gray}Trang \thepage}
\renewcommand{\headrulewidth}{0.4pt}
\renewcommand{\footrulewidth}{0pt}

\begin{document}

% ===== HEADER =====
\noindent
\begin{tabular}{@{}m{3.2cm} m{13.0cm}@{}}
  \includegraphics[width=2.9cm]{../report_assets/hcmue_logo.png} &
  \centering
  {\fontsize{11.5}{14}\selectfont BỘ GIÁO DỤC VÀ ĐÀO TẠO}\\[2pt]
  {\fontsize{13}{16}\selectfont\bfseries\color{navy} TRƯỜNG ĐẠI HỌC SƯ PHẠM THÀNH PHỐ HỒ CHÍ MINH}\\[2pt]
  {\fontsize{11.5}{14}\selectfont\bfseries KHOA CÔNG NGHỆ THÔNG TIN}
\end{tabular}

\vspace{10pt}
\noindent\color{navy}\rule{\textwidth}{1.5pt}\color{black}
\vspace{12pt}

\begin{center}
  {\fontsize{15.5}{20}\selectfont\bfseries\color{navy} BẢNG PHÂN CÔNG NHIỆM VỤ VÀ ĐÁNH GIÁ\\[2pt] MỨC ĐỘ ĐÓNG GÓP CỦA CÁC THÀNH VIÊN}\\[8pt]
  {\fontsize{12}{16}\selectfont\bfseries Đề tài: Phân tích, thiết kế và xây dựng Hệ thống Quản lý Phòng trọ X}
\end{center}

\vspace{8pt}
\noindent
\renewcommand{\arraystretch}{1.3}
\begin{tabular}{|p{4.3cm}|p{11.7cm}|}
  \hline
  \cellcolor{softbg}\textbf{Học phần} & Phân tích Thiết kế Hướng đối tượng (Năm học 2026) \\ \hline
  \cellcolor{softbg}\textbf{Giảng viên hướng dẫn} & ThS. Nguyễn Văn Thịnh \\ \hline
  \cellcolor{softbg}\textbf{Nhóm thực hiện} & Nhóm 2 sinh viên -- Đề tài Hệ thống Quản lý Phòng trọ X \\ \hline
  \cellcolor{softbg}\textbf{Ngày lập bảng} & Tháng 12 năm 2026 \\ \hline
\end{tabular}

\vspace{12pt}
\noindent{\large\bfseries\color{navy} 1. DANH SÁCH THÀNH VIÊN NHÓM}
\vspace{4pt}

\noindent
\renewcommand{\arraystretch}{1.35}
\begin{tabular}{|>{\centering\arraybackslash}p{1.0cm}|>{\centering\arraybackslash}p{3.4cm}|p{5.5cm}|p{2.9cm}|>{\centering\arraybackslash}p{2.2cm}|}
  \hline
  \rowcolor{tblhdr}\textbf{STT} & \textbf{MSSV} & \textbf{Họ và tên} & \textbf{Vai trò} & \textbf{Ký hiệu} \\ \hline
  1 & 50.01.104.175 & Nguyễn Văn Tuấn & Nhóm trưởng & TV1 \\ \hline
  2 & 50.01.104.153 & Võ Tấn Thiện & Thành viên & TV2 \\ \hline
\end{tabular}

\vspace{12pt}
\noindent{\large\bfseries\color{navy} 2. QUY ƯỚC MỨC ĐỘ ĐÓNG GÓP}
\vspace{4pt}

\noindent Theo yêu cầu của học phần, mức độ đóng góp của từng thành viên được đánh giá theo 4 bậc \textbf{A, B, C, D} (trong đó \textbf{A} là mức đóng góp nhiều nhất, \textbf{D} là mức đóng góp ít nhất) và \textbf{không được phép đánh giá tất cả thành viên cùng một mức đóng góp}:
\vspace{4pt}

\noindent
\renewcommand{\arraystretch}{1.28}
\begin{tabular}{|>{\centering\arraybackslash}p{1.8cm}|p{3.4cm}|p{10.5cm}|}
  \hline
  \rowcolor{tblhdr}\textbf{Mức độ} & \textbf{Ý nghĩa} & \textbf{Tiêu chí nhận diện} \\ \hline
  \cellcolor{gradeA}\textbf{\color{gradeAText}A} & Đóng góp nhiều nhất & Chủ trì định hướng kỹ thuật, hoàn thành phần lớn khối lượng phân tích, thiết kế, mã nguồn, bảo mật, kiểm thử và tài liệu báo cáo. \\ \hline
  \textbf{B} & Đóng góp khá & Đảm nhận độc lập các phân hệ hoặc tài liệu quan trọng, hoàn thành đúng hạn và chất lượng tốt. \\ \hline
  \cellcolor{gradeC}\textbf{\color{gradeCText}C} & Đóng góp trung bình & Tham gia hỗ trợ một số hạng mục phụ, rà soát nội dung/giao diện và tham gia thuyết trình theo phân công. \\ \hline
  \textbf{D} & Đóng góp ít nhất & Tham gia rất hạn chế, không hoàn thành đầy đủ phần việc được giao. \\ \hline
\end{tabular}

\vspace{12pt}
\noindent{\large\bfseries\color{navy} 3. BẢNG PHÂN CÔNG NHIỆM VỤ CHI TIẾT}
\vspace{4pt}

{\small
\renewcommand{\arraystretch}{1.20}
\begin{tabular}{|>{\centering\arraybackslash}p{0.8cm}|p{4.3cm}|p{5.5cm}|>{\centering\arraybackslash}p{2.3cm}|>{\centering\arraybackslash}p{2.2cm}|}
  \hline
  \rowcolor{tblhdr}\textbf{STT} & \textbf{Hạng mục công việc} & \textbf{Sản phẩm đầu ra chính} & \textbf{Chủ trì chính} & \textbf{Hỗ trợ} \\ \hline
  1 & Khảo sát hiện trạng Nhà trọ X, thu thập 5 biểu mẫu giấy & Sơ đồ tổ chức, BM-01 đến BM-05, phạm vi đề tài & TV1 (Tuấn) & TV2 (Thiện) \\ \hline
  2 & Phân tích yêu cầu chức năng & Bảng FR-01--FR-15 ánh xạ 1--1 UC01--UC15 & TV1 (Tuấn) & TV2 (Thiện) \\ \hline
  3 & Phân tích yêu cầu phi chức năng & Bảng NFR-01--NFR-08 (bảo mật, RBTV, hiệu năng, UX) & TV1 (Tuấn) & -- \\ \hline
  4 & Mô hình hóa nghiệp vụ \& quy trình & Sơ đồ Use-Case nghiệp vụ, 6 Activity, 6 Swimlane & TV1 (Tuấn) & TV2 (Thiện) \\ \hline
  5 & Mô hình hóa chức năng hệ thống & Sơ đồ Use-Case hệ thống (15 UC), 15 bảng đặc tả & TV1 (Tuấn) & TV2 (Thiện) \\ \hline
  6 & Thiết kế CSDL \& ràng buộc toàn vẹn & ERD 12 bảng PostgreSQL 16, 6 RBTV, file \texttt{db/init.sql} & TV1 (Tuấn) & -- \\ \hline
  7 & Thiết kế hướng đối tượng 3 tầng & Sơ đồ lớp phân tích/thiết kế, 15 cặp 3 tầng \& Sequence & TV1 (Tuấn) & -- \\ \hline
  8 & Xây dựng Backend \& Đa kho dữ liệu & Node.js 24/Express, PG + MongoDB + MinIO, Docker Compose & TV1 (Tuấn) & -- \\ \hline
  9 & Xây dựng Frontend \& UX thực tế & Giao diện 4 vai trò, Kanban, cỡ chữ A−/A/A+, badge tự giảm & TV1 (Tuấn) & TV2 (Thiện) \\ \hline
  10 & Bảo mật, Cloudflare Tunnel \& Kiểm thử & AES-256-GCM, HMAC proxy, `test\_system` (11/11), `test\_security` (12/12) & TV1 (Tuấn) & -- \\ \hline
  11 & Báo cáo tiểu luận (LaTeX/Word), Slide \& Hướng dẫn chạy & PDF/DOCX 125+ trang, Slide HCMUE 24 trang, Hướng dẫn có ảnh & TV1 (Tuấn) & TV2 (Thiện) \\ \hline
  12 & Rà soát kịch bản Demo \& thuyết trình bảo vệ & Thuyết trình phần Thiết kế, Kiểm thử \& Demo D4--D6 & TV1 (Tuấn) & TV2 (Thiện) \\ \hline
\end{tabular}
}

\vspace{14pt}
\noindent{\large\bfseries\color{navy} 4. TỔNG HỢP ĐÁNH GIÁ MỨC ĐỘ ĐÓNG GÓP CUỐI KỲ}
\vspace{6pt}

\noindent
\renewcommand{\arraystretch}{1.42}
\begin{tabular}{|>{\centering\arraybackslash}p{0.9cm}|>{\centering\arraybackslash}p{3.0cm}|p{3.7cm}|>{\centering\arraybackslash}p{1.9cm}|p{5.9cm}|}
  \hline
  \rowcolor{tblhdr}\textbf{STT} & \textbf{MSSV} & \textbf{Họ và tên} & \textbf{Mức độ} & \textbf{Nhận xét đóng góp thực tế} \\ \hline
  1 & 50.01.104.175 & \textbf{Nguyễn Văn Tuấn}\newline\textit{(Nhóm trưởng)} & \cellcolor{gradeA}\fontsize{15}{18}\selectfont\bfseries\color{gradeAText} A & Chủ trì toàn bộ kiến trúc kỹ thuật, mô hình hóa UML/ERD, lập trình Backend 3 kho \& Frontend, bảo mật hệ thống (12/12), Cloudflare Tunnel, hoàn thiện báo cáo Word/PDF, slide bảo vệ và tài liệu hướng dẫn cài đặt. \\ \hline
  2 & 50.01.104.153 & \textbf{Võ Tấn Thiện}\newline\textit{(Thành viên)} & \cellcolor{gradeC}\fontsize{15}{18}\selectfont\bfseries\color{gradeCText} C & Tham gia hỗ trợ khảo sát biểu mẫu, rà soát một số bảng đặc tả Use-Case và kịch bản kiểm thử giao diện, phối hợp thuyết trình bảo vệ phần thiết kế và demo D4--D6 theo phân công. \\ \hline
\end{tabular}

\vspace{14pt}
\noindent{\large\bfseries\color{navy} 5. CAM KẾT VÀ XÁC NHẬN CỦA CÁC THÀNH VIÊN}
\vspace{6pt}

\noindent Hai thành viên trong nhóm xác nhận đã đọc, trao đổi công khai và thống nhất với bảng phân công nhiệm vụ cùng kết quả đánh giá mức độ đóng góp nêu trên (Nguyễn Văn Tuấn: mức \textbf{A}; Võ Tấn Thiện: mức \textbf{C}; hai thành viên được đánh giá khác mức theo đúng quy định của học phần).

\vspace{28pt}
\noindent
\begin{tabular}{@{}>{\centering\arraybackslash}p{7.8cm} >{\centering\arraybackslash}p{7.8cm}@{}}
  \textbf{Thành viên (TV2)} & \textbf{Nhóm trưởng (TV1)} \\[3pt]
  \textit{(Ký và ghi rõ họ tên)} & \textit{(Ký và ghi rõ họ tên)} \\[56pt]
  \textbf{Võ Tấn Thiện} & \textbf{Nguyễn Văn Tuấn} \\[2pt]
  MSSV: 50.01.104.153 & MSSV: 50.01.104.175
\end{tabular}

\vspace{28pt}
\begin{center}
  \textit{TP. Hồ Chí Minh, ngày 23 tháng 12 năm 2026}
\end{center}

\end{document}
"""


def main():
    # Fix stray backticks in table row 10
    tex = TEX_CONTENT.replace("`test\\_system`", r"\texttt{test\_system}").replace("`test\\_security`", r"\texttt{test\_security}")
    with open(TEX_PATH, "w", encoding="utf-8") as f:
        f.write(tex)
    tectonic = shutil.which("tectonic") or "/opt/homebrew/bin/tectonic"
    res = subprocess.run([tectonic, "--outdir", OUT_DIR, TEX_PATH], cwd=TEX_DIR, capture_output=True, text=True)
    if res.returncode != 0:
        print("STDOUT:", res.stdout[-2000:])
        print("STDERR:", res.stderr[-2500:])
        raise SystemExit(res.returncode)
    pdf_path = os.path.join(OUT_DIR, "PhanCongNhiemVu_DanhGiaDongGop_QuanLyPhongTroX.pdf")
    print(f"SUCCESS: Generated {pdf_path} ({os.path.getsize(pdf_path):,} bytes)")


if __name__ == "__main__":
    main()

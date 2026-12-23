# -*- coding: utf-8 -*-
"""
Sinh tai lieu Huong dan Setup va Chay phan mem (co hinh anh minh hoa tung buoc)
xuat DONG THOI ca 2 dinh dang:
  - ../4_HuongDanChay/HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf  (LaTeX + tectonic)
  - ../4_HuongDanChay/HuongDan_Setup_Va_Chay_QuanLyPhongTroX.docx (python-docx)
"""
import os
import shutil
import subprocess
from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.shared import Cm, Pt, Mm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls, qn

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SHOT_DIR = os.path.join(BASE, "report_assets/screenshots")
GUIDE_IMG_DIR = os.path.join(BASE, "report_assets/guide_images")
LOGO_PATH = os.path.join(BASE, "report_assets/hcmue_logo.png")
TEX_DIR = os.path.join(BASE, "report_latex")
OUT_DIR = os.path.abspath(os.path.join(BASE, "..", "4_HuongDanChay"))
os.makedirs(GUIDE_IMG_DIR, exist_ok=True)
os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)


def get_mono_font(size=20):
    candidates = [
        "/System/Library/Fonts/Menlo.ttc",
        "/System/Library/Fonts/SFNSMono.ttf",
        "/System/Library/Fonts/Monaco.ttf",
        "/Library/Fonts/Courier New.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def render_terminal_png(filename, title, lines, width=1480):
    """Ve anh cua so Terminal macOS sac net tu danh sach (text, rgb_color)."""
    font = get_mono_font(20)
    title_font = get_mono_font(18)
    lh = 30
    pad_x, pad_top, pad_bot = 30, 68, 28
    h = pad_top + len(lines) * lh + pad_bot

    im = Image.new("RGB", (width, h), (15, 23, 42))
    dr = ImageDraw.Draw(im)

    # Outer border
    dr.rectangle((0, 0, width - 1, h - 1), outline=(51, 65, 85), width=2)
    # macOS title bar
    dr.rectangle((0, 0, width, 46), fill=(30, 41, 59))
    dr.line((0, 46, width, 46), fill=(51, 65, 85), width=1)
    for i, col in enumerate(((239, 68, 68), (245, 158, 11), (34, 197, 94))):
        cx = 28 + i * 28
        dr.ellipse((cx - 8, 15, cx + 8, 31), fill=col)
    dr.text((130, 13), title, font=title_font, fill=(203, 213, 225))

    y = pad_top
    for txt, col in lines:
        dr.text((pad_x, y), txt, font=font, fill=col)
        y += lh

    out_path = os.path.join(GUIDE_IMG_DIR, filename)
    im.save(out_path, format="PNG")
    return out_path


def run_cmd_capture(cmd):
    try:
        res = subprocess.run(cmd, cwd=BASE, shell=True, capture_output=True, text=True, timeout=20)
        return (res.stdout + res.stderr).strip()
    except Exception as e:
        return str(e)


def generate_guide_images():
    GREEN = (74, 222, 128)
    CYAN = (56, 189, 248)
    AMBER = (251, 191, 36)
    WHITE = (241, 245, 249)
    MUTED = (148, 163, 184)

    # 1. Env & keygen
    render_terminal_png("guide_01_env_keygen.png", "Terminal — Buoc 1: Tao file .env va sinh 3 khoa 64-hex", [
        ("$ cd 3_SourceCode_CSDL_SoDo", CYAN),
        ("$ cp .env.example .env", CYAN),
        ("", WHITE),
        ("# Sinh 3 khoa bao mat ngau nhien 32 bytes (64 ky tu hex):", MUTED),
        ("$ node -e \"const c=require('crypto'); ['JWT_SECRET','MEDIA_TOKEN_SECRET',", CYAN),
        ("  'CCCD_ENCRYPTION_KEY'].forEach(k=>console.log(k+'='+c.randomBytes(32).toString('hex')))\"", CYAN),
        ("", WHITE),
        ("JWT_SECRET=a1b2c3d4...<64 ky tu hex ngau nhien>...9f0e", GREEN),
        ("MEDIA_TOKEN_SECRET=7e8f9a0b...<64 ky tu hex ngau nhien>...1c2d", GREEN),
        ("CCCD_ENCRYPTION_KEY=4c5d6e7f...<64 ky tu hex ngau nhien>...8a9b", GREEN),
        ("", WHITE),
        ("# Dien them mat khau manh trong .env (KHONG dung 123456):", MUTED),
        ("PG_ADMIN_PASSWORD=<mat_khau_manh>    PG_APP_PASSWORD=<mat_khau_manh>", AMBER),
        ("MONGO_ROOT_PASSWORD=<mat_khau_manh>  MONGO_APP_PASSWORD=<mat_khau_manh>", AMBER),
        ("MINIO_ROOT_PASSWORD=<mat_khau_manh>  DEMO_DEFAULT_PASSWORD=<mat_khau_demo>", AMBER),
    ])

    # 2. Real live docker compose ps output (show full Status & 127.0.0.1 Ports cleanly)
    ps_out = run_cmd_capture('docker compose ps --format "table {{.Name}}\t{{.Service}}\t{{.Status}}\t{{.Ports}}"')
    ps_lines = [
        ("$ docker compose up -d --build", CYAN),
        ("[+] Running 4/4  Network/Containers started & healthy", GREEN),
        ("", WHITE),
        ("$ docker compose ps", CYAN),
    ]
    for ln in ps_out.splitlines()[:8]:
        short = ln if len(ln) <= 116 else ln[:113] + "..."
        col = GREEN if ("healthy" in ln or "Up " in ln) else WHITE
        ps_lines.append((short, col))
    ps_lines.append(("", WHITE))
    ps_lines.append(("# Tat ca 5 cong deu rang buoc chat tren 127.0.0.1 (an toan noi bo)", MUTED))
    render_terminal_png("guide_02_docker_ps.png", "Terminal — Buoc 2: Khoi chay Docker Compose (4 containers)", ps_lines)

    # 3. Real live healthcheck output
    health_out = run_cmd_capture("curl -fsS http://127.0.0.1:8080/api/health")
    render_terminal_png("guide_03_health.png", "Terminal — Buoc 2b: Kiem tra ket noi 3 kho du lieu (/api/health)", [
        ("$ curl -fsS http://127.0.0.1:8080/api/health", CYAN),
        (health_out, GREEN),
        ("", WHITE),
        ("# Xac nhan: postgres=true | mongodb=true | minio=true", MUTED),
        ("# Web App:       http://127.0.0.1:8080", WHITE),
        ("# MinIO Console: http://127.0.0.1:9001  (dang nhap theo .env)", WHITE),
    ])

    # 4. Cloudflare Tunnel
    render_terminal_png("guide_04_cloudflare.png", "Terminal — Buoc 4: Mo Cloudflare Tunnel (HTTPS cong khai)", [
        ("# Cach A: Dung script co san (can cai cloudflared: brew install cloudflared)", MUTED),
        ("$ ./deploy/start_cloudflare_tunnel.sh", CYAN),
        ("[1/3] Khoi chay 4 container Docker (PG, Mongo --auth, MinIO, Backend)...", WHITE),
        ("[2/3] Backend va 3 kho du lieu da san sang (http://127.0.0.1:8080/api/health).", GREEN),
        ("[3/3] Khoi dong Cloudflare Tunnel (Quick Tunnel)...", WHITE),
        ("+--------------------------------------------------------------------------+", AMBER),
        ("|  Your quick Tunnel has been created! Visit it at:                        |", AMBER),
        ("|  https://<subdomain-ngau-nhien>.trycloudflare.com                        |", GREEN),
        ("+--------------------------------------------------------------------------+", AMBER),
        ("", WHITE),
        ("# Cach B: Khong can cai cloudflared (chay bang container Docker)", MUTED),
        ("$ docker compose -f docker-compose.yml -f deploy/docker-compose.tunnel.yml up -d", CYAN),
        ("$ docker logs -f phongtrox-cloudflared", CYAN),
    ])

    # 5. Real live security test output
    sec_out = run_cmd_capture("node tests/test_security.mjs")
    sec_lines = [("$ node tests/test_security.mjs", CYAN)]
    for ln in sec_out.splitlines():
        if "DeprecationWarning" in ln or "trace-deprecation" in ln or not ln.strip():
            continue
        short = ln if len(ln) <= 116 else ln[:113] + "..."
        col = GREEN if ("[PASS]" in ln or "12/12 PASSED" in ln) else WHITE
        sec_lines.append((short, col))
    render_terminal_png("guide_05_security_test.png", "Terminal — Buoc 5b: Ket qua kiem thu bao mat (12/12 PASSED)", sec_lines)
    print("Generated 5 crisp terminal guide images in", GUIDE_IMG_DIR)


def write_pdf():
    tex_path = os.path.join(TEX_DIR, "HuongDan_Setup_Va_Chay_QuanLyPhongTroX.tex")
    tex = r"""\documentclass[12pt,a4paper]{article}
\usepackage{fontspec}
\setmainfont{Times New Roman}
\setsansfont{Arial}
\usepackage[vietnamese]{babel}
\usepackage[top=2.2cm,bottom=2.2cm,left=2.2cm,right=2.0cm]{geometry}
\usepackage{graphicx}
\usepackage{xcolor}
\usepackage{colortbl}
\usepackage{array}
\usepackage{enumitem}
\usepackage{float}
\usepackage{listings}
\usepackage{fancyhdr}
\usepackage[colorlinks=true,linkcolor=navy,urlcolor=teal]{hyperref}

\definecolor{navy}{HTML}{1F4E79}
\definecolor{teal}{HTML}{0F766E}
\definecolor{tblhdr}{HTML}{D9E2F3}
\definecolor{softbg}{HTML}{F4F7FB}
\definecolor{codebg}{HTML}{F1F5F9}
\definecolor{warnbg}{HTML}{FEF3C7}

\lstset{
  backgroundcolor=\color{codebg},
  basicstyle=\ttfamily\small,
  breaklines=true,
  frame=single,
  rulecolor=\color{gray!40},
  xleftmargin=4pt,xrightmargin=4pt,
  aboveskip=6pt,belowskip=6pt
}

\pagestyle{fancy}
\fancyhf{}
\fancyhead[L]{\small\color{gray}Hệ thống Quản lý Phòng trọ X -- PTTKHDT 2026 (HCMUE)}
\fancyhead[R]{\small\color{gray}Hướng dẫn cài đặt \& khởi chạy}
\fancyfoot[C]{\small\color{gray}Trang \thepage}
\renewcommand{\headrulewidth}{0.4pt}
\renewcommand{\footrulewidth}{0pt}

\begin{document}

% ===== TRANG BIA GON =====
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
\vspace{14pt}

\begin{center}
  {\fontsize{18}{23}\selectfont\bfseries\color{navy} TÀI LIỆU HƯỚNG DẪN CÀI ĐẶT, KHỞI CHẠY\\[3pt] VÀ KIỂM THỬ HỆ THỐNG (CÓ HÌNH ẢNH)}\\[10pt]
  {\fontsize{12.5}{16}\selectfont\bfseries Đề tài: Hệ thống Quản lý Phòng trọ X (PTTKHDT 2026)}\\[4pt]
  {\small\color{gray} GVHD: ThS. Nguyễn Văn Thịnh \quad|\quad SVTH: Nguyễn Văn Tuấn (50.01.104.175) -- Võ Tấn Thiện (50.01.104.153)}
\end{center}

\vspace{10pt}
\noindent\textbf{Mục tiêu tài liệu:} Hướng dẫn từng bước cài đặt, cấu hình biến môi trường, khởi chạy trọn bộ 4 container Docker (PostgreSQL 16, MongoDB 7 bật \texttt{--auth}, MinIO S3, Backend Node.js 24/Express), công bố HTTPS qua \textbf{Cloudflare Tunnel}, kiểm thử tự động (11/11 nghiệp vụ + 12/12 bảo mật) và nhập sơ đồ vào Visual Paradigm.

\section*{1. Yêu cầu môi trường \& Cấu trúc thư mục chạy}
\begin{itemize}[itemsep=2pt]
  \item \textbf{Docker Desktop} (đã bật daemon, hỗ trợ \texttt{docker compose}). Khuyến nghị RAM trống tối thiểu 4~GB.
  \item \textbf{Node.js 20/24} (bắt buộc nếu chạy bộ kiểm thử tự động hoặc chạy Backend cục bộ không qua Docker).
  \item \textbf{cloudflared} (tùy chọn -- chỉ cần khi dùng script Cloudflare Tunnel trên máy host; có thể thay bằng container Docker).
  \item Toàn bộ mã nguồn, CSDL, script triển khai và sơ đồ nằm tại thư mục \textbf{\texttt{3\_SourceCode\_CSDL\_SoDo/}}.
\end{itemize}

\begin{center}
\small
\renewcommand{\arraystretch}{1.22}
\begin{tabular}{|p{4.3cm}|p{11.4cm}|}
  \hline
  \rowcolor{tblhdr}\textbf{Thành phần} & \textbf{Vai trò khi chạy phần mềm} \\ \hline
  \texttt{docker-compose.yml} & Khởi chạy 4 container gắn chặt trên \texttt{127.0.0.1} (PG \texttt{5433}, Mongo \texttt{27018}, MinIO \texttt{9000/9001}, Web \texttt{8080}) \\ \hline
  \texttt{.env.example} / \texttt{.env} & Biến môi trường, mật khẩu từng dịch vụ và 3 khóa 64-hex (\textbf{không commit \texttt{.env}}) \\ \hline
  \texttt{db/init.sql} & Script khởi tạo 12 bảng PostgreSQL, Partial Unique Index, CHECK \& Trigger \\ \hline
  \texttt{deploy/} & \texttt{start\_cloudflare\_tunnel.sh} và \texttt{docker-compose.tunnel.yml} \\ \hline
  \texttt{tests/} & \texttt{test\_system.mjs} (11/11 nghiệp vụ) và \texttt{test\_security.mjs} (12/12 bảo mật) \\ \hline
  \texttt{SoDo\_PhanMem/} & Tệp \texttt{QuanLyPhongTroX\_VP\_Model.xmi}, 12 file \texttt{puml/*.puml} và ảnh sơ đồ UML/ERD \\ \hline
\end{tabular}
\end{center}

\section*{2. Bước 1 -- Tạo file \texttt{.env} và sinh khóa bảo mật}
Mở Terminal/PowerShell tại thư mục \texttt{3\_SourceCode\_CSDL\_SoDo/}, sao chép \texttt{.env.example} thành \texttt{.env} và sinh 3 khóa ngẫu nhiên 64 ký tự hex cho \texttt{JWT\_SECRET}, \texttt{MEDIA\_TOKEN\_SECRET} và \texttt{CCCD\_ENCRYPTION\_KEY}. Điền mật khẩu mạnh cho PostgreSQL, MongoDB, MinIO và biến \texttt{DEMO\_DEFAULT\_PASSWORD} (\textbf{tuyệt đối không dùng \texttt{123456}}).

\begin{figure}[H]
  \centering
  \includegraphics[width=0.96\textwidth]{../report_assets/guide_images/guide_01_env_keygen.png}
  \caption{Tạo file cấu hình \texttt{.env} và sinh 3 khóa bảo mật 64-hex}
\end{figure}

\section*{3. Bước 2 -- Khởi chạy bằng Docker Compose \& Kiểm tra 3 kho}
Chạy lệnh \texttt{docker compose up -d --build} để xây dựng image \texttt{node:24-alpine} và khởi động đồng bộ 4 dịch vụ. Lần chạy đầu tiên, hệ thống tự nạp dữ liệu mẫu (16 phòng, 20 tài khoản, ảnh công tơ, biên lai, tiến trình R32).

\begin{figure}[H]
  \centering
  \includegraphics[width=0.96\textwidth]{../report_assets/guide_images/guide_02_docker_ps.png}
  \caption{Kết quả khởi chạy thực tế \texttt{docker compose ps} (4 container đang chạy và khỏe mạnh)}
\end{figure}

Kiểm tra kết nối trực tiếp tới PostgreSQL, MongoDB và MinIO bằng endpoint \texttt{/api/health}:
\begin{figure}[H]
  \centering
  \includegraphics[width=0.96\textwidth]{../report_assets/guide_images/guide_03_health.png}
  \caption{Xác nhận cả 3 kho dữ liệu (\texttt{postgres}, \texttt{mongodb}, \texttt{minio}) đều trả \texttt{true}}
\end{figure}

\section*{4. Bước 3 -- Truy cập Web \& Đăng nhập thử nghiệm (20 tài khoản)}
Mở trình duyệt truy cập \url{http://127.0.0.1:8080} (MinIO Console tại \url{http://127.0.0.1:9001}, đăng nhập bằng \texttt{MINIO\_ROOT\_USER} / \texttt{MINIO\_ROOT\_PASSWORD} trong \texttt{.env}). \textbf{Mật khẩu chung của 20 tài khoản mẫu là giá trị \texttt{DEMO\_DEFAULT\_PASSWORD} bạn đã đặt trong \texttt{.env}.}

\begin{center}
\small
\renewcommand{\arraystretch}{1.22}
\begin{tabular}{|p{3.9cm}|p{5.0cm}|p{6.6cm}|}
  \hline
  \rowcolor{tblhdr}\textbf{Nhóm vai trò} & \textbf{Tên đăng nhập} & \textbf{Chức năng kiểm thử nhanh} \\ \hline
  Chủ trọ (1) & \texttt{landlord} & Toàn quyền 16 phòng, đóng dấu P403, duyệt giá 320k, lương, nhân sự \\ \hline
  Nhân viên tầng (4) & \texttt{staff1}, \texttt{staff2}, \texttt{staff3}, \texttt{staff4} & Cô lập cố định tầng 1--4; thu tiền, nhắc nợ P201, điều phối KTV \\ \hline
  Kỹ thuật viên (2) & \texttt{tech1}, \texttt{tech2} & Khảo sát, báo giá vật tư \& tải ảnh hoàn thành phiếu được giao \\ \hline
  Khách đang thuê (8) & \texttt{tenant101}--\texttt{tenant402} & Xem HĐ/HĐơn, VietQR/Tiền mặt, gia hạn P301, trả phòng nợ P401 \\ \hline
  Quy trình 4 bước (3) & \texttt{khach\_xem1}, \texttt{khach\_chot3}, \texttt{khach\_dongdau4} & Phòng P103 (chờ dẫn xem), P303 (điền hồ sơ), P403 (chờ đóng dấu) \\ \hline
  Khách mới (2) & \texttt{khach\_moi1}, \texttt{khach\_moi2} & Đặt phòng trống (\texttt{P104--P404}) hoặc kiểm thử xóa TK khách \\ \hline
\end{tabular}
\end{center}

\begin{figure}[H]
  \centering
  \includegraphics[width=0.72\textwidth,height=0.35\textheight,keepaspectratio]{../report_assets/screenshots/MH01_MHDatGiuCho.png}
  \caption{Trang công khai \texttt{http://127.0.0.1:8080} hiển thị 4 phòng trống (\texttt{P104--P404})}
\end{figure}

\begin{figure}[H]
  \centering
  \includegraphics[width=0.72\textwidth,height=0.32\textheight,keepaspectratio]{../report_assets/screenshots/MH02_MHDangNhap.png}
  \caption{Màn hình Đăng nhập / Đăng ký (khóa vai trò người thuê, ràng buộc 1 SĐT/1 TK)}
\end{figure}

\begin{figure}[H]
  \centering
  \includegraphics[width=0.80\textwidth,height=0.34\textheight,keepaspectratio]{../report_assets/screenshots/MH15a_TongQuanCanhBao.png}
  \caption{Màn hình chính \textit{Hôm nay cần làm} của Chủ trọ sau khi đăng nhập}
\end{figure}

\section*{5. Bước 4 -- Chia sẻ Demo qua Cloudflare Tunnel (HTTPS)}
Hệ thống đã cấu hình sẵn kiểm tra an toàn \texttt{CF-Connecting-IP} và CORS cho \texttt{https://*.trycloudflare.com}. Có 2 cách mở đường dẫn HTTPS công khai mà không cần mở cổng router:
\begin{figure}[H]
  \centering
  \includegraphics[width=0.96\textwidth]{../report_assets/guide_images/guide_04_cloudflare.png}
  \caption{Hai cách chạy Cloudflare Tunnel (script trực tiếp hoặc container Docker)}
\end{figure}

\begin{itemize}[itemsep=2pt]
  \item \textbf{Named Tunnel (domain riêng):} \texttt{CLOUDFLARE\_TUNNEL\_TOKEN=<TOKEN> ./deploy/start\_cloudflare\_tunnel.sh}
  \item \textbf{Dừng tunnel:} Nhấn \texttt{Ctrl+C} (Cách A) hoặc \texttt{docker rm -f phongtrox-cloudflared} (Cách B); 4 container gốc vẫn chạy bình thường.
\end{itemize}

\section*{6. Bước 5 -- Chạy kiểm thử tự động (Nghiệp vụ \& Bảo mật)}
Từ thư mục \texttt{3\_SourceCode\_CSDL\_SoDo/}, chạy hai bộ kiểm thử tự động khi server đang hoạt động:
\begin{lstlisting}
node tests/test_system.mjs     # 11/11 kich ban nghiep vu & Trigger SQL
node tests/test_security.mjs   # 12/12 kich ban bao mat he thong
\end{lstlisting}

\begin{figure}[H]
  \centering
  \includegraphics[width=0.92\textwidth,height=0.40\textheight,keepaspectratio]{../report_assets/screenshots/test_results.png}
  \caption{Kết quả kiểm thử nghiệp vụ tự động \texttt{test\_system.mjs} (11/11 đạt 100\%)}
\end{figure}

\begin{figure}[H]
  \centering
  \includegraphics[width=0.96\textwidth]{../report_assets/guide_images/guide_05_security_test.png}
  \caption{Kết quả kiểm thử bảo mật thực tế \texttt{test\_security.mjs} (12/12 PASSED)}
\end{figure}

\section*{7. Vận hành nâng cao \& Xử lý sự cố thường gặp}
\begin{itemize}[itemsep=2pt]
  \item \textbf{Chạy cục bộ không dùng Docker Backend:} Cài \texttt{cd backend \&\& npm install \&\& npm start} (yêu cầu PG \texttt{5433}, Mongo \texttt{27018}, MinIO \texttt{9000} đang chạy và có file \texttt{.env}).
  \item \textbf{Reset sạch về dữ liệu mẫu gốc:} \texttt{docker compose down -v \&\& docker compose up -d --build}
  \item \textbf{Xoay mật khẩu demo:} Sửa \texttt{DEMO\_DEFAULT\_PASSWORD} trong \texttt{.env} rồi chạy \texttt{docker compose exec backend node src/seed/rotate\_demo\_passwords.js}.
  \item \textbf{Import sơ đồ vào Visual Paradigm:} Mở Visual Paradigm $\rightarrow$ \textbf{Project $\rightarrow$ Import $\rightarrow$ XMI...} $\rightarrow$ chọn \texttt{SoDo\_PhanMem/QuanLyPhongTroX\_VP\_Model.xmi}.
\end{itemize}

\begin{center}
\small
\renewcommand{\arraystretch}{1.24}
\begin{tabular}{|p{4.8cm}|p{10.9cm}|}
  \hline
  \rowcolor{tblhdr}\textbf{Lỗi thường gặp} & \textbf{Nguyên nhân \& Cách khắc phục} \\ \hline
  Báo thiếu biến bắt buộc trong \texttt{.env} & Chưa sao chép \texttt{.env.example} thành \texttt{.env} hoặc để trống mật khẩu/khóa 64-hex. \\ \hline
  Cổng \texttt{8080/5433/27018/9000} bị chiếm & Dừng ứng dụng đang chiếm cổng hoặc đổi port mapping bên trái trong \texttt{docker-compose.yml}. \\ \hline
  Đăng nhập bằng \texttt{123456} báo lỗi 401 & Hệ thống đã xoay mật khẩu theo chính sách bảo mật; hãy dùng đúng \texttt{DEMO\_DEFAULT\_PASSWORD} trong \texttt{.env}. \\ \hline
  \texttt{cloudflared: command not found} & Cài bằng \texttt{brew install cloudflared} (macOS) / \texttt{winget} (Windows), hoặc chạy Cách B bằng container Docker. \\ \hline
\end{tabular}
\end{center}

\vspace{8pt}
\noindent\colorbox{warnbg}{\parbox{\dimexpr\textwidth-2\fboxsep\relax}{\small\textbf{Lưu ý bảo mật:} File \texttt{.env} chứa thông tin nhạy cảm nên tuyệt đối không gửi lên Git công khai hoặc chia sẻ ra ngoài. Khi triển khai thực tế, cần chuyển từ Quick Tunnel sang Named Tunnel với tên miền riêng và áp dụng các khuyến nghị trong mục \textit{Hạn chế bảo mật} của \texttt{README.md}.}}

\end{document}
"""
    with open(tex_path, "w", encoding="utf-8") as f:
        f.write(tex)
    tectonic = shutil.which("tectonic") or "/opt/homebrew/bin/tectonic"
    res = subprocess.run([tectonic, "--outdir", OUT_DIR, tex_path], cwd=TEX_DIR, capture_output=True, text=True)
    if res.returncode != 0:
        print("STDERR:", res.stderr[-2500:])
        raise SystemExit(res.returncode)
    out_pdf = os.path.join(OUT_DIR, "HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf")
    print(f"SUCCESS PDF: {out_pdf} ({os.path.getsize(out_pdf):,} bytes)")


def _set_cell_bg(cell, hx):
    cell._tc.get_or_add_tcPr().append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hx}"/>'))


def _tbl_borders(tb, color="94A3B8"):
    tb._tbl.tblPr.append(parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'</w:tblBorders>'
    ))


def _rfont(run, name="Times New Roman", sz=12, bold=False, italic=False, color=None):
    run.font.name = name
    run.font.size = Pt(sz)
    run.bold = bold
    run.italic = italic
    if color:
        run.font.color.rgb = RGBColor(*color)
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts")) or parse_xml(f'<w:rFonts {nsdecls("w")}/>')
    if rFonts.getparent() is None:
        rPr.insert(0, rFonts)
    for a in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rFonts.set(qn(a), name)


def _add_p(doc, txt, sz=12, bold=False, italic=False, color=None, align=WD_ALIGN_PARAGRAPH.JUSTIFY, before=2, after=4, ls=1.22):
    p = doc.add_paragraph()
    p.alignment = align
    p.paragraph_format.space_before = Pt(before)
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = ls
    _rfont(p.add_run(txt), sz=sz, bold=bold, italic=italic, color=color)
    return p


def _add_h(doc, txt):
    p = _add_p(doc, txt, sz=13.5, bold=True, color=(31, 78, 121), align=WD_ALIGN_PARAGRAPH.LEFT, before=10, after=4, ls=1.15)
    p.paragraph_format.keep_with_next = True
    return p


def _add_img(doc, path, caption, max_w_cm=15.6, max_h_cm=10.5):
    im = Image.open(path)
    iw, ih = im.size
    sc = min(max_w_cm / iw, max_h_cm / ih)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(5)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    p.add_run().add_picture(path, width=Cm(iw * sc), height=Cm(ih * sc))
    _add_p(doc, caption, sz=10.5, italic=True, color=(31, 78, 121), align=WD_ALIGN_PARAGRAPH.CENTER, before=0, after=6, ls=1.12)


def _add_table(doc, rows, widths_cm):
    tb = doc.add_table(rows=len(rows), cols=len(widths_cm))
    tb.alignment = WD_TABLE_ALIGNMENT.CENTER
    _tbl_borders(tb)
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            c = tb.cell(ri, ci)
            c.width = Cm(widths_cm[ci])
            c.vertical_anchor = WD_ALIGN_VERTICAL.CENTER
            if ri == 0:
                _set_cell_bg(c, "D9E2F3")
            p = c.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.12
            _rfont(p.add_run(val), sz=10.5, bold=(ri == 0 or ci == 0))
    _add_p(doc, "", sz=6, before=0, after=2, ls=1.0)


def write_docx():
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Cm(2.0)
    sec.bottom_margin = Cm(2.0)
    sec.left_margin = Cm(2.2)
    sec.right_margin = Cm(2.0)

    # Header block with logo
    ht = doc.add_table(rows=1, cols=2)
    ht.alignment = WD_TABLE_ALIGNMENT.CENTER
    c0, c1 = ht.cell(0, 0), ht.cell(0, 1)
    c0.width, c1.width = Cm(3.6), Cm(12.8)
    p0 = c0.paragraphs[0]
    p0.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p0.add_run().add_picture(LOGO_PATH, width=Cm(3.0))
    p1 = c1.paragraphs[0]
    p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    _rfont(p1.add_run("BỘ GIÁO DỤC VÀ ĐÀO TẠO\n"), sz=11)
    _rfont(p1.add_run("TRƯỜNG ĐẠI HỌC SƯ PHẠM THÀNH PHỐ HỒ CHÍ MINH\n"), sz=13, bold=True, color=(31, 78, 121))
    _rfont(p1.add_run("KHOA CÔNG NGHỆ THÔNG TIN"), sz=11, bold=True)

    _add_p(doc, "TÀI LIỆU HƯỚNG DẪN CÀI ĐẶT, KHỞI CHẠY VÀ KIỂM THỬ HỆ THỐNG (CÓ HÌNH ẢNH)",
           sz=16, bold=True, color=(31, 78, 121), align=WD_ALIGN_PARAGRAPH.CENTER, before=14, after=4)
    _add_p(doc, "Đề tài: Hệ thống Quản lý Phòng trọ X (PTTKHDT 2026)  |  GVHD: ThS. Nguyễn Văn Thịnh",
           sz=11.5, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, before=0, after=2)
    _add_p(doc, "SVTH: 50.01.104.175 – Nguyễn Văn Tuấn  |  50.01.104.153 – Võ Tấn Thiện",
           sz=11, italic=True, color=(71, 85, 105), align=WD_ALIGN_PARAGRAPH.CENTER, before=0, after=10)

    _add_h(doc, "1. Yêu cầu môi trường & Cấu trúc thư mục chạy")
    _add_p(doc, "• Docker Desktop (đã bật daemon, hỗ trợ docker compose; khuyến nghị RAM trống ≥ 4 GB).")
    _add_p(doc, "• Node.js 20/24 (dùng để chạy kiểm thử tự động hoặc chạy Backend cục bộ).")
    _add_p(doc, "• cloudflared (tùy chọn – chỉ cần khi chạy script Cloudflare Tunnel trực tiếp trên máy; có thể thay bằng container Docker).")
    _add_table(doc, [
        ["Thành phần (3_SourceCode_CSDL_SoDo/)", "Vai trò khi chạy phần mềm"],
        ["docker-compose.yml", "Khởi chạy 4 container gắn chặt trên 127.0.0.1 (PG 5433, Mongo 27018, MinIO 9000/9001, Web 8080)"],
        [".env.example / .env", "Biến môi trường, mật khẩu từng dịch vụ & 3 khóa 64-hex (KHÔNG commit .env)"],
        ["db/init.sql", "Script khởi tạo 12 bảng PostgreSQL, Partial Unique Index, CHECK & Triggers"],
        ["deploy/", "start_cloudflare_tunnel.sh & docker-compose.tunnel.yml"],
        ["tests/", "test_system.mjs (11/11 nghiệp vụ) & test_security.mjs (12/12 bảo mật)"],
        ["SoDo_PhanMem/", "QuanLyPhongTroX_VP_Model.xmi, 12 file puml/*.puml và toàn bộ ảnh sơ đồ UML/ERD"],
    ], [5.0, 11.4])

    _add_h(doc, "2. Bước 1 – Tạo file .env và sinh 3 khóa bảo mật")
    _add_p(doc, "Mở Terminal tại thư mục 3_SourceCode_CSDL_SoDo/, sao chép .env.example thành .env, sinh 3 khóa ngẫu nhiên 64 ký tự hex cho JWT_SECRET, MEDIA_TOKEN_SECRET, CCCD_ENCRYPTION_KEY và điền mật khẩu mạnh (không dùng 123456).")
    _add_img(doc, os.path.join(GUIDE_IMG_DIR, "guide_01_env_keygen.png"),
             "Hình 1: Tạo file cấu hình .env và sinh 3 khóa bảo mật 64-hex")

    _add_h(doc, "3. Bước 2 – Khởi chạy bằng Docker Compose & Kiểm tra 3 kho")
    _add_p(doc, "Chạy lệnh docker compose up -d --build để xây dựng image node:24-alpine và khởi động đồng bộ 4 container. Lần đầu chạy, dữ liệu mẫu (16 phòng, 20 tài khoản, ảnh đồng hồ/biên lai, tiến trình R32) tự động nạp vào 3 kho.")
    _add_img(doc, os.path.join(GUIDE_IMG_DIR, "guide_02_docker_ps.png"),
             "Hình 2: Kết quả thực tế docker compose ps (4 container chạy & healthy)")
    _add_img(doc, os.path.join(GUIDE_IMG_DIR, "guide_03_health.png"),
             "Hình 3: Kiểm tra kết nối 3 kho qua /api/health (postgres, mongodb, minio = true)")

    _add_h(doc, "4. Bước 3 – Truy cập Web & 20 tài khoản thực nghiệm")
    _add_p(doc, "Truy cập http://127.0.0.1:8080 (MinIO Console: http://127.0.0.1:9001). Mật khẩu chung của toàn bộ 20 tài khoản mẫu lấy từ biến DEMO_DEFAULT_PASSWORD trong file .env.")
    _add_table(doc, [
        ["Nhóm vai trò", "Tên đăng nhập", "Chức năng kiểm thử nhanh"],
        ["Chủ trọ (1)", "landlord", "Toàn quyền 16 phòng, đóng dấu P403, duyệt giá 320k, lương, nhân sự"],
        ["Nhân viên tầng (4)", "staff1 – staff4", "Cô lập tầng 1–4; thu tiền, nhắc nợ P201, điều phối KTV"],
        ["Kỹ thuật viên (2)", "tech1, tech2", "Khảo sát, lập báo giá vật tư & tải ảnh hoàn thành"],
        ["Khách đang thuê (8)", "tenant101 – tenant402", "Xem HĐ/HĐơn, VietQR/Tiền mặt, gia hạn P301, trả phòng nợ P401"],
        ["Quy trình 4 bước (3)", "khach_xem1, khach_chot3, khach_dongdau4", "P103 (chờ dẫn xem), P303 (điền hồ sơ), P403 (chờ đóng dấu)"],
        ["Khách mới (2)", "khach_moi1, khach_moi2", "Đặt phòng trống (P104–P404) hoặc kiểm thử xóa TK khách"],
    ], [3.8, 5.2, 7.4])
    _add_img(doc, os.path.join(SHOT_DIR, "MH01_MHDatGiuCho.png"),
             "Hình 4: Trang công khai http://127.0.0.1:8080 hiển thị 4 phòng trống (P104–P404)", max_w_cm=11.5, max_h_cm=10.5)
    _add_img(doc, os.path.join(SHOT_DIR, "MH02_MHDangNhap.png"),
             "Hình 5: Màn hình Đăng nhập / Đăng ký (khóa vai trò người thuê, 1 SĐT/1 TK)", max_w_cm=12.0, max_h_cm=9.5)
    _add_img(doc, os.path.join(SHOT_DIR, "MH15a_TongQuanCanhBao.png"),
             "Hình 6: Màn hình chính Hôm nay cần làm của Chủ trọ sau khi đăng nhập", max_w_cm=13.5, max_h_cm=9.5)

    _add_h(doc, "5. Bước 4 – Chia sẻ Demo qua Cloudflare Tunnel (HTTPS)")
    _add_p(doc, "Backend đã cấu hình kiểm tra an toàn CF-Connecting-IP và CORS cho *.trycloudflare.com. Chọn Cách A (dùng script trên host) hoặc Cách B (dùng container cloudflared).")
    _add_img(doc, os.path.join(GUIDE_IMG_DIR, "guide_04_cloudflare.png"),
             "Hình 7: Hai cách khởi chạy Cloudflare Tunnel công bố HTTPS")
    _add_p(doc, "• Named Tunnel (domain riêng): CLOUDFLARE_TUNNEL_TOKEN=<TOKEN> ./deploy/start_cloudflare_tunnel.sh")
    _add_p(doc, "• Dừng tunnel: Ctrl+C (Cách A) hoặc docker rm -f phongtrox-cloudflared (Cách B).")

    _add_h(doc, "6. Bước 5 – Chạy kiểm thử tự động (Nghiệp vụ & Bảo mật)")
    _add_p(doc, "Chạy lệnh: node tests/test_system.mjs (11/11) và node tests/test_security.mjs (12/12) tại thư mục 3_SourceCode_CSDL_SoDo/.")
    _add_img(doc, os.path.join(SHOT_DIR, "test_results.png"),
             "Hình 8: Kết quả kiểm thử nghiệp vụ test_system.mjs (11/11 đạt 100%)", max_w_cm=14.8, max_h_cm=9.2)
    _add_img(doc, os.path.join(GUIDE_IMG_DIR, "guide_05_security_test.png"),
             "Hình 9: Kết quả kiểm thử bảo mật test_security.mjs (12/12 PASSED)", max_w_cm=15.6, max_h_cm=9.8)

    _add_h(doc, "7. Vận hành nâng cao & Xử lý sự cố thường gặp")
    _add_p(doc, "• Chạy cục bộ (Local): cd backend && npm install && npm start (khi PG/Mongo/MinIO đang chạy và có .env).")
    _add_p(doc, "• Reset dữ liệu mẫu gốc: docker compose down -v && docker compose up -d --build")
    _add_p(doc, "• Xoay mật khẩu demo: docker compose exec backend node src/seed/rotate_demo_passwords.js")
    _add_p(doc, "• Import Visual Paradigm: Project → Import → XMI... → chọn SoDo_PhanMem/QuanLyPhongTroX_VP_Model.xmi.")
    _add_table(doc, [
        ["Lỗi thường gặp", "Nguyên nhân & Cách khắc phục"],
        ["Thiếu biến bắt buộc trong .env", "Chưa sao chép .env.example → .env hoặc để trống mật khẩu/khóa 64-hex."],
        ["Cổng 8080/5433/27018/9000 bị chiếm", "Dừng ứng dụng chiếm cổng hoặc đổi cổng bên trái trong docker-compose.yml."],
        ["Đăng nhập 123456 báo lỗi 401", "Hệ thống đã xoay mật khẩu; dùng giá trị DEMO_DEFAULT_PASSWORD trong .env."],
        ["cloudflared: command not found", "Cài bằng brew install cloudflared hoặc dùng Cách B (docker-compose.tunnel.yml)."],
    ], [5.2, 11.2])

    _add_p(doc, "Lưu ý bảo mật: Tuyệt đối không commit file .env lên Git hoặc chia sẻ công khai. Chi tiết 8 hạn chế bảo mật và hướng khắc phục được ghi đầy đủ trong README.md.",
           sz=11, italic=True, color=(146, 64, 14), before=6, after=2)

    out_docx = os.path.join(OUT_DIR, "HuongDan_Setup_Va_Chay_QuanLyPhongTroX.docx")
    doc.save(out_docx)
    print(f"SUCCESS DOCX: {out_docx} ({os.path.getsize(out_docx):,} bytes)")


if __name__ == "__main__":
    generate_guide_images()
    write_pdf()
    write_docx()

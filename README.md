# Hệ Thống Quản Lý Phòng Trọ X

> **Đồ án môn:** Phân tích và Thiết kế Hướng Đối Tượng (PTTKHDT 2026)  
> **Đơn vị:** Khoa Công nghệ Thông tin – Trường Đại học Sư phạm TP.HCM (HCMUE)  
> **Giảng viên hướng dẫn:** ThS. Nguyễn Văn Thịnh  
> **Nhóm sinh viên thực hiện:**
> - `50.01.104.175` – Nguyễn Văn Tuấn (Nhóm trưởng – TV1)
> - `50.01.104.153` – Võ Tấn Thiện (Thành viên – TV2)

Ứng dụng Web quản lý cơ sở nhà trọ mô hình **2 Website độc lập** (Khách hàng `:8080`, Nội bộ `:8081`) với quy mô **4 tầng · 26 phòng thực tế**, áp dụng kiến trúc đa kho dữ liệu (**Polyglot Persistence**: PostgreSQL 16 gồm 13 bảng + MongoDB 7 + MinIO S3), phân quyền theo vai trò kết hợp JSONB permissions và cô lập dữ liệu theo tầng phụ trách (`managed_floor`).

### Danh mục gói nộp bài (theo đúng yêu cầu của giảng viên)
| Thư mục | Tệp bàn giao | Mô tả |
| :--- | :--- | :--- |
| **[`1_BaoCao/`](1_BaoCao/)** | [`BaoCao_PTTKHDT_QuanLyPhongTroX.pdf`](1_BaoCao/BaoCao_PTTKHDT_QuanLyPhongTroX.pdf)<br>[`BaoCao_PTTKHDT_QuanLyPhongTroX.docx`](1_BaoCao/BaoCao_PTTKHDT_QuanLyPhongTroX.docx) | Báo cáo tiểu luận theo biểu mẫu HCMUE (PDF + Word đồng bộ, đầy đủ **FR-01–FR-15**, **NFR-01–NFR-08**, sơ đồ UML 2.5 đơn sắc nét liền chuẩn). |
| **[`2_PhanCong/`](2_PhanCong/)** | [`PhanCongNhiemVu_DanhGiaDongGop_QuanLyPhongTroX.pdf`](2_PhanCong/PhanCongNhiemVu_DanhGiaDongGop_QuanLyPhongTroX.pdf) | Bảng phân công nhiệm vụ 12 hạng mục & đánh giá mức độ đóng góp theo thang **A/B/C/D** (Nguyễn Văn Tuấn: **Mức A** — thực hiện toàn bộ từ A–Z; Võ Tấn Thiện: **Mức C** — chỉ tham gia thuyết trình và demo sản phẩm; không trùng mức, bỏ phần chữ ký). |
| **[`3_SourceCode_CSDL_SoDo/`](3_SourceCode_CSDL_SoDo/)** | `backend/`, `frontend-customer/`, `frontend-admin/`, `frontend-shared/`, `db/init.sql`, `deploy/`, `tests/`, `SoDo_PhanMem/` | Toàn bộ mã nguồn phần mềm, script CSDL PostgreSQL 13 bảng + 6 RBTV, Cloudflare Tunnel, kiểm thử tự động, file Visual Paradigm `.xmi`, các file `.puml` và toàn bộ sơ đồ PNG/SVG. |
| **[`4_HuongDanChay/`](4_HuongDanChay/)** | [`HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf`](4_HuongDanChay/HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf)<br>[`HuongDan_Setup_Va_Chay_QuanLyPhongTroX.docx`](4_HuongDanChay/HuongDan_Setup_Va_Chay_QuanLyPhongTroX.docx) | Hướng dẫn cài đặt, cấu hình `.env`, Docker Compose, Cloudflare Tunnel & kiểm thử (**có 10 hình ảnh minh họa thực tế**, đủ cả PDF và Word). |
| **[`5_SlideBaoVe/`](5_SlideBaoVe/)** | [`Slide_BaoVe_QuanLyPhongTroX.pptx`](5_SlideBaoVe/Slide_BaoVe_QuanLyPhongTroX.pptx) | Slide thuyết trình bảo vệ đồ án (được tách riêng để thư mục `1_BaoCao/` chỉ chứa đúng báo cáo Word và PDF theo yêu cầu). |

---

## 1. Cấu trúc thư mục nộp bài

```text
QuanLyPhongTroX_PTTKHDT_2026/
├── 1_BaoCao/                                        # [Mục 1] Báo cáo tiểu luận (Word + PDF)
│   ├── BaoCao_PTTKHDT_QuanLyPhongTroX.pdf
│   └── BaoCao_PTTKHDT_QuanLyPhongTroX.docx
├── 2_PhanCong/                                      # [Mục 2] Phân công nhiệm vụ & đánh giá đóng góp (A/C)
│   └── PhanCongNhiemVu_DanhGiaDongGop_QuanLyPhongTroX.pdf
├── 3_SourceCode_CSDL_SoDo/                          # [Mục 3] Source code + CSDL + Sơ đồ phần mềm
│   ├── backend/                                     # Node.js 24 + Express 4.19 (Dockerfile, src/, seed_assets/)
│   ├── frontend-customer/                           # Website 1 (:8080) Khách hàng (xem 26 phòng, đăng ký CCCD)
│   ├── frontend-admin/                              # Website 2 (:8081) Nội bộ (Chủ trọ, Quản lý, KTV)
│   ├── frontend-shared/                             # CSS/JS tiện ích dùng chung
│   ├── db/init.sql                                  # Script CSDL PostgreSQL 16 (13 bảng, Partial Index, Triggers)
│   ├── deploy/                                      # Cloudflare Tunnel (start_cloudflare_tunnel.sh, compose override)
│   ├── tests/                                       # test_system.mjs (11/11), test_security.mjs (12/12)
│   ├── scripts/                                     # Script sinh báo cáo PDF/DOCX, phân công, hướng dẫn, slide, sơ đồ
│   ├── report_latex/                                # Mã nguồn LaTeX của báo cáo, bảng phân công & hướng dẫn
│   ├── report_assets/                               # Logo HCMUE, ảnh chụp màn hình, custom_diagrams & ảnh minh họa
│   ├── SoDo_PhanMem/                                # File sơ đồ phần mềm (tập trung 1 nơi)
│   │   ├── QuanLyPhongTroX_VP_Model.xmi             # Import trực tiếp vào Visual Paradigm (UML 2.1 XMI)
│   │   ├── puml/                                    # 12 file PlantUML chuẩn stereotype
│   │   └── diagrams/                                # Toàn bộ sơ đồ UML/Activity/Swimlane/ERD (PNG + SVG)
│   ├── docker-compose.yml                           # 4 container ràng buộc chặt 127.0.0.1
│   └── .env.example                                 # Mẫu biến môi trường (KHÔNG commit file .env thật)
├── 4_HuongDanChay/                                  # [Mục 4] Hướng dẫn setup & chạy có hình ảnh (Word + PDF)
│   ├── HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf
│   └── HuongDan_Setup_Va_Chay_QuanLyPhongTroX.docx
├── 5_SlideBaoVe/                                    # [Tài liệu phụ] Slide thuyết trình bảo vệ
│   └── Slide_BaoVe_QuanLyPhongTroX.pptx
├── .gitignore
└── README.md                                        # Tài liệu tổng quan & hạn chế bảo mật
```

---

## 2. Kiến trúc hệ thống (Polyglot Persistence)

| Thành phần | Công nghệ / Cổng (`127.0.0.1`) | Vai trò & Cơ chế bảo vệ |
| :--- | :---: | :--- |
| **Backend + 2 Web** | Node.js 24, Express 4.19 (`8080`, `8081`) | Phục vụ REST API & 2 giao diện tĩnh độc lập (Khách hàng `:8080` và Nội bộ `:8081`), chặn chéo cổng `403 WRONG_PORTAL`, `Cache-Control: no-store`, Helmet (CSP/nosniff), `express-rate-limit`, CORS giới hạn localhost + `*.trycloudflare.com`, proxy media riêng tư qua `/api/media/private`. |
| **Frontend** | HTML5 / CSS3 / JS thuần (`frontend-customer/`, `frontend-admin/`, `frontend-shared/`) | Tách cổng Khách hàng (26 phòng, bắt buộc CCCD khi đăng ký) & cổng Nội bộ theo vai trò; badge tự giảm; kéo–thả kèm nút dự phòng; chỉnh cỡ chữ `A− / A / A+` (4 mức). |
| **PostgreSQL 16** | `127.0.0.1:5433` | 13 bảng giao dịch ACID (`users`, `rooms`, `service_prices`, `bookings`, `contracts`, `utility_readings`, `invoices`, `invoice_items`, `payments`, `cashflow_entries`, `maintenance_tickets`, `staff_tasks`, `staff_salaries`). Tài khoản ứng dụng ít đặc quyền `phongtrox_app`; Partial Unique Index (`1 SĐT/1 TK`, `1 HĐ hiệu lực/phòng`); Trigger khóa cứng `users.role` & chặn `DELETE` trên 4 bảng tài chính (`invoices`, `payments`, `utility_readings`, `cashflow_entries`); mã hóa CCCD bằng AES-256-GCM. |
| **MongoDB 7** | `127.0.0.1:27018` | Bật xác thực `--auth` (`phongtrox_mongo_app`). 4 collections phi cấu trúc (`audit_logs`, `ticket_timelines` có Text Index tìm `"R32"`, `room_inspections`, `notifications`). |
| **MinIO S3** | `127.0.0.1:9000` / `9001` | Bucket `public-rooms` (ảnh phòng sạch) và `private-evidence` (biên lai, đồng hồ, bàn giao). Ảnh riêng tư đi qua Backend proxy ký HMAC-SHA256 (`MEDIA_TOKEN_SECRET`, TTL `600s`) sau khi kiểm tra quyền sở hữu. Có **Compensating Rollback** xóa ảnh rác khi transaction PostgreSQL thất bại. |

---

## 3. Hướng dẫn cài đặt & khởi chạy nhanh

Chi tiết kèm hình ảnh minh họa xem tại [`4_HuongDanChay/HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf`](4_HuongDanChay/HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf).

### 3.1. Chuẩn bị file `.env`

```bash
cd 3_SourceCode_CSDL_SoDo
cp .env.example .env
node -e "const c=require('crypto'); ['JWT_SECRET','MEDIA_TOKEN_SECRET','CCCD_ENCRYPTION_KEY'].forEach(k=>console.log(k+'='+c.randomBytes(32).toString('hex')))"
```

Điền đầy đủ mật khẩu mạnh cho PostgreSQL, MongoDB, MinIO, 3 khóa 64-hex và `DEMO_DEFAULT_PASSWORD` (**không dùng `123456`**).

### 3.2. Chạy bằng Docker Compose (khuyến nghị)

```bash
cd 3_SourceCode_CSDL_SoDo
docker compose up -d --build
```

- **Website 1 (Khách hàng):** http://127.0.0.1:8080
- **Website 2 (Nội bộ — Chủ trọ / Quản lý / KTV):** http://127.0.0.1:8081
- **Healthcheck 3 kho:** http://127.0.0.1:8080/api/health
- **MinIO Console:** http://127.0.0.1:9001 *(đăng nhập theo `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` trong `.env`)*

### 3.3. Chạy công khai qua Cloudflare Tunnel (HTTPS)

- **Cách A – Script có sẵn (đã cài `cloudflared` trên host):**
  ```bash
  cd 3_SourceCode_CSDL_SoDo
  ./deploy/start_cloudflare_tunnel.sh
  # Named Tunnel (domain riêng):
  CLOUDFLARE_TUNNEL_TOKEN=<TOKEN> ./deploy/start_cloudflare_tunnel.sh
  ```
- **Cách B – Container `cloudflared` trong Docker (không cần cài trên host):**
  ```bash
  cd 3_SourceCode_CSDL_SoDo
  docker compose -f docker-compose.yml -f deploy/docker-compose.tunnel.yml up -d
  docker logs -f phongtrox-cloudflared
  ```

### 3.4. Chạy kiểm thử tự động & tái tạo báo cáo/tài liệu

```bash
cd 3_SourceCode_CSDL_SoDo

# Kiểm thử nghiệp vụ (11/11) & bảo mật (12/12)
node tests/test_system.mjs
node tests/test_security.mjs

# Biên dịch lại báo cáo PDF + DOCX (có FR-01..FR-15 & NFR-01..NFR-08)
python3 scripts/build_latex_report.py && python3 scripts/audit_final_pdf.py
python3 scripts/build_docx_report.py

# Biên dịch lại bảng phân công (A/C), hướng dẫn có ảnh & slide HCMUE
python3 scripts/build_assignment_pdf.py
python3 scripts/build_setup_guide.py
python3 scripts/generate_slides_pptx.py
```

---

## 4. Tài khoản thực nghiệm (26 tài khoản)

Dữ liệu mẫu tự nạp khi khởi chạy lần đầu trên CSDL trống. **Mật khẩu chung lấy từ `DEMO_DEFAULT_PASSWORD` trong `3_SourceCode_CSDL_SoDo/.env`** (đã băm bcrypt, `123456` bị từ chối).

| Nhóm | Tài khoản | Vai trò / Phạm vi |
| :--- | :--- | :--- |
| **Chủ trọ (1)** | `landlord` | Toàn quyền 26 phòng, đóng dấu HĐ, theo dõi hạn HĐ, Sổ Thu–Chi, lợi nhuận ròng, gia hạn/thanh lý cọc, duyệt giá, trả lương, cấp quyền nhân viên (`users.permissions`), xóa TK khách |
| **Quản lý tầng (4)** | `staff1`, `staff2`, `staff3`, `staff4` | Cô lập cố định Tầng 1, 2, 3, 4 (`managed_floor`), tiếp khách chuyển HĐ, Thu–Chi, điều phối KTV |
| **Kỹ thuật viên (2)** | `tech1`, `tech2` | Khảo sát, báo giá vật tư & tải ảnh hoàn thành phiếu được giao |
| **Khách đang thuê (14)** | `tenant101`–`tenant404` | 14 phòng đang thuê (sẵn case gia hạn `P301`, trả phòng nợ `P401`, quá hạn `P201`, sắp hết hạn `P103`/`P204`/`P305`) |
| **Khách quy trình đặt phòng (3)** | `khach_xem1`, `khach_chot3`, `khach_dongdau4` | Hẹn xem (`P104`), đã chốt chờ chuyển (`P303`), chờ Chủ trọ đóng dấu (`P403`) |
| **Khách mới (2)** | `khach_moi1`, `khach_moi2` | Đặt 8 phòng trống (`P105, P106, P206, P207, P306, P307, P405, P406`) |

---

## 5. Bảo mật đã triển khai & Các hạn chế về bảo mật

### 5.1. Biện pháp bảo mật đã triển khai (`tests/test_security.mjs`: 12/12 PASSED)
1. **Ràng buộc cổng nội bộ:** Toàn bộ 5 cổng (`5433`, `27018`, `9000`, `9001`, `8080`) chỉ bind vào `127.0.0.1`.
2. **Xác thực & phân quyền DB tối thiểu:** MongoDB bật `--auth`; PostgreSQL dùng tài khoản ứng dụng `phongtrox_app` (không superuser, 0 bảng sở hữu, bị chặn `DELETE`/`TRUNCATE`/DDL trên bảng tài chính).
3. **Mã hóa & che dữ liệu nhạy cảm:** CCCD được mã hóa **AES-256-GCM** (IV ngẫu nhiên mỗi lần gọi, prefix `enc:v1:`) trong PostgreSQL; API chỉ trả 3 ký tự cuối và không lộ ciphertext.
4. **JWT & kiểm soát phiên:** Token JWT thời hạn `8h`; khi khóa tài khoản (`is_active = false`), backend kiểm tra DB mỗi request nên token bị thu hồi tức thời.
5. **Hardening HTTP & Rate limit:** `helmet` bật CSP (`default-src 'self'`) và `nosniff`, tắt `x-powered-by`; `express-rate-limit` giới hạn đăng nhập sai (`5/15 phút`), đăng ký (`10/15 phút`), đặt lịch (`5/15 phút`), xử lý an toàn `CF-Connecting-IP` sau Cloudflare Tunnel.
6. **Upload & Media Proxy:** Kiểm tra chữ ký **magic bytes** thực tế (chặn giả mạo PNG/JPEG/WEBP/PDF, giới hạn `5MB`); ảnh riêng tư qua proxy `/api/media/private` ký HMAC-SHA256 (`MEDIA_TOKEN_SECRET`, TTL `600s`), không lộ cổng MinIO `9000` hay JWT trên URL.
7. **Nền tảng & dependencies:** Image `node:24-alpine`, `npm audit` không còn lỗ hổng mức `high` hoặc `critical`.

### 5.2. Các hạn chế về bảo mật cần lưu ý (chưa phù hợp triển khai production quy mô lớn)

| STT | Hạn chế bảo mật | Mức độ | Giải thích & Hướng khắc phục khi lên Production |
| :---: | :--- | :---: | :--- |
| 1 | **JWT lưu ở `localStorage`** | Trung bình | Dễ bị đánh cắp nếu phát sinh XSS (dù đã bật CSP). *Khắc phục:* chuyển sang cookie `HttpOnly; Secure; SameSite=Lax` kèm CSRF token. |
| 2 | **Chưa có danh sách thu hồi JWT khi đăng xuất chủ động** | Trung bình | Đăng xuất hiện mới xóa token ở client; token cũ vẫn còn hiệu lực đến hết `8h` (trừ khi tài khoản bị khóa). *Khắc phục:* bổ sung Redis blacklist hoặc `token_version`/refresh token ngắn hạn. |
| 3 | **Rate limiter lưu trong bộ nhớ tiến trình (in-memory)** | Thấp–TB | Mất trạng thái đếm khi restart backend và không chia sẻ giữa nhiều replica. *Khắc phục:* dùng Redis store cho `express-rate-limit`. |
| 4 | **Cloudflare Quick Tunnel & CORS `*.trycloudflare.com`** | Trung bình | Quick Tunnel không có SLA cố định và regex CORS chấp nhận mọi subdomain `trycloudflare.com`. *Khắc phục:* chuyển sang **Named Tunnel** với domain riêng và thay regex bằng allowlist domain chính xác. |
| 5 | **Chưa bật TLS nội bộ giữa các container & backend dùng root key MinIO** | Trung bình | Kết nối PG/Mongo/MinIO trong mạng Docker dùng plaintext; backend dùng `MINIO_ROOT_USER`/`MINIO_ROOT_PASSWORD` thay vì IAM user riêng. *Khắc phục:* bật mTLS/TLS nội bộ và tạo IAM user giới hạn đúng 2 bucket. |
| 6 | **Quản lý khóa tĩnh trong `.env`, chưa xoay vòng khóa CCCD** | Trung bình | Nếu lộ `.env` sẽ ảnh hưởng đồng thời JWT, HMAC và CCCD (`enc:v1:`). *Khắc phục:* dùng Vault / Cloud KMS và hỗ trợ key versioning (`enc:v2:`) để xoay vòng khóa định kỳ. |
| 7 | **Chưa có 2FA, CAPTCHA & quét mã độc tệp tải lên (AV)** | Thấp–TB | Đăng ký/đặt xem mới chỉ bảo vệ bằng rate limit; upload mới kiểm magic bytes chứ chưa quét virus hoặc re-encode ảnh. *Khắc phục:* tích hợp Turnstile/CAPTCHA, TOTP 2FA cho Chủ trọ và ClamAV/Sharp re-encode ảnh. |
| 8 | **Đối soát ảnh biên lai VietQR thủ công & thiếu sao lưu tự động có mã hóa** | Nghiệp vụ / TB | Rủi ro ảnh chuyển khoản chỉnh sửa giả mạo; dữ liệu chưa có lịch backup tự động offsite. *Khắc phục:* tích hợp webhook ngân hàng (SePay/Casso/Open Banking) và cron backup mã hóa hằng ngày. |

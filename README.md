# Hệ Thống Quản Lý Phòng Trọ X

> **Đồ án môn:** Phân tích và Thiết kế Hướng Đối Tượng (PTTKHDT 2026)  
> **Đơn vị:** Khoa Công nghệ Thông tin – Trường Đại học Sư phạm TP.HCM (HCMUE)  
> **Giảng viên hướng dẫn:** ThS. Nguyễn Văn Thịnh  
> **Nhóm sinh viên thực hiện:**
> - `50.01.104.175` – Nguyễn Văn Tuấn (Nhóm trưởng – TV1, **Mức A**)
> - `50.01.104.153` – Võ Tấn Thiện (Thành viên – TV2, **Mức C**)

Ứng dụng Web quản lý cơ sở nhà trọ mô hình **2 Website độc lập** (Khách hàng `:8080`, Nội bộ `:8081`) với quy mô **4 tầng × 10 phòng = 40 phòng (`P101–P410`)**, toàn bộ 40 ảnh phòng thực tế từ **Nhà Tốt (`nhatot.com`, 20–55 m²)** được tích hợp sẵn cục bộ để chạy trên **mọi máy tính (Windows / macOS / Linux)** chỉ bằng **1 thao tác khởi chạy**, áp dụng kiến trúc đa kho dữ liệu (**Polyglot Persistence**: PostgreSQL 16 gồm 13 bảng + MongoDB 7 `--auth` + MinIO S3).

### Danh mục gói nộp bài (6 thư mục theo đúng yêu cầu nộp + kịch bản Live Demo)
| Thư mục / Tệp | Tệp bàn giao | Mô tả |
| :--- | :--- | :--- |
| **[`1_BaoCao/`](1_BaoCao/)** | [`BaoCao_PTTKHDT_QuanLyPhongTroX.pdf`](1_BaoCao/BaoCao_PTTKHDT_QuanLyPhongTroX.pdf)<br>[`BaoCao_PTTKHDT_QuanLyPhongTroX.docx`](1_BaoCao/BaoCao_PTTKHDT_QuanLyPhongTroX.docx) | Báo cáo tiểu luận theo biểu mẫu ĐH Sư phạm TP.HCM (**PDF 129 trang & Word đồng bộ 100%**, giữ art style sơ đồ cổ điển, 2 Website, 40 phòng, ảnh Nhà Tốt, 13 bảng PostgreSQL). |
| **[`2_PhanCong/`](2_PhanCong/)** | [`PhanCongNhiemVu_DanhGiaDongGop_QuanLyPhongTroX.pdf`](2_PhanCong/PhanCongNhiemVu_DanhGiaDongGop_QuanLyPhongTroX.pdf) | Bảng phân công nhiệm vụ 12 hạng mục & đánh giá mức độ đóng góp theo thang **A/B/C/D** (Nguyễn Văn Tuấn: **Mức A**, Võ Tấn Thiện: **Mức C** — không trùng mức, không phần ký tên). |
| **[`3_SourceCode_CSDL_SoDo/`](3_SourceCode_CSDL_SoDo/)** | `backend/`, `frontend-customer/`, `frontend-admin/`, `frontend-shared/`, `db/`, `deploy/`, `tests/`, `SoDo_PhanMem/`, `docker-compose.yml`, `.env.example`, `start_project.sh`, `start_project.bat` | Mã nguồn đầy đủ (kèm **40 ảnh phòng thật Nhà Tốt**), script tự khởi tạo CSDL & phân quyền tối thiểu (`init.sql`, `02_init_app_role.sh`, `mongo-init.js`), launcher **1 lệnh đa nền tảng**, Cloudflare Tunnel, kiểm thử (`12/12` nghiệp vụ + `12/12` bảo mật), Visual Paradigm `.xmi`, 39 file `.puml` và bộ sơ đồ PNG/SVG cổ điển. |
| **[`4_HuongDanChay/`](4_HuongDanChay/)** | [`HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf`](4_HuongDanChay/HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf)<br>[`HuongDan_Setup_Va_Chay_QuanLyPhongTroX.docx`](4_HuongDanChay/HuongDan_Setup_Va_Chay_QuanLyPhongTroX.docx) | Hướng dẫn setup & chạy phần mềm (**PDF & Word** có hình ảnh minh họa từng bước, khởi chạy 1 lệnh trên Windows/macOS/Linux). |
| **[`5_SlideThuyetTrinh/`](5_SlideThuyetTrinh/)** | [`Slide_BaoVe_QuanLyPhongTroX_HCMUE.pptx`](5_SlideThuyetTrinh/Slide_BaoVe_QuanLyPhongTroX_HCMUE.pptx) | Slide PowerPoint thuyết trình bảo vệ **28 trang chuẩn 16:9**, đúng thứ tự sơ đồ `1 → 8`, đủ **5 sơ đồ hoạt động Swimlane** (Ký HĐ, Thanh toán, Đóng hóa đơn, Bảo trì, Trả phòng) có đầy đủ vai trò Chủ trọ, sơ đồ tuần tự UC06 dễ đọc và 12 ảnh giao diện thực tế. |
| **[`6_VideoThuyetTrinh/`](6_VideoThuyetTrinh/)** | [`01_Video_ThuyetTrinh_Slide_QuanLyPhongTroX.mov`](6_VideoThuyetTrinh/01_Video_ThuyetTrinh_Slide_QuanLyPhongTroX.mov)<br>[`02_Video_Demo_SanPham_QuanLyPhongTroX.mov`](6_VideoThuyetTrinh/02_Video_Demo_SanPham_QuanLyPhongTroX.mov) | **2 video thuyết trình & demo** (tổng ~18 phút 36 giây): Video 1 thuyết trình slide 28 trang (~10p40s) + Video 2 live demo sản phẩm trên 2 Website (~7p56s). |
| **[`KICH_BAN_THUYET_TRINH_28_SLIDE.md`](KICH_BAN_THUYET_TRINH_28_SLIDE.md)** | `KICH_BAN_THUYET_TRINH_28_SLIDE.md` | Kịch bản thuyết trình chi tiết cho từng slide (`Slide 01` → `Slide 28`), phân vai 2 thành viên (~20 phút). |
| **[`LIVE_DEMO_TEST_CASES.md`](LIVE_DEMO_TEST_CASES.md)** | `LIVE_DEMO_TEST_CASES.md` | Kịch bản **12 test case Live Demo (`TC-01` → `TC-12`)**, bảng tài khoản mẫu và lệnh reset nhanh. |

---

## 1. Cấu trúc thư mục nộp bài

```text
QuanLyPhongTroX_PTTKHDT_2026_NopBai/
├── 1_BaoCao/                                        # [Mục 1] Báo cáo tiểu luận (Word + PDF)
│   ├── BaoCao_PTTKHDT_QuanLyPhongTroX.pdf
│   └── BaoCao_PTTKHDT_QuanLyPhongTroX.docx
├── 2_PhanCong/                                      # [Mục 2] Phân công nhiệm vụ & đánh giá đóng góp (Tuấn A / Thiện C)
│   └── PhanCongNhiemVu_DanhGiaDongGop_QuanLyPhongTroX.pdf
├── 3_SourceCode_CSDL_SoDo/                          # [Mục 3] Source code + CSDL + Sơ đồ + Launcher 1 lệnh
│   ├── backend/                                     # Node.js 24 + Express 4.19 (Dockerfile, src/, seed_assets/rooms/ 40 ảnh Nhà Tốt)
│   ├── frontend-customer/                           # Website 1 (:8080) Khách hàng (40 phòng, đăng ký CCCD)
│   ├── frontend-admin/                              # Website 2 (:8081) Nội bộ (Chủ trọ, Quản lý, KTV)
│   ├── frontend-shared/                             # CSS/JS tiện ích dùng chung
│   ├── db/
│   │   ├── init.sql                                 # 13 bảng PostgreSQL 16, 2 Partial Unique Index, 5 Triggers
│   │   ├── 02_init_app_role.sh                      # Tự tạo & cấp quyền tối thiểu phongtrox_app khi volume trống
│   │   └── mongo-init.js                            # Tự tạo tài khoản phongtrox_mongo_app cho MongoDB (--auth)
│   ├── deploy/                                      # Cloudflare Tunnel (start_cloudflare_tunnel.sh, compose override)
│   ├── tests/                                       # test_system.mjs (12/12), test_security.mjs (12/12)
│   ├── SoDo_PhanMem/                                # File sơ đồ phần mềm (art style cổ điển đồng bộ báo cáo)
│   │   ├── QuanLyPhongTroX_VP_Model.xmi             # Import trực tiếp vào Visual Paradigm (UML 2.1 XMI)
│   │   ├── puml/                                    # 39 file PlantUML
│   │   └── diagrams/                                # Bộ sơ đồ PNG/SVG cổ điển đồng bộ 2 Website, 40 phòng, 13 bảng
│   ├── docker-compose.yml                           # 4 container ràng buộc chặt 127.0.0.1
│   ├── .env.example                                 # Mẫu biến môi trường (KHÔNG chứa .env thật)
│   ├── start_project.sh                             # Khởi chạy 1 lệnh (macOS / Linux)
│   └── start_project.bat                            # Khởi chạy 1 thao tác (Windows — nhấn đúp chuột)
├── 4_HuongDanChay/                                  # [Mục 4] Hướng dẫn setup & chạy có hình ảnh (Word + PDF)
│   ├── HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf
│   └── HuongDan_Setup_Va_Chay_QuanLyPhongTroX.docx
├── 5_SlideThuyetTrinh/                              # [Mục 5] Slide PowerPoint thuyết trình (28 trang 16:9)
│   └── Slide_BaoVe_QuanLyPhongTroX_HCMUE.pptx
├── 6_VideoThuyetTrinh/                              # [Mục 6] Video thuyết trình slide & demo (~18p36s)
│   ├── 01_Video_ThuyetTrinh_Slide_QuanLyPhongTroX.mov
│   └── 02_Video_Demo_SanPham_QuanLyPhongTroX.mov
├── KICH_BAN_THUYET_TRINH_28_SLIDE.md                # Kịch bản thuyết trình chi tiết 28 slide
├── LIVE_DEMO_TEST_CASES.md                          # Kịch bản 12 test case Live Demo từng bước
├── .gitignore
└── README.md
```

---

## 2. Khởi chạy nhanh trên mọi máy tính (Chỉ cần Docker Desktop)

Chi tiết kèm hình ảnh minh họa xem tại [`4_HuongDanChay/HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf`](4_HuongDanChay/HuongDan_Setup_Va_Chay_QuanLyPhongTroX.pdf).

### Cách 1 — Khởi chạy tự động 1 lệnh (Khuyên dùng)
- **Windows:** Mở thư mục `3_SourceCode_CSDL_SoDo\` và **nhấn đúp `start_project.bat`**.
- **macOS / Linux:**
  ```bash
  cd 3_SourceCode_CSDL_SoDo
  ./start_project.sh
  ```

Script tự động:
1. Sinh file `.env` mới với mật khẩu mạnh & 3 khóa 64-hex ngẫu nhiên (nếu chưa có `.env`).
2. Build & khởi động đồng bộ 4 container Docker (PostgreSQL 16, MongoDB 7 `--auth`, MinIO S3, Backend Node.js 24).
3. Tự động khởi tạo 13 bảng, 5 Trigger, cấp quyền tối thiểu cho `phongtrox_app` và `phongtrox_mongo_app` (**không cần chạy tay `migrate.js` hay `mongosh`**).
4. Tự nạp **40 phòng (`P101–P410`)**, **40 ảnh phòng thật Nhà Tốt** (từ thư mục cục bộ `backend/seed_assets/rooms/`), 26 tài khoản mẫu, hợp đồng, hóa đơn, ảnh công tơ, biên lai và lịch sử MongoDB.
5. Chờ `/api/health` báo cả 3 kho đều `true` rồi in sẵn URL & `DEMO_DEFAULT_PASSWORD` ra màn hình.

### Các đường dẫn sau khi khởi chạy
- **Website 1 (Khách hàng — 40 phòng):** http://127.0.0.1:8080
- **Website 2 (Nội bộ — Chủ trọ / QL / KTV):** http://127.0.0.1:8081
- **Healthcheck 3 kho:** http://127.0.0.1:8080/api/health
- **MinIO Console:** http://127.0.0.1:9001 *(đăng nhập theo `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` trong `.env`)*

### Chạy kiểm thử tự động & Cloudflare Tunnel
```bash
cd 3_SourceCode_CSDL_SoDo
node tests/test_system.mjs      # 12/12 nghiệp vụ, tách 2 Website & 40 phòng
node tests/test_security.mjs    # 12/12 bảo mật

# Mở đường dẫn HTTPS công khai qua Cloudflare Tunnel (tùy chọn):
./deploy/start_cloudflare_tunnel.sh
# hoặc bằng Docker container:
docker compose -f docker-compose.yml -f deploy/docker-compose.tunnel.yml up -d
```

---

## 3. Tài khoản thực nghiệm (26 tài khoản · 40 phòng)

**Mật khẩu chung của 26 tài khoản mẫu** được in trên Terminal khi chạy `start_project.sh` / `start_project.bat` và lưu ở biến `DEMO_DEFAULT_PASSWORD` trong `3_SourceCode_CSDL_SoDo/.env`.

| Nhóm | Tài khoản | Vai trò / Phạm vi |
| :--- | :--- | :--- |
| **Chủ trọ (1)** | `landlord` | Toàn quyền 40 phòng, đóng dấu HĐ, Sổ Thu–Chi, lợi nhuận ròng, gia hạn/thanh lý cọc, duyệt giá, trả lương, cấp quyền nhân viên, xóa TK khách |
| **Quản lý tầng (4)** | `staff1`, `staff2`, `staff3`, `staff4` | Cô lập cố định 10 phòng/tầng (`managed_floor` Tầng 1–4), tiếp khách chuyển HĐ, Thu–Chi, điều phối KTV |
| **Kỹ thuật viên (2)** | `tech1`, `tech2` | Khảo sát, báo giá vật tư & tải ảnh hoàn thành phiếu được giao |
| **Khách đang thuê (14)** | `tenant101`–`tenant404` | 14 phòng đang thuê (sẵn case gia hạn `P301`, trả phòng nợ `P401`, quá hạn `P201`, sắp hết hạn `P103`/`P204`/`P305`) |
| **Khách quy trình đặt phòng (3)** | `khach_xem1`, `khach_chot3`, `khach_dongdau4` | Hẹn xem (`P104`), đã chốt chờ chuyển (`P303`), chờ Chủ trọ đóng dấu (`P403`) |
| **Khách mới (2)** | `khach_moi1`, `khach_moi2` | Đặt ngay **22 phòng trống** (`P105–P110, P206–P210, P306–P310, P405–P410`) |

---

## 4. Kiến trúc hệ thống & Bảo mật

| Thành phần | Công nghệ / Cổng (`127.0.0.1`) | Vai trò & Cơ chế bảo vệ |
| :--- | :---: | :--- |
| **Backend + 2 Web** | Node.js 24, Express 4.19 (`8080`, `8081`) | Phục vụ REST API & 2 giao diện tĩnh độc lập, chặn chéo cổng `403 WRONG_PORTAL`, `Cache-Control: no-store`, Helmet (CSP/nosniff), `express-rate-limit`, CORS giới hạn localhost + `*.trycloudflare.com`, proxy media riêng tư `/api/media/private`. |
| **PostgreSQL 16** | `127.0.0.1:5433` | 13 bảng ACID; tài khoản ít đặc quyền `phongtrox_app` (tự khởi tạo bởi `db/02_init_app_role.sh`); Partial Unique Index (`1 SĐT/1 TK`, `1 HĐ hiệu lực/phòng`); Trigger khóa cứng `users.role` & chặn `DELETE` trên 4 bảng tài chính; CCCD mã hóa **AES-256-GCM**. |
| **MongoDB 7** | `127.0.0.1:27018` | Bật xác thực `--auth` (`phongtrox_mongo_app` tự khởi tạo bởi `db/mongo-init.js`); 4 collections (`audit_logs`, `ticket_timelines` có Text Index tìm `"R32"`, `room_inspections`, `notifications`). |
| **MinIO S3** | `127.0.0.1:9000` / `9001` | Bucket `public-rooms` (40 ảnh thật Nhà Tốt) và `private-evidence` (biên lai, đồng hồ, bàn giao — ký HMAC-SHA256 TTL `600s` + Compensating Rollback). |

# Hệ Thống Quản Lý Phòng Trọ X

Đồ án môn **Phân tích và Thiết kế Hướng Đối Tượng (PTTKHDT)** — xây dựng ứng dụng Web quản lý cơ sở nhà trọ theo mô hình **4 tầng × 4 phòng (16 phòng)**, áp dụng kiến trúc đa kho dữ liệu (**Polyglot Persistence**: PostgreSQL + MongoDB + MinIO/S3) và phân quyền chặt chẽ theo vai trò & tầng phụ trách.

📄 **Báo cáo đồ án:** [BaoCao_PTTKHDT_QuanLyPhongTroX.pdf](BaoCao_PTTKHDT_QuanLyPhongTroX.pdf) (mã nguồn LaTeX trong [`report_latex/`](report_latex/)).

---

## 1. Kiến trúc kỹ thuật (Polyglot Persistence)

- **Backend (`backend/`)**: Node.js + Express REST API, phục vụ luôn giao diện tĩnh tại cổng `8080`. Áp dụng `Cache-Control: no-store` cho toàn bộ endpoint API để giao diện và huy hiệu (badge) việc cần làm luôn đồng bộ tức thời.
- **Frontend (`frontend/`)**: HTML5 / CSS3 / JavaScript thuần. Tách riêng bố cục **Public Storefront** (khách xem phòng công khai, không hiện sidebar) và **Workspace** (thanh menu riêng theo đúng vai trò), hỗ trợ chỉnh cỡ chữ `A− / A / A+` (4 mức) và chế độ tương phản cao.
- **3 kho dữ liệu chuyên biệt**:
  | Kho dữ liệu | Cổng mặc định | Thành phần lưu trữ & Vai trò |
  | :--- | :---: | :--- |
  | **PostgreSQL 16** | `5433` | 12 bảng giao dịch (`users`, `rooms`, `service_prices`, `bookings`, `contracts`, `utility_readings`, `invoices`, `invoice_items`, `payments`, `maintenance_tickets`, `staff_tasks`, `staff_salaries`). Áp dụng Partial Unique Index (1 SĐT / 1 TK, 1 hợp đồng hiệu lực / 1 phòng) và Trigger khóa cứng `users.role`, chặn `DELETE` lịch sử tài chính. |
  | **MongoDB 7** | `27018` | `audit_logs`, `ticket_timelines` (có Text Index tìm kiếm phi cấu trúc như `"R32"`), `room_inspections`, `notifications`. |
  | **MinIO / S3-compatible** | `9000` / `9001` | Bucket công khai `public-rooms` và bucket riêng tư `private-evidence` (cấp Presigned URL hết hạn sau `600s` sau khi kiểm tra RBAC & quyền sở hữu). Có cơ chế hoàn tác xóa tệp rác khi giao dịch PostgreSQL thất bại. |

---

## 2. Chức năng chính theo vai trò

- **Khách công khai (Chưa đăng nhập)**:
  - Xem danh sách 4 phòng trống (`P104`, `P204`, `P304`, `P404` — mỗi tầng 1 phòng), lọc theo giá/trạng thái, đặt lịch xem phòng.
  - Tự đăng ký tài khoản (**khóa cứng vai trò `tenant`**, ràng buộc **1 SĐT / 1 tài khoản**).
- **Người thuê trọ (`tenant`)**:
  - Theo dõi hợp đồng, gửi yêu cầu gia hạn hoặc báo trả phòng.
  - Xem hóa đơn, ảnh đồng hồ điện nước; thanh toán **Online (VietQR kèm biên lai)** hoặc báo nộp **Tiền mặt**.
  - Gửi phiếu báo hỏng kèm ảnh hiện trường và theo dõi tiến độ/ảnh hoàn thành.
  - Khách mới chưa có hợp đồng có mục **Tìm phòng & Giữ chỗ** để đặt phòng và điền hồ sơ CCCD/địa chỉ sau khi nhân viên chốt xem phòng.
- **Nhân viên vận hành theo tầng (`staff`)**:
  - Mục **Cần làm hôm nay** đặt đầu menu kèm badge tự giảm sau mỗi thao tác.
  - Cô lập dữ liệu chặt chẽ theo tầng được phân công (`managed_floor` 1–4): dẫn xem & chốt phòng, dọn phòng sau trả, chốt chỉ số điện nước kèm ảnh công tơ.
  - Thu tiền & nhắc nợ: xác nhận đã thu đủ (**Online / Tiền mặt**), gửi nhắc đóng tiền trực tiếp, hủy hóa đơn sai (`DA_HUY`, không xóa cứng).
  - Điều phối kỹ thuật viên và duyệt kết quả sau khi thợ tải ảnh hoàn thành; xem lịch sử lương của bản thân.
- **Kỹ thuật viên (`technician`)**:
  - Mục **Cần làm hôm nay** và **Việc sửa chữa** được giao.
  - Bắt đầu sửa ngay nếu không tốn vật tư, hoặc lập bảng báo giá vật tư trình Chủ trọ duyệt; tải ảnh hoàn thành chờ nhân viên tầng nghiệm thu.
- **Chủ trọ (`landlord`)**:
  - Mục **Hôm nay cần làm** đứng đầu menu: tổng quan 4 tầng, doanh thu, chi phí sửa chữa, chi phí lương, cảnh báo phòng chờ > 48h, biểu đồ SVG và **tra cứu / Hồ sơ chi tiết hợp nhất 3 kho** (thay JSON thô).
  - **Hợp đồng & Đóng dấu**: đóng dấu kích hoạt hợp đồng (bước 4 quy trình đặt phòng), duyệt gia hạn & thanh lý trừ công nợ/hoàn cọc.
  - **Duyệt chi phí sửa**: phê duyệt/từ chối báo giá vật tư và chỉ định bên chịu phí.
  - **Phòng & Bảng giá**, **Lương nhân viên** (`staff_salaries`), **Tài khoản & Nhân sự** (phân tầng phụ trách, khóa/mở khóa, đặt lại mật khẩu, xóa tài khoản khách chưa ràng buộc — cấm đổi `role`), và **Giao việc nhân viên** (Kanban 4 cột + chế độ Theo nhân viên).

> **Quy trình đặt phòng 4 bước:** Khách hẹn xem phòng trống → Nhân viên tầng dẫn xem & xác nhận khách chốt → Khách điền CCCD/địa chỉ/ngày thuê → Chủ trọ đóng dấu kích hoạt hợp đồng.

---

## 3. Tài khoản thực nghiệm (Seed data)

Dữ liệu mẫu được tự động nạp khi khởi chạy lần đầu trên CSDL trống (**mật khẩu chung: `123456`**):

| Nhóm | Tài khoản | Vai trò / Phụ trách |
| :--- | :--- | :--- |
| **Chủ trọ** | `landlord` | Toàn quyền 4 tầng (16 phòng), hợp đồng, duyệt chi phí, lương & nhân sự |
| **Nhân viên tầng** | `staff1`, `staff2`, `staff3`, `staff4` | Phụ trách cố định Tầng 1, Tầng 2, Tầng 3, Tầng 4 |
| **Kỹ thuật viên** | `tech1`, `tech2` | Xử lý phiếu bảo trì được nhân viên tầng điều phối |
| **Khách đang thuê** | `tenant101`, `tenant102`, `tenant201`, `tenant202`, `tenant301`, `tenant302`, `tenant401`, `tenant402` | Đang thuê phòng `P*01`, `P*02` (có sẵn case gia hạn `P301`, trả phòng nợ hóa đơn `P401`, quá hạn `P201`) |
| **Khách quy trình 4 bước** | `khach_xem1`, `khach_chot3`, `khach_dongdau4` | Đang ở các bước: hẹn xem (`P103`), đã chốt chờ điền hồ sơ (`P303`), chờ Chủ trọ đóng dấu (`P403`) |
| **Khách mới chưa thuê** | `khach_moi1`, `khach_moi2` | Dùng kiểm thử đặt phòng mới hoặc xóa tài khoản khách |

- **4 phòng trống để kiểm thử trực tiếp:** `P104` (Tầng 1), `P204` (Tầng 2), `P304` (Tầng 3), `P404` (Tầng 4).

---

## 4. Hướng dẫn cài đặt & khởi chạy

### Cách 1: Chạy bằng Docker Compose (khuyến nghị)

```bash
docker compose up -d --build
```

Sau khi các dịch vụ khởi động xong, truy cập:
- **Ứng dụng Web:** http://localhost:8080
- **Healthcheck 3 kho:** http://localhost:8080/api/health
- **MinIO Console:** http://localhost:9001 (`minioadmin` / `minioadmin_secret_2026`)

### Cách 2: Chạy cục bộ (Local)

Đảm bảo đã chạy sẵn **PostgreSQL** (`localhost:5433`, DB `phongtrox`), **MongoDB** (`localhost:27018`), và **MinIO / S3-compatible** (`localhost:9000`), sau đó:

```bash
cd backend
npm install
npm start
```

Các biến môi trường có thể tùy chỉnh xem tại [`backend/src/config/env.js`](backend/src/config/env.js).

---

## 5. Kiểm thử tự động & Biên dịch báo cáo

### Kiểm thử hệ thống (`tests/test_system.mjs`)

Khi server đang chạy ở `http://localhost:8080`:

```bash
cd tests
node test_system.mjs
```

Kết quả lần chạy gần nhất lưu tại [`tests/test_results.json`](tests/test_results.json): **11/11 kịch bản đạt (100%)**, bao phủ kiểm tra 3 kho + `no-store`, cấu trúc 4×4 tầng, phân quyền vai trò/tầng, Trigger DB (`DELETE` hóa đơn & `UPDATE users.role`), đăng ký trùng SĐT, quy trình đặt phòng 4 bước, thu tiền/nhắc nợ, điều phối & duyệt sửa chữa, trả lương nhân viên và phân tầng/xóa tài khoản khách.

### Biên dịch & kiểm duyệt báo cáo PDF

```bash
python scripts/build_latex_report.py
python scripts/audit_final_pdf.py
```

(Yêu cầu `tectonic` để biên dịch LaTeX và `pymupdf` cho bước kiểm duyệt tự động.)

---

## 6. Cấu trúc thư mục

```text
QuanLyPhongTroX_PTTKHDT_2026/
├── backend/                     # Node.js + Express REST API, middleware, repositories, services, seed
├── frontend/                    # Giao diện HTML5/CSS3/JS thuần (tách public storefront & workspace)
├── db/init.sql                  # Schema 12 bảng PostgreSQL, Partial Unique Index, CHECK & Triggers
├── tests/                       # Kiểm thử tự động (test_system.mjs) & chụp ảnh UI (capture_screenshots.mjs)
├── scripts/                     # Script sinh báo cáo LaTeX/DOCX, kiểm duyệt PDF, sinh sơ đồ & ảnh seed
├── report_latex/                # Mã nguồn LaTeX báo cáo đồ án
├── report_assets/               # Logo HCMUE, sơ đồ UML/ERD, ảnh chụp màn hình giao diện
├── diagrams_vp_source/          # Nguồn sơ đồ Visual Paradigm
├── docker-compose.yml           # Cấu hình 4 container (PostgreSQL, MongoDB, MinIO, Backend)
├── BaoCao_PTTKHDT_QuanLyPhongTroX.pdf
├── BaoCao_PTTKHDT_QuanLyPhongTroX.docx
└── README.md
```

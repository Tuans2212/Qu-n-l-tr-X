# Kịch Bản Test Case Live Demo — Hệ Thống Quản Lý Phòng Trọ X

> **Phiên bản hệ thống:** 2 Website độc lập · **4 tầng × 10 phòng = 40 phòng** (`P101–P410`) · Ảnh phòng thực tế từ **Nhà Tốt (`nhatot.com`)**  
> **Kiến trúc:** Polyglot Persistence (**PostgreSQL 16** 13 bảng + **MongoDB 7** `--auth` + **MinIO S3**) + Docker Compose + Cloudflare Tunnel  
> **Mật khẩu mặc định của các tài khoản demo:** xem biến `DEMO_DEFAULT_PASSWORD` trong file `3_SourceCode_CSDL_SoDo/.env` (tuyệt đối không hardcode mật khẩu trong tài liệu nộp).

---

## 0. Bảng tra cứu nhanh lúc Live Demo (Khớp Slide 18 → Slide 27)

> **Nhắc nhanh trước giờ bảo vệ:**
> - **Mật khẩu chung 26 tài khoản demo:** mở `3_SourceCode_CSDL_SoDo/.env` → dòng `DEMO_DEFAULT_PASSWORD=` (tuyệt đối không hardcode vào tài liệu nộp).
> - **Reset sạch về đúng trạng thái ban đầu (nếu đã bấm thử):** `cd 3_SourceCode_CSDL_SoDo && docker compose down -v && ./start_project.sh` (Windows: `start_project.bat`).

| Slide | Test case | URL | Tài khoản | Dữ liệu / Nút bấm ngay |
| :---: | :--- | :---: | :--- | :--- |
| **18** | `TC-02`, `TC-03` | `:8080` / `:8081` | `landlord` @ `:8080`, `tenant101` @ `:8081` | Chứng minh `403 WRONG_PORTAL` & form Đăng ký bắt buộc CCCD |
| **19** | `TC-10` | `:8081` | `landlord` | **Tài khoản & Cấp quyền** → bật/tắt quyền JSONB, xem `managed_floor` (1–4) |
| **20** | `TC-01` | `:8080` | *(chưa đăng nhập)* | Lọc 4 tầng / **22 phòng trống**, mở ảnh Nhà Tốt & nguồn |
| **21** | `TC-04` | `:8081` | `landlord` | **Ký hợp đồng** → **P403** (`khach_dongdau4`), xem CCCD (`CCCD_VIEWED`) → đóng dấu |
| **22** | `TC-06` | `:8080` | `tenant202` | **Hóa đơn của tôi** → mã VietQR & ảnh đồng hồ proxy HMAC (không lộ `:9000`) |
| **23** | `TC-07` | `:8081` | `landlord` / `staff1` | **Sổ Thu – Chi** → thêm 1 khoản chi, chỉ rõ không có nút Xóa |
| **24** | `TC-08` | `:8081` | `staff2` | **Sắp xếp KTV** → chỉ thấy Tầng 2, duyệt ảnh xong `BT-P201-003` |
| **25** | `TC-08` | `:8081` | `landlord` | **Duyệt chi phí sửa** → `BT-P301-005` (`320.000đ`) |
| **26** | `TC-09` | `:8081` | `landlord` / `staff2` | **Gia hạn & Thanh lý** → `P301` (gia hạn), `P401` (nợ cọc); `P203` (mở lại trống) |
| **27** | `TC-11`, `TC-12` | `:8081` | `landlord` | **Dashboard** (`14/40`, `P204`/`P103`/`P305`) + tìm **`R32`** (MongoDB) + 3 kho |

---

## 1. Chuẩn bị trước khi Live Demo

### 1.1. Các đường dẫn cần mở sẵn (2 tab / 2 cửa sổ trình duyệt)
| Cổng / Dịch vụ | URL | Đối tượng sử dụng |
| :--- | :--- | :--- |
| **Website 1 – Cổng Khách hàng** | http://127.0.0.1:8080 | Khách vãng lai & Người thuê trọ |
| **Website 2 – Cổng Quản trị Nội bộ** | http://127.0.0.1:8081 | Chủ trọ, Quản lý tầng 1–4, Kỹ thuật viên |
| **Healthcheck 3 kho dữ liệu** | http://127.0.0.1:8080/api/health | Kiểm tra nhanh PG / MongoDB / MinIO |
| **MinIO Console** | http://127.0.0.1:9001 | Xem 2 bucket `public-rooms` & `private-evidence` |

### 1.2. Reset sạch dữ liệu về trạng thái ban đầu (nếu đã demo thử trước đó)
```bash
cd 3_SourceCode_CSDL_SoDo
docker compose down -v && ./start_project.sh      # macOS / Linux (hoặc start_project.bat trên Windows)
```
Script tự sinh `.env` nếu chưa có, tự khởi tạo 13 bảng PostgreSQL, quyền tối thiểu `phongtrox_app` / `phongtrox_mongo_app` (không cần chạy tay `migrate.js` hay `mongosh`), và nạp lại đầy đủ **40 phòng** (14 đang thuê, 3 đang giữ chỗ, 1 đang dọn vệ sinh, 22 phòng trống) kèm 40 ảnh từ Nhà Tốt.

### 1.3. Chạy kiểm thử tự động trước giờ bảo vệ
```bash
cd 3_SourceCode_CSDL_SoDo
node tests/test_system.mjs      # 12/12 nghiệp vụ & tách 2 cổng & 40 phòng
node tests/test_security.mjs    # 12/12 bảo mật
```

---

## 2. Bảng Tài Khoản & Kịch Bản Dữ Liệu Có Sẵn

| Vai trò | Username | Web đăng nhập | Tình huống dữ liệu sẵn có để demo ngay |
| :--- | :--- | :---: | :--- |
| **Chủ trọ** | `landlord` | Web 2 `:8081` | Toàn quyền 40 phòng; chờ ký đóng dấu HĐ `P403`; chờ duyệt gia hạn `P301` & thanh lý nợ `P401`; chờ duyệt báo giá `BT-P301-005`; HĐ sắp hết hạn `P204` (12 ngày), `P103` (22 ngày), `P305` (45 ngày) |
| **Quản lý Tầng 1** | `staff1` | Web 2 `:8081` | Lịch hẹn xem `P104` (`khach_xem1`); đối soát biên lai VietQR `P101` & tiền mặt `P102`; phiếu mới `BT-P101-001` |
| **Quản lý Tầng 2** | `staff2` | Web 2 `:8081` | Phòng `P203` đang dọn (`DANG_CHUAN_BI`) để mở lại Trống; chờ duyệt sửa xong `BT-P201-003`; hóa đơn quá hạn `P201` |
| **Quản lý Tầng 3** | `staff3` | Web 2 `:8081` | Khách đã chốt chờ chuyển HĐ `P303` (`khach_chot3`); sẵn chỉ số nền `P302` (`2026-11`) để ghi điện nước tháng 12 |
| **Quản lý Tầng 4** | `staff4` | Web 2 `:8081` | Phiếu bảo trì mới `BT-P402-006`; cô lập chỉ xem được Tầng 4 |
| **Kỹ thuật viên** | `tech1`, `tech2` | Web 2 `:8081` | `tech1`: phiếu `BT-P102-002` (máy lạnh nghi thiếu gas R32); `tech2`: `BT-P202-004` (ổ cắm lỏng) |
| **Khách đang thuê** | `tenant101`, `tenant201`, `tenant202`, `tenant301`, `tenant401` | Web 1 `:8080` | `tenant202`: hóa đơn chờ thanh toán VietQR; `tenant201`: hóa đơn quá hạn + tạo phiếu báo hỏng; `tenant301`: đang xin gia hạn; `tenant401`: đang xin trả phòng |
| **Khách quy trình thuê** | `khach_xem1`, `khach_chot3`, `khach_dongdau4` | Web 1 `:8080` | Đủ 3 bước: Hẹn xem (`P104`) → Chốt phòng chờ điền hồ sơ (`P303`) → Chờ Chủ trọ đóng dấu (`P403`) |
| **Khách mới** | `khach_moi1`, `khach_moi2` | Web 1 `:8080` | Đã có CCCD mã hóa, đặt được ngay **22 phòng trống** (`P105–P110`, `P206–P210`, `P306–P310`, `P405–P410`) |

---

## 3. 12 Test Case Trình Diễn Trực Tiếp (TC-01 → TC-12)

### TC-01 — Danh mục 40 phòng & Ảnh thực tế Nhà Tốt (Web 1 `:8080`)
- **Mục tiêu:** Chứng minh quy mô nâng lên **4 tầng × 10 phòng = 40 phòng** và ảnh lấy từ **Nhà Tốt (`nhatot.com`)**.
- **Thao tác:**
  1. Mở http://127.0.0.1:8080 (chưa đăng nhập).
  2. Quan sát banner hiển thị **40 phòng · 4 tầng (10 phòng/tầng)** và **22 phòng trống**.
  3. Lọc lần lượt `Tầng 1`, `Tầng 2`, `Tầng 3`, `Tầng 4` và trạng thái `Chỉ phòng đang trống`.
  4. Bấm vào 1 ảnh phòng bất kỳ để mở Lightbox xem lớn; bấm link `Nguồn ảnh: nhatot.com` trên thẻ phòng.
- **Kết quả mong đợi:** Đủ 10 phòng mỗi tầng (`P101–P110` … `P401–P410`), tất cả ảnh sắc nét không lỗi, mở đúng bài đăng tham khảo trên Nhà Tốt.

### TC-02 — Bắt buộc CCCD khi đăng ký & Chặn trùng SĐT (Web 1 `:8080`)
- **Mục tiêu:** Chứng minh ràng buộc `1 SĐT = 1 tài khoản` và bắt buộc CCCD ngay từ đầu.
- **Thao tác:**
  1. Ở Web 1, bấm nút **Đăng ký ngay (có CCCD)**.
  2. Thử để trống CCCD và bấm đăng ký → Hệ thống chặn báo lỗi bắt buộc nhập 9–12 số CCCD.
  3. Thử nhập SĐT đã tồn tại (`0908111101` của `tenant101`) → Báo lỗi trùng SĐT (`409`).
  4. Nhập thông tin mới (VD: `demo_khach`, SĐT `0912345678`, CCCD `079204556677`) → Đăng ký thành công.
- **Kết quả mong đợi:** Tạo tài khoản thành công; trên giao diện góc trái chỉ hiển thị **3 số cuối CCCD** (trong DB PostgreSQL được mã hóa AES-256-GCM tiền tố `enc:v1:`).

### TC-03 — Tách biệt 2 Website độc lập & Chặn chéo cổng `403`
- **Mục tiêu:** Chứng minh 2 cổng `:8080` và `:8081` thực sự cô lập phiên và vai trò.
- **Thao tác:**
  1. Trên **Web 1 (`:8080`)**, thử đăng nhập tài khoản `landlord` → Bị từ chối `403 WRONG_PORTAL` với thông báo chuyển sang cổng `:8081`.
  2. Trên **Web 2 (`:8081`)**, thử đăng nhập tài khoản `tenant101` → Bị từ chối `403 WRONG_PORTAL` với thông báo chuyển sang cổng `:8080`.
- **Kết quả mong đợi:** Không thể đăng nhập nhầm cổng.

### TC-04 — Quy trình thuê phòng 4 bước & Cô lập theo tầng phụ trách
- **Mục tiêu:** Demo trọn luồng `Hẹn xem → Quản lý dẫn & chuyển hồ sơ → Chủ trọ ký đóng dấu` và chặn sai tầng.
- **Thao tác:**
  1. Web 1 (`khach_moi1`): Đặt lịch hẹn xem phòng trống **P208** (Tầng 2).
  2. Web 2 (`staff1` — Tầng 1): Mở **Tiếp khách & Chuyển HĐ** → Không thấy yêu cầu P208 (cô lập tầng); thử gọi API sẽ bị `403 FORBIDDEN_FLOOR`.
  3. Web 2 (`staff2` — Tầng 2): Thấy phiếu P208 → Xác nhận đã dẫn xem & khách chốt → Bấm **Chuyển hồ sơ cho Chủ trọ ký**.
  4. Web 2 (`landlord`): Vào **Ký hợp đồng** → Kiểm tra **P403** (có sẵn) hoặc **P208** → Mở xem đối chiếu CCCD (có ghi log `CCCD_VIEWED`) → Đóng dấu ký hợp đồng.
- **Kết quả mong đợi:** Hợp đồng `ACTIVE` được tạo, phòng chuyển sang **Đang thuê**, xuất hiện trong **Hồ sơ đã ký & Hạn HĐ**.

### TC-05 — Ghi chỉ số điện nước kèm ảnh đồng hồ & Phát hành hóa đơn
- **Mục tiêu:** Demo quy trình chốt điện nước kỳ mới (sử dụng phòng **P302** có sẵn chỉ số nền `2026-11`).
- **Thao tác:**
  1. Web 2 (`staff3`): Vào **Quản lý Thu – Chi → Ghi điện nước**.
  2. Chọn phòng **P302**, kỳ `2026-12`, nhập điện mới `360` (> `275`), nước mới `22` (> `16`), tải 1 ảnh đồng hồ hợp lệ.
  3. Bấm **Phát hành hóa đơn**.
- **Kết quả mong đợi:** Tự động tính tiền phòng + điện + nước + rác + Wi-Fi; sinh hóa đơn `CHO_THANH_TOAN` và lưu ảnh vào MinIO bucket `private-evidence`. *(Có thể thử tải file `.txt` đổi tên `.png` để demo bộ lọc magic bytes từ chối!)*

### TC-06 — Thanh toán VietQR, Đối soát thu tiền & Hủy hóa đơn lập sai (Soft Void)
- **Mục tiêu:** Chứng minh quy trình đối soát 2 chiều và **không xóa vật lý** hóa đơn.
- **Thao tác:**
  1. Web 1 (`tenant202`): Mở **Hóa đơn của tôi** → Xem mã VietQR tự sinh & ảnh đồng hồ (đi qua proxy ký HMAC, không lộ port `9000`).
  2. Web 2 (`staff1`): Mở **Thu tiền phòng** → Đối soát biên lai VietQR của **P101** hoặc tiền mặt **P102** → Bấm **Xác nhận đã thu**.
  3. Web 2 (`landlord`): Mở **Hóa đơn & Hủy HĐ sai** → Bấm hủy mềm 1 hóa đơn thử với lý do rõ ràng.
- **Kết quả mong đợi:** Hóa đơn hủy chuyển trạng thái `DA_HUY` (vẫn lưu lịch sử, không bao giờ bị `DELETE` khỏi PostgreSQL).

### TC-07 — Sổ Thu – Chi vận hành bất biến (Bảng #13 `cashflow_entries`)
- **Mục tiêu:** Demo tính năng mới bổ sung trên nhánh 2 website.
- **Thao tác:**
  1. Web 2 (`staff1` hoặc `landlord`): Mở **Sổ Thu – Chi vận hành**.
  2. Ghi nhận 1 khoản **Chi** (VD: “Mua bóng đèn hành lang tầng 1”, `150.000đ`, Tiền mặt).
  3. Chỉ ra trên giao diện **không có nút Xóa** — chỉ cho phép ghi bút toán đối ứng.
- **Kết quả mong đợi:** Số liệu tổng thu/chi và lãi ròng trên Dashboard Chủ trọ cập nhật tức thì; Trigger PostgreSQL chặn mọi lệnh `DELETE`.

### TC-08 — Quy trình bảo trì 6 bước (Điều phối, Báo giá, Duyệt chi, Nghiệm thu)
- **Mục tiêu:** Demo phối hợp cả 3 vai trò: `Khách thuê → Quản lý tầng → Kỹ thuật viên → Chủ trọ`.
- **Thao tác:**
  1. Web 2 (`staff1`): Vào **Sắp xếp Kỹ thuật viên** → Giao phiếu `BT-P101-001` cho `tech1`.
  2. Web 2 (`landlord`): Vào **Duyệt chi phí sửa** → Mở phiếu `BT-P301-005` (`320.000đ` thay ổ khóa tay gạt) → Duyệt và chọn bên chịu phí (`Chủ trọ chịu` hoặc `Khách chịu`).
  3. Web 2 (`staff2`): Duyệt ảnh hoàn thành của `BT-P201-003` (sẽ chuyển sang `CHO_KHACH_XAC_NHAN`).
  4. Web 1 (`tenant201`): Vào **Báo sửa chữa** → Bấm xác nhận nghiệm thu hoàn thành.
- **Kết quả mong đợi:** Timeline phi cấu trúc trong MongoDB ghi đủ sự kiện và ảnh minh chứng MinIO.

### TC-09 — Gia hạn, Thanh lý Check-out & Dọn phòng sẵn sàng
- **Mục tiêu:** Demo vòng đời kết thúc hợp đồng và hoàn trả cọc.
- **Thao tác:**
  1. Web 2 (`landlord`): Mở **Gia hạn & Thanh lý** → Duyệt yêu cầu gia hạn của **P301** (tăng thêm 6 tháng) hoặc xem case thanh lý trả phòng có nợ của **P401**.
  2. Web 2 (`staff2`): Mở **Tiếp khách & Chuyển HĐ** → Khu vực phòng đang dọn **P203** → Tải ảnh dọn sạch để mở lại trạng thái **Trống**.
- **Kết quả mong đợi:** Số phòng trống trên Web 1 tăng lên tương ứng; dữ liệu biên bản kiểm kê lưu trong MongoDB `room_inspections`.

### TC-10 — Quản trị 40 phòng, Bảng giá, Cấp quyền JSONB, Lương & Kanban (Web 2 `:8081`)
- **Mục tiêu:** Demo trọn bộ công cụ quản trị của Chủ trọ.
- **Thao tác:**
  1. Đăng nhập `landlord` → Mở **Sơ đồ phòng & Bảng giá** → Cho thấy đủ **4 tầng × 10 phòng = 40 phòng** kèm ảnh Nhà Tốt và bảng giá 5 dịch vụ.
  2. Mở **Tài khoản & Cấp quyền** → Thử tắt quyền `Quản lý Thu – Chi` của `staff1` bằng checkbox JSONB (sau đó bật lại).
  3. Mở **Lương nhân viên** → Trả lương tháng `2026-12` cho `staff1` → Bên tab `staff1` thấy ngay lịch sử nhận lương.
  4. Mở **Giao việc Quản lý** → Kéo–thả 1 thẻ công việc trên bảng Kanban 4 cột.
- **Kết quả mong đợi:** Tất cả thay đổi đồng bộ ngay tức thì và được ghi vào `audit_logs` (MongoDB).

### TC-11 — Dashboard Lãi ròng & Tra cứu hợp nhất 3 kho (tìm `"R32"`)
- **Mục tiêu:** Chứng minh sức mạnh kiến trúc **Polyglot Persistence** (PG + MongoDB + MinIO).
- **Thao tác:**
  1. Web 2 (`landlord`): Mở **Thống kê & Tiền bạc**.
  2. Chỉ ra KPI doanh thu, chi phí, **lãi ròng**, cảnh báo **HĐ sắp hết hạn** (`P204`, `P103`, `P305`).
  3. Gõ từ khóa **`R32`** vào ô **Tra cứu hợp nhất** → Tìm thấy ngay phiếu sự cố máy lạnh từ MongoDB Text Index (`ticket_timelines`).
  4. Bấm mở **Hồ sơ chi tiết hợp nhất** để thấy dữ liệu nối từ cả 3 kho (PostgreSQL + MongoDB + ảnh MinIO).
- **Kết quả mong đợi:** Truy vấn nhanh, hiển thị rõ lịch sử bất biến và ảnh bảo mật.

### TC-12 — Kiểm chứng bảo mật nhanh bằng Terminal
- **Mục tiêu:** Chứng minh bằng chứng thực thi thật trước giảng viên.
- **Thao tác:** Chạy 3 lệnh:
  ```bash
  cd 3_SourceCode_CSDL_SoDo
  node tests/test_security.mjs
  docker exec phongtrox-postgres psql -U phongtrox_admin -d phongtrox -c "SELECT username, left(cccd, 28) FROM users LIMIT 5;"
  docker exec phongtrox-postgres psql -U phongtrox_admin -d phongtrox -c "DELETE FROM cashflow_entries WHERE id = 1;"
  ```
- **Kết quả mong đợi:** `12/12 PASSED`; cột `cccd` chỉ hiển thị ciphertext `enc:v1:...`; lệnh `DELETE` trên `cashflow_entries` bị Trigger chặn đứng với thông báo `KHONG_DUOC_XOA_LICH_SU_TAI_CHINH`.

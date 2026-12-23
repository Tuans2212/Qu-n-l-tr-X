# ĐÁNH GIÁ PHẢN BIỆN & ĐỀ XUẤT CHỈNH SỬA HỆ THỐNG "QUẢN LÝ PHÒNG TRỌ X"

> **Vai trò đánh giá:** Giảng viên phản biện đồ án Phân tích Thiết kế Hướng Đối Tượng (PTTKHDT)  
> **Phạm vi kiểm chứng:** Chạy trực tiếp ứng dụng tại `http://localhost:8080` (viewport desktop `1280×728`) qua đầy đủ 5 vai trò (`guest`, `landlord`, `staff`, `technician`, `tenant`) và đối chiếu trực tiếp mã nguồn (`db/init.sql`, `backend/src/routes/api.js`, `backend/src/services/DomainServices.js`, `frontend/index.html`, `frontend/js/app.js`, `frontend/js/ui.js`, `frontend/js/views/*.js`, `frontend/css/styles.css`, `frontend/css/landlord.css`).  
> **Mục đích:** Tổng hợp nhận xét xác thực từ bản chạy thật, thẩm định 5 đề xuất của sinh viên và lập danh sách chỉnh sửa ưu tiên trước khi bảo vệ đồ án.

---

## Phần 1: Nhận xét tổng quan & Đối chiếu thực tế (Web chạy thật vs. Bản đánh giá cũ)

### 1.1. Đánh giá chung
Đồ án có nền tảng phân tích và thiết kế tốt: đã tách lớp rõ ràng giữa `routes/api.js`, `services/DomainServices.js` và các repository đa kho (PostgreSQL, MongoDB, MinIO/S3); có kiểm tra quyền sở hữu (`FORBIDDEN_OWNERSHIP`), upload minh chứng có bù trừ xóa file rác khi rollback PostgreSQL, và giao diện đã được Việt hóa khá đời thường.

Tuy nhiên, khi soi kỹ dưới góc độ giảng viên chấm đồ án thực tế, hệ thống **chưa đạt ngưỡng "đem đi bảo vệ yên tâm"** vì còn tồn tại lỗi nghiêm trọng về định danh người thuê, lỗ hổng nghiệp vụ hoàn cọc/giữ chỗ, lệch phân quyền giữa UI và API, bố cục public lẫn admin, cùng nhiều lỗi tỷ lệ/tràn khung đo được trực tiếp trên màn hình `1280×728`.

### 1.2. Đính chính các điểm trong bản đánh giá cũ (nói chưa đúng hoặc đã lỗi thời)
Nếu đưa nguyên văn bản đánh giá cũ hoặc file `DANH_GIA_VA_HUONG_DAN_SUA_UI_CHU_TRO.md` vào hồ sơ nộp, hội đồng sẽ thấy ngay mâu thuẫn với code đang chạy. Bảng dưới đây ghi nhận sự thật đã kiểm chứng:

| Nội dung ở bản đánh giá cũ | Kết luận kiểm chứng thực tế | Bằng chứng cụ thể trong code & web đang chạy |
| :--- | :--- | :--- |
| "Không thấy chế độ dự phòng khi kéo–thả hỏng trên cảm ứng." | **Không đúng (đã có nút bấm thay thế).** | - `MHCongViecVanHanh`: mỗi thẻ có nút **"Chi tiết / Đổi"** mở drawer (`role="dialog"`) chứa đủ nút đổi trạng thái & chuyển nhân viên (`frontend/js/views/admin_dashboard.js:523-590`).<br>- `MHDieuPhoiBaoTri`: mỗi thẻ có nút **"Chọn thợ"** mở drawer chọn KTV (`frontend/js/views/maintenance.js:192,251-271`).<br>- `MHDoiSoatThuNgan`: mỗi thẻ có nút **"Đã nhận"** / **"Từ chối"** (`frontend/js/views/billing.js:354-359`).<br>- `MHLapHopDong`: mỗi thẻ có nút **"Chọn lập hợp đồng"** (`frontend/js/views/contracts.js:34`). |
| "Cho xóa hóa đơn bằng `DELETE`." | **Không đúng (đã chặn ở cả API lẫn DB).** | `DELETE /api/billing/invoices/:id` trả về `403 IMMUTABLE_FINANCIAL_RECORD` (`backend/src/routes/api.js:408-413`). Ở tầng PostgreSQL đã có 3 trigger chặn xóa: `trg_no_delete_invoices`, `trg_no_delete_payments`, `trg_no_delete_utility_readings` (`db/init.sql:212-233`).<br>*Điểm thiếu thật sự:* **chưa có luồng Hủy/Điều chỉnh hóa đơn (`VOID` có lý do)** khi nhân viên lập sai. |
| "Nhân viên vào thẳng 'Hợp đồng & Khách'." | **Không đúng (nhưng vẫn bị sai ngữ cảnh).** | `DEFAULT_VIEW.staff` là `MHCongViecVanHanh` ("Công việc của tôi") (`frontend/js/app.js:78`). Tuy nhiên tiêu đề `H1` vẫn hiện **"Sắp xếp công việc nhân viên"** và vẫn để chế độ **"Theo nhân viên"** dù nhân viên chỉ thấy việc của riêng mình. |
| "`openInspector` vẫn hiển thị dữ liệu JSON thô." | **Đã sửa ở modal, nhưng còn sót mã enum ở kết quả tìm kiếm.** | Modal `App.openInspector()` (`frontend/js/app.js:241-460`) đã hiển thị tiếng Việt, bảng khoản thu, timeline và gallery ảnh. Nhưng kết quả tìm kiếm hóa đơn vẫn lọt mã enum thô (`QUA_HAN`, `CHO_DOI_SOAT`, `CHO_THANH_TOAN`, `DA_THANH_TOAN`) từ `DashboardService.searchUnified` (`backend/src/services/DomainServices.js:1177`). |
| "Có hai bộ báo cáo trong thư mục." | **Không đúng ở hiện tại.** | Trong thư mục gốc hiện chỉ có 1 bộ `BaoCao_PTTKHDT_QuanLyPhongTroX.docx` và `.pdf`. Tuy nhiên đúng là còn nhiều file rác/nội bộ cần dọn: `DANH_GIA_VA_HUONG_DAN_SUA_UI_CHU_TRO.md`, `GO_BO_DAU_HIEU_AI_TREN_WEB.md`, `frontend_backup/`, `.DS_Store`, `scripts/extracted_pdf*.txt`. |

### 1.3. Lỗi nghiêm trọng mới phát hiện khi kiểm tra code & chạy thật

1. **Lỗi bảo mật & định danh khách thuê khi đổi người ở (`backend/src/services/DomainServices.js:141-159`):**
   - Trong `ContractService.checkIn`, tài khoản khách thuê được tạo theo công thức cứng `username = tenant_${room.room_code.toLowerCase()}` với mật khẩu mặc định `123456`.
   - Khi phòng thay khách thuê mới, câu lệnh `if (!tenant)` bỏ qua việc tạo mới và **tái sử dụng luôn tài khoản của khách thuê cũ**. Hệ quả: người thuê sau xem được toàn bộ hợp đồng, hóa đơn, biên lai và lịch sử sửa chữa của người thuê trước, đồng thời thông tin CCCD/họ tên trên bảng `users` bị sai lệch.
2. **Lệch tính toán & thiếu ràng buộc khi Check-out hoàn cọc (`DomainServices.js:356` vs. `contracts.js:524`):**
   - Giao diện tính preview bằng `Math.max(0, dep - dmg - cln)`, nhưng backend lại tính thẳng `deposit_refund = deposit_amount - damage_fee - external_cleaning_fee` mà **không chặn số âm**, **không kiểm tra hóa đơn còn nợ** (`CHO_THANH_TOAN`, `QUA_HAN`, `CHO_DOI_SOAT`), và **không giới hạn quyền tự nhập phí khấu trừ của `staff`**.
3. **Điều khiển "chết" trên giao diện (`frontend/js/views/maintenance.js:157`):**
   - Dropdown `#cbbKyThuatVien` ("Thợ mặc định khi bấm nút giao nhanh") hiển thị trên đầu màn hình Điều phối thợ nhưng không được đọc ở bất kỳ hàm xử lý nào trong file.
4. **Lỗi vỡ bố cục, tràn khung đo được trực tiếp ở `1280×728`:**
   - **Topbar vỡ 2 dòng:** `.topbar-actions` rộng `566.3px` (`A− / A / A+ / Tương phản` + `Trợ giúp` + `Đổi tài khoản`) rớt xuống dòng thứ 2 ở các màn có tiêu đề rộng (`Trang chủ`, `Phòng trọ & Bảng giá`, `Nhân viên & Việc`, `Công việc của tôi`, `Hóa đơn của tôi`), làm chiều cao topbar phồng từ **`96.8px` lên `166.8px`**.
   - **Toast che nội dung:** `.toast-area` neo giữa trên cùng (`top: 20px; left: 50%`) đè trực tiếp lên tiêu đề `H1` và cụm nút `A−/A/A+/Tương phản` khi đăng nhập/đăng xuất.
   - **Kanban 4 cột tràn ngang:** khung chứa rộng `941px`, nhưng 4 cột `minmax(230px, 1fr)` cộng gap lên tới `962px`, gây tràn ngang **`~21px`** ở cột 4 và làm chữ **"Hoàn thành"** rớt thành 2 dòng.
   - **Nút bấm tràn mép thẻ trong Thu tiền:** ở cột 1 màn `Thu tiền & Biên lai`, nút **"Chép tin nhắc đóng tiền"** bị tràn và cắt mất mép phải của thẻ; placeholder ô ghi chú đối soát cũng bị cắt cụt.
   - **Dư cột trống & lệch tiêu đề ở trang khách:** `.room-cards` dùng lưới 3 cột cứng nhưng dữ liệu mẫu chỉ có 2 phòng trống (`P201`, `P301`) nên bỏ trống 1/3 hàng; tiêu đề `P301` xuống 2 dòng khiến bố cục thẻ lệch nhau so với `P201`.
   - **Trùng lặp nội dung trên ảnh seed:** ảnh minh họa phòng tự vẽ đè mã phòng/giá tiền lên trên ảnh, lặp lại ngay phía trên phần chữ của thẻ phòng.
5. **Thiếu `role` guard trong điều hướng frontend (`frontend/js/app.js:207`):**
   - `App.navigate(viewKey)` chỉ kiểm tra `if (!meta) return;`, không kiểm tra `meta.roles.includes(role)`. Dù backend có chặn API, UI vẫn không nên cho gọi nhầm view trái vai trò qua console/luồng nội bộ.

---

## Phần 2: Thẩm định 5 đề xuất của sinh viên (Góc nhìn giảng viên khó tính)

### 2.1. "Cần có thêm cổng đăng ký tài khoản"
- **Nhận định:** **RẤT HỢP LÝ & BẮT BUỘC NÊN LÀM.** Đây đồng thời là chìa khóa sửa dứt điểm lỗi trùng tài khoản `tenant_${room_code}` đã chỉ ra ở Phần 1.3.
- **Hiện trạng:** Trên trang khách và màn đăng nhập hoàn toàn **không có** nút hay tab Đăng ký. Khách chỉ có thể điền form giữ chỗ không xác thực (`POST /api/public/bookings`), còn tài khoản chỉ được cấp thụ động khi lập hợp đồng hoặc do chủ trọ tạo tay.
- **Yêu cầu kỹ thuật bắt buộc:**
  - Thêm endpoint `POST /api/auth/register` **chỉ tạo cứng `role = 'tenant'`** — phớt lờ hoặc trả `403` nếu client cố truyền trường `role` khác.
  - Validate nghiêm ngặt: `username` (regex chữ/số/`_`, không trùng), `password` (tối thiểu 6–8 ký tự, có xác nhận mật khẩu), `full_name`, `phone` (đúng định dạng SĐT Việt Nam, không trùng), `email` (nếu nhập).
  - Thêm tab/trang **Đăng ký** rõ ràng ở header trang công khai và liên kết chuyển đổi qua lại ở màn Đăng nhập.
  - Khi đặt giữ chỗ hoặc lập hợp đồng (`checkIn`), hỗ trợ chọn tài khoản `tenant` đã đăng ký (hoặc tạo tài khoản theo **mã định danh duy nhất / SĐT**, tuyệt đối không đặt theo mã phòng).

### 2.2. "Nên khóa trao quyền, quyền được thiết lập cứng khi tạo tài khoản"
- **Nhận định:** **CHÍNH XÁC, ĐÚNG TƯ DUY KIỂM SOÁT TRUY CẬP & KIỂM TOÁN.**
- **Hiện trạng:** Backend (`backend/src/routes/api.js:649-665`) đã chặn tạo thêm `landlord` và chặn đổi `role` qua `PUT /api/admin/users/:id`; UI (`frontend/js/views/admin_dashboard.js:147-156`) đã ghi chú "khóa cứng" và gắn nhãn ổ khóa trên nhóm Chủ trọ.
- **Điểm cần siết chặt thêm để bảo vệ vững trước hội đồng:**
  1. **Khóa ở tầng CSDL (Defense-in-Depth):** thêm trigger PostgreSQL `BEFORE UPDATE OF role ON users` chặn tuyệt đối mọi câu lệnh sửa `role` (kể cả sửa trực tiếp bằng SQL).
  2. **Bỏ nút "Đổi tài khoản" trên topbar (`frontend/js/app.js:148`):** hiện đang tồn tại song song với nút **"Đăng xuất"** ở cuối sidebar, vừa thừa vừa tạo cảm giác có thể chuyển vai trò nhanh. Chỉ giữ duy nhất **"Đăng xuất"** (muốn vào tài khoản khác phải đăng xuất rồi đăng nhập lại).
  3. **Bổ sung quản lý vòng đời tài khoản trên UI:** chủ trọ không đổi quyền, nhưng phải có nút **Khóa / Mở khóa (`is_active`)** và **Đặt lại mật khẩu** cho nhân viên/KTV/khách thuê. Nguyên tắc giải thích khi bảo vệ: *nếu một người đổi vị trí công việc, khóa tài khoản cũ và tạo tài khoản mới để giữ sạch lịch sử `audit_logs`*.

### 2.3. "Trang chủ là trang đặt phòng của khách, các mục còn lại chỉ hiện sau khi đăng nhập"
- **Nhận định:** **RẤT ĐÚNG. Hiện tại trang công khai chưa ra dáng một trang khách hàng.**
- **Hiện trạng:** Khi chưa đăng nhập, trang chủ vẫn dùng chung khung quản trị `.app-shell` với **sidebar `268px`** chiếm gần 1/4 màn hình chỉ để chứa 2 nút (`Xem phòng trống`, `Đăng nhập`) và hộp `"Khách xem phòng / Chưa đăng nhập"`. Trông rất trống trải và lộ cấu trúc phần mềm nội bộ.
- **Yêu cầu kỹ thuật bắt buộc:**
  - Tách hẳn **2 layout shell** trong `index.html` / `app.js`:
    1. **Public Storefront Layout (khi `role === 'guest'`):** Ẩn hoàn toàn sidebar. Dùng **thanh header ngang** (full-width) gồm Logo "Phòng Trọ X" · liên kết "Phòng trống" · nút "Đăng nhập" · nút "Đăng ký". Phần nội dung đặt phòng tận dụng toàn bộ chiều rộng màn hình (căn giữa `max-width: 1200px`).
    2. **Workspace Layout (sau khi đăng nhập):** Mới hiển thị sidebar chức năng riêng theo đúng vai trò.
  - Bổ sung kiểm tra `if (!meta.roles.includes(role))` ngay trong `App.navigate()` (`frontend/js/app.js:207`) để chặn tuyệt đối mở nhầm view không thuộc quyền.

### 2.4. "Khi đăng nhập vào chỉ hiện đúng menu công việc của mình"
- **Nhận định:** **ĐÚNG NGUYÊN TẮC LEAST PRIVILEGE (đặc quyền tối thiểu), nhưng hiện còn 4 điểm lệch/thiếu cần xử lý.**
- **Bằng chứng & yêu cầu sửa cụ thể:**
  1. **Lệch quyền `staff` giữa UI và API:** API `GET /api/maintenance/tickets`, `POST /api/maintenance/tickets/:id/assign` (`api.js:454,469`), `GET /api/dashboard/summary` (`api.js:799`) và thông báo MongoDB khi có sự cố mới (`DomainServices.js:814`) đều cho phép `staff`, nhưng menu `STAFF_NAV` (`app.js:31-35`) lại không có cả `Trang chủ` lẫn `Sửa chữa`. Phải chốt dứt khoát 1 trong 2 phương án:
     - *Phương án A (khuyến nghị):* Chủ trọ điều phối & duyệt chi phí; Nhân viên có màn **Trang chủ vận hành** (không thấy lãi ròng) hoặc chỉ giữ đúng 3 nhóm việc hiện tại, và **khóa luôn API `assign` về chỉ `landlord`**, chuyển `target_role` thông báo bảo trì mới sang `landlord`.
     - *Phương án B:* Cho nhân viên điều phối thợ nhưng không được duyệt chi phí -> thêm đúng 1 mục `Điều phối thợ` vào `STAFF_NAV`.
  2. **Cá nhân hóa màn hình `MHCongViecVanHanh` cho `staff`:** Khi `role === 'staff'`, đổi tiêu đề H1 từ `"Sắp xếp công việc nhân viên"` thành **"Công việc của tôi"**, ẩn thanh chuyển chế độ **"Theo nhân viên"** (vì chỉ có 1 mình họ) và ẩn các chip lọc nhân viên.
  3. **Edge-case cho `tenant` mới tự đăng ký chưa có hợp đồng (rất dễ quên!):** Hiện `TENANT_NAV` (`app.js:41-45`) chỉ có `Hóa đơn của tôi`, `Hợp đồng của tôi`, `Báo sửa chữa`. Nếu một khách mới tự đăng ký tài khoản rồi đăng nhập, họ sẽ rơi vào 3 trang trống rỗng và **không còn chỗ nào để đặt phòng**. Bắt buộc thêm mục **"Tìm phòng & Giữ chỗ"** (hoặc chuyển về trang công khai khi chưa có hợp đồng đang thuê, kèm danh sách **Phiếu giữ chỗ của tôi** để theo dõi trạng thái `Chờ duyệt / Đã duyệt / Từ chối`).
  4. **Tách rõ mục "Nhân sự & Tài khoản" khỏi "Phòng & Bảng giá":** Hiện trong `LANDLORD_NAV`, quản lý tài khoản bị nhét chung vào dưới mô tả `Phòng & Bảng giá` (`app.js:16`). Nên tách thành subnav tab hoặc mục menu riêng **Tài khoản & Nhân sự** để đúng nhãn, dễ tìm.

### 2.5. "Cảm giác chữ và box hơi quá to, cần canh chỉnh vừa phải"
- **Nhận định:** **HOÀN TOÀN CHÍNH XÁC.** Giao diện hiện tại đang thiết kế quá tay theo hướng "chữ cực lớn cho người già", khiến ở độ phân giải desktop chuẩn `1280×728` mọi thứ trông như đang zoom `120–125%`.
- **Số đo thực tế đã kiểm chứng (`data-font-scale="md"`):**
  - `body`: `18px`, `line-height: 1.55`
  - `H1`: `28px`, `H2 / .card-title`: `24px`, `H3`: `21px`, `--fs-small`: `16px`
  - Chiều cao tối thiểu nút & ô nhập `--tap-min`: `52px`, padding `.card`: `22px 24px`
  - Sidebar: `268px`; Topbar: `96.8px` (và phồng lên **`166.8px`** khi vỡ 2 dòng!)
  - Thẻ phòng `.room-card`: `300.3px × 590.4px` (quá cao so với lượng thông tin)
- **Bảng thông số canh chỉnh đề xuất (Desktop chuẩn `md`):**

| Token / Thành phần | Hiện tại (`styles.css` / `landlord.css`) | Đề xuất chuẩn cân đối (`md`) | Ghi chú |
| :--- | :--- | :--- | :--- |
| `--fs-base` (chữ nội dung) | `18px` | **`15px`** | Vẫn rất rõ trên laptop 13–15", không bị phóng đại |
| `--fs-small` (mô tả, nhãn phụ) | `16px` | **`13px`** | Tạo phân cấp thị giác rõ giữa tiêu đề và phụ đề |
| `--fs-h1` (tiêu đề trang) | `28px` | **`22px`** | Giúp topbar luôn giữ 1 dòng ở `1280px` |
| `--fs-h2` (tiêu đề card) | `24px` | **`18px`** | Cân đối với padding card mới |
| `--fs-h3` | `21px` | **`16px`** | Vừa khít cho cột Kanban |
| `--fs-stat` (số KPI) | `36px` (`!important 28px`) | **`24px`** | Bỏ `!important` thừa trong `landlord.css:28` |
| `--tap-min` (nút, input) | `52px` | **`40px`** | Gọn gàng, vừa tay cả desktop lẫn tablet |
| `.sidebar` width | `268px` | **`236px`** | Trả lại thêm `32px` cho bảng/Kanban |
| `.topbar` height | `96.8px` – `166.8px` | **`<= 68px` (1 dòng)** | Thu gọn nhóm `A−/A/A+` hoặc bỏ chữ `"Tương phản"` thành icon/nút gọn |
| `.card` padding | `22px 24px` | **`16px 18px`** | Tăng mật độ thông tin hữu ích trên 1 màn hình |
| `.room-card img` height | `210px` (tổng thẻ `590px`) | **`170px` (tổng thẻ `~390px`)** | Thấy gọn trọn vẹn cả hàng phòng không phải cuộn nhiều |
| `.toast-area` position | `top: 20px; left: 50%` (che H1) | **`top: 16px; right: 20px`** | Không che tiêu đề và thanh công cụ trên cùng |
| Chế độ cỡ chữ `A− / A / A+` | `16 / 18 / 21 / 24px` | **`14 / 15 / 17 / 19px`** | Vẫn hỗ trợ người cần chữ to nhưng mặc định thanh thoát |

---

## Phần 3: Danh mục chỉnh sửa tổng hợp theo mức độ ưu tiên

### P0 — Bắt buộc sửa ngay (Lỗi nghiệp vụ tài chính, bảo mật & định danh)

1. **Xây dựng cổng đăng ký tài khoản & sửa bug `tenant_${room_code}`**
   - File: `backend/src/routes/api.js`, `backend/src/services/DomainServices.js` (`AuthService`, `ContractService.checkIn` dòng `141-159`), `frontend/js/views/public_auth.js`, `frontend/js/views/contracts.js`.
   - Việc cần làm: Thêm `POST /api/auth/register` khóa cứng `role = 'tenant'`, validate dữ liệu đầu vào. Sửa `checkIn` liên kết đúng tài khoản khách thuê theo `tenant_id` (từ dropdown/SĐT duy nhất) hoặc tạo username duy nhất kèm SĐT/mã định danh thay vì `tenant_${room_code}`.
2. **Sửa logic Check-out, Hoàn cọc & Công nợ còn tồn**
   - File: `backend/src/services/DomainServices.js:340-368`, `frontend/js/views/contracts.js:518-596`.
   - Việc cần làm:
     - Truy vấn toàn bộ hóa đơn chưa tất toán (`CHO_THANH_TOAN`, `QUA_HAN`, `CHO_DOI_SOAT`) của hợp đồng đang check-out.
     - Chọn rõ quy tắc: **chặn trả phòng khi còn hóa đơn chờ đối soát**, và **tự động cấn trừ hóa đơn chưa trả** vào tiền hoàn cọc (hoặc chặn cho đến khi tất toán).
     - Công thức chuẩn: `tien_hoan = deposit_amount - unpaid_debt - damage_fee - external_cleaning_fee`. Nếu tổng khấu trừ + nợ vượt cọc: hiển thị rõ số **khách cần bù thêm** (tách riêng với `deposit_refund = 0`), tuyệt đối không âm ngầm hoặc lệch giữa UI và backend.
     - Áp ngưỡng kiểm soát: nếu `staff` nhập phí khấu trừ > ngưỡng (ví dụ `500.000 đ`) thì bắt buộc chuyển trạng thái chờ `landlord` duyệt.
3. **Thống nhất phân quyền UI vs. API & thêm Route Guard**
   - File: `backend/src/routes/api.js:454,469,799`, `backend/src/services/DomainServices.js:814`, `frontend/js/app.js:31-35,207`.
   - Việc cần làm: Chốt 1 phương án duy nhất cho quyền `staff` ở `maintenance/assign` và `dashboard/summary`, đồng bộ menu `STAFF_NAV` và `target_role` thông báo. Thêm kiểm tra `VIEW_META[viewKey].roles.includes(role)` trong `App.navigate()`.
4. **Khóa cứng `role` ở tầng PostgreSQL & bỏ nút "Đổi tài khoản"**
   - File: `db/init.sql`, `frontend/js/app.js:148`, `frontend/js/views/admin_dashboard.js`.
   - Việc cần làm: Thêm trigger `BEFORE UPDATE OF role ON users` chặn đổi vai trò ở DB; xóa nút **"Đổi tài khoản"** trên topbar, chỉ giữ duy nhất **"Đăng xuất"** ở sidebar; bổ sung nút **Khóa/Mở khóa** và **Đặt lại mật khẩu** tài khoản cho Chủ trọ.

### P1 — Quan trọng (Quy trình thực tế & Tái cấu trúc giao diện)

5. **Chống đặt giữ chỗ ảo & cơ chế tự hủy quá hạn**
   - File: `backend/src/services/DomainServices.js:67-103`, `backend/src/routes/api.js:89`, `db/init.sql`.
   - Việc cần làm: Giới hạn tối đa 1–2 phiếu `CHO_DUYET` đang mở trên mỗi SĐT/tài khoản (hoặc yêu cầu đăng nhập tài khoản `tenant` mới được giữ chỗ); validate định dạng SĐT và ngày xem phòng (`>= hôm nay`); bổ sung tác vụ định kỳ / kiểm tra khi đọc để tự động chuyển phiếu `CHO_DUYET` quá 48h sang `HUY` và trả phòng về `TRONG`. (Tùy chọn nâng cao: ghi nhận thông tin cọc giữ chỗ.)
6. **Hoàn thiện nghiệp vụ Hóa đơn & Thanh toán**
   - File: `db/init.sql`, `backend/src/services/DomainServices.js`, `frontend/js/views/billing.js`.
   - Việc cần làm:
     - Giữ nguyên trigger cấm `DELETE`, đồng thời bổ sung trạng thái `DA_HUY` (`VOID`) + trường `void_reason`, `voided_by`, `voided_at` cho phép Chủ trọ hủy hóa đơn lập sai mà vẫn bảo toàn dấu vết kiểm toán.
     - Tự động đánh dấu `QUA_HAN` theo lịch (cron/interval trong `server.js` hoặc chạy idempotent khi khởi động) thay vì chỉ phụ thuộc nút bấm tay.
     - Ở phía khách thuê (`MHHoaDonCuaToi`), hiển thị **cú pháp chuyển khoản cố định** theo `invoice_code` + mã **VietQR** (tĩnh hoặc động theo số tiền hóa đơn) để giảm sai sót/giả mạo biên lai.
7. **Tách Layout Public Storefront vs. Workspace & Luồng cho khách thuê mới đăng ký**
   - File: `frontend/index.html`, `frontend/js/app.js`, `frontend/js/views/public_auth.js`.
   - Việc cần làm: Trang chủ khách vãng lai dùng layout full-width header ngang (ẩn sidebar); sau khi đăng nhập mới mở layout có sidebar theo vai trò. Bổ sung mục **"Tìm phòng & Giữ chỗ"** + trạng thái phiếu giữ chỗ của tôi cho `tenant` mới đăng ký chưa có hợp đồng.
8. **Cân chỉnh Typography/Spacing & Sửa 4 lỗi hiển thị thực tế**
   - File: `frontend/css/styles.css`, `frontend/css/landlord.css`, `frontend/js/views/billing.js`, `frontend/js/views/admin_dashboard.js`.
   - Việc cần làm:
     - Áp bảng token mới ở Mục 2.5 (`--fs-base: 15px`, `--tap-min: 40px`, sidebar `236px`, card padding `16px 18px`).
     - Chặn topbar vỡ 2 dòng ở `1280×728` (thu gọn cụm `A−/A/A+`, rút gọn phụ đề).
     - Dời `.toast-area` sang góc phải trên (`top: 16px; right: 20px`) để không che H1.
     - Sửa `.kanban-board` (`minmax(0, 1fr)` thay vì `minmax(230px, 1fr)`) để hết tràn ngang `21px` và không rớt dòng tiêu đề `"Hoàn thành"`.
     - Sửa nút **"Chép tin nhắc đóng tiền"** trong cột 1 của `MHDoiSoatThuNgan` (`white-space: normal` hoặc rút nhãn thành `"Chép lời nhắc"` để vừa khít thẻ).
     - Đổi lưới `.room-cards` sang `repeat(auto-fill, minmax(280px, 1fr))` và cố định `display: -webkit-box; -webkit-line-clamp` / `min-height` để các thẻ phòng đồng đều chiều cao.

### P2 — Hoàn thiện trải nghiệm & Dọn hồ sơ trước khi nộp

9. **Dọn các điểm nhỏ trong mã nguồn UI/API:**
   - Xóa dropdown chết `#cbbKyThuatVien` ở `frontend/js/views/maintenance.js:157` (hoặc nối lại logic thật nếu muốn giữ).
   - Thay mã enum thô (`QUA_HAN`, `CHO_DOI_SOAT`, `CHO_THANH_TOAN`, `DA_THANH_TOAN`) bằng nhãn tiếng Việt trong `DashboardService.searchUnified` (`DomainServices.js:1177`).
   - Thêm badge số lượng việc đang chờ lên các tab `SUBNAV_GROUPS` (Lập hợp đồng mới, Gia hạn & Trả phòng, Thu tiền & Biên lai, Duyệt chi phí).
   - Cá nhân hóa `MHCongViecVanHanh` cho `staff` (đổi H1 thành "Công việc của tôi", ẩn tab "Theo nhân viên").
   - Tách mục **Tài khoản & Nhân sự** khỏi `Phòng & Bảng giá` (thành subnav tab hoặc mục menu riêng).
   - Cập nhật lại bộ ảnh phòng seed không chèn chữ giá tiền lặp lại trên ảnh.
10. **Dọn dẹp thư mục nộp bài & đồng bộ báo cáo:**
    - Xóa các file nội bộ/rác trước khi nén nộp: `.DS_Store`, `frontend_backup/`, `scripts/extracted_pdf*.txt`, `DANH_GIA_VA_HUONG_DAN_SUA_UI_CHU_TRO.md`, `GO_BO_DAU_HIEU_AI_TREN_WEB.md` (và xóa/chuyển riêng file đề xuất này sau khi hoàn tất sửa chữa).
    - Sau khi chỉnh sửa xong toàn bộ UI mới, chạy lại `tests/capture_screenshots.mjs` để cập nhật hình ảnh trong `BaoCao_PTTKHDT_QuanLyPhongTroX.docx/.pdf` cho khớp 100% với code.

---

## Phần 4: Lộ trình triển khai & Checklist nghiệm thu

| Đợt | Nội dung thực hiện | Tiêu chí hoàn thành (Checklist) |
| :--- | :--- | :--- |
| **Đợt 1** | Cổng đăng ký + Khóa cứng `role` (DB/API/UI) + Route guard + Sửa bug `tenant_${room_code}` | - Tự đăng ký tạo đúng `role='tenant'`, truyền `role='landlord'` bị chặn.<br>- Đổi `role` qua API hoặc SQL trực tiếp đều bị chặn.<br>- Thay khách thuê mới ở cùng phòng `P101` không còn thấy dữ liệu khách cũ.<br>- Topbar không còn nút `"Đổi tài khoản"`. |
| **Đợt 2** | Check-out/Hoàn cọc/Công nợ + Thống nhất quyền `staff` + Chống spam giữ chỗ + Void hóa đơn + QR + Auto quá hạn | - Check-out có hóa đơn nợ được tính/chặn rõ ràng, `deposit_refund` không âm.<br>- Khấu trừ lớn của `staff` yêu cầu `landlord` duyệt.<br>- Quyền `staff` trên API và `STAFF_NAV` khớp 100%.<br>- Đặt giữ chỗ spam bị chặn; phiếu quá hạn tự hủy.<br>- Hủy hóa đơn lưu `void_reason`, giữ nguyên bản ghi gốc. |
| **Đợt 3** | Tách Layout Public vs. App + Menu `tenant` chưa có hợp đồng + Cân chỉnh Typography/Box + Sửa 4 lỗi hiển thị | - Khách chưa đăng nhập thấy trang đặt phòng full-width không có sidebar.<br>- `tenant` mới đăng ký thấy chỗ đặt phòng & theo dõi phiếu giữ chỗ.<br>- Ở `1280×728`: topbar luôn 1 dòng `<= 68px`, toast không che H1, Kanban 4 cột không tràn ngang, nút nhắc nợ vừa khít thẻ. |
| **Đợt 4** | Kiểm thử tự động + Cập nhật báo cáo + Dọn thư mục nộp | - Chạy đạt 100% `tests/test_system.mjs` cộng thêm test case mới (register, immutable role, checkout debt, booking limit).<br>- Ảnh chụp trong báo cáo khớp giao diện mới.<br>- Không còn file nội bộ/backup/.DS_Store trong gói nộp. |

---

## Phần 5: Câu hỏi hội đồng dễ hỏi & Hướng chuẩn bị trả lời

1. *"Tại sao một nhà trọ 8 phòng lại dùng tới 3 kho dữ liệu (PostgreSQL, MongoDB, MinIO)?"*
   - **Hướng trả lời trung thực & thuyết phục:** Nêu rõ mục đích học thuật PTTKHDT mô phỏng kiến trúc mở rộng cho chuỗi nhà trọ nhiều cơ sở (Polyglot Persistence): PostgreSQL đảm bảo giao dịch ACID và ràng buộc toàn vẹn cho tài chính/hợp đồng; MongoDB linh hoạt cho dữ liệu bán cấu trúc (timeline sửa chữa kèm danh sách vật tư biến thiên, biên bản kiểm kê, nhật ký audit); MinIO/S3 tách riêng tệp nhị phân kèm Presigned URL hết hạn 10 phút và có cơ chế bù trừ xóa ảnh rác khi transaction PG thất bại. Đồng thời thẳng thắn thừa nhận với quy mô 1 nhà trọ nhỏ thực tế, chỉ PostgreSQL + Object Storage (hoặc lưu file cloud) là đủ gọn nhẹ.
2. *"Khóa cứng `role` không cho đổi thì khi nhân viên chuyển sang làm kỹ thuật viên phải xử lý thế nào?"*
   - **Hướng trả lời:** Khóa tài khoản cũ (`is_active = false`) và tạo tài khoản mới với vai trò mới. Cách này tránh rủi ro nâng quyền ngoài ý muốn và bảo toàn tính toàn vẹn của `audit_logs` (không xảy ra tình huống nhật ký quá khứ của vai trò `staff` lại gắn vào một tài khoản hiện đang mang vai trò khác).
3. *"Không cho xóa hóa đơn thì lỡ nhân viên nhập sai tiền phải làm sao?"*
   - **Hướng trả lời:** Dùng nghiệp vụ kế toán chuẩn là **Hủy hóa đơn (`VOID` / `DA_HUY`) bắt buộc nhập lý do** và phát hành hóa đơn thay thế liên kết lại. Tuyệt đối không xóa cứng (`DELETE`) để tránh thất thoát hoặc sửa xóa gian lận chứng từ.

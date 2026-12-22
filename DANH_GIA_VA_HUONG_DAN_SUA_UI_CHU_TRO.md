# ĐÁNH GIÁ PHẦN THỰC HÀNH & KẾ HOẠCH SỬA GIAO DIỆN CHỦ TRỌ (DÀNH CHO AGENT AI)

> **Mục tiêu duy nhất:** Biến phần **Chủ trọ (landlord)** (và Nhân viên vận hành xem chung) thành giao diện **chỉ cần kéo–thả, bấm chuột, gõ chữ**; chữ **to, rõ, ít chữ kỹ thuật**; **không lộ code/JSON/tên CSDL**; có thể **sắp xếp công việc cho nhân viên bằng kéo–thả**; nhìn **dễ chịu, thuận mắt**.
>
> **Ràng buộc bắt buộc với Agent:**
> 1. KHÔNG phá backend. Giữ nguyên các endpoint `/api/...` hiện có (đã qua 18/18 test). Chỉ được **thêm** endpoint nếu thật cần (ghi rõ ở mục 6).
> 2. KHÔNG đổi tên `Views.MH...` và `id` của phần tử (vì `tests/test_system.mjs`, `capture_screenshots.mjs` và báo cáo PDF tham chiếu). Có thể **thêm** class/id mới.
> 3. KHÔNG thêm framework nặng (React/Vue/Tailwind CDN). Dùng **HTML + CSS + JS thuần** như hiện tại. Kéo–thả dùng **HTML5 Drag & Drop API** (kèm hỗ trợ cảm ứng/nút dự phòng).
> 4. Ngôn ngữ giao diện: **tiếng Việt, từ ngữ đời thường** (người 50–60 tuổi chưa từng học IT vẫn hiểu).
> 5. Sau mỗi giai đoạn: chạy lại test, chụp lại ảnh màn hình, cập nhật báo cáo (mục 8).

---

## 1. TÓM TẮT NHẬN XÉT TỔNG QUAN

**Thư mục đã xem:** `QuanLyPhongTroX_PTTKHDT_2026` – báo cáo PDF 116+ trang (15 Use-Case, 3 kho dữ liệu PostgreSQL + MongoDB + MinIO), frontend SPA thuần (`frontend/`), backend Node/Express (`backend/`), test 18/18 đạt.

| Hạng mục | Đánh giá | Điểm (/10) |
|---|---|---|
| Thiết kế phân tích & kiến trúc (PDF, 15 UC, 3 tầng) | Rất đầy đủ, chặt chẽ | 9 |
| Backend, phân quyền RBAC, kiểm thử | Tốt, test pass | 8.5 |
| **Giao diện dành cho Chủ trọ (người dùng không biết code)** | **Còn nặng "kiểu lập trình viên/đồ án"** | **4.5** |
| Khả năng kéo–thả / thao tác trực quan | Gần như chưa có (chỉ có `<select>` + nút "Lưu") | 2 |
| Cỡ chữ, độ tương phản, độ thoáng | Chữ nhỏ (10–13px), bảng dày đặc | 4 |
| Sắp xếp công việc cho nhân viên (UC14) | Có chức năng nhưng là form + bảng, không trực quan | 4 |

**Kết luận:** Nghiệp vụ & backend đủ tốt, **chỉ cần làm lại lớp hiển thị cho Chủ trọ**. Không cần viết lại hệ thống.

---

## 2. CÁC VẤN ĐỀ CỤ THỂ TÌM THẤY (kèm file/vị trí)

### 2.1. Lộ thuật ngữ kỹ thuật / "code" ra mặt người dùng  🔴 Nghiêm trọng
| # | Vị trí | Vấn đề |
|---|---|---|
| A1 | `frontend/index.html` – `<span id="viewBadge" class="uc-badge">UC01 · MHDatGiuCho` và `VIEW_META` trong `js/app.js` | Chủ trọ thấy mã **"UC03 · MHLapHopDong"** – vô nghĩa với người dùng. |
| A2 | `js/app.js` hàm `openInspector` | Hiển thị **JSON thô** (`JSON.stringify(data.postgresql…)`), tiêu đề **"PostgreSQL 16 / MongoDB 7 / MinIO S3 / Presigned URL (10 phút) / TTL / key: …"**, `after: {...}`. Đây là điều **không được phép** trong giao diện chủ trọ. |
| A3 | `js/views/admin_dashboard.js` | Class `mono` hiển thị mã `task_code`, `r.code`; mô tả "Giới hạn bảo mật", "ACID", "Audit Logs bất biến". |
| A4 | `VIEW_META.desc` | Câu mô tả dài, học thuật ("Cổng công khai…", "đồng bộ doanh thu, quét quá hạn"). |
| A5 | `index.html` brand-sub | "Hệ thống Quản lý Lưu trú" – ổn nhưng nên đổi thành lời chào thân thiện. |
| A6 | Nhãn trạng thái dạng mã (`CHUA_LAM`, `DANG_LAM`, `HOAN_THANH`, `YEU_CAU_LAM_LAI`, trạng thái phòng/phiếu) | Phải luôn được dịch sang tiếng Việt kèm **màu + biểu tượng**; không bao giờ để mã gốc lộ ra. |

### 2.2. Chữ nhỏ, bố cục dày  🔴
Trong `css/styles.css`: `body 15px`, `table 13px`, `th 12px`, `.nav-label 13px`, `.brand-sub 11px`, `.nav-group-label 10.5px`, `.pill 10px`, `.badge 11px`, `.muted-sm` nhỏ, `.page-title 20px`, `.btn-sm` rất nhiều nơi. Có ~25 khai báo cỡ chữ ≤ 13px. Người lớn tuổi/chủ trọ đọc rất mỏi mắt.
Sidebar rộng 224px, tối (nền `#0f172a`) với chữ xám nhạt → **tương phản thấp**, cảm giác "phần mềm kỹ thuật".

### 2.3. Phụ thuộc `<table>` + `<select>` + nút "Lưu"  🟠
- UC13 (`MHQuanTriHeThong`): sửa giá bằng `<input type=number>` rộng **105px** trong bảng; đổi vai trò bằng `<select>`; thêm phòng bằng form 4 ô; chọn ảnh bằng `input[type=file]` mặc định xấu.
- UC14 (`MHCongViecVanHanh`): giao việc = form (tiêu đề, ngày, `select` nhân viên, `select` phòng, `textarea`) + bảng; **đổi trạng thái = `select` + bấm "Lưu"** (2 bước, dễ quên bấm). **Ngày mặc định cứng `2026-12-25`** (lỗi logic, sẽ quá hạn).
- UC10 (`MHDieuPhoiBaoTri`): phân công kỹ thuật viên bằng `select` trong bảng.
- UC15 (`MHDashboardVaTraCuu`): số liệu là text, **không có biểu đồ**; ô tìm kiếm placeholder dài chứa thuật ngữ ("gas R32, lavabo…").

### 2.4. Chưa có kéo–thả  🔴 (yêu cầu cốt lõi của người dùng)
Không tìm thấy `draggable`/`dragstart`/`drop` ở bất kỳ file view nào. Cần bổ sung ở: giao việc, điều phối phiếu bảo trì, sơ đồ phòng, sắp xếp thứ tự ưu tiên, tải ảnh.

### 2.5. Điều hướng quá nhiều mục  🟠
Chủ trọ thấy tới **~10 mục menu** xếp theo nhóm kỹ thuật ("Vòng đời lưu trú", "Điện nước & Thu ngân", "Bảo trì & Kỹ thuật", "Quản trị"), mỗi mục tên dài ("Duyệt giữ chỗ, Lập hợp đồng & Check-in"). Cần gom lại theo **việc chủ trọ hay làm hằng ngày**.

### 2.6. Phản hồi & an toàn thao tác  🟠
- Thông báo `toast` nhỏ, tự tắt nhanh; chưa có hộp xác nhận to rõ trước thao tác nguy hiểm (thanh lý, xoá hoá đơn, đổi vai trò).
- Thông báo lỗi lấy thẳng `err.message` từ server (có thể là tiếng kỹ thuật).
- Không có trạng thái "đang tải", "chưa có dữ liệu" thân thiện (chỉ chữ nhỏ `muted-sm`).
- Hoàn tác (Undo) chưa có.

### 2.7. Điểm tốt nên GIỮ
- RBAC đúng (staff không thấy lợi nhuận, không sửa giá gốc) – giữ nguyên.
- Bắt buộc ảnh đồng hồ/ảnh bàn giao – giữ nghiệp vụ, chỉ làm UI tải ảnh dễ hơn.
- Cảnh báo phòng chờ quá 48h – giữ, làm nổi bật hơn.
- Màu `--primary #1d4ed8`, `--success`, `--warn`, `--danger` đã có hệ biến CSS → tái sử dụng làm nền cho design system mới.

---

## 3. NGUYÊN TẮC THIẾT KẾ BẮT BUỘC (Design System mới)

Tạo file mới **`frontend/css/landlord.css`** (nạp sau `styles.css` trong `index.html`) hoặc sửa trực tiếp `styles.css`. Định nghĩa biến:

```css
:root{
  /* Chữ */
  --fs-base: 18px;        /* chữ thường tối thiểu 18px */
  --fs-small: 16px;       /* chú thích: KHÔNG nhỏ hơn 16px */
  --fs-h3: 22px;
  --fs-h2: 26px;
  --fs-h1: 32px;          /* tiêu đề trang */
  --fs-stat: 44px;        /* con số lớn ở thẻ thống kê */
  --lh: 1.6;
  /* Nút & ô nhập */
  --tap-min: 52px;        /* chiều cao tối thiểu nút/ô nhập */
  --radius: 16px;
  --gap: 20px;
  /* Màu thân thiện, tương phản WCAG AA (>= 4.5:1) */
  --bg: #f7f9fc;
  --surface: #ffffff;
  --text: #111827;
  --muted: #475569;       /* không dùng xám nhạt hơn */
  --primary: #1d4ed8;
  --ok: #047857;  --ok-soft:#d1fae5;
  --warn:#b45309; --warn-soft:#fef3c7;
  --bad:#b91c1c;  --bad-soft:#fee2e2;
}
```

**Quy tắc:**
1. Chữ nội dung **≥ 18px**, nhãn/chú thích **≥ 16px**. Cấm mọi `font-size` < 16px trong giao diện chủ trọ (xoá 10px, 10.5px, 11px, 12px, 12.5px, 13px).
2. Nút chính cao **≥ 52px**, chữ **≥ 18px**, có **biểu tượng emoji/SVG + chữ** (ví dụ `➕ Thêm phòng`, `✅ Xong`). Mỗi màn hình chỉ **1 nút chính** nổi bật.
3. Ô nhập cao ≥ 52px, nhãn đặt **phía trên**, chữ nhãn đậm 18px, có ví dụ mờ rõ ràng; ô tiền có **dấu chấm ngăn cách** (`4.300.000 đ`) và nút `+`/`−` hoặc nút gợi ý nhanh.
4. **Thẻ (card) thay cho bảng** ở mọi nơi chủ trọ nhìn. Chỉ giữ bảng cho báo cáo dạng liệt kê dài, và khi giữ thì: chữ 17px+, hàng cao 56px+, so le màu dòng.
5. **Màu trạng thái luôn kèm biểu tượng + chữ** (không chỉ dựa vào màu): 🟢 Đang thuê, ⚪ Trống, 🟡 Giữ chỗ, 🟠 Đang dọn (chờ), 🔴 Quá hạn/Sự cố.
6. Khoảng trắng rộng (`padding ≥ 20px`), bo góc 16px, đổ bóng nhẹ. Tối đa **3 màu nhấn** trên một màn hình.
7. Sidebar **sáng** (nền trắng/xanh nhạt) hoặc giữ tối nhưng chữ trắng 18px, biểu tượng lớn 28px; rộng 280px; mục đang chọn tô màu rõ.
8. Hỗ trợ **phóng to chữ**: thêm nút `A−  A  A+` ở thanh trên (lưu `localStorage`, đổi `--fs-base` 16/18/22/26).
9. Có chế độ **tương phản cao** (nút bật/tắt, tuỳ chọn).
10. Mọi thao tác kéo–thả **luôn có cách thay thế bằng bấm chuột** (nút "Chuyển sang…") để không bị kẹt.
11. Không dùng tiếng Anh/viết tắt kỹ thuật: cấm các từ `UC`, `MH`, `ID`, `JSON`, `API`, `PostgreSQL`, `MongoDB`, `MinIO`, `Presigned`, `TTL`, `Audit`, `ACID`, `token`, `RBAC` trên giao diện chủ trọ.

---

## 4. KẾ HOẠCH SỬA THEO GIAI ĐOẠN (Agent làm tuần tự)

### GIAI ĐOẠN 0 – Chuẩn bị (không đổi giao diện)
- [ ] Chạy hệ thống, đăng nhập bằng tài khoản chủ trọ (xem `backend/src/seed/seedData.js` và nút demo trong `js/views/public_auth.js`).
- [ ] Chạy `tests/test_system.mjs` ghi lại **18/18** làm mốc.
- [ ] Chụp ảnh "TRƯỚC" các màn hình chủ trọ (`tests/capture_screenshots.mjs`) vào `report_assets/ui_before/`.
- [ ] Tạo nhánh/bản sao lưu `frontend_backup/`.

### GIAI ĐOẠN 1 – Nền tảng giao diện (Design System)
**File:** `frontend/css/styles.css` (+ mới `frontend/css/landlord.css`), `frontend/index.html`
1. Thêm biến CSS ở mục 3; thay mọi cỡ chữ nhỏ bằng biến.
2. Viết lại `.btn`, `.btn-sm` (bỏ hẳn `btn-sm` ở giao diện chủ trọ, dùng `.btn` chuẩn 52px), `input/select/textarea`, `.card`, `.badge` (→ `.chip` có icon), `.stat-box`.
3. Thêm thanh công cụ **A− A A+** & chế độ tương phản cao trong `topbar` (`index.html`) + logic nhỏ trong `app.js` (lưu localStorage).
4. Thêm **component dùng chung** vào file mới `frontend/js/ui.js` (nạp trước các view):
   - `UI.confirm({title, message, okText, danger})` → hộp thoại to, 2 nút lớn "Đồng ý / Quay lại"; trả `Promise<boolean>`.
   - `UI.toast(msg, type)` → thông báo **to (18px)**, ở giữa phía trên, ở lại ≥ 5 giây, có nút ✕; có nút **"↩ Hoàn tác"** khi áp dụng.
   - `UI.empty(icon, text, actionBtn)` → trạng thái trống thân thiện ("Chưa có công việc nào. Bấm ➕ để thêm").
   - `UI.loading()` → khung xương (skeleton) thay vì chữ nhỏ.
   - `UI.moneyInput(el)` → tự thêm dấu chấm nghìn khi gõ, giữ giá trị số khi gửi API.
   - `UI.dropzone(el, {accept, onFile})` → vùng **kéo–thả/bấm chọn ảnh** (to, viền nét đứt, xem trước ảnh, nút ✕ xoá). Dùng thay mọi `input[type=file]` trần.
   - `UI.statusChip(code)` → bản đồ mã trạng thái → `{icon, text, color}` tiếng Việt (CHUA_LAM→"⏳ Chưa làm", DANG_LAM→"🔧 Đang làm", YEU_CAU_LAM_LAI→"🔁 Làm lại", HOAN_THANH→"✅ Xong"; phòng, hợp đồng, hoá đơn, phiếu bảo trì tương tự).
   - `UI.errorText(err)` → đổi lỗi kỹ thuật sang câu dễ hiểu ("Bạn chưa chọn ảnh đồng hồ", "Mất kết nối, thử lại nhé").
5. Sửa `esc()`/`fmtMoney`/`fmtDate` (trong `api.js`) để ngày hiển thị dạng **"Thứ Tư, 25/12/2026"**, tiền dạng **"4.300.000 đ"**.

**Tiêu chí xong:** Không còn `font-size` < 16px trong CSS (`grep -nE "font-size: *(1[0-5]|[0-9])(\.[0-9]+)?px"` trả rỗng, trừ `.mono` đã bị loại bỏ khỏi giao diện chủ trọ); mọi nút ≥ 52px.

### GIAI ĐOẠN 2 – Khung điều hướng & trang chủ chủ trọ
**File:** `frontend/js/app.js`, `index.html`, `css/*`
1. **Xoá hiển thị** `viewBadge` (mã UC/MH) và `pageDesc` dài cho vai trò landlord/staff. Chỉ giữ **tiêu đề lớn + 1 câu hướng dẫn ngắn** (≤ 12 từ). Giữ `VIEW_META` làm dữ liệu nội bộ, thêm trường mới `label` (tên ngắn), `icon`, `hint`.
2. Đổi menu chủ trọ thành **7 mục lớn có biểu tượng** (giữ nguyên các `Views.MH...` bên dưới, chỉ gom nhóm/đổi tên):

| Biểu tượng + Tên mới | Màn hình hiện có |
|---|---|
| 🏠 **Trang chủ** (hôm nay cần làm gì) | `MHDashboardVaTraCuu` (phần tổng quan) |
| 🛏️ **Sơ đồ phòng** | `MHQuanTriHeThong` (phòng) + phần phòng của `MHLapHopDong`/`MHThanhLyTraPhong` |
| 📄 **Hợp đồng & Khách thuê** | `MHLapHopDong`, `MHThanhLyTraPhong` |
| 💡 **Điện nước & Thu tiền** | `MHChotDienNuoc`, `MHDoiSoatThuNgan` |
| 🔧 **Sửa chữa** | `MHDieuPhoiBaoTri`, `MHDuyetChiPhiBaoTri` |
| 👥 **Nhân viên & Công việc** | `MHCongViecVanHanh`, phần nhân sự trong `MHQuanTriHeThong` |
| 💰 **Giá & Cài đặt** | bảng giá dịch vụ trong `MHQuanTriHeThong` |

   (Cách làm gọn: giữ `Views.MH...`, nhưng `renderSidebar` render theo nhóm mới; hoặc thêm view "gộp" dạng tab và gọi các view cũ trong từng tab.)
3. Trang đầu của chủ trọ = **"Hôm nay bạn cần làm"**: danh sách thẻ to, sắp theo độ khẩn cấp:
   - 🔴 "3 hoá đơn quá hạn" → bấm để xem
   - 🟠 "Phòng P203 đang dọn hơn 48 giờ"
   - 🟡 "2 phiếu sửa chữa chờ bạn duyệt chi phí"
   - 🔵 "1 khách đặt giữ chỗ chờ xác nhận"
   Mỗi thẻ có **1 nút lớn** dẫn thẳng tới việc cần làm. Dữ liệu lấy từ `/api/dashboard/summary` (đã có `overdue_preparing_rooms`, `open_tickets`, `fin.overdue_count`) và các API danh sách hiện có.
4. Lời chào: "Xin chào, **{tên}** 👋 – Hôm nay là {Thứ…, ngày…}".
5. Nút **"❓ Trợ giúp"** cố định góc phải dưới: mở khung hướng dẫn 3 bước ngắn cho màn hình hiện tại (nội dung viết tay, không code).

**Tiêu chí xong:** Chủ trọ đăng nhập không còn thấy "UC", "MH…"; menu ≤ 7 mục; trang chủ mở ra là danh sách việc hôm nay.

### GIAI ĐOẠN 3 – TRỌNG TÂM: Giao việc cho nhân viên bằng kéo–thả (thay UC14)
**File:** `frontend/js/views/admin_dashboard.js` (hàm `Views.MHCongViecVanHanh`), CSS mới.
Giữ endpoint: `GET /api/admin/tasks`, `POST /api/admin/tasks`, `PATCH /api/admin/tasks/:id/status` (FormData `status`).

**Bố cục Bảng Kanban 4 cột (to, rõ):**
```
[ ⏳ Chưa làm ] [ 🔧 Đang làm ] [ 🔁 Làm lại ] [ ✅ Xong ]
```
1. Mỗi công việc là **thẻ** (không còn bảng): tiêu đề 20px đậm; dòng phụ: 🛏️ phòng, 📅 hạn (to, đỏ nếu quá hạn / "Còn 2 ngày"), 👤 **avatar tròn có chữ cái đầu + màu riêng của nhân viên**.
2. **Kéo thẻ giữa các cột** = đổi trạng thái → gọi `PATCH .../status` **ngay khi thả** (bỏ select + nút "Lưu"). Hiệu ứng: cột đích sáng viền, thẻ nghiêng nhẹ khi kéo, thả xong có `UI.toast("Đã chuyển sang Đang làm", undo)`. Lỗi → thẻ tự bay về chỗ cũ.
3. **Chế độ xem theo nhân viên (Swimlane):** nút chuyển `📋 Theo trạng thái | 👥 Theo nhân viên`. Ở chế độ nhân viên: mỗi **hàng = 1 nhân viên** (ảnh/avatar lớn + tên + số việc đang gánh, thanh "tải công việc" xanh/vàng/đỏ). **Kéo thẻ từ hàng này sang hàng kia = giao lại việc** cho người khác.
   - *Cần backend:* hiện chưa có API đổi người thực hiện → **thêm** `PATCH /api/admin/tasks/:id/assign` (body `{assigned_to}`), chỉ landlord; ghi audit giống các API khác. (Ghi vào mục 6.)
4. **Tạo việc nhanh – không cần form dài:**
   - Nút lớn `➕ Thêm công việc` mở hộp thoại: 1 ô **"Việc cần làm"** (gõ chữ), chọn nhanh **hạn** bằng 4 nút `Hôm nay | Ngày mai | Cuối tuần | Chọn ngày…`, chọn **phòng** bằng các ô bấm (P101, P102…, "Cả nhà"), chọn **người làm** bằng avatar bấm được, ô **ghi chú** tuỳ chọn.
   - Hoặc **kéo mẫu việc** từ thanh "Việc hay làm" (Dọn phòng, Kiểm tra PCCC, Thay bóng đèn, Thu rác, Kiểm tra điện nước…) thả vào hàng nhân viên / cột → tạo ngay (mở hộp thoại điền thêm hạn nếu cần). Danh sách mẫu lưu `localStorage`, có nút "➕ Thêm mẫu".
   - **Bỏ giá trị cứng `2026-12-25`**: mặc định = ngày mai tính bằng `new Date()`.
5. Lọc trên cùng bằng **chip bấm**: `Tất cả | Việc của tôi | Quá hạn | Từng nhân viên`. Ô tìm kiếm to có biểu tượng 🔍.
6. **Sắp thứ tự ưu tiên trong cột:** kéo thẻ lên/xuống; thẻ có huy hiệu `🔥 Gấp` (bấm để bật/tắt, lưu bằng ghi chú/trường mô tả nếu chưa có cột mới; hoặc thêm cột `priority` – xem mục 6).
7. **Vai trò Nhân viên (staff)** vẫn dùng màn này nhưng: chỉ thấy việc của mình, chỉ kéo được thẻ **của mình** giữa `Chưa làm → Đang làm → Xong`; không kéo sang nhân viên khác, không tạo việc (đúng ràng buộc API hiện tại: `POST` chỉ landlord).
8. Cột **"Xong"** tự thu gọn, chỉ hiện 10 thẻ mới nhất + nút "Xem tất cả".
9. Thẻ quá hạn viền đỏ + chữ "⚠ Quá hạn 2 ngày".
10. **Bàn phím/cảm ứng:** trên điện thoại/tablet, bấm vào thẻ mở khung chi tiết có các nút lớn `⏳ Chưa làm / 🔧 Đang làm / ✅ Xong` và `👤 Đổi người làm` (dự phòng khi kéo–thả khó).

**Tiêu chí xong (kiểm tra bằng tay + script):** kéo thẻ "Chưa làm" → "Đang làm" ⇒ gọi PATCH, đổi cột, tải lại vẫn đúng; chủ trọ kéo thẻ sang nhân viên khác ⇒ `assigned_to` đổi; nhân viên kéo thẻ của người khác ⇒ bị chặn, thẻ trở về, hiện thông báo dễ hiểu.

### GIAI ĐOẠN 4 – Điều phối sửa chữa & duyệt chi phí (UC10, UC12)
**File:** `frontend/js/views/maintenance.js`
1. `MHDieuPhoiBaoTri`: đổi sang **Kanban**: cột `🆕 Mới báo` → `👷 Đã giao thợ` → `🔧 Đang sửa` → `💬 Chờ duyệt giá` → `✅ Xong`. **Kéo phiếu thả vào thẻ thợ (avatar)** ở thanh bên phải = gọi `POST /api/maintenance/tickets/:id/assign`. Bỏ `select` trong bảng.
   - Chỉ cho kéo theo luồng hợp lệ (ví dụ không kéo thẳng "Mới báo" → "Xong"); ô không hợp lệ làm mờ, tooltip giải thích.
2. Thẻ phiếu: **ảnh sự cố to** (thumbnail 120px), tên phòng, mô tả 2 dòng, thời gian "báo cách đây 3 giờ".
3. `MHDuyetChiPhiBaoTri`: mỗi báo giá = 1 thẻ lớn: ảnh sự cố, **bảng vật tư gọn** (tên – SL – thành tiền, chữ 18px), **tổng tiền cỡ 32px**, hai nút khổng lồ `✅ Đồng ý – Chủ trọ trả` / `👤 Khách chịu phí` (nếu nghiệp vụ có chọn bên chịu phí; giữ đúng tham số API hiện tại) + `❌ Từ chối` (có hộp xác nhận). Hiển thị trước "Nếu chọn như vậy, hoá đơn tháng sau của phòng P101 sẽ tăng 350.000 đ".

### GIAI ĐOẠN 5 – Sơ đồ phòng & quản trị (UC13, UC03, UC05)
**File:** `frontend/js/views/admin_dashboard.js` (`MHQuanTriHeThong`), `contracts.js`
1. **Sơ đồ phòng trực quan:** mỗi phòng là **ô vuông lớn**, nhóm theo tầng (hàng "Tầng 1", "Tầng 2", "Tầng 3"), ô có ảnh nhỏ, tên phòng, giá, chip trạng thái (🟢🟡🟠⚪). Bấm ô → ngăn kéo bên phải (drawer) hiển thị thông tin & nút việc cần làm theo trạng thái:
   - Trống → `📄 Lập hợp đồng`
   - Giữ chỗ → `✅ Duyệt / ❌ Từ chối`
   - Đang thuê → `🔔 Trả phòng`, `💡 Ghi điện nước`
   - Đang dọn → `🧹 Xác nhận đã dọn xong`
2. **Kéo–thả hữu ích:** kéo **thẻ khách đặt giữ chỗ** thả lên **ô phòng trống** ⇒ mở hộp thoại lập hợp đồng điền sẵn (gọi lại hàm của UC03). Kéo **ảnh** từ máy vào ô phòng ⇒ đặt làm ảnh phòng (dùng `PUT /api/admin/rooms/:id`, `upload.single('image')`).
3. **Thêm phòng:** nút `➕ Thêm phòng` → hộp thoại 4 ô to + `UI.dropzone` ảnh; mặc định giá/diện tích để **trống kèm ví dụ**, không điền sẵn `4300000`/`27`.
4. **Bảng giá dịch vụ (điện, nước, rác…):** thẻ lớn mỗi dịch vụ: tên + biểu tượng (⚡💧🗑️📶), **giá hiện tại 28px**, nút `−` `+` (bước 100 đ/500 đ) và ô gõ có dấu chấm; **tự lưu sau 1 giây** hoặc nút `💾 Lưu` lớn; hiển thị "Giá cũ → Giá mới" trong hộp xác nhận.
5. **Nhân sự:** thẻ người (avatar, tên, vai trò) thay `select`. Đổi vai trò bằng **kéo thẻ người thả vào ô "Quản lý / Nhân viên / Kỹ thuật viên"**, có `UI.confirm` ("Đổi anh Minh thành Kỹ thuật viên?"). Vai trò hiển thị bằng tiếng Việt: Chủ trọ, Nhân viên, Kỹ thuật viên, Người thuê.
6. **Lập hợp đồng (UC03):** chia **3 bước có thanh tiến trình** (`1. Chọn phòng & khách → 2. Điều khoản & tiền cọc → 3. Kiểm kê & ảnh bàn giao`); mỗi bước ít ô; `textarea` kiểm kê chuyển sang **danh sách tick** (☑ Máy lạnh – Tốt/Hỏng, ☑ Thẻ từ ×2…) có nút `➕ Thêm đồ`; ảnh bằng `UI.dropzone`.
7. **Thanh lý/Trả phòng (UC05):** nút nguy hiểm có `UI.confirm` màu đỏ; tính sẵn **tiền cọc hoàn lại** hiển thị cỡ lớn.

### GIAI ĐOẠN 6 – Điện nước & thu tiền (UC06, UC08)
**File:** `frontend/js/views/billing.js`
1. `MHChotDienNuoc`: danh sách **thẻ phòng**, mỗi thẻ gồm: chỉ số cũ (xám), **ô nhập chỉ số mới to** (cỡ 28px, bàn phím số), **tự tính "Đã dùng 24 số = 84.000 đ"** ngay khi gõ, vùng `UI.dropzone` ảnh đồng hồ (bắt buộc, báo thiếu bằng viền đỏ + câu "Cần chụp ảnh đồng hồ"). Nút `✅ Chốt & gửi hoá đơn` chỉ sáng lên khi đủ dữ liệu. Gợi ý: **cảnh báo bất thường** nếu số mới < số cũ hoặc tăng gấp 3 lần trung bình.
2. `MHDoiSoatThuNgan`: chia 3 cột kéo–thả `🕐 Chờ thanh toán` → `🧾 Đã nộp biên lai (chờ kiểm tra)` → `✅ Đã thu`. Kéo thẻ sang "Đã thu" = gọi `POST /api/billing/payments/:id/reconcile` (có `UI.confirm` hiện **ảnh biên lai to** bên cạnh số tiền để đối chiếu). Cột "Quá hạn" tô đỏ; nút `📣 Nhắc nợ` (có thể chỉ mở sẵn mẫu tin nhắn để sao chép).
3. Thay nút kỹ thuật "quét quá hạn" bằng chữ: `🔍 Kiểm tra hoá đơn quá hạn`.

### GIAI ĐOẠN 7 – Dashboard & tra cứu (UC15) – bỏ JSON, thêm biểu đồ
**File:** `frontend/js/views/admin_dashboard.js` (`MHDashboardVaTraCuu`), `frontend/js/app.js` (`openInspector`)
1. 4 thẻ số liệu cỡ 44px: **Phòng đang thuê (x/y)**, **Đã thu tháng này**, **Còn phải thu**, **Việc cần xử lý**. Mỗi thẻ bấm được.
2. Thêm biểu đồ **thuần SVG/CSS** (không thư viện): cột doanh thu 6 tháng; vòng tròn tỷ lệ lấp đầy; có số hiển thị trực tiếp, không chỉ màu.
3. Cảnh báo 48 giờ: thẻ đỏ to "Phòng P203 đã chờ dọn 53 giờ" + nút `Xem hồ sơ`, `🧹 Giao dọn ngay` (mở hộp giao việc điền sẵn).
4. **Viết lại `openInspector` hoàn toàn** thành **"Hồ sơ phòng/khách" dạng thẻ + dòng thời gian** (không JSON):
   - Đầu trang: tên phòng, khách thuê, trạng thái, hợp đồng đến ngày…
   - Tab/mục: `📄 Hợp đồng`, `💰 Hoá đơn`, `🔧 Sửa chữa` (dòng thời gian dọc: ngày – ai – làm gì), `🖼️ Hình ảnh` (lưới ảnh bấm phóng to).
   - **Xoá hoàn toàn** các nhãn PostgreSQL/MongoDB/MinIO/Presigned/TTL/key/audit/after. `action` kỹ thuật dịch sang câu: `"Chủ trọ Nguyễn A đã duyệt chi phí – 14:30 12/12"` (viết bảng ánh xạ `action → câu tiếng Việt` trong `ui.js`).
5. Ô tìm kiếm: chữ 20px, placeholder ngắn "Gõ tên phòng, tên khách hoặc việc… (ví dụ: P101, máy lạnh)"; kết quả dạng thẻ có biểu tượng thay vì cột "Nguồn dữ liệu"/mã; bỏ `mono`.
6. Giữ ẩn lợi nhuận với nhân viên (như hiện tại) nhưng đổi chữ "Giới hạn bảo mật" thành "Phần này chỉ dành cho Chủ trọ 🔒".

### GIAI ĐOẠN 8 – Đánh bóng (thuận mắt)
- Hiệu ứng chuyển nhẹ 150–200ms (hover, kéo, mở hộp thoại); tôn trọng `prefers-reduced-motion`.
- Biểu tượng nhất quán (một bộ emoji hoặc SVG inline).
- Trang đăng nhập (`public_auth.js`): chữ lớn, nút demo đổi tên thân thiện ("Vào thử với tư cách Chủ trọ"), ẩn mô tả kỹ thuật của các nút demo; ô mật khẩu có nút 👁 hiện/ẩn.
- Responsive: ≥ 1024px sidebar mở rộng; 768–1024px thu gọn thành icon + chữ dưới; < 768px menu dưới đáy màn hình (bottom-nav) với 5 mục chính. Kanban cuộn ngang mượt trên tablet.
- `title` trang: "Phòng Trọ X – Quản lý".
- Chuẩn truy cập: `aria-label` cho nút icon, `:focus-visible` viền dày 3px, thứ tự Tab hợp lý, thẻ kéo được có `role="button" tabindex="0"` và phím `Enter/Space` + mũi tên để di chuyển (dự phòng bàn phím).

---

## 5. BẢNG ÁNH XẠ NHANH: CHỖ NÀO → SỬA GÌ

| File / hàm | Việc cần làm | Ưu tiên |
|---|---|---|
| `css/styles.css` | Tăng cỡ chữ, nút, ô nhập; thêm biến; sidebar rộng 280px; bỏ `.nav-code`; chip trạng thái | P0 |
| `index.html` | Bỏ `uc-badge` cho landlord; thêm nút A−/A+; thêm `ui.js`; đổi brand-sub | P0 |
| `js/ui.js` (mới) | confirm, toast, dropzone, moneyInput, statusChip, errorText, empty, loading, mapping action | P0 |
| `js/app.js` – `VIEW_META`, `renderSidebar` | Menu 7 mục có icon, bỏ mã UC/MH khỏi UI, trang "Hôm nay" | P0 |
| `js/app.js` – `openInspector` | Viết lại thành hồ sơ thẻ + timeline, **bỏ JSON & tên CSDL** | P0 |
| `admin_dashboard.js` – `MHCongViecVanHanh` | **Kanban kéo–thả + theo nhân viên**, tạo việc nhanh, bỏ ngày cứng | **P0** |
| `admin_dashboard.js` – `MHDashboardVaTraCuu` | Thẻ số lớn, biểu đồ SVG, tìm kiếm thân thiện | P1 |
| `admin_dashboard.js` – `MHQuanTriHeThong` | Sơ đồ phòng, thẻ giá dịch vụ, thẻ nhân sự, dropzone | P1 |
| `maintenance.js` – `MHDieuPhoiBaoTri`, `MHDuyetChiPhiBaoTri` | Kanban + kéo phiếu thả vào thợ; thẻ duyệt giá | P1 |
| `billing.js` – `MHChotDienNuoc`, `MHDoiSoatThuNgan` | Nhập chỉ số kiểu thẻ + tự tính; Kanban đối soát | P1 |
| `contracts.js` – `MHLapHopDong`, `MHThanhLyTraPhong` | Wizard 3 bước, checklist tick, xác nhận nguy hiểm | P2 |
| `public_auth.js` | Đăng nhập chữ lớn, nút demo thân thiện | P2 |
| Backend `routes/api.js` | Thêm `PATCH /admin/tasks/:id/assign` (+ tuỳ chọn `priority`) | P0 (cho kéo đổi người) |

---

## 6. THAY ĐỔI BACKEND TỐI THIỂU (chỉ khi cần)
1. **`PATCH /api/admin/tasks/:id/assign`** – body `{ "assigned_to": <id nhân viên> }`; `requireRole(['landlord'])`; kiểm tra người nhận có role `staff` & `is_active`; cập nhật `assigned_to`; ghi audit (theo mẫu các route bên cạnh trong `backend/src/routes/api.js` và `DomainServices.js`); trả `{ message: "Đã giao lại việc cho …" }`.
2. *(Tuỳ chọn)* cột `priority` (`THUONG`/`GAP`) cho bảng công việc: thêm vào schema PostgreSQL (`backend/src/config/databases.js` hoặc nơi tạo bảng), seed, và `PATCH /api/admin/tasks/:id/priority`.
3. *(Tuỳ chọn)* `GET /api/dashboard/revenue-trend?months=6` trả doanh thu 6 tháng cho biểu đồ (nếu không muốn tính ở frontend).
4. Cập nhật `seedData.js` để có **≥ 8 công việc ở đủ 4 trạng thái, ≥ 3 nhân viên** nhằm demo kéo–thả đẹp, ngày hạn tính **tương đối so với hôm nay**.
5. Thêm test mới vào `tests/test_system.mjs` (T19+): giao lại việc (200 cho landlord, 403 cho staff), chuyển trạng thái việc.

---

## 7. KIỂM THỬ & NGHIỆM THU

### 7.1. Kịch bản "người không biết code" (phải làm được hoàn toàn bằng chuột/bàn phím chữ)
| # | Kịch bản | Kỳ vọng |
|---|---|---|
| K1 | Đăng nhập → thấy ngay "Hôm nay cần làm" | Không có chữ UC/MH/JSON |
| K2 | Giao việc "Dọn phòng P203" cho nhân viên A bằng **kéo mẫu việc thả vào hàng nhân viên A** | Thẻ xuất hiện, hạn mặc định = ngày mai |
| K3 | Kéo thẻ từ A sang B | Người thực hiện đổi, có thông báo + Hoàn tác |
| K4 | Kéo thẻ "Đang làm" → "Xong" | Lưu ngay không cần bấm nút khác |
| K5 | Thay giá điện bằng nút `+` | Hộp xác nhận "Giá cũ → mới", lưu thành công |
| K6 | Kéo thẻ khách giữ chỗ thả lên phòng trống | Mở đúng form hợp đồng điền sẵn |
| K7 | Chốt điện nước P101: gõ số, thấy tiền tự tính, kéo ảnh đồng hồ vào | Phát hành hoá đơn thành công |
| K8 | Mở hồ sơ phòng từ cảnh báo 48 giờ | Hiện timeline, **không** thấy JSON/DB |
| K9 | Bấm `A+` ba lần | Toàn bộ chữ phóng to, bố cục không vỡ |
| K10 | Nhân viên đăng nhập, thử kéo việc của người khác | Bị chặn, câu thông báo dễ hiểu |

### 7.2. Kiểm tra tự động bằng lệnh
```bash
# 1) Không còn chữ kỹ thuật trên UI chủ trọ
grep -rnE "PostgreSQL|MongoDB|MinIO|Presigned|JSON\.stringify|json-view|uc-badge|TTL" frontend/js frontend/index.html
# 2) Không còn cỡ chữ nhỏ
grep -nE "font-size: *([0-9]|1[0-5])(\.[0-9]+)?px" frontend/css/*.css
# 3) Có kéo–thả
grep -rn "draggable\|dragstart\|drop" frontend/js | wc -l      # phải > 0
# 4) Test hệ thống
cd tests && npm install && node test_system.mjs                  # phải 100% (>= 18, kèm test mới)
```
Kết quả (1) phải **rỗng** (ngoại trừ comment), (2) **rỗng**.

### 7.3. Tiêu chí chấp nhận cuối
- [ ] Mọi chữ nội dung ≥ 18px, chú thích ≥ 16px; nút ≥ 52px.
- [ ] Không còn từ kỹ thuật ở mục 3.11 trong giao diện chủ trọ.
- [ ] Giao việc, đổi trạng thái, đổi người bằng **kéo–thả**, có phương án bấm chuột thay thế.
- [ ] Mọi thao tác nguy hiểm đều có xác nhận; thao tác đổi/kéo có Hoàn tác.
- [ ] Test hệ thống 100% đạt; RBAC (401/403) không bị suy yếu.
- [ ] Hoạt động trên Chrome/Safari, màn hình 1366×768, 1920×1080 và tablet 768px.
- [ ] Ảnh chụp "TRƯỚC/SAU" lưu ở `report_assets/ui_before/` và `report_assets/ui_after/`.

---

## 8. CẬP NHẬT BÁO CÁO (sau khi sửa xong)
1. Chạy lại `tests/capture_screenshots.mjs` để thay ảnh các Hình 3.3–3.19 (màn hình chủ trọ) trong báo cáo.
2. Cập nhật Mục 3.3 (Thiết kế giao diện) trong `report_latex/BaoCao_PTTKHDT_QuanLyPhongTroX.tex`: bổ sung **nguyên tắc thiết kế cho người dùng không chuyên** (chữ lớn, kéo–thả, không thuật ngữ), bảng so sánh Trước/Sau, mô tả Kanban giao việc.
3. Cập nhật Chương 4 (kết quả thực nghiệm): số kịch bản kiểm thử mới, bảng K1–K10.
4. Build lại: `python scripts/build_latex_report.py` (hoặc `build_docx_report.py`), kiểm tra bằng `scripts/audit_final_pdf.py`, xuất lại PDF/DOCX.
5. Cập nhật tên màn hình ở báo cáo: giữ mã `MH…` **trong tài liệu thiết kế** (đúng học thuật) nhưng ghi thêm "Tên hiển thị: …" tương ứng mục 4.2.

---

## 9. THỨ TỰ THỰC HIỆN GỢI Ý CHO AGENT
1. Giai đoạn 0 → 1 → 2 (nền tảng, rồi ngay lập tức nhìn thấy khác biệt).
2. **Giai đoạn 3 (Kanban giao việc + API `assign`)** – hạng mục người dùng quan tâm nhất.
3. Giai đoạn 7 (`openInspector`, bỏ JSON) – xoá "mùi code".
4. Giai đoạn 5, 4, 6 theo thứ tự.
5. Giai đoạn 8, kiểm thử mục 7, cập nhật báo cáo mục 8.
6. Báo cáo lại cho người dùng: danh sách file đã đổi, ảnh trước/sau, kết quả test, và những việc **chưa** làm được.

> **Nhắc Agent:** Mỗi lần xong 1 giai đoạn, chạy `node tests/test_system.mjs`, mở trình duyệt kiểm tra bằng mắt ở cỡ chữ `A+`, và đối chiếu danh sách kiểm ở mục 7.3 trước khi sang giai đoạn kế tiếp. Nếu một yêu cầu xung đột với nghiệp vụ trong PDF, **ưu tiên nghiệp vụ trong PDF** và ghi chú lại, không tự ý bỏ ràng buộc.

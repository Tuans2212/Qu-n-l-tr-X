# DANH SÁCH "DẤU HIỆU AI / ĐỒ ÁN MÁY MÓC" TRÊN TRANG WEB & CÁCH SỬA

> Phạm vi: chỉ **liệt kê và hướng dẫn**, chưa sửa code. Quét thư mục `frontend/`.
> Kết quả quét: **không có** chữ "AI/Agent/Gemini/Claude" nào trên giao diện. Dấu hiệu nằm ở **văn phong, thuật ngữ kỹ thuật, mã định danh và comment** như bên dưới.

## 1. Thuật ngữ kỹ thuật lộ ra giao diện (ưu tiên cao)
| Vị trí | Hiện tại | Sửa thành |
|---|---|---|
| `js/app.js` `openInspector` (dòng ~125–185) | "Đang truy vấn song song PostgreSQL + MongoDB + MinIO Presigned URLs…", "PostgreSQL 16 – Dữ liệu lõi ACID", "MongoDB 7 – Audit / Timeline / Checklist", "MinIO S3 – Presigned URL (10 phút)", "TTL", "key:", "Mở Presigned URL ↗", "Audit Logs bất biến", "Lỗi tải Inspector" | Bỏ hết 3 cột kỹ thuật. Thay bằng 1 cửa sổ "Hồ sơ phòng": thông tin chung → Hợp đồng → Hoá đơn → Lịch sử sửa chữa (dòng thời gian) → Hình ảnh. Câu chờ: "Đang tải hồ sơ…". Lỗi: "Không mở được hồ sơ, vui lòng thử lại." |
| `js/app.js` | `JSON.stringify(...)` trong thẻ `<pre class="json-view">` hiển thị JSON thô | Xoá. Hiển thị từng trường bằng nhãn tiếng Việt (Tên khách, Ngày bắt đầu, Tiền cọc…). Bỏ `after: {...}` |
| `index.html` dòng 15–25 | Badge `UC01 · MHDatGiuCho` (`#viewBadge`), mô tả dài `#pageDesc` | Ẩn/xoá badge; mô tả tối đa 1 câu ngắn. `VIEW_META.uc` chỉ giữ nội bộ |
| `js/app.js` `VIEW_META` (title/desc/group) | Tiêu đề dài kiểu báo cáo: "Duyệt giữ chỗ, Lập hợp đồng & Check-in", "Đối soát thanh toán & Quản lý công nợ", "Phê duyệt chi phí & Phân bổ bên chịu phí" | Tên ngắn đời thường: "Hợp đồng mới", "Thu tiền", "Duyệt chi phí sửa chữa"… ; `desc` bỏ hoặc 1 câu ≤ 10 từ |
| `js/views/admin_dashboard.js` ~dòng 225, 291–315 | `cardSearchUnified`, "Tra cứu hồ sơ hợp nhất", "Tra cứu hợp nhất 3 kho", "Nhật ký Audit", "Xem hồ sơ mẫu (INV-202611-P101)", "Giới hạn bảo mật – Ẩn lợi nhuận ròng" | "Tìm kiếm", "Nhật ký thao tác", "Xem hoá đơn gần nhất", "Chỉ dành cho Chủ trọ". Xoá nút "hồ sơ mẫu" |
| `js/views/billing.js` dòng 131 | "(VietQR)" | "Gửi ảnh chuyển khoản" |
| Các `placeholder` | "gas R32, lavabo, ổ khóa, P101…", "Phòng 303 – Studio", "Kiểm tra PCCC tầng 2" | Ví dụ ngắn, thực tế: "Ví dụ: P101, máy lạnh" |
| Mã hiển thị (`class="mono"`, `task_code`, `INV-…`, `r.code`) | Font đơn cách + mã dài | Ẩn mã với chủ trọ; hiện "Hoá đơn tháng 11 – P101" |
| Trạng thái dạng mã (`CHUA_LAM`, `DANG_LAM`…) | Dễ lộ nếu chưa dịch | Luôn dịch: Chưa làm / Đang làm / Làm lại / Xong |

## 2. Văn phong "máy viết" cần viết lại
- Tiêu đề dùng dấu `&` và nhiều vế ("A, B & C"): tách thành tên ngắn.
- Câu mô tả kiểu liệt kê tính năng ("Bắt buộc ảnh đồng hồ; tự động cộng phí bảo trì khách chịu"): đổi thành hướng dẫn hành động ("Chụp ảnh đồng hồ rồi nhập số mới").
- Từ Anh/viết tắt: check-in, check-out, ticket, dashboard, staff, landlord, tenant, RBAC → Nhận phòng, Trả phòng, Phiếu sửa chữa, Trang tổng quan, Nhân viên, Chủ trọ, Người thuê.
- Thông báo lấy thẳng `err.message` từ server: bọc qua hàm dịch lỗi (câu ngắn, tiếng Việt, nói cách khắc phục).
- Dữ liệu mẫu quá "đẹp": tên phòng "Studio", ghi chú đủ ý, ảnh seed sinh tự động (`backend/seed_assets/*.png` do `scripts/generate_seed_images.py` vẽ) → thay bằng ảnh thật, mô tả ngắn gọn, đời thường, có vài chỗ không đồng đều.

## 3. Phong cách thị giác "mẫu có sẵn"
- Nền sidebar `#0f172a` + xanh `#1d4ed8` + gradient logo "PX" xanh–cyan (`.brand-logo`): kiểu template chung. Đổi sang bảng màu riêng (1 màu chủ đạo ấm + 1 màu nhấn), logo thật hoặc tên nhà trọ.
- Emoji/biểu tượng hàng loạt (✅ ❌ ⚠): chỉ dùng cho trạng thái quan trọng; nên dùng bộ icon SVG đồng nhất.
- Các thẻ giống hệt nhau, bo góc 10px, đổ bóng chung: thay đổi nhịp bố cục (thẻ lớn/nhỏ xen kẽ, ảnh phòng thật làm nổi bật).
- Chữ hệ thống mặc định (`-apple-system…`): chọn 1 font Việt riêng (ví dụ Be Vietnam Pro, Nunito) nhúng cục bộ.

## 4. Comment & tên trong code (nếu cũng muốn gỡ)
- Comment đầu file kiểu `// UC13: MHQuanTriHeThong, …` và `// UC15 – … (+ Unified Inspector)` trong: `app.js`, `admin_dashboard.js`, `maintenance.js`, `billing.js`, `contracts.js`, `public_auth.js`. → xoá hoặc đổi thành mô tả ngắn: `// Quản lý phòng, bảng giá, nhân sự`.
- Tên: `Unified Inspector`, `cardSearchUnified`, `btnMoUnifiedInspector`, `btnCloseInspector`, CSS `/* Unified Inspector Modal */`, class `source-header pg/mongo/minio`, `json-view` → đổi thành `hoSoModal`, `hoSoBody`… (cập nhật CSS + JS cùng lúc).
- **Cảnh báo:** các `id` kiểu `dgvCongViec`, `txtTieuDeCongViec`, `btnGiaoViec`… và `Views.MH…` đang được `tests/test_system.mjs`, `tests/capture_screenshots.mjs` và báo cáo PDF dùng. Nếu đổi phải sửa đồng bộ chỗ đó.

## 5. Ngoài frontend
- `README_Import_VP.md`, `scripts/extracted_pdf*.txt`, `report_assets/pdf_preview_*`, `scripts/*.py|mjs` là file sinh tự động/nháp: không phải trang web nhưng nên xoá hoặc không nộp kèm.
- Báo cáo PDF/DOCX/LaTeX: văn phong liệt kê dày đặc, cụm "Hệ thống … đảm bảo …" lặp; nên tự diễn đạt lại bằng lời của nhóm.

## 6. Thứ tự làm đề xuất
1. `openInspector` → hồ sơ dạng thẻ, bỏ JSON/DB (mục 1, ưu tiên nhất).
2. Bỏ badge UC/MH, rút gọn tiêu đề & mô tả menu.
3. Dịch toàn bộ trạng thái, lỗi, placeholder.
4. Đổi màu/font/logo, thay ảnh seed.
5. Dọn comment & tên biến (kèm sửa test).
6. Kiểm tra: `grep -rnE 'PostgreSQL|MongoDB|MinIO|Presigned|JSON\.stringify|ACID|Audit|Unified|UC[0-9]{2}|MH[A-Z]' frontend` phải gần như rỗng (trừ `VIEW_META` nội bộ); chạy `node tests/test_system.mjs` vẫn đạt.

> Lưu ý: nếu đây là bài nộp cho trường, hãy tuân thủ quy định về công bố việc dùng công cụ AI của giảng viên/khoa; việc làm giao diện tự nhiên hơn là hợp lý, nhưng không nên che giấu nếu quy định yêu cầu khai báo.

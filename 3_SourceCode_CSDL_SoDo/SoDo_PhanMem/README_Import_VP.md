# Nguồn Sơ đồ Visual Paradigm & PlantUML – Quản Lý Phòng Trọ X (HCMUE 2026)

Thư mục này chứa toàn bộ mã nguồn mô hình UML 2.5 khớp 1-1 với báo cáo, ảnh giao diện (`SC01`–`SC29`) và mã nguồn thực thi:

- `QuanLyPhongTroX_VP_Model.xmi`: File UML 2.1 XMI import trực tiếp vào **Visual Paradigm** gồm 4 Packages:
  * `00_Business_Model`: 2 Business Actor (`KhachHang_NguoiThueTro`, `NganHang_VietQR`), 3 Business Worker (`QuanLyTang`, `KyThuatVien`, `ChuTro`), **6 Business Use Case** (`BUC01`–`BUC06`) kèm quan hệ `include`/`extend`.
  * `01_Actors`: 6 System Actor (`KhachVangLai`, `NguoiThueTro`, `NguoiDungNoiBo`, `ChuTro`, `QuanLyTang`, `KyThuatVien`, kèm `<<system>> NganHang_VietQR`) và kế thừa vai trò nội bộ.
  * `02_System_UseCases_29`: Đầy đủ **29 System Use Case** (`UC01`–`UC29`) phân tách rõ Website 1 (`:8080`, 9 UC) và Website 2 (`:8081`, 20 UC).
  * `03_Design_Classes_And_Services`: 13 thực thể PostgreSQL, 4 kho MongoDB, `MinIOStorage` và 7 Domain Service (`AuthService`, `BookingService`, `ContractService`, `BillingService`, `MaintenanceService`, `CashflowService`, `DashboardService`).
- `puml/*.puml`: Bộ **38 file** PlantUML chuẩn UML 2.5 (9 sơ đồ cấu trúc/Use-Case + **29 sơ đồ tuần tự `seq_UC01.puml`–`seq_UC29.puml`**).
- `diagrams/*.svg` và `*.png`: Bộ **88 sơ đồ** kết xuất độ nét cao phục vụ báo cáo LaTeX/DOCX và slide thuyết trình.

## Hướng dẫn import vào Visual Paradigm
1. Mở Visual Paradigm → **Project** → **Import** → **XMI...**
2. Chọn file `QuanLyPhongTroX_VP_Model.xmi` và nhấn **OK**.

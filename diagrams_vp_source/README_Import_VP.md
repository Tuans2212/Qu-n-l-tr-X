# Nguồn Sơ đồ Visual Paradigm – Quản Lý Phòng Trọ X (HCMUE 2026)

Thư mục này chứa mã nguồn mô hình UML có thể import trực tiếp vào **Visual Paradigm** (Standard/Enterprise/Community):

- `QuanLyPhongTroX_VP_Model.xmi`: File UML 2.1 XMI chứa đầy đủ 4 Packages:
  * `00_Business_Model`: 1 Business Actor (`NguoiThueTro`), 3 Business Workers (`NhanVienVanHanh`, `KyThuatVien`, `ChuTro`) và **9 Business Use Cases** trong tổ chức **Nhà trọ X**
  * `01_Actors`: **4 System Actors** (`NguoiThueTro`, `NhanVienVanHanh`, `KyThuatVien`, `ChuTro`) + 1 tác nhân ngoài (`HeThongNganHang_VietQR`)
  * `02_System_UseCases_15`: **15 System Use Cases (`UC01`–`UC15`)** khớp 100% Ma trận ánh xạ 1-1
  * `03_Analysis_And_Design_Classes`: Các lớp phân tích và lớp thiết kế
- `puml/*.puml`: Bộ **12 file** PlantUML chuẩn hóa stereotype Visual Paradigm cho các sơ đồ Chương 2 & Chương 3 (bao gồm **7 sơ đồ tuần tự độc lập** cho các chức năng xương sống: `UC03`, `UC05`, `UC06`, `UC08`, `UC11`, `UC12`, `UC15`).

## Danh sách file PlantUML
1. `01_business_usecase.puml` – Sơ đồ Use-Case nghiệp vụ – **Nhà trọ X** (1 Business Actor, 3 Business Worker, 9 Business UC)
2. `02_system_usecase_15.puml` – Sơ đồ Use Case hệ thống (4 System Actor + `HeThongNganHang_VietQR`, 15 UC)
3. `03_sequence_uc06_chot_dien_nuoc.puml` – Sơ đồ tuần tự `UC06` (có `:MHThongBao` & khung `alt`)
4. `04_analysis_class.puml` – Sơ đồ lớp mức phân tích
5. `05_design_database_pg.puml` – Mô hình dữ liệu quan hệ PostgreSQL (11 bảng)
6. `06_design_class.puml` – Sơ đồ lớp mức thiết kế
7. `07_sequence_uc03_lap_hop_dong.puml` – Sơ đồ tuần tự `UC03`
8. `08_sequence_uc05_thanh_ly.puml` – Sơ đồ tuần tự `UC05`
9. `09_sequence_uc08_doi_soat.puml` – Sơ đồ tuần tự `UC08`
10. `10_sequence_uc11_ky_thuat.puml` – Sơ đồ tuần tự `UC11` (Khảo sát & báo giá vật tư)
11. `11_sequence_uc12_duyet_chi_phi.puml` – Sơ đồ tuần tự `UC12` (Phê duyệt chi phí & phân bổ bên chịu phí)
12. `12_sequence_uc15_unified_inspector.puml` – Sơ đồ tuần tự `UC15` (Dashboard, cảnh báo 48h & Unified Inspector 3 kho)

## Cách import vào Visual Paradigm
1. Mở Visual Paradigm → **Project** → **Import** → **XMI...**
2. Chọn file `QuanLyPhongTroX_VP_Model.xmi` và nhấn **OK**.
3. Trong Model Explorer sẽ xuất hiện đầy đủ Packages: `00_Business_Model`, `01_Actors`, `02_System_UseCases_15`, `03_Analysis_And_Design_Classes`.

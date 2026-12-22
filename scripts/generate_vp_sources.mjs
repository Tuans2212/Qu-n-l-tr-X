import fs from 'fs';
import path from 'path';

const VP_DIR = '/Users/zitdumb/Downloads/OneDrive_1_10-18-2026/QuanLyPhongTroX_PTTKHDT_2026/diagrams_vp_source';
const PUML_DIR = path.join(VP_DIR, 'puml');
fs.mkdirSync(PUML_DIR, { recursive: true });

// Remove legacy combined/renumbered puml files if present
for (const legacy of ['10_sequence_uc11_12_bao_tri.puml', '11_sequence_uc15_unified_inspector.puml']) {
  const legacyPath = path.join(PUML_DIR, legacy);
  if (fs.existsSync(legacyPath)) fs.unlinkSync(legacyPath);
}

// 1. README hướng dẫn import Visual Paradigm
fs.writeFileSync(path.join(VP_DIR, 'README_Import_VP.md'), `# Nguồn Sơ đồ Visual Paradigm – Quản Lý Phòng Trọ X (HCMUE 2026)

Thư mục này chứa mã nguồn mô hình UML có thể import trực tiếp vào **Visual Paradigm** (Standard/Enterprise/Community):

- \`QuanLyPhongTroX_VP_Model.xmi\`: File UML 2.1 XMI chứa đầy đủ 4 Packages:
  * \`00_Business_Model\`: 1 Business Actor (\`NguoiThueTro\`), 3 Business Workers (\`NhanVienVanHanh\`, \`KyThuatVien\`, \`ChuTro\`) và **9 Business Use Cases** trong tổ chức **Nhà trọ X**
  * \`01_Actors\`: **4 System Actors** (\`NguoiThueTro\`, \`NhanVienVanHanh\`, \`KyThuatVien\`, \`ChuTro\`) + 1 tác nhân ngoài (\`HeThongNganHang_VietQR\`)
  * \`02_System_UseCases_15\`: **15 System Use Cases (\`UC01\`–\`UC15\`)** khớp 100% Ma trận ánh xạ 1-1
  * \`03_Analysis_And_Design_Classes\`: Các lớp phân tích và lớp thiết kế
- \`puml/*.puml\`: Bộ **12 file** PlantUML chuẩn hóa stereotype Visual Paradigm cho các sơ đồ Chương 2 & Chương 3 (bao gồm **7 sơ đồ tuần tự độc lập** cho các chức năng xương sống: \`UC03\`, \`UC05\`, \`UC06\`, \`UC08\`, \`UC11\`, \`UC12\`, \`UC15\`).

## Danh sách file PlantUML
1. \`01_business_usecase.puml\` – Sơ đồ Use-Case nghiệp vụ – **Nhà trọ X** (1 Business Actor, 3 Business Worker, 9 Business UC)
2. \`02_system_usecase_15.puml\` – Sơ đồ Use Case hệ thống (4 System Actor + \`HeThongNganHang_VietQR\`, 15 UC)
3. \`03_sequence_uc06_chot_dien_nuoc.puml\` – Sơ đồ tuần tự \`UC06\` (có \`:MHThongBao\` & khung \`alt\`)
4. \`04_analysis_class.puml\` – Sơ đồ lớp mức phân tích
5. \`05_design_database_pg.puml\` – Mô hình dữ liệu quan hệ PostgreSQL (11 bảng)
6. \`06_design_class.puml\` – Sơ đồ lớp mức thiết kế
7. \`07_sequence_uc03_lap_hop_dong.puml\` – Sơ đồ tuần tự \`UC03\`
8. \`08_sequence_uc05_thanh_ly.puml\` – Sơ đồ tuần tự \`UC05\`
9. \`09_sequence_uc08_doi_soat.puml\` – Sơ đồ tuần tự \`UC08\`
10. \`10_sequence_uc11_ky_thuat.puml\` – Sơ đồ tuần tự \`UC11\` (Khảo sát & báo giá vật tư)
11. \`11_sequence_uc12_duyet_chi_phi.puml\` – Sơ đồ tuần tự \`UC12\` (Phê duyệt chi phí & phân bổ bên chịu phí)
12. \`12_sequence_uc15_unified_inspector.puml\` – Sơ đồ tuần tự \`UC15\` (Dashboard, cảnh báo 48h & Unified Inspector 3 kho)

## Cách import vào Visual Paradigm
1. Mở Visual Paradigm → **Project** → **Import** → **XMI...**
2. Chọn file \`QuanLyPhongTroX_VP_Model.xmi\` và nhấn **OK**.
3. Trong Model Explorer sẽ xuất hiện đầy đủ Packages: \`00_Business_Model\`, \`01_Actors\`, \`02_System_UseCases_15\`, \`03_Analysis_And_Design_Classes\`.
`);

// 2. UML 2.1 XMI file (00_Business_Model + 01_Actors + 02_System_UseCases_15 + 03_Analysis_And_Design_Classes)
const xmi = `<?xml version="1.0" encoding="UTF-8"?>
<xmi:XMI xmi:version="2.1" xmlns:xmi="http://schema.omg.org/spec/XMI/2.1" xmlns:uml="http://schema.omg.org/spec/UML/2.1">
  <uml:Model xmi:id="MODEL_PTX" name="QuanLyPhongTroX_PTTKHDT_2026">
    <packagedElement xmi:type="uml:Package" xmi:id="PKG_BIZ" name="00_Business_Model">
      <packagedElement xmi:type="uml:Actor" xmi:id="BACT_TENANT" name="NguoiThueTro &lt;&lt;Business Actor&gt;&gt;"/>
      <packagedElement xmi:type="uml:Actor" xmi:id="BWK_STAFF" name="NhanVienVanHanh &lt;&lt;Business Worker&gt;&gt;"/>
      <packagedElement xmi:type="uml:Actor" xmi:id="BWK_TECH" name="KyThuatVien &lt;&lt;Business Worker&gt;&gt;"/>
      <packagedElement xmi:type="uml:Actor" xmi:id="BWK_LANDLORD" name="ChuTro &lt;&lt;Business Worker&gt;&gt;"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="BUC01" name="Dang ky xem &amp; Giu cho phong"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="BUC02" name="Thue phong &amp; Ky hop dong"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="BUC03" name="Gia han hop dong"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="BUC04" name="Thanh toan tien phong &amp; Nhan hoa don"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="BUC05" name="Chot dien nuoc &amp; Lap hoa don"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="BUC06" name="Yeu cau bao tri &amp; Nghiem thu sua chua"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="BUC07" name="Bao gia &amp; Phe duyet chi phi vat tu"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="BUC08" name="Tra phong &amp; Thanh ly hop dong"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="BUC09" name="Quan ly bang gia, dieu phoi &amp; bao cao doanh thu"/>
      <!-- Business Actor associations (ONLY 1,2,3,4,6,8) -->
      <packagedElement xmi:type="uml:Association" xmi:id="BA_T1"><memberEnd xmi:idref="BACT_TENANT"/><memberEnd xmi:idref="BUC01"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_T2"><memberEnd xmi:idref="BACT_TENANT"/><memberEnd xmi:idref="BUC02"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_T3"><memberEnd xmi:idref="BACT_TENANT"/><memberEnd xmi:idref="BUC03"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_T4"><memberEnd xmi:idref="BACT_TENANT"/><memberEnd xmi:idref="BUC04"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_T6"><memberEnd xmi:idref="BACT_TENANT"/><memberEnd xmi:idref="BUC06"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_T8"><memberEnd xmi:idref="BACT_TENANT"/><memberEnd xmi:idref="BUC08"/></packagedElement>
      <!-- Business Worker: NhanVienVanHanh (1,2,3,4,5,6,8,9) -->
      <packagedElement xmi:type="uml:Association" xmi:id="BA_S1"><memberEnd xmi:idref="BWK_STAFF"/><memberEnd xmi:idref="BUC01"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_S2"><memberEnd xmi:idref="BWK_STAFF"/><memberEnd xmi:idref="BUC02"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_S3"><memberEnd xmi:idref="BWK_STAFF"/><memberEnd xmi:idref="BUC03"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_S4"><memberEnd xmi:idref="BWK_STAFF"/><memberEnd xmi:idref="BUC04"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_S5"><memberEnd xmi:idref="BWK_STAFF"/><memberEnd xmi:idref="BUC05"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_S6"><memberEnd xmi:idref="BWK_STAFF"/><memberEnd xmi:idref="BUC06"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_S8"><memberEnd xmi:idref="BWK_STAFF"/><memberEnd xmi:idref="BUC08"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_S9"><memberEnd xmi:idref="BWK_STAFF"/><memberEnd xmi:idref="BUC09"/></packagedElement>
      <!-- Business Worker: KyThuatVien (6,7) -->
      <packagedElement xmi:type="uml:Association" xmi:id="BA_K6"><memberEnd xmi:idref="BWK_TECH"/><memberEnd xmi:idref="BUC06"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_K7"><memberEnd xmi:idref="BWK_TECH"/><memberEnd xmi:idref="BUC07"/></packagedElement>
      <!-- Business Worker: ChuTro (7,9) -->
      <packagedElement xmi:type="uml:Association" xmi:id="BA_L7"><memberEnd xmi:idref="BWK_LANDLORD"/><memberEnd xmi:idref="BUC07"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="BA_L9"><memberEnd xmi:idref="BWK_LANDLORD"/><memberEnd xmi:idref="BUC09"/></packagedElement>
      <!-- Include / Extend -->
      <packagedElement xmi:type="uml:Extend" xmi:id="BE_3_2" extendedCase="BUC02" extension="BUC03"/>
      <packagedElement xmi:type="uml:Include" xmi:id="BI_4_5" includingCase="BUC04" addition="BUC05"/>
      <packagedElement xmi:type="uml:Extend" xmi:id="BE_7_6" extendedCase="BUC06" extension="BUC07"/>
    </packagedElement>
    <packagedElement xmi:type="uml:Package" xmi:id="PKG_ACTORS" name="01_Actors">
      <packagedElement xmi:type="uml:Actor" xmi:id="ACT_TENANT" name="NguoiThueTro"/>
      <packagedElement xmi:type="uml:Actor" xmi:id="ACT_STAFF" name="NhanVienVanHanh"/>
      <packagedElement xmi:type="uml:Actor" xmi:id="ACT_TECH" name="KyThuatVien"/>
      <packagedElement xmi:type="uml:Actor" xmi:id="ACT_LANDLORD" name="ChuTro"/>
      <packagedElement xmi:type="uml:Actor" xmi:id="ACT_BANK" name="HeThongNganHang_VietQR"/>
    </packagedElement>
    <packagedElement xmi:type="uml:Package" xmi:id="PKG_UC" name="02_System_UseCases_15">
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC01" name="UC01: Tim kiem phong trong &amp; Dat giu cho"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC02" name="UC02: Dang nhap &amp; Xac thuc phan quyen"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC03" name="UC03: Duyet giu cho, Lap hop dong &amp; Check-in"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC04" name="UC04: Xem hop dong &amp; Yeu cau gia han/tra phong"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC05" name="UC05: Thanh ly Check-out &amp; Xac nhan phong san sang"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC06" name="UC06: Chot chi so dien nuoc &amp; Phat hanh hoa don"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC07" name="UC07: Xem hoa don &amp; Nop minh chung thanh toan"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC08" name="UC08: Doi soat thanh toan &amp; Quan ly cong no"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC09" name="UC09: Tao phieu bao tri &amp; Nghiem thu sua chua"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC10" name="UC10: Tiep nhan &amp; Dieu phoi phieu bao tri"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC11" name="UC11: Khao sat, Bao gia vat tu &amp; Cap nhat sua chua"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC12" name="UC12: Phe duyet chi phi &amp; Phan bo ben chiu phi"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC13" name="UC13: Quan ly phong, Bang gia &amp; Phan quyen nhan su"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC14" name="UC14: Giao viec van hanh &amp; Cap nhat tien do"/>
      <packagedElement xmi:type="uml:UseCase" xmi:id="UC15" name="UC15: Dashboard tai chinh, Canh bao 48h &amp; Tra cuu 3 kho"/>
      <packagedElement xmi:type="uml:Association" xmi:id="A01"><memberEnd xmi:idref="ACT_TENANT"/><memberEnd xmi:idref="UC01"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A02"><memberEnd xmi:idref="ACT_TENANT"/><memberEnd xmi:idref="UC02"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A03"><memberEnd xmi:idref="ACT_STAFF"/><memberEnd xmi:idref="UC03"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A04"><memberEnd xmi:idref="ACT_TENANT"/><memberEnd xmi:idref="UC04"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A05"><memberEnd xmi:idref="ACT_STAFF"/><memberEnd xmi:idref="UC05"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A06"><memberEnd xmi:idref="ACT_STAFF"/><memberEnd xmi:idref="UC06"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A07"><memberEnd xmi:idref="ACT_TENANT"/><memberEnd xmi:idref="UC07"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A08"><memberEnd xmi:idref="ACT_STAFF"/><memberEnd xmi:idref="UC08"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A09"><memberEnd xmi:idref="ACT_TENANT"/><memberEnd xmi:idref="UC09"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A10"><memberEnd xmi:idref="ACT_STAFF"/><memberEnd xmi:idref="UC10"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A11"><memberEnd xmi:idref="ACT_TECH"/><memberEnd xmi:idref="UC11"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A12"><memberEnd xmi:idref="ACT_LANDLORD"/><memberEnd xmi:idref="UC12"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A13"><memberEnd xmi:idref="ACT_LANDLORD"/><memberEnd xmi:idref="UC13"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A14"><memberEnd xmi:idref="ACT_LANDLORD"/><memberEnd xmi:idref="UC14"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A15"><memberEnd xmi:idref="ACT_LANDLORD"/><memberEnd xmi:idref="UC15"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A16"><memberEnd xmi:idref="ACT_BANK"/><memberEnd xmi:idref="UC07"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A17"><memberEnd xmi:idref="ACT_STAFF"/><memberEnd xmi:idref="UC02"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A18"><memberEnd xmi:idref="ACT_TECH"/><memberEnd xmi:idref="UC02"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A19"><memberEnd xmi:idref="ACT_LANDLORD"/><memberEnd xmi:idref="UC02"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A20"><memberEnd xmi:idref="ACT_LANDLORD"/><memberEnd xmi:idref="UC10"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A21"><memberEnd xmi:idref="ACT_STAFF"/><memberEnd xmi:idref="UC14"/></packagedElement>
      <packagedElement xmi:type="uml:Association" xmi:id="A22"><memberEnd xmi:idref="ACT_STAFF"/><memberEnd xmi:idref="UC15"/></packagedElement>
    </packagedElement>
    <packagedElement xmi:type="uml:Package" xmi:id="PKG_CLASSES" name="03_Analysis_And_Design_Classes">
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_USER" name="NguoiDung"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_ROOM" name="PhongTro"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_PRICE" name="BangGiaDichVu"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_BOOKING" name="PhieuGiuCho"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_CONTRACT" name="HopDong"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_READING" name="ChiSoDienNuoc"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_INVOICE" name="HoaDon"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_INVITEM" name="ChiTietHoaDon"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_PAYMENT" name="ThanhToan"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_TICKET" name="PhieuBaoTri"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_TASK" name="CongViecVanHanh"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_AUDIT" name="NhatKyKiemToan"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_INSPECT" name="BienBanKiemKe"/>
      <packagedElement xmi:type="uml:Class" xmi:id="CLS_TIMELINE" name="TienTrinhBaoTri"/>
    </packagedElement>
  </uml:Model>
</xmi:XMI>`;
fs.writeFileSync(path.join(VP_DIR, 'QuanLyPhongTroX_VP_Model.xmi'), xmi);

// 3. PlantUML sources (12 files synced with Phase 3 PNGs)
const pumlFiles = {
  '01_business_usecase.puml': `@startuml
title SƠ ĐỒ USE-CASE NGHIỆP VỤ – NHÀ TRỌ X
left to right direction
actor "Người thuê trọ" as NT <<Business Actor>>

rectangle "Tổ chức: Nhà trọ X" {
  ' 9 Business Use Cases (Left col: 1,2,3,4,6,8 | Right col: 5,7,9)
  usecase "Đăng ký xem & Giữ chỗ phòng" as BUC1 <<Business Use Case>>
  usecase "Thuê phòng & Ký hợp đồng" as BUC2 <<Business Use Case>>
  usecase "Gia hạn hợp đồng" as BUC3 <<Business Use Case>>
  usecase "Thanh toán tiền phòng & Nhận hóa đơn" as BUC4 <<Business Use Case>>
  usecase "Chốt điện nước & Lập hóa đơn" as BUC5 <<Business Use Case>>
  usecase "Yêu cầu bảo trì & Nghiệm thu sửa chữa" as BUC6 <<Business Use Case>>
  usecase "Báo giá & Phê duyệt chi phí vật tư" as BUC7 <<Business Use Case>>
  usecase "Trả phòng & Thanh lý hợp đồng" as BUC8 <<Business Use Case>>
  usecase "Quản lý bảng giá, điều phối & báo cáo doanh thu" as BUC9 <<Business Use Case>>

  ' 3 Business Workers (Inside organization boundary)
  actor "Nhân viên vận hành" as NV <<Business Worker>>
  actor "Kỹ thuật viên" as KTV <<Business Worker>>
  actor "Chủ trọ" as CT <<Business Worker>>
}

' Business Actor (ONLY 1,2,3,4,6,8 — NOT 5,7,9!)
NT -- BUC1
NT -- BUC2
NT -- BUC3
NT -- BUC4
NT -- BUC6
NT -- BUC8

' Business Workers
BUC1 -- NV
BUC2 -- NV
BUC3 -- NV
BUC4 -- NV
BUC5 -- NV
BUC6 -- NV
BUC8 -- NV
BUC9 -- NV

BUC6 -- KTV
BUC7 -- KTV

BUC7 -- CT
BUC9 -- CT

' Include / Extend relationships
BUC3 ..> BUC2 : <<extend>>
BUC4 ..> BUC5 : <<include>>
BUC7 ..> BUC6 : <<extend>>
@enduml`,
  '02_system_usecase_15.puml': `@startuml
left to right direction
actor NguoiThueTro as Tenant
actor NhanVienVanHanh as Staff
actor KyThuatVien as Tech
actor ChuTro as Landlord
actor HeThongNganHang_VietQR as Bank
rectangle "He thong Phan mem Quan ly Phong tro X (15 UC)" {
  usecase "UC01: Tim phong & Dat giu cho" as UC01
  usecase "UC02: Dang nhap & Phan quyen" as UC02
  usecase "UC03: Duyet giu cho & Lap HD" as UC03
  usecase "UC04: Xem HD & YC gia han/tra" as UC04
  usecase "UC05: Thanh ly & XN san sang" as UC05
  usecase "UC06: Chot dien nuoc & Phat hanh HD" as UC06
  usecase "UC07: Xem hoa don & Nop bien lai" as UC07
  usecase "UC08: Doi soat thu ngan" as UC08
  usecase "UC09: Tao phieu & Nghiem thu BT" as UC09
  usecase "UC10: Dieu phoi bao tri" as UC10
  usecase "UC11: Khao sat & Bao gia vat tu" as UC11
  usecase "UC12: Phe duyet chi phi BT" as UC12
  usecase "UC13: Quan tri phong, gia, quyen" as UC13
  usecase "UC14: Giao viec van hanh" as UC14
  usecase "UC15: Dashboard, Canh bao 48h & Tra cuu 3 kho" as UC15
}
Tenant -- UC01
Tenant -- UC02
Tenant -- UC04
Tenant -- UC07
Tenant -- UC09
Staff -- UC02
Staff -- UC03
Staff -- UC05
Staff -- UC06
Staff -- UC08
Staff -- UC10
Staff -- UC14
Staff -- UC15
Tech -- UC02
Tech -- UC11
Landlord -- UC02
Landlord -- UC10
Landlord -- UC12
Landlord -- UC13
Landlord -- UC14
Landlord -- UC15
UC07 -- Bank
UC03 ..> UC02 : <<include>>
UC04 ..> UC02 : <<include>>
UC05 ..> UC02 : <<include>>
UC06 ..> UC02 : <<include>>
UC07 ..> UC02 : <<include>>
UC08 ..> UC02 : <<include>>
UC09 ..> UC02 : <<include>>
UC10 ..> UC02 : <<include>>
UC11 ..> UC02 : <<include>>
UC12 ..> UC02 : <<include>>
UC13 ..> UC02 : <<include>>
UC14 ..> UC02 : <<include>>
UC15 ..> UC02 : <<include>>
@enduml`,
  '03_sequence_uc06_chot_dien_nuoc.puml': `@startuml
actor "nv: NhanVienVanHanh" as A
boundary ":MHChotDienNuoc" as B1
boundary ":MHThongBao" as B2
control ":BillingService" as C1
entity ":MinIOStorage" as E3
entity ":UtilityReadingDB" as E1
entity ":InvoiceDB" as E2
entity ":AuditLogMongoDB" as E4
A -> B1 : 1: NhapChiSo & btnChotVaPhatHanh_Click()
B1 -> C1 : 2: recordReadingAndIssueInvoice(payload, file)
C1 -> E3 : 3: putUploadFile("private-evidence", file)
E3 --> C1 : 4: uploadedKey
C1 -> E1 : 5: create(reading) [CHK new >= old]
alt Vi pham rang buoc PG
  C1 -> E3 : 6: removeObject(uploadedKey)
  C1 --> B1 : 7: throw 400 METER_CONSTRAINT_VIOLATION
  B1 -> B2 : 8: CapNhatThongBao("Loi chi so")
else Hop le
  C1 -> E2 : 9: create(invoice) & addItem(items + phi BT)
  C1 -> E4 : 10: insertLog(UTILITY_AND_INVOICE_ISSUED)
  C1 --> B1 : 11: invoiceCreated
  B1 -> B2 : 12: CapNhatThongBao("Phat hanh thanh cong")
end
@enduml`,
  '04_analysis_class.puml': `@startuml
class NguoiDung { +maNguoiDung; +hoTen; +vaiTro }
class PhongTro { +maPhong; +tenPhong; +giaThueCoBan; +trangThai }
class BangGiaDichVu { +maDichVu; +tenDichVu; +donGia; +donViTinh }
class PhieuGiuCho { +maPhieu; +ngayHenXem; +trangThai }
class HopDong { +maHopDong; +ngayBatDau; +ngayKetThuc; +tienCoc; +trangThai }
class ChiSoDienNuoc { +kyHoaDon; +dienCu; +dienMoi; +nuocCu; +nuocMoi; +anhDongHo }
class HoaDon { +maHoaDon; +kyHoaDon; +tongTien; +trangThai }
class ChiTietHoaDon { +moTaKhoanThu; +soLuong; +donGia; +thanhTien }
class ThanhToan { +maGiaoDich; +soTien; +anhBienLai; +trangThai }
class PhieuBaoTri { +maPhieu; +tieuDe; +chiPhiDuToan; +benChiuPhi; +trangThai }
class CongViecVanHanh { +maCongViec; +tieuDe; +hanHoanThanh; +trangThai }
class BienBanKiemKe { +loaiKiemKe; +danhSachNoiThat; +anhMinhChung }
class TienTrinhBaoTri { +loaiSuKien; +danhSachVatTu; +anhMinhChung }
class NhatKyKiemToan { +hanhDong; +nguoiThucHien; +thoiGian }
PhongTro "1" -- "0..*" PhieuGiuCho
PhongTro "1" -- "0..*" HopDong
HopDong "1" -- "0..*" ChiSoDienNuoc
ChiSoDienNuoc "1" -- "1" HoaDon
HoaDon "1" *-- "1..*" ChiTietHoaDon
BangGiaDichVu "1" -- "0..*" ChiTietHoaDon
HoaDon "1" -- "0..*" ThanhToan
PhongTro "1" -- "0..*" PhieuBaoTri
NguoiDung "1" -- "0..*" CongViecVanHanh
HopDong "1" -- "0..*" BienBanKiemKe
PhieuBaoTri "1" -- "1..*" TienTrinhBaoTri
@enduml`,
  '05_design_database_pg.puml': `@startuml
entity users { *id : SERIAL <<PK>>\n-- username : VARCHAR(60)\n role : VARCHAR(20) }
entity rooms { *id : SERIAL <<PK>>\n-- room_code : VARCHAR(20)\n status : VARCHAR(20)\n preparing_since : TIMESTAMPTZ }
entity bookings { *id : SERIAL <<PK>>\n-- room_id : INT <<FK>> }
entity contracts { *id : SERIAL <<PK>>\n-- room_id : INT <<FK>>\n tenant_id : INT <<FK>>\n checkin_evidence_key : TEXT }
entity utility_readings { *id : SERIAL <<PK>>\n-- room_id : INT <<FK>>\n meter_photo_key : TEXT }
entity invoices { *id : SERIAL <<PK>>\n-- contract_id : INT <<FK>>\n total_amount : NUMERIC }
entity invoice_items { *id : SERIAL <<PK>>\n-- invoice_id : INT <<FK>>\n service_price_id : INT <<FK>> }
entity payments { *id : SERIAL <<PK>>\n-- invoice_id : INT <<FK>>\n receipt_image_key : TEXT }
entity maintenance_tickets { *id : SERIAL <<PK>>\n-- room_id : INT <<FK>>\n cost_bearer : VARCHAR(20) }
entity service_prices { *id : SERIAL <<PK>>\n-- service_code : VARCHAR(30) }
entity staff_tasks { *id : SERIAL <<PK>>\n-- assigned_to : INT <<FK>> }
rooms ||--o{ bookings
rooms ||--o{ contracts
users ||--o{ contracts
contracts ||--o{ utility_readings
utility_readings ||--|| invoices
invoices ||--o{ invoice_items
service_prices ||--o{ invoice_items
invoices ||--o{ payments
rooms ||--o{ maintenance_tickets
users ||--o{ staff_tasks
@enduml`,
  '06_design_class.puml': `@startuml
class User { -id: int\n -role: RoleEnum\n +hasRole(roles): bool }
class Room { -id: int\n -status: RoomStatus\n +isOverdue48h(): bool }
class ServicePrice { -id: int\n -serviceCode: string\n -unitPrice: decimal }
class Contract { -id: int\n -room: Room\n -tenant: User\n -depositAmount: decimal\n +terminate(fees): decimal }
class Invoice { -id: int\n -contract: Contract\n -items: List<InvoiceItem>\n -status: InvoiceStatus\n +markPaid(): void }
class InvoiceItem { -id: int\n -invoice: Invoice\n -quantity: decimal\n -lineTotal: decimal }
class MaintenanceTicket { -id: int\n -room: Room\n -costBearer: string\n +approve(ok, bearer): void }
class MinIOStorage { +<<static>> putUploadFile()\n +<<static>> removeObject()\n +<<static>> getPresignedUrl() }
class AuditLogMongoDB { +<<static>> insertLog()\n +<<static>> queryLogs() }
Room "1" --> "0..*" Contract
Contract "1" --> "0..*" Invoice
Invoice "1" --> "1..*" InvoiceItem
ServicePrice "1" --> "0..*" InvoiceItem
@enduml`,
  '07_sequence_uc03_lap_hop_dong.puml': `@startuml
actor "nv: NhanVienVanHanh" as A
boundary ":MHLapHopDong" as B1
boundary ":MHThongBao" as B2
control ":ContractService" as C1
entity ":MinIOStorage" as E2
entity ":ContractDB" as E1
entity ":RoomDB" as E4
entity ":InspectionMongoDB" as E5
entity ":AuditLogMongoDB" as E3
A -> B1 : 1: NhapThongTin & btnLapHopDong_Click()
B1 -> C1 : 2: checkIn(staff, payload, file)
C1 -> E2 : 3: putUploadFile("private-evidence", file)
E2 --> C1 : 4: uploadedKey
C1 -> E1 : 5: create(contractData, txClient)
E1 --> C1 : 6: contract
C1 -> E4 : 7: updateStatus(roomId, "DANG_THUE")
C1 -> E5 : 8: insertInspection(CHECK_IN, mediaKeys)
C1 -> E3 : 9: insertLog(CONTRACT_CHECKIN)
C1 --> B1 : 10: ketQuaLapHopDong()
B1 -> B2 : 11: CapNhatThongBao("Lap HD thanh cong")
@enduml`,
  '08_sequence_uc05_thanh_ly.puml': `@startuml
actor "nv: NhanVienVanHanh" as A
boundary ":MHThanhLyTraPhong" as B1
control ":ContractService" as C1
entity ":MinIOStorage" as E3
entity ":ContractDB" as E4
entity ":RoomDB" as E1
entity ":InspectionMongoDB" as E2
entity ":AuditLogMongoDB" as E5
A -> B1 : 1: btnThanhLyCheckOut_Click()
B1 -> C1 : 2: checkOut(nv, contractId, fees, file)
C1 -> E3 : 3: putUploadFile("private-evidence", "checkout", file)
E3 --> C1 : 4: checkoutEvidenceKey
C1 -> E4 : 5: terminate(contractId, fees)
C1 -> E1 : 6: updateStatus(roomId, "DANG_CHUAN_BI")
C1 -> E2 : 7: insertInspection(CHECK_OUT, mediaKeys)
C1 -> E5 : 8: insertLog(CONTRACT_CHECKOUT)
C1 --> B1 : 9: ketQuaThanhLy()
A -> B1 : 10: btnXacNhanPhongSanSang_Click()
B1 -> C1 : 11: confirmRoomReady(nv, roomId, cleanFile)
C1 -> E3 : 12: putUploadFile("private-evidence", "cleaning", cleanFile)
E3 --> C1 : 13: cleaningEvidenceKey
C1 -> E1 : 14: updateStatus(roomId, "TRONG")
C1 -> E2 : 15: insertInspection(CLEANING_READY, mediaKeys)
C1 -> E5 : 16: insertLog(ROOM_READY_CONFIRMED)
C1 --> B1 : 17: phongSanSangDonKhach()
@enduml`,
  '09_sequence_uc08_doi_soat.puml': `@startuml
actor "nv: NhanVienVanHanh" as A
boundary ":MHDoiSoatThuNgan" as B1
control ":BillingService" as C1
entity ":MinIOStorage" as E0
entity ":PaymentDB" as E1
entity ":InvoiceDB" as E2
entity ":AuditLogMongoDB" as E3
A -> B1 : 1: HienThi() & Xem anh bien lai
B1 -> C1 : 2: getReceiptUrls()
C1 -> E0 : 3: getPresignedUrl(receiptKey, 600)
E0 --> C1 : 4: presignedUrl
A -> B1 : 5: btnXacNhanThuTien_Click()
B1 -> C1 : 6: reconcilePayment(staff, paymentId, true, note)
C1 -> E1 : 7: reconcile(paymentId, "DA_XAC_NHAN")
C1 -> E2 : 8: updateStatus(invoiceId, "DA_THANH_TOAN")
C1 -> E3 : 9: insertLog(PAYMENT_RECONCILED_APPROVED)
C1 --> B1 : 10: daDongBoDoanhThu()
@enduml`,
  '10_sequence_uc11_ky_thuat.puml': `@startuml
actor "ktv: KyThuatVien" as T
boundary ":MHXuLyKyThuat" as B1
control ":MaintenanceService" as C1
entity ":MaintenanceTicketDB" as E1
entity ":TicketTimelineMongoDB" as E2
entity ":AuditLogMongoDB" as E4
entity ":MinIOStorage" as E3
T -> B1 : 1: Nhap vat tu & btnGuiBaoGia_Click()
B1 -> C1 : 2: technicianQuote(user, ticketId, materials, bearer)
C1 -> E1 : 3: submitQuote(estimatedCost, "CHO_DUYET_CHI_PHI")
C1 -> E2 : 4: insertEvent(QUOTE_SUBMITTED, materials[])
C1 -> E4 : 5: insertLog(TICKET_QUOTE_SUBMITTED)
C1 --> B1 : 6: daGuiBaoGia()
T -> B1 : 7: Chon anh & btnHoanThanhSuaChua_Click()
B1 -> C1 : 8: technicianComplete(user, ticketId, file)
C1 -> E3 : 9: putUploadFile("private-evidence", "done", file)
E3 --> C1 : 10: completionPhotoKey
C1 -> E1 : 11: complete(ticketId, completionPhotoKey)
C1 --> B1 : 12: choKhachNghiemThu()
@enduml`,
  '11_sequence_uc12_duyet_chi_phi.puml': `@startuml
actor "ct: ChuTro" as L
boundary ":MHDuyetChiPhiBaoTri" as B1
control ":MaintenanceService" as C1
entity ":MaintenanceTicketDB" as E1
entity ":TicketTimelineMongoDB" as E2
entity ":AuditLogMongoDB" as E3
L -> B1 : 1: Xem bao gia & chon cbbBenChiuPhiChot
L -> B1 : 2: btnPheDuyetChiPhi_Click()
B1 -> C1 : 3: landlordApprove(landlord, ticketId, true, bearer)
C1 -> E1 : 4: approveCost("DANG_XU_LY", bearer, approvedCost)
E1 --> C1 : 5: updatedTicket
C1 -> E2 : 6: insertEvent(COST_APPROVED)
C1 -> E3 : 7: insertLog(TICKET_COST_APPROVED)
C1 --> B1 : 8: ketQuaPheDuyet()
@enduml`,
  '12_sequence_uc15_unified_inspector.puml': `@startuml
actor "ct: ChuTro" as A
boundary ":MHDashboardVaTraCuu" as B1
control ":DashboardService" as C1
entity ":RoomDB" as E0
entity ":InvoiceDB" as E1
entity ":TicketTimelineMongoDB" as E3
entity ":AuditLogMongoDB" as E2
entity ":MinIOStorage" as E4
A -> B1 : 1: HienThi() & Kiem tra SLA 48h
B1 -> C1 : 2: getSummary(user)
C1 -> E0 : 3: getOverduePreparing(48)
E0 --> C1 : 4: overdueRooms[] (P203)
A -> B1 : 5: Nhap "R32" & btnTimKiemHopNhat_Click()
B1 -> C1 : 6: searchUnified("R32", "ALL")
C1 -> E3 : 7: textSearch("R32")
E3 --> C1 : 8: matchedTimelines[]
B1 -> C1 : 9: inspectEntity("invoice", id)
C1 -> E1 : 10: findById(id)
E1 --> C1 : 11: invoiceRecord
C1 -> E2 : 12: queryLogs("invoice", id)
E2 --> C1 : 13: auditLogs[]
C1 -> E4 : 14: getPresignedUrl(key, 600)
E4 --> C1 : 15: presignedUrl
C1 --> B1 : 16: { postgresql, mongodb, minio }
@enduml`,
};
for (const [k, v] of Object.entries(pumlFiles)) {
  fs.writeFileSync(path.join(PUML_DIR, k), v);
}
console.log('Generated XMI (with 00_Business_Model: 9 BUCs, 1 Business Actor, 3 Business Workers) + 12 PlantUML sources in', VP_DIR);

import os
from PIL import Image, ImageDraw, ImageFont

OUT = "/Users/zitdumb/Downloads/OneDrive_1_10-18-2026/QuanLyPhongTroX_PTTKHDT_2026/backend/seed_assets"
os.makedirs(OUT, exist_ok=True)

def load_font(size, bold=False):
    candidates = [
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Times New Roman.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()

def draw_room_image(filename, code, title, spec, price, palette):
    w, h = 900, 560
    img = Image.new("RGB", (w, h), palette[0])
    d = ImageDraw.Draw(img)
    # Gradient-like wall bands & window illustration
    d.rectangle([0, 0, w, 340], fill=palette[1])
    d.rectangle([0, 340, w, h], fill=palette[2])
    # Window with sky
    d.rounded_rectangle([540, 60, 820, 260], radius=12, fill="#dbeafe", outline="#ffffff", width=8)
    d.line([680, 60, 680, 260], fill="#ffffff", width=6)
    d.line([540, 160, 820, 160], fill="#ffffff", width=6)
    # Bed silhouette
    d.rounded_rectangle([520, 300, 820, 420], radius=14, fill="#f8fafc", outline="#94a3b8", width=3)
    d.rounded_rectangle([535, 290, 625, 325], radius=10, fill="#93c5fd")
    d.rounded_rectangle([635, 290, 725, 325], radius=10, fill="#bfdbfe")
    d.rectangle([520, 355, 820, 420], fill=palette[3])
    # Desk & lamp
    d.rectangle([60, 345, 250, 360], fill="#78350f")
    d.rectangle([75, 360, 90, 445], fill="#451a03")
    d.rectangle([220, 360, 235, 445], fill="#451a03")
    # Badge
    d.rounded_rectangle([40, 38, 220, 96], radius=10, fill="#0f172a")
    d.text((62, 50), code, font=load_font(34, True), fill="#ffffff")
    # Card overlay
    d.rounded_rectangle([40, 125, 495, 305], radius=14, fill=(255, 255, 255))
    d.text((64, 148), title, font=load_font(26, True), fill="#0f172a")
    d.text((64, 195), spec, font=load_font(20, False), fill="#475569")
    d.text((64, 240), price, font=load_font(30, True), fill="#1d4ed8")
    # Footer bar
    d.rectangle([0, 495, w, h], fill="#0f172a")
    d.text((40, 513), "HỆ THỐNG QUẢN LÝ PHÒNG TRỌ X  •  ẢNH CÔNG KHAI (MinIO bucket: public-rooms)", font=load_font(17, False), fill="#e2e8f0")
    img.save(os.path.join(OUT, filename))

def draw_evidence_card(filename, badge_text, accent, title, lines, footer):
    w, h = 920, 580
    img = Image.new("RGB", (w, h), "#f8fafc")
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w, 92], fill=accent)
    d.text((36, 26), badge_text, font=load_font(28, True), fill="#ffffff")
    d.rounded_rectangle([36, 122, w - 36, 488], radius=14, fill="#ffffff", outline="#cbd5e1", width=3)
    d.text((68, 152), title, font=load_font(28, True), fill="#0f172a")
    d.line([68, 200, w - 68, 200], fill="#e2e8f0", width=2)
    y = 224
    for k, v in lines:
        d.text((68, y), k, font=load_font(22, True), fill="#475569")
        d.text((340, y), v, font=load_font(22, False), fill="#0f172a")
        y += 46
    d.rectangle([0, 516, w, h], fill="#0f172a")
    d.text((36, 534), footer, font=load_font(17, False), fill="#cbd5e1")
    img.save(os.path.join(OUT, filename))

rooms = [
    ("room_P101.png", "P101", "Studio Ban công", "Tầng 1 • 28 m² • Máy lạnh, tủ lạnh", "4.200.000 đ/tháng", ("#e2e8f0", "#eff6ff", "#e5e7eb", "#2563eb")),
    ("room_P102.png", "P102", "Cửa sổ lớn", "Tầng 1 • 25 m² • Nội thất gỗ sồi", "3.800.000 đ/tháng", ("#e2e8f0", "#f0fdf4", "#e5e7eb", "#0f766e")),
    ("room_P201.png", "P201", "Gác lửng mới", "Tầng 2 • 30 m² • Sẵn sàng dọn vào", "4.500.000 đ/tháng", ("#e2e8f0", "#fefce8", "#e5e7eb", "#ca8a04")),
    ("room_P202.png", "P202", "Duplex Ánh sáng", "Tầng 2 • 32 m² • Thông tầng thoáng", "4.800.000 đ/tháng", ("#e2e8f0", "#f5f3ff", "#e5e7eb", "#6d28d9")),
    ("room_P203.png", "P203", "Studio Giữa", "Tầng 2 • 26 m² • Đang chuẩn bị", "3.900.000 đ/tháng", ("#e2e8f0", "#fef2f2", "#e5e7eb", "#b91c1c")),
    ("room_P204.png", "P204", "Ban công nhỏ", "Tầng 2 • 24 m² • Đang chuẩn bị", "3.600.000 đ/tháng", ("#e2e8f0", "#fff7ed", "#e5e7eb", "#c2410c")),
    ("room_P301.png", "P301", "Penthouse Mini", "Tầng 3 • 35 m² • View thành phố", "5.200.000 đ/tháng", ("#e2e8f0", "#ecfeff", "#e5e7eb", "#0e7490")),
    ("room_P302.png", "P302", "Căn góc thoáng", "Tầng 3 • 29 m² • Hai mặt thoáng", "4.400.000 đ/tháng", ("#e2e8f0", "#fdf2f8", "#e5e7eb", "#be185d")),
]
for args in rooms:
    draw_room_image(*args)

# Private evidence images
ev_footer = "MINH CHỨNG RIÊNG TƯ (MinIO private-evidence) • CHỈ TRUY CẬP QUA PRESIGNED URL 10 PHÚT"
draw_evidence_card("meter_p101_2026_11.png", "ẢNH ĐỒNG HỒ ĐIỆN NƯỚC – KỲ 2026-11", "#1e40af",
    "Phòng P101 – Võ Minh Anh",
    [("Chỉ số điện cũ → mới:", "120 kWh  →  210 kWh (+90 kWh)"),
     ("Chỉ số nước cũ → mới:", "15 m³   →  22 m³ (+7 m³)"),
     ("Người ghi nhận:", "Trần Thị Lan (Staff)"),
     ("Mã hóa đơn liên kết:", "INV-202611-P101")], ev_footer)

draw_evidence_card("meter_p101_2026_12.png", "ẢNH ĐỒNG HỒ ĐIỆN NƯỚC – KỲ 2026-12", "#1e40af",
    "Phòng P101 – Võ Minh Anh",
    [("Chỉ số điện cũ → mới:", "210 kWh  →  305 kWh (+95 kWh)"),
     ("Chỉ số nước cũ → mới:", "22 m³   →  29 m³ (+7 m³)"),
     ("Người ghi nhận:", "Trần Thị Lan (Staff)"),
     ("Mã hóa đơn liên kết:", "INV-202612-P101")], ev_footer)

draw_evidence_card("meter_p102_2026_12.png", "ẢNH ĐỒNG HỒ ĐIỆN NƯỚC – KỲ 2026-12", "#1e40af",
    "Phòng P102 – Đặng Thùy Linh",
    [("Chỉ số điện cũ → mới:", "410 kWh  →  490 kWh (+80 kWh)"),
     ("Chỉ số nước cũ → mới:", "33 m³   →  40 m³ (+7 m³)"),
     ("Người ghi nhận:", "Trần Thị Lan (Staff)"),
     ("Mã hóa đơn liên kết:", "INV-202612-P102")], ev_footer)

draw_evidence_card("meter_p202_2026_12.png", "ẢNH ĐỒNG HỒ ĐIỆN NƯỚC – KỲ 2026-12", "#1e40af",
    "Phòng P202 – Bùi Gia Huy",
    [("Chỉ số điện cũ → mới:", "500 kWh  →  620 kWh (+120 kWh)"),
     ("Chỉ số nước cũ → mới:", "40 m³   →  51 m³ (+11 m³)"),
     ("Người ghi nhận:", "Trần Thị Lan (Staff)"),
     ("Mã hóa đơn liên kết:", "INV-202612-P202")], ev_footer)

draw_evidence_card("receipt_hd202611_p101.png", "BIÊN LAI CHUYỂN KHOẢN VIETQR", "#047857",
    "Xác nhận thanh toán thành công",
    [("Hóa đơn:", "INV-202611-P101 (Phòng P101)"),
     ("Số tiền chuyển:", "4.798.000 VNĐ"),
     ("Mã tham chiếu NH:", "VQR-20261202-P101"),
     ("Ngày giao dịch:", "02/12/2026 09:10:24"),
     ("Nội dung CK:", "THANH TOAN P101 2026-11")], ev_footer)

draw_evidence_card("receipt_hd202612_p102.png", "BIÊN LAI CHUYỂN KHOẢN VIETQR (CHỜ ĐỐI SOÁT)", "#0f766e",
    "Minh chứng thanh toán từ Khách thuê",
    [("Hóa đơn:", "INV-202612-P102 (Phòng P102)"),
     ("Số tiền chuyển:", "4.360.000 VNĐ"),
     ("Mã tham chiếu NH:", "VQR-20261220-P102"),
     ("Người chuyển:", "Đặng Thùy Linh"),
     ("Trạng thái:", "Chờ Nhân viên đối soát")], ev_footer)

draw_evidence_card("checkin_p101.png", "BIÊN BẢN BÀN GIAO CHECK-IN", "#1d4ed8",
    "Kiểm kê nội thất khi nhận phòng P101",
    [("Hợp đồng:", "HD-P101-2026"),
     ("Khách thuê:", "Võ Minh Anh"),
     ("Máy lạnh & Tủ lạnh:", "Hoạt động tốt, đầy đủ remote"),
     ("Thẻ từ cư dân:", "Đã bàn giao 02 thẻ (#101-A, #101-B)"),
     ("Chữ ký xác nhận:", "Đã ký cả 2 bên")], ev_footer)

draw_evidence_card("checkout_p203.png", "BIÊN BẢN KIỂM KÊ CHECK-OUT", "#b45309",
    "Thanh lý trả phòng P203",
    [("Hợp đồng:", "HD-P203-2025"),
     ("Tiền cọc ban đầu:", "3.900.000 VNĐ"),
     ("Khấu trừ hư hại:", "250.000 VNĐ (trầy sơn tường)"),
     ("Phí vệ sinh ngoài:", "150.000 VNĐ"),
     ("Số tiền hoàn cọc:", "3.500.000 VNĐ")], ev_footer)

draw_evidence_card("clean_p201.png", "XÁC NHẬN VỆ SINH ĐẠT CHUẨN (STAFF)", "#15803d",
    "Phòng P201 sẵn sàng mở lại Trống",
    [("Người kiểm tra:", "Trần Thị Lan (Nhân viên vận hành)"),
     ("Sàn nhà & cửa kính:", "Sạch sẽ, không mùi"),
     ("Khu bếp & toilet:", "Đã khử khuẩn, thiết bị hoạt động tốt"),
     ("Quyết định:", "Chuyển trạng thái → TRONG")], ev_footer)

draw_evidence_card("issue_ac_p101.png", "ẢNH SỰ CỐ BẢO TRÌ (KHÁCH GỬI)", "#b91c1c",
    "Phiếu BT-P101-001: Máy lạnh chảy nước",
    [("Phòng:", "P101 – Võ Minh Anh"),
     ("Mức độ ưu tiên:", "CAO"),
     ("Hiện trạng:", "Dàn lạnh nhỏ giọt nước, kém lạnh"),
     ("Đề xuất:", "Cử KTV kiểm tra & nạp gas R32")], ev_footer)

draw_evidence_card("done_ac_p101.png", "ẢNH NGHIỆM THU SAU SỬA CHỮA (KTV)", "#0f766e",
    "Hoàn thành bảo dưỡng & nạp gas máy lạnh",
    [("Kỹ thuật viên:", "Lê Hoàng Nam (tech1)"),
     ("Vật tư đã dùng:", "Gas R32, ống thoát nước PVC"),
     ("Kiểm tra vận hành:", "Chạy thử 20 phút, mát sâu, khô ráo"),
     ("Trạng thái:", "Đạt yêu cầu nghiệm thu")], ev_footer)

draw_evidence_card("issue_pipe_p102.png", "ẢNH SỰ CỐ BẢO TRÌ – CHỜ DUYỆT CHI PHÍ", "#b91c1c",
    "Phiếu BT-P102-002: Rò rỉ ống xả lavabo",
    [("Phòng:", "P102 – Đặng Thùy Linh"),
     ("Hiện trạng:", "Nứt khớp nối ống xả chữ P"),
     ("Báo giá KTV:", "320.000 VNĐ (Bộ xi-phông inox 304)"),
     ("Chờ duyệt:", "Chủ trọ chốt bên chịu phí")], ev_footer)

draw_evidence_card("issue_lock_p202.png", "ẢNH SỰ CỐ BẢO TRÌ – THAY Ổ KHÓA", "#b45309",
    "Phiếu BT-P202-003: Kẹt khóa tay gạt",
    [("Phòng:", "P202 – Bùi Gia Huy"),
     ("Báo giá:", "420.000 VNĐ (Khách thuê chịu phí)"),
     ("Tình trạng:", "KTV Phạm Quốc Bảo đã thay mới")], ev_footer)

print(f"Generated {len(os.listdir(OUT))} seed images in {OUT}")

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { pgPool } = require('../config/databases');
const { AuditLogMongoDB, InspectionMongoDB, TicketTimelineMongoDB, NotificationMongoDB } = require('../repositories/MongoRepositories');
const { MinIOStorage } = require('../repositories/MinIOStorage');

const ASSETS_DIR = path.join(__dirname, '../../seed_assets');

async function uploadSeedFile(bucket, objectName, fileName, contentType = 'image/png') {
  const fullPath = path.join(ASSETS_DIR, fileName);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing seed asset: ${fullPath}`);
  }
  const buf = fs.readFileSync(fullPath);
  return MinIOStorage.putObject(bucket, objectName, buf, contentType);
}

async function ensureTaskDemoData() {
  const pw = await bcrypt.hash('123456', 10);
  const extraStaff = [
    ['staff2', 'Nguyễn Hữu Tài', '0901000005', 'tai.vanhanh@phongtrox.vn', '079093000005'],
    ['staff3', 'Lê Thị Thảo', '0901000006', 'thao.vanhanh@phongtrox.vn', '079194000006'],
  ];
  for (const [u, full, phone, email, cccd] of extraStaff) {
    await pgPool.query(
      `INSERT INTO users (username, password_hash, full_name, phone, email, cccd, role)
       VALUES ($1,$2,$3,$4,$5,$6,'staff')
       ON CONFLICT (username) DO NOTHING`,
      [u, pw, full, phone, email, cccd]
    );
  }

  const usersRes = await pgPool.query(`SELECT id, username FROM users WHERE username IN ('landlord','staff','staff2','staff3')`);
  const uMap = Object.fromEntries(usersRes.rows.map((r) => [r.username, r.id]));
  const roomsRes = await pgPool.query(`SELECT id, room_code FROM rooms WHERE room_code IN ('P101','P203','P204')`);
  const rMap = Object.fromEntries(roomsRes.rows.map((r) => [r.room_code, r.id]));
  if (!uMap.landlord || !uMap.staff2 || !uMap.staff3) return;

  const extraTasks = [
    ['CV-1004', 'Kiểm tra hệ thống chiếu sáng hành lang tầng 2', 'Kiểm tra bóng đèn cảm biến và công tắc tự động tại hành lang tầng 2.', null, uMap.staff2, 1, 'CHUA_LAM'],
    ['CV-1005', 'Dọn vệ sinh và kiểm tra khóa phòng P204', 'Lau dọn phòng tắm, sàn nhà và kiểm tra độ êm của ổ khóa cửa chính.', rMap.P204 || null, uMap.staff2, 0, 'DANG_LAM'],
    ['CV-1006', 'Lau lại kính ban công và kiểm tra ống thoát P203', 'Còn vết bám bụi trên kính ban công, cần lau sạch lại và thử nước thoát.', rMap.P203 || null, uMap.staff3, -1, 'YEU_CAU_LAM_LAI'],
    ['CV-1007', 'Chụp ảnh công tơ điện nước khu tầng 1', 'Chuẩn bị số liệu điện nước cuối kỳ cho các phòng đang thuê ở tầng 1.', rMap.P101 || null, uMap.staff3, 2, 'CHUA_LAM'],
    ['CV-1008', 'Bổ sung bình chữa cháy và kiểm tra hạn định kỳ', 'Kiểm tra áp suất đồng hồ trên bình chữa cháy các tầng và ghi ngày bảo dưỡng.', null, uMap.staff2, -2, 'HOAN_THANH'],
  ];
  for (const [code, title, desc, roomId, assignedTo, dayOffset, status] of extraTasks) {
    await pgPool.query(
      `INSERT INTO staff_tasks (task_code, title, description, room_id, assigned_to, created_by, due_date, status)
       VALUES ($1,$2,$3,$4,$5,$6,CURRENT_DATE + ($7::int),$8)
       ON CONFLICT (task_code) DO NOTHING`,
      [code, title, desc, roomId, assignedTo, uMap.landlord, dayOffset, status]
    );
  }
}

async function seedIfNeeded() {
  const { rows } = await pgPool.query('SELECT COUNT(*)::int AS cnt FROM rooms');
  if (rows[0].cnt > 0) {
    await ensureTaskDemoData();
    console.log('[Seed] Database already seeded. Ensured task demo data.');
    return;
  }
  console.log('[Seed] Seeding PostgreSQL + MongoDB + MinIO...');

  // 1. Upload seed assets to MinIO
  const pubRoomKeys = {};
  for (const code of ['P101', 'P102', 'P201', 'P202', 'P203', 'P204', 'P301', 'P302']) {
    pubRoomKeys[code] = await uploadSeedFile(env.PUBLIC_BUCKET, `rooms/${code}.png`, `room_${code}.png`);
  }
  const evKeys = {
    meter_p101_11: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-11/meter_p101.png', 'meter_p101_2026_11.png'),
    meter_p101_12: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-12/meter_p101.png', 'meter_p101_2026_12.png'),
    meter_p102_12: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-12/meter_p102.png', 'meter_p102_2026_12.png'),
    meter_p202_12: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-12/meter_p202.png', 'meter_p202_2026_12.png'),
    receipt_p101_11: await uploadSeedFile(env.PRIVATE_BUCKET, 'receipts/receipt_p101_11.png', 'receipt_hd202611_p101.png'),
    receipt_p102_12: await uploadSeedFile(env.PRIVATE_BUCKET, 'receipts/receipt_p102_12.png', 'receipt_hd202612_p102.png'),
    checkin_p101: await uploadSeedFile(env.PRIVATE_BUCKET, 'checkin/checkin_p101.png', 'checkin_p101.png'),
    checkout_p203: await uploadSeedFile(env.PRIVATE_BUCKET, 'checkout/checkout_p203.png', 'checkout_p203.png'),
    clean_p201: await uploadSeedFile(env.PRIVATE_BUCKET, 'cleaning/clean_p201.png', 'clean_p201.png'),
    issue_ac_p101: await uploadSeedFile(env.PRIVATE_BUCKET, 'maintenance/issues/issue_ac_p101.png', 'issue_ac_p101.png'),
    done_ac_p101: await uploadSeedFile(env.PRIVATE_BUCKET, 'maintenance/done/done_ac_p101.png', 'done_ac_p101.png'),
    issue_pipe_p102: await uploadSeedFile(env.PRIVATE_BUCKET, 'maintenance/issues/issue_pipe_p102.png', 'issue_pipe_p102.png'),
    issue_lock_p202: await uploadSeedFile(env.PRIVATE_BUCKET, 'maintenance/issues/issue_lock_p202.png', 'issue_lock_p202.png'),
  };

  // 2. Users (1 Landlord, 1 Staff, 2 Technicians, 3 Tenants - NO cleaner role)
  const pw = await bcrypt.hash('123456', 10);
  const insertUser = async (u, full, phone, email, cccd, role) => {
    const res = await pgPool.query(
      `INSERT INTO users (username, password_hash, full_name, phone, email, cccd, role)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [u, pw, full, phone, email, cccd, role]
    );
    return res.rows[0];
  };
  const landlord = await insertUser('landlord', 'Nguyễn Văn Minh', '0901000001', 'minh.chutro@phongtrox.vn', '079088000001', 'landlord');
  const staff = await insertUser('staff', 'Trần Thị Lan', '0901000002', 'lan.vanhanh@phongtrox.vn', '079192000002', 'staff');
  const tech1 = await insertUser('tech1', 'Lê Hoàng Nam', '0901000003', 'nam.ktv@phongtrox.vn', '079095000003', 'technician');
  const tech2 = await insertUser('tech2', 'Phạm Quốc Bảo', '0901000004', 'bao.ktv@phongtrox.vn', '079096000004', 'technician');
  const tenant101 = await insertUser('tenant101', 'Võ Minh Anh', '0908111101', 'minhanh@gmail.com', '079201001101', 'tenant');
  const tenant102 = await insertUser('tenant102', 'Đặng Thùy Linh', '0908111102', 'thuylinh@gmail.com', '079202001102', 'tenant');
  const tenant202 = await insertUser('tenant202', 'Bùi Gia Huy', '0908111202', 'giahuy@gmail.com', '079203001202', 'tenant');

  // 3. Service Prices
  const prices = [
    ['DIEN', 'Điện sinh hoạt', 'kWh', 3800],
    ['NUOC', 'Nước sinh hoạt', 'm³', 18000],
    ['RAC', 'Phí thu gom rác', 'tháng', 30000],
    ['WIFI', 'Internet Wi-Fi cáp quang', 'tháng', 100000],
    ['GUI_XE', 'Phí giữ xe máy', 'xe/tháng', 120000],
  ];
  for (const [code, name, unit, price] of prices) {
    await pgPool.query(
      `INSERT INTO service_prices (service_code, service_name, unit, unit_price, updated_by)
       VALUES ($1,$2,$3,$4,$5)`,
      [code, name, unit, price, landlord.id]
    );
  }

  // 4. 8 Rooms covering all 4 states (P203 preparing > 52h triggers red alert!)
  const roomDefs = [
    ['P101', 'Phòng 101 – Studio Ban công', 1, 28, 4200000, 'DANG_THUE', null, null, 'Đầy đủ máy lạnh Inverter, tủ lạnh, bếp từ, ban công thoáng mát.'],
    ['P102', 'Phòng 102 – Cửa sổ lớn', 1, 25, 3800000, 'DANG_THUE', null, null, 'Gần sảnh trệt, nội thất gỗ sồi, máy nước nóng trực tiếp.'],
    ['P201', 'Phòng 201 – Gác lửng mới', 2, 30, 4500000, 'TRONG', null, evKeys.clean_p201, 'Vừa vệ sinh đạt chuẩn, sẵn sàng dọn vào ngay.'],
    ['P202', 'Phòng 202 – Duplex Ánh sáng', 2, 32, 4800000, 'DANG_THUE', null, null, 'Thiết kế thông tầng hiện đại, phù hợp 2 người ở.'],
    ['P203', 'Phòng 203 – Studio Giữa', 2, 26, 3900000, 'DANG_CHUAN_BI', '52 hours', null, 'Đang chờ nhân viên vận hành kiểm tra vệ sinh sau check-out.'],
    ['P204', 'Phòng 204 – Ban công nhỏ', 2, 24, 3600000, 'DANG_CHUAN_BI', '10 hours', null, 'Mới trả phòng hôm nay, đang dọn dẹp chuẩn bị bàn giao.'],
    ['P301', 'Phòng 301 – Penthouse Mini', 3, 35, 5200000, 'TRONG', null, null, 'Tầng cao yên tĩnh, view thành phố, khóa vân tay riêng.'],
    ['P302', 'Phòng 302 – Căn góc thoáng', 3, 29, 4400000, 'DANG_GIU_CHO', null, null, 'Hai mặt thoáng, đã có khách đặt lịch xem giữ chỗ.'],
  ];
  const rooms = {};
  for (const [code, name, floor, area, rent, status, prepAgo, cleanKey, desc] of roomDefs) {
    const res = await pgPool.query(
      `INSERT INTO rooms (room_code, room_name, floor, area_m2, base_rent, status, preparing_since, public_image_key, cleaning_evidence_key, description)
       VALUES ($1,$2,$3,$4,$5,$6, CASE WHEN $7::TEXT IS NOT NULL THEN NOW() - ($7::TEXT)::INTERVAL ELSE NULL END, $8,$9,$10)
       RETURNING *`,
      [code, name, floor, area, rent, status, prepAgo, pubRoomKeys[code], cleanKey, desc]
    );
    rooms[code] = res.rows[0];
  }

  // 5. Bookings (1 pending for P302, 1 approved for P101)
  const bk302 = (await pgPool.query(
    `INSERT INTO bookings (room_id, guest_name, guest_phone, guest_email, visit_date, note, status)
     VALUES ($1,$2,$3,$4,CURRENT_DATE + 2,$5,'CHO_DUYET') RETURNING *`,
    [rooms.P302.id, 'Ngô Tuấn Kiệt', '0912345678', 'kiet.ngo@gmail.com', 'Muốn xem phòng buổi chiều khoảng 16h30, ở lâu dài 1 năm.']
  )).rows[0];

  // 6. Contracts (3 active + 1 terminated P203)
  const c101 = (await pgPool.query(
    `INSERT INTO contracts (contract_code, room_id, tenant_id, staff_id, start_date, end_date, monthly_rent, deposit_amount, status, checkin_evidence_key)
     VALUES ('HD-P101-2026',$1,$2,$3,'2026-10-01','2027-09-30',4200000,4200000,'ACTIVE',$4) RETURNING *`,
    [rooms.P101.id, tenant101.id, staff.id, evKeys.checkin_p101]
  )).rows[0];

  const c102 = (await pgPool.query(
    `INSERT INTO contracts (contract_code, room_id, tenant_id, staff_id, start_date, end_date, monthly_rent, deposit_amount, status, checkin_evidence_key)
     VALUES ('HD-P102-2026',$1,$2,$3,'2026-09-01','2027-08-31',3800000,3800000,'ACTIVE',$4) RETURNING *`,
    [rooms.P102.id, tenant102.id, staff.id, evKeys.checkin_p101]
  )).rows[0];

  const c202 = (await pgPool.query(
    `INSERT INTO contracts (contract_code, room_id, tenant_id, staff_id, start_date, end_date, monthly_rent, deposit_amount, status, requested_date, request_reason, checkin_evidence_key)
     VALUES ('HD-P202-2026',$1,$2,$3,'2026-08-15','2027-08-14',4800000,4800000,'EXTEND_REQUESTED','2028-02-14','Gia hạn hợp đồng thêm 6 tháng',$4) RETURNING *`,
    [rooms.P202.id, tenant202.id, staff.id, evKeys.checkin_p101]
  )).rows[0];

  const c203 = (await pgPool.query(
    `INSERT INTO contracts (contract_code, room_id, tenant_id, staff_id, start_date, end_date, monthly_rent, deposit_amount, status, checkin_evidence_key, checkout_evidence_key, damage_fee, external_cleaning_fee, deposit_refund, terminated_at)
     VALUES ('HD-P203-2025',$1,$2,$3,'2025-11-01','2026-12-18',3900000,3900000,'TERMINATED',$4,$5,250000,150000,3500000,NOW() - INTERVAL '52 hours') RETURNING *`,
    [rooms.P203.id, tenant101.id, staff.id, evKeys.checkin_p101, evKeys.checkout_p203]
  )).rows[0];

  // 7. Utility readings (2 periods)
  const r101_11 = (await pgPool.query(
    `INSERT INTO utility_readings (room_id, contract_id, billing_month, old_electric, new_electric, old_water, new_water, meter_photo_key, recorded_by)
     VALUES ($1,$2,'2026-11',120,210,15,22,$3,$4) RETURNING *`,
    [rooms.P101.id, c101.id, evKeys.meter_p101_11, staff.id]
  )).rows[0];

  const r101_12 = (await pgPool.query(
    `INSERT INTO utility_readings (room_id, contract_id, billing_month, old_electric, new_electric, old_water, new_water, meter_photo_key, recorded_by)
     VALUES ($1,$2,'2026-12',210,305,22,29,$3,$4) RETURNING *`,
    [rooms.P101.id, c101.id, evKeys.meter_p101_12, staff.id]
  )).rows[0];

  const r102_12 = (await pgPool.query(
    `INSERT INTO utility_readings (room_id, contract_id, billing_month, old_electric, new_electric, old_water, new_water, meter_photo_key, recorded_by)
     VALUES ($1,$2,'2026-12',410,490,33,40,$3,$4) RETURNING *`,
    [rooms.P102.id, c102.id, evKeys.meter_p102_12, staff.id]
  )).rows[0];

  const r202_12 = (await pgPool.query(
    `INSERT INTO utility_readings (room_id, contract_id, billing_month, old_electric, new_electric, old_water, new_water, meter_photo_key, recorded_by)
     VALUES ($1,$2,'2026-12',500,620,40,51,$3,$4) RETURNING *`,
    [rooms.P202.id, c202.id, evKeys.meter_p202_12, staff.id]
  )).rows[0];

  // 8. Invoices covering all 4 statuses (DA_THANH_TOAN, CHO_DOI_SOAT, CHO_THANH_TOAN, QUA_HAN)
  const addInv = async ({ code, contract, room, tenant, reading, month, due, status, paidAt, items }) => {
    const total = items.reduce((s, it) => s + it[4], 0);
    const inv = (await pgPool.query(
      `INSERT INTO invoices (invoice_code, contract_id, room_id, tenant_id, utility_reading_id, billing_month, due_date, total_amount, status, issued_by, paid_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [code, contract.id, room.id, tenant.id, reading.id, month, due, total, status, staff.id, paidAt || null]
    )).rows[0];
    for (const [type, desc, qty, price, amt] of items) {
      await pgPool.query(
        `INSERT INTO invoice_items (invoice_id, item_type, description, quantity, unit_price, amount)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [inv.id, type, desc, qty, price, amt]
      );
    }
    return inv;
  };

  const inv101_11 = await addInv({
    code: 'INV-202611-P101', contract: c101, room: rooms.P101, tenant: tenant101, reading: r101_11,
    month: '2026-11', due: '2026-12-05', status: 'DA_THANH_TOAN', paidAt: new Date('2026-12-02T09:15:00Z'),
    items: [
      ['ROOM_RENT', 'Tiền phòng P101 kỳ 2026-11', 1, 4200000, 4200000],
      ['ELECTRIC', 'Tiền điện (120 → 210 kWh)', 90, 3800, 342000],
      ['WATER', 'Tiền nước (15 → 22 m³)', 7, 18000, 126000],
      ['SERVICE', 'Phí thu gom rác', 1, 30000, 30000],
      ['SERVICE', 'Internet Wi-Fi cáp quang', 1, 100000, 100000],
    ],
  });

  const inv101_12 = await addInv({
    code: 'INV-202612-P101', contract: c101, room: rooms.P101, tenant: tenant101, reading: r101_12,
    month: '2026-12', due: '2026-12-28', status: 'CHO_THANH_TOAN',
    items: [
      ['ROOM_RENT', 'Tiền phòng P101 kỳ 2026-12', 1, 4200000, 4200000],
      ['ELECTRIC', 'Tiền điện (210 → 305 kWh)', 95, 3800, 361000],
      ['WATER', 'Tiền nước (22 → 29 m³)', 7, 18000, 126000],
      ['SERVICE', 'Phí thu gom rác', 1, 30000, 30000],
      ['SERVICE', 'Internet Wi-Fi cáp quang', 1, 100000, 100000],
    ],
  });

  const inv102_12 = await addInv({
    code: 'INV-202612-P102', contract: c102, room: rooms.P102, tenant: tenant102, reading: r102_12,
    month: '2026-12', due: '2026-12-28', status: 'CHO_DOI_SOAT',
    items: [
      ['ROOM_RENT', 'Tiền phòng P102 kỳ 2026-12', 1, 3800000, 3800000],
      ['ELECTRIC', 'Tiền điện (410 → 490 kWh)', 80, 3800, 304000],
      ['WATER', 'Tiền nước (33 → 40 m³)', 7, 18000, 126000],
      ['SERVICE', 'Phí thu gom rác', 1, 30000, 30000],
      ['SERVICE', 'Internet Wi-Fi cáp quang', 1, 100000, 100000],
    ],
  });

  const inv202_12 = await addInv({
    code: 'INV-202612-P202', contract: c202, room: rooms.P202, tenant: tenant202, reading: r202_12,
    month: '2026-12', due: '2026-12-10', status: 'QUA_HAN',
    items: [
      ['ROOM_RENT', 'Tiền phòng P202 kỳ 2026-12', 1, 4800000, 4800000],
      ['ELECTRIC', 'Tiền điện (500 → 620 kWh)', 120, 3800, 456000],
      ['WATER', 'Tiền nước (40 → 51 m³)', 11, 18000, 198000],
      ['SERVICE', 'Phí thu gom rác', 1, 30000, 30000],
      ['SERVICE', 'Internet Wi-Fi cáp quang', 1, 100000, 100000],
    ],
  });

  // Payments
  await pgPool.query(
    `INSERT INTO payments (invoice_id, tenant_id, amount, transaction_ref, receipt_image_key, status, reconciled_by, reconcile_note, reconciled_at)
     VALUES ($1,$2,$3,'VQR-20261202-P101',$4,'DA_XAC_NHAN',$5,'Đã khớp sao kê VietQR', '2026-12-02T09:15:00Z')`,
    [inv101_11.id, tenant101.id, inv101_11.total_amount, evKeys.receipt_p101_11, staff.id]
  );

  await pgPool.query(
    `INSERT INTO payments (invoice_id, tenant_id, amount, transaction_ref, receipt_image_key, status)
     VALUES ($1,$2,$3,'VQR-20261220-P102',$4,'CHO_DOI_SOAT')`,
    [inv102_12.id, tenant102.id, inv102_12.total_amount, evKeys.receipt_p102_12]
  );

  // 9. Maintenance tickets covering all steps
  const tk1 = (await pgPool.query(
    `INSERT INTO maintenance_tickets (ticket_code, room_id, contract_id, tenant_id, assigned_staff_id, technician_id, title, description, priority, status, estimated_cost, approved_cost, cost_bearer, issue_photo_key, completion_photo_key, completed_at, confirmed_at)
     VALUES ('BT-P101-001',$1,$2,$3,$4,$5,'Máy lạnh chảy nước & thiếu gas','Dàn lạnh nhỏ giọt xuống giường và độ lạnh yếu từ 2 ngày nay.','CAO','HOAN_THANH',550000,550000,'landlord',$6,$7,NOW()-INTERVAL '5 days',NOW()-INTERVAL '4 days') RETURNING *`,
    [rooms.P101.id, c101.id, tenant101.id, staff.id, tech1.id, evKeys.issue_ac_p101, evKeys.done_ac_p101]
  )).rows[0];

  const tk2 = (await pgPool.query(
    `INSERT INTO maintenance_tickets (ticket_code, room_id, contract_id, tenant_id, assigned_staff_id, technician_id, title, description, priority, status, estimated_cost, approved_cost, cost_bearer, issue_photo_key)
     VALUES ('BT-P102-002',$1,$2,$3,$4,$5,'Rò rỉ ống xả bồn rửa mặt','Ống chữ P dưới lavabo bị nứt khớp nối, cần thay ống mới.','CAO','CHO_DUYET_CHI_PHI',320000,0,'landlord',$6) RETURNING *`,
    [rooms.P102.id, c102.id, tenant102.id, staff.id, tech1.id, evKeys.issue_pipe_p102]
  )).rows[0];

  const tk3 = (await pgPool.query(
    `INSERT INTO maintenance_tickets (ticket_code, room_id, contract_id, tenant_id, assigned_staff_id, technician_id, title, description, priority, status, estimated_cost, approved_cost, cost_bearer, issue_photo_key, completion_photo_key, completed_at)
     VALUES ('BT-P202-003',$1,$2,$3,$4,$5,'Thay khóa cửa tay gạt','Tay nắm khóa bị kẹt do khách làm cong chìa, cần thay ổ mới.','TRUNG_BINH','CHO_KHACH_XAC_NHAN',420000,420000,'tenant',$6,$7,NOW()-INTERVAL '6 hours') RETURNING *`,
    [rooms.P202.id, c202.id, tenant202.id, staff.id, tech2.id, evKeys.issue_lock_p202, evKeys.done_ac_p101]
  )).rows[0];

  const tk4 = (await pgPool.query(
    `INSERT INTO maintenance_tickets (ticket_code, room_id, contract_id, tenant_id, title, description, priority, status, issue_photo_key)
     VALUES ('BT-P101-004',$1,$2,$3,'Đèn ban công chập chờn','Bóng LED ban công bật không sáng đều, cần kiểm tra đui đèn.','THAP','MOI_TAO',$4) RETURNING *`,
    [rooms.P101.id, c101.id, tenant101.id, evKeys.issue_ac_p101]
  )).rows[0];

  // 10. Staff tasks (UC14)
  await pgPool.query(
    `INSERT INTO staff_tasks (task_code, title, description, room_id, assigned_to, created_by, due_date, status)
     VALUES
     ('CV-1001','Hoàn tất vệ sinh và chụp ảnh phòng P203','Phòng P203 đã quá hạn chuẩn bị > 48h, cần kiểm tra nghiệm thu và mở lại trạng thái Trống.',$1,$2,$3,CURRENT_DATE,'DANG_LAM'),
     ('CV-1002','Liên hệ nhắc công nợ quá hạn phòng P202','Hóa đơn INV-202612-P202 quá hạn từ 10/12, gọi điện nhắc khách đóng.',$4,$2,$3,CURRENT_DATE + 1,'CHUA_LAM'),
     ('CV-1003','Xác nhận lịch xem phòng P302','Liên hệ khách Ngô Tuấn Kiệt xác nhận khung giờ 16h30.',$5,$2,$3,CURRENT_DATE + 2,'HOAN_THANH')`,
    [rooms.P203.id, staff.id, landlord.id, rooms.P202.id, rooms.P302.id]
  );

  // 11. MongoDB collections (room_inspections, ticket_timelines, audit_logs, notifications)
  await InspectionMongoDB.insertInspection({
    pg_ref_type: 'contract', pg_ref_id: c101.id, room_id: rooms.P101.id, room_code: 'P101', contract_id: c101.id,
    inspection_type: 'CHECK_IN',
    checklist: [
      { item: 'Máy lạnh Inverter 1HP', status: 'Tốt', note: 'Remote đầy đủ' },
      { item: 'Tủ lạnh 180L', status: 'Tốt', note: 'Sạch sẽ' },
      { item: 'Bình nóng lạnh & vòi sen', status: 'Tốt', note: 'Không rò rỉ' },
      { item: 'Khóa từ & 2 thẻ cư dân', status: 'Đã giao', note: 'Mã thẻ #101-A, #101-B' },
    ],
    note: 'Bàn giao phòng P101 nguyên trạng cho khách Võ Minh Anh',
    media_keys: [evKeys.checkin_p101], inspector_id: staff.id, inspector_name: staff.full_name,
  });

  await InspectionMongoDB.insertInspection({
    pg_ref_type: 'contract', pg_ref_id: c203.id, room_id: rooms.P203.id, room_code: 'P203', contract_id: c203.id,
    inspection_type: 'CHECK_OUT',
    checklist: [
      { item: 'Tường sơn gần cửa', status: 'Trầy xước nhẹ', note: 'Khấu trừ 250.000đ' },
      { item: 'Vệ sinh bếp & toilet', status: 'Cần thuê ngoài', note: 'Phí vệ sinh ngoài 150.000đ' },
    ],
    note: 'Kiểm kê check-out P203, hoàn cọc 3.500.000đ. Chờ xác nhận vệ sinh đạt chuẩn.',
    media_keys: [evKeys.checkout_p203], inspector_id: staff.id, inspector_name: staff.full_name,
  });

  await InspectionMongoDB.insertInspection({
    pg_ref_type: 'room', pg_ref_id: rooms.P201.id, room_id: rooms.P201.id, room_code: 'P201', contract_id: null,
    inspection_type: 'CLEANING_READY',
    checklist: [{ item: 'Vệ sinh sàn, kính, toilet, khử mùi', status: 'Đạt chuẩn', note: 'Ảnh nghiệm thu đầy đủ' }],
    note: 'Nhân viên vận hành Trần Thị Lan xác nhận P201 đạt chuẩn mở lại Trống',
    media_keys: [evKeys.clean_p201], inspector_id: staff.id, inspector_name: staff.full_name,
  });

  // Ticket timelines (with rich materials[] for MongoDB Text Search!)
  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk1.id, ticket_code: tk1.ticket_code, room_code: 'P101', event_type: 'QUOTE_SUBMITTED',
    summary: 'Báo giá nạp gas R32 và vệ sinh máy lạnh',
    note: 'Dàn lạnh bám bụi gây nghẹt ống thoát nước, bổ sung gas R32 áp suất chuẩn.',
    materials: [
      { name: 'Gas lạnh R32 (lần nạp)', qty: 1, unit_price: 350000, subtotal: 350000 },
      { name: 'Ống thoát nước PVC dẻo', qty: 2, unit_price: 50000, subtotal: 100000 },
      { name: 'Nhân công bảo dưỡng', qty: 1, unit_price: 100000, subtotal: 100000 },
    ],
    proposed_cost_bearer: 'landlord', estimated_cost: 550000, media_keys: [evKeys.issue_ac_p101],
    actor_id: tech1.id, actor_name: tech1.full_name, actor_role: 'technician',
  });
  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk1.id, ticket_code: tk1.ticket_code, room_code: 'P101', event_type: 'COMPLETED_WAITING_CONFIRM',
    summary: 'Hoàn thành vệ sinh & nạp gas máy lạnh P101',
    note: 'Đã chạy thử 20 phút, máy mát sâu và hết chảy nước.',
    media_keys: [evKeys.done_ac_p101], actor_id: tech1.id, actor_name: tech1.full_name, actor_role: 'technician',
  });
  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk2.id, ticket_code: tk2.ticket_code, room_code: 'P102', event_type: 'QUOTE_SUBMITTED',
    summary: 'Báo giá thay ống xả lavabo chữ P',
    note: 'Khớp nối ron cao su bị lão hóa, cần thay trọn bộ xi-phông inox 304.',
    materials: [
      { name: 'Bộ xi-phông inox 304 chữ P', qty: 1, unit_price: 220000, subtotal: 220000 },
      { name: 'Keo silicon chống thấm Apollo', qty: 1, unit_price: 100000, subtotal: 100000 },
    ],
    proposed_cost_bearer: 'landlord', estimated_cost: 320000, media_keys: [evKeys.issue_pipe_p102],
    actor_id: tech1.id, actor_name: tech1.full_name, actor_role: 'technician',
  });
  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk3.id, ticket_code: tk3.ticket_code, room_code: 'P202', event_type: 'QUOTE_SUBMITTED',
    summary: 'Báo giá thay ổ khóa tay gạt phòng P202',
    note: 'Chìa khóa bị kẹt gãy bên trong do lực xoay mạnh, đề xuất khách chịu phí.',
    materials: [{ name: 'Ổ khóa tay gạt hợp kim inox', qty: 1, unit_price: 420000, subtotal: 420000 }],
    proposed_cost_bearer: 'tenant', estimated_cost: 420000, media_keys: [evKeys.issue_lock_p202],
    actor_id: tech2.id, actor_name: tech2.full_name, actor_role: 'technician',
  });
  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk4.id, ticket_code: tk4.ticket_code, room_code: 'P101', event_type: 'CREATED',
    summary: 'Khách báo đèn ban công chập chờn',
    note: 'Bóng LED ban công bật không sáng đều, cần kiểm tra đui đèn.',
    media_keys: [evKeys.issue_ac_p101], actor_id: tenant101.id, actor_name: tenant101.full_name, actor_role: 'tenant',
  });

  // Audit logs (immutable history)
  const auditSeeds = [
    { action: 'CONTRACT_CHECKIN', actor_id: staff.id, actor_role: 'staff', actor_name: staff.full_name, pg_ref_type: 'contract', pg_ref_id: c101.id, before_state: { room_code: 'P101', status: 'TRONG' }, after_state: { room_code: 'P101', status: 'DANG_THUE', contract_code: 'HD-P101-2026' }, media_keys: [evKeys.checkin_p101], note: 'Lập hợp đồng check-in phòng P101' },
    { action: 'CONTRACT_CHECKOUT', actor_id: staff.id, actor_role: 'staff', actor_name: staff.full_name, pg_ref_type: 'contract', pg_ref_id: c203.id, before_state: { room_code: 'P203', status: 'DANG_THUE' }, after_state: { room_code: 'P203', status: 'DANG_CHUAN_BI', deposit_refund: 3500000 }, media_keys: [evKeys.checkout_p203], note: 'Thanh lý check-out phòng P203, khấu trừ 400.000đ' },
    { action: 'ROOM_CONFIRMED_READY', actor_id: staff.id, actor_role: 'staff', actor_name: staff.full_name, pg_ref_type: 'room', pg_ref_id: rooms.P201.id, before_state: { room_code: 'P201', status: 'DANG_CHUAN_BI' }, after_state: { room_code: 'P201', status: 'TRONG' }, media_keys: [evKeys.clean_p201], note: 'Staff xác nhận vệ sinh đạt chuẩn phòng P201' },
    { action: 'UTILITY_AND_INVOICE_ISSUED', actor_id: staff.id, actor_role: 'staff', actor_name: staff.full_name, pg_ref_type: 'invoice', pg_ref_id: inv101_11.id, before_state: null, after_state: { invoice_code: 'INV-202611-P101', total_amount: Number(inv101_11.total_amount) }, media_keys: [evKeys.meter_p101_11], note: 'Chốt điện nước kỳ 2026-11 phòng P101' },
    { action: 'PAYMENT_RECONCILED_APPROVED', actor_id: staff.id, actor_role: 'staff', actor_name: staff.full_name, pg_ref_type: 'invoice', pg_ref_id: inv101_11.id, before_state: { status: 'CHO_DOI_SOAT' }, after_state: { status: 'DA_THANH_TOAN', amount: Number(inv101_11.total_amount) }, media_keys: [evKeys.receipt_p101_11], note: 'Đối soát thành công biên lai VietQR kỳ 2026-11 P101' },
    { action: 'UTILITY_AND_INVOICE_ISSUED', actor_id: staff.id, actor_role: 'staff', actor_name: staff.full_name, pg_ref_type: 'invoice', pg_ref_id: inv102_12.id, before_state: null, after_state: { invoice_code: 'INV-202612-P102', total_amount: Number(inv102_12.total_amount) }, media_keys: [evKeys.meter_p102_12], note: 'Chốt điện nước kỳ 2026-12 phòng P102' },
    { action: 'TICKET_COST_APPROVED', actor_id: landlord.id, actor_role: 'landlord', actor_name: landlord.full_name, pg_ref_type: 'maintenance_ticket', pg_ref_id: tk1.id, before_state: { status: 'CHO_DUYET_CHI_PHI' }, after_state: { status: 'DANG_XU_LY', cost_bearer: 'landlord', approved_cost: 550000 }, media_keys: [evKeys.issue_ac_p101], note: 'Chủ trọ duyệt chi phí sửa máy lạnh P101' },
    { action: 'TICKET_CONFIRMED', actor_id: tenant101.id, actor_role: 'tenant', actor_name: tenant101.full_name, pg_ref_type: 'maintenance_ticket', pg_ref_id: tk1.id, before_state: { status: 'CHO_KHACH_XAC_NHAN' }, after_state: { status: 'HOAN_THANH', cost_bearer: 'landlord', approved_cost: 550000 }, media_keys: [evKeys.done_ac_p101], note: 'Hoàn thành & đồng bộ chi phí vận hành' },
    { action: 'BOOKING_CREATED', actor_id: null, actor_role: 'tenant_public', actor_name: 'Ngô Tuấn Kiệt', pg_ref_type: 'booking', pg_ref_id: bk302.id, before_state: { status: 'TRONG' }, after_state: { status: 'DANG_GIU_CHO' }, media_keys: [], note: 'Người thuê trọ đặt giữ chỗ phòng P302' },
  ];
  for (const a of auditSeeds) {
    await AuditLogMongoDB.insertLog(a);
  }

  await NotificationMongoDB.create({
    target_role: 'landlord',
    title: 'Cảnh báo đỏ: Phòng P203 quá hạn chuẩn bị (>48h)',
    message: 'Phòng P203 đã ở trạng thái Đang chuẩn bị 52 giờ. Vui lòng đôn đốc nhân viên vận hành.',
    pg_ref_type: 'room', pg_ref_id: rooms.P203.id,
  });
  await NotificationMongoDB.create({
    target_role: 'landlord',
    title: 'Chờ duyệt báo giá BT-P102-002',
    message: 'KTV Lê Hoàng Nam gửi báo giá thay ống xả lavabo P102: 320.000đ.',
    pg_ref_type: 'maintenance_ticket', pg_ref_id: tk2.id,
  });

  await ensureTaskDemoData();
  console.log('[Seed] Completed successfully!');
}

module.exports = { seedIfNeeded };

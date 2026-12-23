const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { pgPool } = require('../config/databases');
const {
  AuditLogMongoDB,
  InspectionMongoDB,
  TicketTimelineMongoDB,
  NotificationMongoDB,
} = require('../repositories/MongoRepositories');
const { MinIOStorage } = require('../repositories/MinIOStorage');
const { encryptCccd } = require('../utils/crypto');

const ASSETS_DIR = path.join(__dirname, '../../seed_assets');

async function uploadSeedFile(bucket, objectName, fileName, contentType = 'image/png') {
  const fullPath = path.join(ASSETS_DIR, fileName);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing seed asset: ${fullPath}`);
  }
  const buf = fs.readFileSync(fullPath);
  return MinIOStorage.putObject(bucket, objectName, buf, contentType);
}

async function ensureSchemaUpgrades() {
  // 1. Users: managed_floor, base_salary, soft delete, unique phone index
  await pgPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS managed_floor INTEGER CHECK (managed_floor IS NULL OR managed_floor BETWEEN 1 AND 4)`);
  await pgPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS base_salary NUMERIC(12,0) NOT NULL DEFAULT 7000000 CHECK (base_salary >= 0)`);
  await pgPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE`);
  await pgPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
  await pgPool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS uq_users_normalized_phone
    ON users (regexp_replace(phone, '\\D', '', 'g'))
    WHERE phone IS NOT NULL AND phone <> '' AND is_deleted = FALSE
  `);

  // 2. Bookings: 4-step viewing -> confirm -> tenant info -> landlord stamp
  await pgPool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS tenant_id INTEGER REFERENCES users(id)`);
  await pgPool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS assigned_staff_id INTEGER REFERENCES users(id)`);
  await pgPool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS viewing_note TEXT`);
  await pgPool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMPTZ`);
  await pgPool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS tenant_info_json JSONB`);
  await pgPool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS submitted_info_at TIMESTAMPTZ`);
  await pgPool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '48 hours')`);
  await pgPool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancel_reason TEXT`);
  await pgPool.query(`ALTER TABLE bookings ALTER COLUMN status TYPE VARCHAR(25)`);
  await pgPool.query(`ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check`);
  await pgPool.query(`
    ALTER TABLE bookings ADD CONSTRAINT bookings_status_check
    CHECK (status IN ('CHO_DUYET', 'KHACH_CHOT_PHONG', 'CHO_CHU_DONG_DAU', 'DA_DUYET', 'TU_CHOI', 'HUY'))
  `);

  // 3. Contracts: status + debt/checkout approval + landlord stamp
  await pgPool.query(`ALTER TABLE contracts ALTER COLUMN status TYPE VARCHAR(30)`);
  await pgPool.query(`ALTER TABLE contracts DROP CONSTRAINT IF EXISTS contracts_status_check`);
  await pgPool.query(`
    ALTER TABLE contracts ADD CONSTRAINT contracts_status_check
    CHECK (status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED', 'CHECKOUT_PENDING_APPROVAL', 'TERMINATED'))
  `);
  await pgPool.query(`DROP INDEX IF EXISTS uq_one_active_contract_per_room`);
  await pgPool.query(`
    CREATE UNIQUE INDEX uq_one_active_contract_per_room
    ON contracts(room_id)
    WHERE status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED', 'CHECKOUT_PENDING_APPROVAL')
  `);
  await pgPool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS unpaid_debt NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (unpaid_debt >= 0)`);
  await pgPool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS tenant_owe_more NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (tenant_owe_more >= 0)`);
  await pgPool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS checkout_requested_by INTEGER REFERENCES users(id)`);
  await pgPool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS checkout_note TEXT`);
  await pgPool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS stamped_by INTEGER REFERENCES users(id)`);
  await pgPool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS stamped_at TIMESTAMPTZ`);
  await pgPool.query(`ALTER TABLE contracts DROP CONSTRAINT IF EXISTS contracts_deposit_refund_check`);
  await pgPool.query(`UPDATE contracts SET deposit_refund = 0 WHERE deposit_refund < 0`);
  await pgPool.query(`ALTER TABLE contracts ADD CONSTRAINT contracts_deposit_refund_check CHECK (deposit_refund IS NULL OR deposit_refund >= 0)`);

  // 4. Invoices: VOID + remind_count + payment_method
  await pgPool.query(`ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_status_check`);
  await pgPool.query(`
    ALTER TABLE invoices ADD CONSTRAINT invoices_status_check
    CHECK (status IN ('CHO_THANH_TOAN', 'CHO_DOI_SOAT', 'DA_THANH_TOAN', 'QUA_HAN', 'DA_HUY'))
  `);
  await pgPool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS void_reason TEXT`);
  await pgPool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS voided_by INTEGER REFERENCES users(id)`);
  await pgPool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS voided_at TIMESTAMPTZ`);
  await pgPool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS remind_count INTEGER NOT NULL DEFAULT 0`);
  await pgPool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS last_reminded_at TIMESTAMPTZ`);
  await pgPool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20)`);

  // 5. Payments: allow CASH (nullable receipt/ref)
  await pgPool.query(`ALTER TABLE payments ALTER COLUMN receipt_image_key DROP NOT NULL`);
  await pgPool.query(`ALTER TABLE payments ALTER COLUMN transaction_ref DROP NOT NULL`);
  await pgPool.query(`ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20) NOT NULL DEFAULT 'ONLINE' CHECK (payment_method IN ('ONLINE', 'CASH'))`);

  // 6. Maintenance tickets: add CHO_NHAN_VIEN_DUYET + approval columns
  await pgPool.query(`ALTER TABLE maintenance_tickets DROP CONSTRAINT IF EXISTS maintenance_tickets_status_check`);
  await pgPool.query(`
    ALTER TABLE maintenance_tickets ADD CONSTRAINT maintenance_tickets_status_check
    CHECK (status IN ('MOI_TAO', 'DA_PHAN_CONG', 'CHO_DUYET_CHI_PHI', 'DANG_XU_LY', 'CHO_NHAN_VIEN_DUYET', 'CHO_KHACH_XAC_NHAN', 'HOAN_THANH', 'TU_CHOI'))
  `);
  await pgPool.query(`ALTER TABLE maintenance_tickets ADD COLUMN IF NOT EXISTS approved_completion_by INTEGER REFERENCES users(id)`);
  await pgPool.query(`ALTER TABLE maintenance_tickets ADD COLUMN IF NOT EXISTS approved_completion_note TEXT`);

  // 7. Staff salaries table
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS staff_salaries (
        id              SERIAL PRIMARY KEY,
        staff_id        INTEGER NOT NULL REFERENCES users(id),
        salary_month    VARCHAR(7) NOT NULL CHECK (salary_month ~ '^[0-9]{4}-[0-9]{2}$'),
        base_salary     NUMERIC(12,0) NOT NULL DEFAULT 7000000 CHECK (base_salary >= 0),
        bonus           NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (bonus >= 0),
        deduction       NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (deduction >= 0),
        net_salary      NUMERIC(12,0) NOT NULL CHECK (net_salary >= 0),
        payment_method  VARCHAR(20) NOT NULL DEFAULT 'ONLINE' CHECK (payment_method IN ('ONLINE', 'CASH')),
        status          VARCHAR(20) NOT NULL DEFAULT 'DA_TRA' CHECK (status IN ('CHUA_TRA', 'DA_TRA')),
        note            TEXT,
        paid_by         INTEGER REFERENCES users(id),
        paid_at         TIMESTAMPTZ DEFAULT NOW(),
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_staff_salary_month UNIQUE (staff_id, salary_month)
    )
  `);

  // 8. Immutable role trigger on users
  await pgPool.query(`
    CREATE OR REPLACE FUNCTION prevent_update_user_role()
    RETURNS TRIGGER AS $$
    BEGIN
        IF NEW.role IS DISTINCT FROM OLD.role THEN
            RAISE EXCEPTION 'KHONG_DUOC_DOI_VAI_TRO_TAI_KHOAN: Vai tro tai khoan % da khoa cung (%)', OLD.username, OLD.role;
        END IF;
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);
  await pgPool.query(`DROP TRIGGER IF EXISTS trg_no_update_user_role ON users`);
  await pgPool.query(`
    CREATE TRIGGER trg_no_update_user_role
    BEFORE UPDATE OF role ON users
    FOR EACH ROW EXECUTE FUNCTION prevent_update_user_role();
  `);
  console.log('[Schema] Applied idempotent schema upgrades & triggers.');
}

async function seedIfNeeded() {
  const { rows } = await pgPool.query('SELECT COUNT(*)::int AS cnt FROM rooms');
  if (rows[0].cnt > 0) {
    console.log('[Seed] Database already seeded (4-floor defense demo model).');
    return;
  }

  console.log('[Seed] Seeding full 4-floor defense demo dataset (1 empty room per floor, all test cases ready)...');

  // 1. Upload 16 clean room images + evidence assets to MinIO/S3
  const pubRoomKeys = {};
  for (let f = 1; f <= 4; f++) {
    for (let r = 1; r <= 4; r++) {
      const code = `P${f}0${r}`;
      pubRoomKeys[code] = await uploadSeedFile(env.PUBLIC_BUCKET, `rooms/${code}.png`, `room_${code}.png`);
    }
  }
  const evKeys = {
    meter_p101_11: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-11/meter_p101.png', 'meter_p101_2026_11.png'),
    meter_p101_12: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-12/meter_p101.png', 'meter_p101_2026_12.png'),
    meter_p102_12: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-12/meter_p102.png', 'meter_p102_2026_12.png'),
    meter_p201_12: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-12/meter_p201.png', 'meter_p202_2026_12.png'),
    meter_p202_12: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-12/meter_p202.png', 'meter_p202_2026_12.png'),
    meter_p302_11: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-11/meter_p302.png', 'meter_p101_2026_11.png'),
    meter_p401_12: await uploadSeedFile(env.PRIVATE_BUCKET, 'readings/2026-12/meter_p401.png', 'meter_p102_2026_12.png'),
    receipt_p101_11: await uploadSeedFile(env.PRIVATE_BUCKET, 'receipts/receipt_p101_11.png', 'receipt_hd202611_p101.png'),
    receipt_p101_12: await uploadSeedFile(env.PRIVATE_BUCKET, 'receipts/receipt_p101_12.png', 'receipt_hd202612_p102.png'),
    checkin_p101: await uploadSeedFile(env.PRIVATE_BUCKET, 'checkin/checkin_p101.png', 'checkin_p101.png'),
    checkout_p203: await uploadSeedFile(env.PRIVATE_BUCKET, 'checkout/checkout_p203.png', 'checkout_p203.png'),
    issue_ac_p101: await uploadSeedFile(env.PRIVATE_BUCKET, 'maintenance/issues/issue_ac_p101.png', 'issue_ac_p101.png'),
    issue_pipe_p102: await uploadSeedFile(env.PRIVATE_BUCKET, 'maintenance/issues/issue_pipe_p102.png', 'issue_pipe_p102.png'),
    issue_lock_p202: await uploadSeedFile(env.PRIVATE_BUCKET, 'maintenance/issues/issue_lock_p202.png', 'issue_lock_p202.png'),
    done_ac_p101: await uploadSeedFile(env.PRIVATE_BUCKET, 'maintenance/done/done_ac_p101.png', 'done_ac_p101.png'),
  };

  // 2. Users (password read from DEMO_DEFAULT_PASSWORD in .env, never hardcoded)
  const demoPassword = String(env.DEMO_DEFAULT_PASSWORD || '').trim();
  if (demoPassword.length < 8) {
    throw new Error('DEMO_DEFAULT_PASSWORD phải được cấu hình trong .env và có tối thiểu 8 ký tự trước khi seed.');
  }
  const pw = await bcrypt.hash(demoPassword, 10);
  const insertUser = async (u, full, phone, email, cccd, role, managedFloor = null, baseSalary = 7000000) => {
    const res = await pgPool.query(
      `INSERT INTO users (username, password_hash, full_name, phone, email, cccd, role, managed_floor, base_salary)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [u, pw, full, phone, email, cccd ? encryptCccd(cccd) : null, role, managedFloor, baseSalary]
    );
    return res.rows[0];
  };

  const landlord = await insertUser('landlord', 'Nguyễn Văn Minh', '0901000001', 'minh.chutro@phongtrox.vn', '079088000001', 'landlord', null, 0);
  const staff1 = await insertUser('staff1', 'Trần Thị Lan', '0901000011', 'lan.tang1@phongtrox.vn', '079192000011', 'staff', 1, 7500000);
  const staff2 = await insertUser('staff2', 'Nguyễn Hữu Tài', '0901000012', 'tai.tang2@phongtrox.vn', '079093000012', 'staff', 2, 7500000);
  const staff3 = await insertUser('staff3', 'Lê Thị Thảo', '0901000013', 'thao.tang3@phongtrox.vn', '079194000013', 'staff', 3, 7500000);
  const staff4 = await insertUser('staff4', 'Phạm Minh Quân', '0901000014', 'quan.tang4@phongtrox.vn', '079095000014', 'staff', 4, 7500000);
  const tech1 = await insertUser('tech1', 'Lê Hoàng Nam', '0901000021', 'nam.ktv@phongtrox.vn', '079095000021', 'technician', null, 8000000);
  const tech2 = await insertUser('tech2', 'Phạm Quốc Bảo', '0901000022', 'bao.ktv@phongtrox.vn', '079096000022', 'technician', null, 8000000);

  // 8 Active Tenants (2 per floor: P*01, P*02)
  const tenant101 = await insertUser('tenant101', 'Võ Minh Anh', '0908111101', 'minhanh@gmail.com', '079201001101', 'tenant', null, 0);
  const tenant102 = await insertUser('tenant102', 'Trần Quốc Huy', '0908111102', 'quochuy@gmail.com', '079201001102', 'tenant', null, 0);
  const tenant201 = await insertUser('tenant201', 'Đặng Thùy Linh', '0908111201', 'thuylinh@gmail.com', '079202001201', 'tenant', null, 0);
  const tenant202 = await insertUser('tenant202', 'Nguyễn Hoàng Nam', '0908111202', 'hoangnam@gmail.com', '079202001202', 'tenant', null, 0);
  const tenant301 = await insertUser('tenant301', 'Bùi Gia Huy', '0908111301', 'giahuy@gmail.com', '079203001301', 'tenant', null, 0);
  const tenant302 = await insertUser('tenant302', 'Phan Ngọc Mai', '0908111302', 'ngocmai@gmail.com', '079203001302', 'tenant', null, 0);
  const tenant401 = await insertUser('tenant401', 'Hoàng Khánh Ngọc', '0908111401', 'khanhngoc@gmail.com', '079204001401', 'tenant', null, 0);
  const tenant402 = await insertUser('tenant402', 'Đỗ Quang Vinh', '0908111402', 'quangvinh@gmail.com', '079204001402', 'tenant', null, 0);

  // 3 Registered Tenants in 4-step booking flow
  const khachXem1 = await insertUser('khach_xem1', 'Lê Minh Khôi', '0908222103', 'minhkhoi@gmail.com', null, 'tenant', null, 0);
  const khachChot3 = await insertUser('khach_chot3', 'Vũ Thanh Tùng', '0908222303', 'thanhtung@gmail.com', null, 'tenant', null, 0);
  const khachDongDau4 = await insertUser('khach_dongdau4', 'Ngô Bảo Trâm', '0908222403', 'baotram@gmail.com', '079204222403', 'tenant', null, 0);

  // 2 Fresh registered tenants (no contract, no booking — ready for live booking or delete test)
  await insertUser('khach_moi1', 'Nguyễn Gia Bảo', '0908999001', 'giabao@gmail.com', null, 'tenant', null, 0);
  await insertUser('khach_moi2', 'Lý Thu Hà', '0908999002', 'thuha@gmail.com', null, 'tenant', null, 0);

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

  // 4. 16 Rooms (4 floors x 4 rooms — EXACTLY 1 EMPTY ROOM per floor: P104, P204, P304, P404)
  const rooms = {};
  const floorBaseRent = { 1: 3800000, 2: 4100000, 3: 4400000, 4: 4800000 };
  const roomDescs = [
    'Studio ban công thoáng, máy lạnh Inverter, tủ lạnh.',
    'Cửa sổ lớn đón nắng, nội thất gỗ sồi hiện đại.',
    'Gác lửng rộng rãi, bếp từ riêng, khóa vân tay.',
    'Căn góc hai mặt thoáng, yên tĩnh, sẵn sàng dọn vào.',
  ];
  const roomStatusMap = {
    P101: 'DANG_THUE', P102: 'DANG_THUE', P103: 'DANG_GIU_CHO', P104: 'TRONG',
    P201: 'DANG_THUE', P202: 'DANG_THUE', P203: 'DANG_CHUAN_BI', P204: 'TRONG',
    P301: 'DANG_THUE', P302: 'DANG_THUE', P303: 'DANG_GIU_CHO', P304: 'TRONG',
    P401: 'DANG_THUE', P402: 'DANG_THUE', P403: 'DANG_GIU_CHO', P404: 'TRONG',
  };
  for (let f = 1; f <= 4; f++) {
    for (let r = 1; r <= 4; r++) {
      const code = `P${f}0${r}`;
      const status = roomStatusMap[code];
      const rent = floorBaseRent[f] + (r - 1) * 150000;
      const area = 24 + r * 2 + (f - 1);
      const res = await pgPool.query(
        `INSERT INTO rooms (room_code, room_name, floor, area_m2, base_rent, status, preparing_since, public_image_key, description)
         VALUES ($1,$2,$3,$4,$5,$6::VARCHAR, CASE WHEN $6::VARCHAR = 'DANG_CHUAN_BI' THEN NOW() - INTERVAL '12 hours' ELSE NULL END, $7,$8)
         RETURNING *`,
        [code, `Phòng ${f}0${r} – Tầng ${f}`, f, area, rent, status, pubRoomKeys[code], roomDescs[r - 1]]
      );
      rooms[code] = res.rows[0];
    }
  }

  // 5. Bookings (3 stages of the 4-step workflow!)
  await pgPool.query(
    `INSERT INTO bookings (room_id, tenant_id, assigned_staff_id, guest_name, guest_phone, guest_email, visit_date, note, status, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,CURRENT_DATE + 1,$7,'CHO_DUYET', NOW() + INTERVAL '48 hours')`,
    [rooms.P103.id, khachXem1.id, staff1.id, khachXem1.full_name, khachXem1.phone, khachXem1.email, 'Hẹn xem phòng 15h00 ngày mai, muốn thuê lâu dài 1 năm.']
  );
  await pgPool.query(
    `INSERT INTO bookings (room_id, tenant_id, assigned_staff_id, guest_name, guest_phone, guest_email, visit_date, note, status, viewing_note, viewed_at, processed_by, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,CURRENT_DATE,$7,'KHACH_CHOT_PHONG','Khách đã xem trực tiếp phòng P303 và đồng ý chốt thuê.',NOW(),$3, NOW() + INTERVAL '48 hours')`,
    [rooms.P303.id, khachChot3.id, staff3.id, khachChot3.full_name, khachChot3.phone, khachChot3.email, 'Đã dẫn khách xem phòng buổi sáng.']
  );
  await pgPool.query(
    `INSERT INTO bookings (room_id, tenant_id, assigned_staff_id, guest_name, guest_phone, guest_email, visit_date, note, status, viewing_note, viewed_at, tenant_info_json, submitted_info_at, processed_by, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,CURRENT_DATE - 1,$7,'CHO_CHU_DONG_DAU','Khách đã xem và chốt phòng P403.',NOW() - INTERVAL '4 hours',$8::jsonb,NOW() - INTERVAL '1 hour',$3, NOW() + INTERVAL '48 hours')`,
    [
      rooms.P403.id,
      khachDongDau4.id,
      staff4.id,
      khachDongDau4.full_name,
      khachDongDau4.phone,
      khachDongDau4.email,
      'Đề nghị dọn vào đầu tháng tới.',
      JSON.stringify({
        full_name: khachDongDau4.full_name,
        cccd: encryptCccd('079204222403'),
        phone: khachDongDau4.phone,
        permanent_address: '45 Nguyễn Văn Cừ, P.4, Q.5, TP.HCM',
        start_date: '2027-01-01',
        end_date: '2027-12-31',
      }),
    ]
  );

  // 6. 8 Active Contracts (P*01, P*02 per floor) + 1 terminated P203
  const ctSpecs = [
    ['HD-P101-2026', rooms.P101, tenant101, staff1, 3800000, 'ACTIVE', null, null],
    ['HD-P102-2026', rooms.P102, tenant102, staff1, 3950000, 'ACTIVE', null, null],
    ['HD-P201-2026', rooms.P201, tenant201, staff2, 4100000, 'ACTIVE', null, null],
    ['HD-P202-2026', rooms.P202, tenant202, staff2, 4250000, 'ACTIVE', null, null],
    ['HD-P301-2026', rooms.P301, tenant301, staff3, 4400000, 'EXTEND_REQUESTED', '2028-03-31', 'Xin gia hạn thêm 6 tháng vì tiếp tục học gần đây.'],
    ['HD-P302-2026', rooms.P302, tenant302, staff3, 4550000, 'ACTIVE', null, null],
    ['HD-P401-2026', rooms.P401, tenant401, staff4, 4800000, 'CHECKOUT_REQUESTED', '2026-12-31', 'Chuyển công tác, xin thanh lý hợp đồng cuối tháng.'],
    ['HD-P402-2026', rooms.P402, tenant402, staff4, 4950000, 'ACTIVE', null, null],
  ];
  const contracts = {};
  for (const [code, room, tenant, stf, rent, status, reqDate, reqReason] of ctSpecs) {
    const res = await pgPool.query(
      `INSERT INTO contracts (contract_code, room_id, tenant_id, staff_id, stamped_by, stamped_at, start_date, end_date, monthly_rent, deposit_amount, status, requested_date, request_reason, checkin_evidence_key)
       VALUES ($1,$2,$3,$4,$5,NOW(),'2026-09-01','2027-08-31',$6,$6,$7,$8,$9,$10) RETURNING *`,
      [code, room.id, tenant.id, stf.id, landlord.id, rent, status, reqDate, reqReason, evKeys.checkin_p101]
    );
    contracts[room.room_code] = res.rows[0];
  }
  const c203Old = (await pgPool.query(
    `INSERT INTO contracts (contract_code, room_id, tenant_id, staff_id, stamped_by, stamped_at, start_date, end_date, monthly_rent, deposit_amount, status, checkin_evidence_key, checkout_evidence_key, damage_fee, external_cleaning_fee, deposit_refund, terminated_at)
     VALUES ('HD-P203-2025',$1,$2,$3,$4,NOW() - INTERVAL '300 days','2025-12-01','2026-12-20',4400000,4400000,'TERMINATED',$5,$6,200000,150000,4050000,NOW() - INTERVAL '12 hours') RETURNING *`,
    [rooms.P203.id, tenant201.id, staff2.id, landlord.id, evKeys.checkin_p101, evKeys.checkout_p203]
  )).rows[0];

  // 7. Utility readings & Invoices (covering PAID, ONLINE review, CASH review, OVERDUE, UNPAID, and new meter reading!)
  const addReading = async (room, contract, month, oe, ne, ow, nw, key, staff) => (await pgPool.query(
    `INSERT INTO utility_readings (room_id, contract_id, billing_month, old_electric, new_electric, old_water, new_water, meter_photo_key, recorded_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [room.id, contract.id, month, oe, ne, ow, nw, key, staff.id]
  )).rows[0];

  const addInv = async ({ code, contract, room, tenant, reading, month, due, status, method, staff, paidAt, rentAmt, eQty, wQty }) => {
    const items = [
      ['ROOM_RENT', `Tiền phòng ${room.room_code} kỳ ${month}`, 1, rentAmt, rentAmt],
      ['ELECTRIC', `Tiền điện (${reading.old_electric} → ${reading.new_electric} kWh)`, eQty, 3800, eQty * 3800],
      ['WATER', `Tiền nước (${reading.old_water} → ${reading.new_water} m³)`, wQty, 18000, wQty * 18000],
      ['SERVICE', 'Phí thu gom rác', 1, 30000, 30000],
      ['SERVICE', 'Internet Wi-Fi cáp quang', 1, 100000, 100000],
    ];
    const total = items.reduce((s, it) => s + it[4], 0);
    const inv = (await pgPool.query(
      `INSERT INTO invoices (invoice_code, contract_id, room_id, tenant_id, utility_reading_id, billing_month, due_date, total_amount, status, payment_method, issued_by, paid_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [code, contract.id, room.id, tenant.id, reading.id, month, due, total, status, method || null, staff.id, paidAt || null]
    )).rows[0];
    for (const [type, desc, qty, price, amt] of items) {
      await pgPool.query(
        `INSERT INTO invoice_items (invoice_id, item_type, description, quantity, unit_price, amount) VALUES ($1,$2,$3,$4,$5,$6)`,
        [inv.id, type, desc, qty, price, amt]
      );
    }
    return inv;
  };

  // P101 (2026-11) — DA_THANH_TOAN (history + SQL trigger test)
  const r101_11 = await addReading(rooms.P101, contracts.P101, '2026-11', 120, 210, 15, 22, evKeys.meter_p101_11, staff1);
  const inv101_11 = await addInv({ code: 'INV-202611-P101', contract: contracts.P101, room: rooms.P101, tenant: tenant101, reading: r101_11, month: '2026-11', due: '2026-12-05', status: 'DA_THANH_TOAN', method: 'ONLINE', staff: staff1, paidAt: new Date('2026-12-02T09:15:00Z'), rentAmt: 3800000, eQty: 90, wQty: 7 });
  await pgPool.query(
    `INSERT INTO payments (invoice_id, tenant_id, amount, payment_method, transaction_ref, receipt_image_key, status, reconciled_by, reconcile_note, reconciled_at)
     VALUES ($1,$2,$3,'ONLINE','VQR-20261202-P101',$4,'DA_XAC_NHAN',$5,'Đã khớp sao kê VietQR','2026-12-02T09:15:00Z')`,
    [inv101_11.id, tenant101.id, inv101_11.total_amount, evKeys.receipt_p101_11, staff1.id]
  );

  // P101 (2026-12) — CHO_DOI_SOAT (ONLINE with receipt image -> staff1 tests Online confirm)
  const r101_12 = await addReading(rooms.P101, contracts.P101, '2026-12', 210, 305, 22, 29, evKeys.meter_p101_12, staff1);
  const inv101_12 = await addInv({ code: 'INV-202612-P101', contract: contracts.P101, room: rooms.P101, tenant: tenant101, reading: r101_12, month: '2026-12', due: '2026-12-28', status: 'CHO_DOI_SOAT', method: 'ONLINE', staff: staff1, rentAmt: 3800000, eQty: 95, wQty: 7 });
  await pgPool.query(
    `INSERT INTO payments (invoice_id, tenant_id, amount, payment_method, transaction_ref, receipt_image_key, status)
     VALUES ($1,$2,$3,'ONLINE','VQR-20261222-P101',$4,'CHO_DOI_SOAT')`,
    [inv101_12.id, tenant101.id, inv101_12.total_amount, evKeys.receipt_p101_12]
  );

  // P102 (2026-12) — CHO_DOI_SOAT (CASH without receipt -> staff1 tests Cash confirm)
  const r102_12 = await addReading(rooms.P102, contracts.P102, '2026-12', 410, 490, 33, 40, evKeys.meter_p102_12, staff1);
  const inv102_12 = await addInv({ code: 'INV-202612-P102', contract: contracts.P102, room: rooms.P102, tenant: tenant102, reading: r102_12, month: '2026-12', due: '2026-12-28', status: 'CHO_DOI_SOAT', method: 'CASH', staff: staff1, rentAmt: 3950000, eQty: 80, wQty: 7 });
  await pgPool.query(
    `INSERT INTO payments (invoice_id, tenant_id, amount, payment_method, transaction_ref, receipt_image_key, status)
     VALUES ($1,$2,$3,'CASH','TIEN_MAT-P102',NULL,'CHO_DOI_SOAT')`,
    [inv102_12.id, tenant102.id, inv102_12.total_amount]
  );

  // P201 (2026-12) — QUA_HAN (staff2 tests Remind & direct Cash/Online confirm)
  const r201_12 = await addReading(rooms.P201, contracts.P201, '2026-12', 500, 610, 40, 49, evKeys.meter_p201_12, staff2);
  await addInv({ code: 'INV-202612-P201', contract: contracts.P201, room: rooms.P201, tenant: tenant201, reading: r201_12, month: '2026-12', due: '2026-12-10', status: 'QUA_HAN', staff: staff2, rentAmt: 4100000, eQty: 110, wQty: 9 });

  // P202 (2026-12) — CHO_THANH_TOAN (tenant202 tests choosing Online/Cash, staff2 tests direct confirm)
  const r202_12 = await addReading(rooms.P202, contracts.P202, '2026-12', 300, 380, 18, 25, evKeys.meter_p202_12, staff2);
  await addInv({ code: 'INV-202612-P202', contract: contracts.P202, room: rooms.P202, tenant: tenant202, reading: r202_12, month: '2026-12', due: '2026-12-28', status: 'CHO_THANH_TOAN', staff: staff2, rentAmt: 4250000, eQty: 80, wQty: 7 });

  // P302 (2026-11) — baseline reading only (staff3 tests recording new reading for 2026-12!)
  await addReading(rooms.P302, contracts.P302, '2026-11', 200, 275, 10, 16, evKeys.meter_p302_11, staff3);

  // P401 (2026-12) — CHO_THANH_TOAN (lets landlord test Check-out debt deduction on P401!)
  const r401_12 = await addReading(rooms.P401, contracts.P401, '2026-12', 150, 240, 20, 27, evKeys.meter_p401_12, staff4);
  await addInv({ code: 'INV-202612-P401', contract: contracts.P401, room: rooms.P401, tenant: tenant401, reading: r401_12, month: '2026-12', due: '2026-12-29', status: 'CHO_THANH_TOAN', staff: staff4, rentAmt: 4800000, eQty: 90, wQty: 7 });

  // 8. 6 Maintenance Tickets covering EVERY workflow stage across staff1..4, tech1, tech2, landlord
  const tk1 = (await pgPool.query(
    `INSERT INTO maintenance_tickets (ticket_code, room_id, contract_id, tenant_id, title, description, priority, status, issue_photo_key)
     VALUES ('BT-P101-001',$1,$2,$3,'Đèn ban công chập chờn','Bóng LED ban công bật không sáng đều, cần thợ kiểm tra đui đèn.','THAP','MOI_TAO',$4) RETURNING *`,
    [rooms.P101.id, contracts.P101.id, tenant101.id, evKeys.issue_ac_p101]
  )).rows[0];

  const tk2 = (await pgPool.query(
    `INSERT INTO maintenance_tickets (ticket_code, room_id, contract_id, tenant_id, assigned_staff_id, technician_id, title, description, priority, status, issue_photo_key)
     VALUES ('BT-P102-002',$1,$2,$3,$4,$5,'Máy lạnh kêu to, kém mát','Dàn lạnh bám bụi và có tiếng ồn lớn khi bật lạnh.','CAO','DA_PHAN_CONG',$6) RETURNING *`,
    [rooms.P102.id, contracts.P102.id, tenant102.id, staff1.id, tech1.id, evKeys.issue_ac_p101]
  )).rows[0];

  const tk3 = (await pgPool.query(
    `INSERT INTO maintenance_tickets (ticket_code, room_id, contract_id, tenant_id, assigned_staff_id, technician_id, title, description, priority, status, estimated_cost, approved_cost, cost_bearer, issue_photo_key, completion_photo_key, completed_at)
     VALUES ('BT-P201-003',$1,$2,$3,$4,$5,'Rò rỉ ống xả lavabo','Đã thay khớp nối ống xả chữ P và thử nước không còn rò.','CAO','CHO_NHAN_VIEN_DUYET',220000,220000,'landlord',$6,$7,NOW() - INTERVAL '2 hours') RETURNING *`,
    [rooms.P201.id, contracts.P201.id, tenant201.id, staff2.id, tech1.id, evKeys.issue_pipe_p102, evKeys.done_ac_p101]
  )).rows[0];

  const tk4 = (await pgPool.query(
    `INSERT INTO maintenance_tickets (ticket_code, room_id, contract_id, tenant_id, assigned_staff_id, technician_id, title, description, priority, status, issue_photo_key)
     VALUES ('BT-P202-004',$1,$2,$3,$4,$5,'Ổ cắm điện bàn học lỏng','Mặt ổ cắm bị bung vít, cần cố định và thay hạt ổ mới.','TRUNG_BINH','DANG_XU_LY',$6) RETURNING *`,
    [rooms.P202.id, contracts.P202.id, tenant202.id, staff2.id, tech2.id, evKeys.issue_pipe_p102]
  )).rows[0];

  const tk5 = (await pgPool.query(
    `INSERT INTO maintenance_tickets (ticket_code, room_id, contract_id, tenant_id, assigned_staff_id, technician_id, title, description, priority, status, estimated_cost, cost_bearer, issue_photo_key)
     VALUES ('BT-P301-005',$1,$2,$3,$4,$5,'Thay ổ khóa tay gạt cửa chính','Chìa khóa bị kẹt gãy bên trong, đề xuất thay bộ khóa mới.','TRUNG_BINH','CHO_DUYET_CHI_PHI',320000,'landlord',$6) RETURNING *`,
    [rooms.P301.id, contracts.P301.id, tenant301.id, staff3.id, tech2.id, evKeys.issue_lock_p202]
  )).rows[0];

  const tk6 = (await pgPool.query(
    `INSERT INTO maintenance_tickets (ticket_code, room_id, contract_id, tenant_id, title, description, priority, status, issue_photo_key)
     VALUES ('BT-P402-006',$1,$2,$3,'Bình nước nóng không lên nguồn','Bật aptomat nhưng đèn báo bình nóng lạnh không sáng.','CAO','MOI_TAO',$4) RETURNING *`,
    [rooms.P402.id, contracts.P402.id, tenant402.id, evKeys.issue_pipe_p102]
  )).rows[0];

  // 9. 4 Staff Tasks (1 per floor for Kanban & badge demo)
  const taskSeeds = [
    ['CV-1001', 'Kiểm tra đèn hành lang tầng 1', 'Kiểm tra bóng cảm biến và vệ sinh bảng điện tầng 1.', rooms.P101.id, staff1.id, 1],
    ['CV-2001', 'Đôn đốc dọn dẹp & chụp ảnh phòng P203', 'Phòng P203 đã trả, hoàn tất dọn sạch để mở lại Trống.', rooms.P203.id, staff2.id, 0],
    ['CV-3001', 'Chốt chỉ số điện nước phòng P302 kỳ 2026-12', 'Chụp ảnh đồng hồ và phát hành hóa đơn tháng 12 cho P302.', rooms.P302.id, staff3.id, 1],
    ['CV-4001', 'Kiểm tra bình chữa cháy hành lang tầng 4', 'Xem áp suất bình chữa cháy và ghi ngày kiểm định.', null, staff4.id, 2],
  ];
  for (const [code, title, desc, roomId, staffId, offset] of taskSeeds) {
    await pgPool.query(
      `INSERT INTO staff_tasks (task_code, title, description, room_id, assigned_to, created_by, due_date, status)
       VALUES ($1,$2,$3,$4,$5,$6,CURRENT_DATE + ($7::int),'CHUA_LAM')`,
      [code, title, desc, roomId, staffId, landlord.id, offset]
    );
  }

  // 10. Staff salary history (1 paid record for staff1 2026-11; all 4 staff unpaid for 2026-12)
  await pgPool.query(
    `INSERT INTO staff_salaries (staff_id, salary_month, base_salary, bonus, deduction, net_salary, payment_method, status, note, paid_by, paid_at)
     VALUES ($1,'2026-11',7500000,0,0,7500000,'ONLINE','DA_TRA','Thanh toán lương tháng 11 đúng hạn',$2,'2026-12-01T08:00:00Z')`,
    [staff1.id, landlord.id]
  );

  // 11. MongoDB timelines, inspections, audits & targeted notifications
  await InspectionMongoDB.insertInspection({
    pg_ref_type: 'contract', pg_ref_id: contracts.P101.id, room_id: rooms.P101.id, room_code: 'P101', contract_id: contracts.P101.id,
    inspection_type: 'CHECK_IN',
    checklist: [
      { item: 'Máy lạnh Inverter 1HP', status: 'Tốt', note: 'Remote đầy đủ' },
      { item: 'Tủ lạnh 180L', status: 'Tốt', note: 'Sạch sẽ' },
    ],
    note: 'Bàn giao phòng P101 cho khách Võ Minh Anh',
    media_keys: [evKeys.checkin_p101], inspector_id: landlord.id, inspector_name: landlord.full_name,
  });
  await InspectionMongoDB.insertInspection({
    pg_ref_type: 'contract', pg_ref_id: c203Old.id, room_id: rooms.P203.id, room_code: 'P203', contract_id: c203Old.id,
    inspection_type: 'CHECK_OUT',
    checklist: [
      { item: 'Tường sơn gần cửa', status: 'Trầy xước nhẹ', note: 'Khấu trừ 200.000đ' },
      { item: 'Vệ sinh phòng', status: 'Cần dọn dẹp', note: 'Phí 150.000đ' },
    ],
    note: 'Thanh lý phòng P203, đang chờ staff2 dọn sạch mở lại Trống.',
    media_keys: [evKeys.checkout_p203], inspector_id: landlord.id, inspector_name: landlord.full_name,
  });

  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk3.id, ticket_code: tk3.ticket_code, room_code: 'P201', event_type: 'COMPLETED_WAITING_STAFF_APPROVAL',
    summary: 'KTV hoàn thành thay xi-phông & kiểm tra gas R32',
    note: 'Đã thử xả nước liên tục 15 phút không rò rỉ.',
    materials: [{ name: 'Bộ xi-phông inox 304 chữ P', qty: 1, unit_price: 220000, subtotal: 220000 }],
    proposed_cost_bearer: 'landlord', estimated_cost: 220000, media_keys: [evKeys.done_ac_p101],
    actor_id: tech1.id, actor_name: tech1.full_name, actor_role: 'technician',
  });
  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk5.id, ticket_code: tk5.ticket_code, room_code: 'P301', event_type: 'QUOTE_SUBMITTED',
    summary: 'Báo giá thay ổ khóa tay gạt inox P301',
    note: 'Chìa kẹt gãy lõi đồng, cần thay cả bộ tay gạt mới.',
    materials: [
      { name: 'Ổ khóa tay gạt inox 304', qty: 1, unit_price: 250000, subtotal: 250000 },
      { name: 'Công lắp đặt', qty: 1, unit_price: 70000, subtotal: 70000 },
    ],
    proposed_cost_bearer: 'landlord', estimated_cost: 320000, media_keys: [evKeys.issue_lock_p202],
    actor_id: tech2.id, actor_name: tech2.full_name, actor_role: 'technician',
  });
  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk1.id, ticket_code: tk1.ticket_code, room_code: 'P101', event_type: 'CREATED',
    summary: 'Khách báo đèn ban công chập chờn', note: tk1.description, media_keys: [evKeys.issue_ac_p101],
    actor_id: tenant101.id, actor_name: tenant101.full_name, actor_role: 'tenant',
  });
  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk2.id, ticket_code: tk2.ticket_code, room_code: 'P102', event_type: 'ASSIGNED',
    summary: 'Điều phối KTV Lê Hoàng Nam kiểm tra máy lạnh (nghi thiếu gas R32)', note: 'Khách ở nhà sau 17h',
    actor_id: staff1.id, actor_name: staff1.full_name, actor_role: 'staff',
  });
  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk4.id, ticket_code: tk4.ticket_code, room_code: 'P202', event_type: 'STARTED_NO_MATERIALS',
    summary: 'KTV Phạm Quốc Bảo đang kiểm tra ổ cắm P202', note: 'Chuẩn bị siết vít và thay mặt ổ.',
    actor_id: tech2.id, actor_name: tech2.full_name, actor_role: 'technician',
  });
  await TicketTimelineMongoDB.insertEvent({
    pg_ref_id: tk6.id, ticket_code: tk6.ticket_code, room_code: 'P402', event_type: 'CREATED',
    summary: 'Khách báo bình nước nóng không lên nguồn', note: tk6.description, media_keys: [evKeys.issue_pipe_p102],
    actor_id: tenant402.id, actor_name: tenant402.full_name, actor_role: 'tenant',
  });

  const auditSeeds = [
    { action: 'PAYMENT_RECONCILED_APPROVED', actor_id: staff1.id, actor_role: 'staff', actor_name: staff1.full_name, pg_ref_type: 'invoice', pg_ref_id: inv101_11.id, after_state: { status: 'DA_THANH_TOAN', amount: Number(inv101_11.total_amount) }, media_keys: [evKeys.receipt_p101_11], note: 'Đối soát biên lai VietQR kỳ 2026-11 phòng P101' },
    { action: 'TICKET_QUOTE_SUBMITTED', actor_id: tech2.id, actor_role: 'technician', actor_name: tech2.full_name, pg_ref_type: 'maintenance_ticket', pg_ref_id: tk5.id, after_state: { status: 'CHO_DUYET_CHI_PHI', estimated_cost: 320000 }, note: 'Báo giá thay ổ khóa tay gạt P301 chờ Chủ trọ duyệt' },
    { action: 'BOOKING_VIEWING_CONFIRMED', actor_id: staff3.id, actor_role: 'staff', actor_name: staff3.full_name, pg_ref_type: 'booking', pg_ref_id: 2, after_state: { status: 'KHACH_CHOT_PHONG' }, note: 'staff3 xác nhận khách Vũ Thanh Tùng chốt phòng P303' },
    { action: 'BOOKING_TENANT_INFO_SUBMITTED', actor_id: khachDongDau4.id, actor_role: 'tenant', actor_name: khachDongDau4.full_name, pg_ref_type: 'booking', pg_ref_id: 3, after_state: { status: 'CHO_CHU_DONG_DAU' }, note: 'Khách Ngô Bảo Trâm đã gửi thông tin thuê P403 chờ Chủ trọ đóng dấu' },
  ];
  for (const a of auditSeeds) {
    await AuditLogMongoDB.insertLog(a);
  }

  await NotificationMongoDB.create({ user_id: landlord.id, title: 'Hồ sơ P403 chờ đóng dấu hợp đồng', message: 'Ngô Bảo Trâm đã điền đủ CCCD và thời hạn thuê.', pg_ref_type: 'booking', pg_ref_id: 3 });
  await NotificationMongoDB.create({ user_id: landlord.id, title: 'Chờ duyệt báo giá BT-P301-005', message: 'Phòng P301: 320.000 đ (thay ổ khóa tay gạt).', pg_ref_type: 'maintenance_ticket', pg_ref_id: tk5.id });
  await NotificationMongoDB.create({ user_id: staff1.id, title: 'Khách hẹn xem P103', message: 'Lê Minh Khôi (0908222103) hẹn xem ngày mai.', pg_ref_type: 'booking', pg_ref_id: 1 });
  await NotificationMongoDB.create({ user_id: staff2.id, title: 'Chờ duyệt sửa xong BT-P201-003', message: 'KTV Lê Hoàng Nam đã hoàn thành sửa ống xả P201.', pg_ref_type: 'maintenance_ticket', pg_ref_id: tk3.id });
  await NotificationMongoDB.create({ user_id: staff4.id, title: 'Phiếu bảo trì mới BT-P402-006', message: 'Phòng P402 báo bình nước nóng không lên nguồn.', pg_ref_type: 'maintenance_ticket', pg_ref_id: tk6.id });

  console.log('[Seed] Full 4-floor defense demo dataset ready! Empty rooms: P104, P204, P304, P404.');
}

module.exports = { seedIfNeeded, ensureSchemaUpgrades };

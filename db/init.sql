-- ============================================================================
-- HỆ THỐNG QUẢN LÝ PHÒNG TRỌ X (PTTKHDT - HCMUE 2026)
-- PostgreSQL 16 Schema & Business Integrity Constraints (11 Tables)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Bảng người dùng (KHÔNG có vai trò nhan_vien_ve_sinh)
CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    username        VARCHAR(60) NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    full_name       VARCHAR(120) NOT NULL,
    phone           VARCHAR(20),
    email           VARCHAR(120),
    cccd            VARCHAR(20),
    role            VARCHAR(20) NOT NULL CHECK (role IN ('tenant', 'staff', 'technician', 'landlord')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Bảng phòng trọ
CREATE TABLE IF NOT EXISTS rooms (
    id                      SERIAL PRIMARY KEY,
    room_code               VARCHAR(20) NOT NULL UNIQUE,
    room_name               VARCHAR(100) NOT NULL,
    floor                   INTEGER NOT NULL CHECK (floor >= 1),
    area_m2                 NUMERIC(6,2) NOT NULL CHECK (area_m2 > 0),
    base_rent               NUMERIC(12,0) NOT NULL CHECK (base_rent > 0),
    status                  VARCHAR(20) NOT NULL DEFAULT 'TRONG'
                            CHECK (status IN ('TRONG', 'DANG_GIU_CHO', 'DANG_THUE', 'DANG_CHUAN_BI')),
    preparing_since         TIMESTAMPTZ,
    public_image_key        TEXT,
    cleaning_evidence_key   TEXT,
    description             TEXT,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Bảng đơn giá dịch vụ
CREATE TABLE IF NOT EXISTS service_prices (
    id              SERIAL PRIMARY KEY,
    service_code    VARCHAR(30) NOT NULL UNIQUE,
    service_name    VARCHAR(100) NOT NULL,
    unit            VARCHAR(30) NOT NULL,
    unit_price      NUMERIC(12,0) NOT NULL CHECK (unit_price >= 0),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    updated_by      INTEGER REFERENCES users(id),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Bảng đặt lịch xem phòng / giữ chỗ
CREATE TABLE IF NOT EXISTS bookings (
    id              SERIAL PRIMARY KEY,
    room_id         INTEGER NOT NULL REFERENCES rooms(id),
    guest_name      VARCHAR(120) NOT NULL,
    guest_phone     VARCHAR(20) NOT NULL,
    guest_email     VARCHAR(120),
    visit_date      DATE NOT NULL,
    note            TEXT,
    status          VARCHAR(20) NOT NULL DEFAULT 'CHO_DUYET'
                    CHECK (status IN ('CHO_DUYET', 'DA_DUYET', 'TU_CHOI', 'HUY')),
    processed_by    INTEGER REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Bảng hợp đồng thuê phòng
CREATE TABLE IF NOT EXISTS contracts (
    id                      SERIAL PRIMARY KEY,
    contract_code           VARCHAR(30) NOT NULL UNIQUE,
    room_id                 INTEGER NOT NULL REFERENCES rooms(id),
    tenant_id               INTEGER NOT NULL REFERENCES users(id),
    staff_id                INTEGER NOT NULL REFERENCES users(id),
    booking_id              INTEGER REFERENCES bookings(id),
    start_date              DATE NOT NULL,
    end_date                DATE NOT NULL,
    monthly_rent            NUMERIC(12,0) NOT NULL CHECK (monthly_rent > 0),
    deposit_amount          NUMERIC(12,0) NOT NULL CHECK (deposit_amount >= 0),
    status                  VARCHAR(25) NOT NULL DEFAULT 'ACTIVE'
                            CHECK (status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED', 'TERMINATED')),
    requested_date          DATE,
    request_reason          TEXT,
    checkin_evidence_key    TEXT,
    checkout_evidence_key   TEXT,
    damage_fee              NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (damage_fee >= 0),
    external_cleaning_fee   NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (external_cleaning_fee >= 0),
    deposit_refund          NUMERIC(12,0),
    terminated_at           TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_contract_dates CHECK (end_date > start_date)
);

-- Ràng buộc đặc trưng: mỗi phòng chỉ có tối đa 1 hợp đồng đang hiệu lực
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_contract_per_room
ON contracts(room_id)
WHERE status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED');

-- 6. Bảng chỉ số điện nước (chỉ lưu object_key MinIO)
CREATE TABLE IF NOT EXISTS utility_readings (
    id                  SERIAL PRIMARY KEY,
    room_id             INTEGER NOT NULL REFERENCES rooms(id),
    contract_id         INTEGER NOT NULL REFERENCES contracts(id),
    billing_month       VARCHAR(7) NOT NULL CHECK (billing_month ~ '^[0-9]{4}-[0-9]{2}$'),
    old_electric        INTEGER NOT NULL CHECK (old_electric >= 0),
    new_electric        INTEGER NOT NULL,
    old_water           INTEGER NOT NULL CHECK (old_water >= 0),
    new_water           INTEGER NOT NULL,
    meter_photo_key     TEXT NOT NULL,
    recorded_by         INTEGER NOT NULL REFERENCES users(id),
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_meter_monotonic CHECK (new_electric >= old_electric AND new_water >= old_water),
    CONSTRAINT uq_room_billing_month UNIQUE (room_id, billing_month)
);

-- 7. Bảng hóa đơn
CREATE TABLE IF NOT EXISTS invoices (
    id                  SERIAL PRIMARY KEY,
    invoice_code        VARCHAR(30) NOT NULL UNIQUE,
    contract_id         INTEGER NOT NULL REFERENCES contracts(id),
    room_id             INTEGER NOT NULL REFERENCES rooms(id),
    tenant_id           INTEGER NOT NULL REFERENCES users(id),
    utility_reading_id  INTEGER REFERENCES utility_readings(id),
    billing_month       VARCHAR(7) NOT NULL,
    due_date            DATE NOT NULL,
    total_amount        NUMERIC(12,0) NOT NULL CHECK (total_amount >= 0),
    status              VARCHAR(20) NOT NULL DEFAULT 'CHO_THANH_TOAN'
                        CHECK (status IN ('CHO_THANH_TOAN', 'CHO_DOI_SOAT', 'DA_THANH_TOAN', 'QUA_HAN')),
    issued_by           INTEGER NOT NULL REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    paid_at             TIMESTAMPTZ
);

-- 8. Bảng chi tiết dòng hóa đơn
CREATE TABLE IF NOT EXISTS invoice_items (
    id              SERIAL PRIMARY KEY,
    invoice_id      INTEGER NOT NULL REFERENCES invoices(id),
    item_type       VARCHAR(25) NOT NULL CHECK (item_type IN ('ROOM_RENT', 'ELECTRIC', 'WATER', 'SERVICE', 'MAINTENANCE_FEE')),
    description     VARCHAR(255) NOT NULL,
    quantity        NUMERIC(10,2) NOT NULL CHECK (quantity >= 0),
    unit_price      NUMERIC(12,0) NOT NULL CHECK (unit_price >= 0),
    amount          NUMERIC(12,0) NOT NULL CHECK (amount >= 0)
);

-- 9. Bảng giao dịch thanh toán / minh chứng chuyển khoản
CREATE TABLE IF NOT EXISTS payments (
    id                  SERIAL PRIMARY KEY,
    invoice_id          INTEGER NOT NULL REFERENCES invoices(id),
    tenant_id           INTEGER NOT NULL REFERENCES users(id),
    amount              NUMERIC(12,0) NOT NULL CHECK (amount > 0),
    transaction_ref     VARCHAR(100) NOT NULL,
    receipt_image_key   TEXT NOT NULL,
    status              VARCHAR(20) NOT NULL DEFAULT 'CHO_DOI_SOAT'
                        CHECK (status IN ('CHO_DOI_SOAT', 'DA_XAC_NHAN', 'TU_CHOI')),
    reconciled_by       INTEGER REFERENCES users(id),
    reconcile_note      TEXT,
    submitted_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reconciled_at       TIMESTAMPTZ
);

-- 10. Bảng phiếu bảo trì
CREATE TABLE IF NOT EXISTS maintenance_tickets (
    id                      SERIAL PRIMARY KEY,
    ticket_code             VARCHAR(30) NOT NULL UNIQUE,
    room_id                 INTEGER NOT NULL REFERENCES rooms(id),
    contract_id             INTEGER REFERENCES contracts(id),
    tenant_id               INTEGER NOT NULL REFERENCES users(id),
    assigned_staff_id       INTEGER REFERENCES users(id),
    technician_id           INTEGER REFERENCES users(id),
    title                   VARCHAR(160) NOT NULL,
    description             TEXT NOT NULL,
    priority                VARCHAR(20) NOT NULL DEFAULT 'TRUNG_BINH'
                            CHECK (priority IN ('THAP', 'TRUNG_BINH', 'CAO', 'KHAN_CAP')),
    status                  VARCHAR(25) NOT NULL DEFAULT 'MOI_TAO'
                            CHECK (status IN ('MOI_TAO', 'DA_PHAN_CONG', 'CHO_DUYET_CHI_PHI', 'DANG_XU_LY', 'CHO_KHACH_XAC_NHAN', 'HOAN_THANH', 'TU_CHOI')),
    estimated_cost          NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (estimated_cost >= 0),
    approved_cost           NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (approved_cost >= 0),
    cost_bearer             VARCHAR(20) CHECK (cost_bearer IN ('landlord', 'tenant')),
    billed_invoice_id       INTEGER REFERENCES invoices(id),
    issue_photo_key         TEXT,
    completion_photo_key    TEXT,
    completed_at            TIMESTAMPTZ,
    confirmed_at            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Bảng giao việc vận hành (Chủ trọ -> Nhân viên vận hành)
CREATE TABLE IF NOT EXISTS staff_tasks (
    id              SERIAL PRIMARY KEY,
    task_code       VARCHAR(30) NOT NULL UNIQUE,
    title           VARCHAR(160) NOT NULL,
    description     TEXT,
    room_id         INTEGER REFERENCES rooms(id),
    assigned_to     INTEGER NOT NULL REFERENCES users(id),
    created_by      INTEGER NOT NULL REFERENCES users(id),
    due_date        DATE NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'CHUA_LAM'
                    CHECK (status IN ('CHUA_LAM', 'DANG_LAM', 'YEU_CAU_LAM_LAI', 'HOAN_THANH')),
    evidence_key    TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes tối ưu truy vấn
CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);
CREATE INDEX IF NOT EXISTS idx_contracts_tenant ON contracts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant ON invoices(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tickets_technician ON maintenance_tickets(technician_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON maintenance_tickets(status);

-- Trigger chặn DELETE tuyệt đối trên các bảng lịch sử tài chính
CREATE OR REPLACE FUNCTION prevent_delete_financial_records()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'KHONG_DUOC_XOA_LICH_SU_TAI_CHINH: Khong the xoa ban ghi khoi bang %', TG_TABLE_NAME;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_no_delete_invoices ON invoices;
CREATE TRIGGER trg_no_delete_invoices
BEFORE DELETE ON invoices
FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();

DROP TRIGGER IF EXISTS trg_no_delete_payments ON payments;
CREATE TRIGGER trg_no_delete_payments
BEFORE DELETE ON payments
FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();

DROP TRIGGER IF EXISTS trg_no_delete_utility_readings ON utility_readings;
CREATE TRIGGER trg_no_delete_utility_readings
BEFORE DELETE ON utility_readings
FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();

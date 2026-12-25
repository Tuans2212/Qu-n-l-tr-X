const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const crypto = require('crypto');

// Load .env from repo root without printing any values
function loadDotEnvIfPresent() {
  const envPath = path.resolve(__dirname, '../../../.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadDotEnvIfPresent();

function requireEnv(name) {
  const v = process.env[name];
  if (!v || !String(v).trim()) {
    throw new Error(`Thiếu biến môi trường bắt buộc cho migrate: ${name}`);
  }
  return String(v);
}

function quoteIdent(ident) {
  return `"${String(ident).replace(/"/g, '""')}"`;
}

function quoteLiteral(lit) {
  return `'${String(lit).replace(/'/g, "''")}'`;
}

async function ensureSchemaUpgrades(pool) {
  // 1. Users: managed_floor, base_salary, permissions, soft delete, unique phone index
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS managed_floor INTEGER CHECK (managed_floor IS NULL OR managed_floor BETWEEN 1 AND 4)`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS base_salary NUMERIC(12,0) NOT NULL DEFAULT 7000000 CHECK (base_salary >= 0)`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '{}'::jsonb`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
  await pool.query(`ALTER TABLE rooms ADD COLUMN IF NOT EXISTS image_source_url TEXT`);
  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS uq_users_normalized_phone
    ON users (regexp_replace(phone, '\\D', '', 'g'))
    WHERE phone IS NOT NULL AND phone <> '' AND is_deleted = FALSE
  `);

  // 2. Bookings: 4-step viewing -> confirm -> tenant info -> landlord stamp
  await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS tenant_id INTEGER REFERENCES users(id)`);
  await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS assigned_staff_id INTEGER REFERENCES users(id)`);
  await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS viewing_note TEXT`);
  await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMPTZ`);
  await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS tenant_info_json JSONB`);
  await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS submitted_info_at TIMESTAMPTZ`);
  await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '48 hours')`);
  await pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancel_reason TEXT`);
  await pool.query(`ALTER TABLE bookings ALTER COLUMN status TYPE VARCHAR(25)`);
  await pool.query(`ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check`);
  await pool.query(`
    ALTER TABLE bookings ADD CONSTRAINT bookings_status_check
    CHECK (status IN ('CHO_DUYET', 'KHACH_CHOT_PHONG', 'CHO_CHU_DONG_DAU', 'DA_DUYET', 'TU_CHOI', 'HUY'))
  `);

  // 3. Contracts: status + debt/checkout approval + landlord stamp
  await pool.query(`ALTER TABLE contracts ALTER COLUMN status TYPE VARCHAR(30)`);
  await pool.query(`ALTER TABLE contracts DROP CONSTRAINT IF EXISTS contracts_status_check`);
  await pool.query(`
    ALTER TABLE contracts ADD CONSTRAINT contracts_status_check
    CHECK (status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED', 'CHECKOUT_PENDING_APPROVAL', 'TERMINATED'))
  `);
  await pool.query(`DROP INDEX IF EXISTS uq_one_active_contract_per_room`);
  await pool.query(`
    CREATE UNIQUE INDEX uq_one_active_contract_per_room
    ON contracts(room_id)
    WHERE status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED', 'CHECKOUT_PENDING_APPROVAL')
  `);
  await pool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS unpaid_debt NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (unpaid_debt >= 0)`);
  await pool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS tenant_owe_more NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (tenant_owe_more >= 0)`);
  await pool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS checkout_requested_by INTEGER REFERENCES users(id)`);
  await pool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS checkout_note TEXT`);
  await pool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS stamped_by INTEGER REFERENCES users(id)`);
  await pool.query(`ALTER TABLE contracts ADD COLUMN IF NOT EXISTS stamped_at TIMESTAMPTZ`);
  await pool.query(`ALTER TABLE contracts DROP CONSTRAINT IF EXISTS contracts_deposit_refund_check`);
  await pool.query(`UPDATE contracts SET deposit_refund = 0 WHERE deposit_refund < 0`);
  await pool.query(`ALTER TABLE contracts ADD CONSTRAINT contracts_deposit_refund_check CHECK (deposit_refund IS NULL OR deposit_refund >= 0)`);

  // 4. Invoices: VOID + remind_count + payment_method
  await pool.query(`ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_status_check`);
  await pool.query(`
    ALTER TABLE invoices ADD CONSTRAINT invoices_status_check
    CHECK (status IN ('CHO_THANH_TOAN', 'CHO_DOI_SOAT', 'DA_THANH_TOAN', 'QUA_HAN', 'DA_HUY'))
  `);
  await pool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS void_reason TEXT`);
  await pool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS voided_by INTEGER REFERENCES users(id)`);
  await pool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS voided_at TIMESTAMPTZ`);
  await pool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS remind_count INTEGER NOT NULL DEFAULT 0`);
  await pool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS last_reminded_at TIMESTAMPTZ`);
  await pool.query(`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20)`);

  // 5. Payments: allow CASH (nullable receipt/ref)
  await pool.query(`ALTER TABLE payments ALTER COLUMN receipt_image_key DROP NOT NULL`);
  await pool.query(`ALTER TABLE payments ALTER COLUMN transaction_ref DROP NOT NULL`);
  await pool.query(`ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20) NOT NULL DEFAULT 'ONLINE' CHECK (payment_method IN ('ONLINE', 'CASH'))`);

  // 6. Maintenance tickets: add CHO_NHAN_VIEN_DUYET + approval columns
  await pool.query(`ALTER TABLE maintenance_tickets DROP CONSTRAINT IF EXISTS maintenance_tickets_status_check`);
  await pool.query(`
    ALTER TABLE maintenance_tickets ADD CONSTRAINT maintenance_tickets_status_check
    CHECK (status IN ('MOI_TAO', 'DA_PHAN_CONG', 'CHO_DUYET_CHI_PHI', 'DANG_XU_LY', 'CHO_NHAN_VIEN_DUYET', 'CHO_KHACH_XAC_NHAN', 'HOAN_THANH', 'TU_CHOI'))
  `);
  await pool.query(`ALTER TABLE maintenance_tickets ADD COLUMN IF NOT EXISTS approved_completion_by INTEGER REFERENCES users(id)`);
  await pool.query(`ALTER TABLE maintenance_tickets ADD COLUMN IF NOT EXISTS approved_completion_note TEXT`);

  // 7. Staff salaries table
  await pool.query(`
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

  // 7b. Cashflow entries table (Sổ Thu – Chi vận hành)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cashflow_entries (
        id              SERIAL PRIMARY KEY,
        entry_code      VARCHAR(30) NOT NULL UNIQUE,
        entry_type      VARCHAR(10) NOT NULL CHECK (entry_type IN ('THU', 'CHI')),
        category        VARCHAR(60) NOT NULL,
        title           VARCHAR(160) NOT NULL,
        amount          NUMERIC(12,0) NOT NULL CHECK (amount > 0),
        payment_method  VARCHAR(20) NOT NULL DEFAULT 'CASH' CHECK (payment_method IN ('CASH', 'ONLINE')),
        entry_date      DATE NOT NULL DEFAULT CURRENT_DATE,
        floor           INTEGER CHECK (floor IS NULL OR floor BETWEEN 1 AND 4),
        room_id         INTEGER REFERENCES rooms(id),
        note            TEXT,
        evidence_key    TEXT,
        created_by      INTEGER NOT NULL REFERENCES users(id),
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_cashflow_date ON cashflow_entries(entry_date DESC)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_cashflow_type ON cashflow_entries(entry_type)`);

  // 8. Immutable role trigger on users
  await pool.query(`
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
  await pool.query(`DROP TRIGGER IF EXISTS trg_no_update_user_role ON users`);
  await pool.query(`
    CREATE TRIGGER trg_no_update_user_role
    BEFORE UPDATE OF role ON users
    FOR EACH ROW EXECUTE FUNCTION prevent_update_user_role();
  `);

  // 9. Keep financial deletion protection triggers intact
  await pool.query(`
    CREATE OR REPLACE FUNCTION prevent_delete_financial_records()
    RETURNS TRIGGER AS $$
    BEGIN
        RAISE EXCEPTION 'KHONG_DUOC_XOA_LICH_SU_TAI_CHINH: Khong the xoa ban ghi khoi bang %', TG_TABLE_NAME;
        RETURN NULL;
    END;
    $$ LANGUAGE plpgsql;
  `);
  for (const tbl of ['invoices', 'payments', 'utility_readings', 'cashflow_entries']) {
    await pool.query(`DROP TRIGGER IF EXISTS trg_no_delete_${tbl} ON ${tbl}`);
    await pool.query(`
      CREATE TRIGGER trg_no_delete_${tbl}
      BEFORE DELETE ON ${tbl}
      FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();
    `);
  }

  // 10. Change users.cccd to TEXT for AES-256-GCM ciphertext storage
  await pool.query(`ALTER TABLE users ALTER COLUMN cccd TYPE TEXT`);

  console.log('[Migrate] Applied idempotent schema upgrades & triggers.');
}

async function migratePlaintextCccd(pool) {
  const { encryptCccd, isEncryptedCccd } = require('../utils/crypto');

  // Migrate users.cccd
  const userRows = await pool.query(`SELECT id, cccd FROM users WHERE cccd IS NOT NULL AND cccd <> ''`);
  let usersMigrated = 0;
  for (const row of userRows.rows) {
    if (!isEncryptedCccd(row.cccd)) {
      await pool.query(`UPDATE users SET cccd = $2 WHERE id = $1`, [row.id, encryptCccd(row.cccd)]);
      usersMigrated++;
    }
  }

  // Migrate bookings.tenant_info_json.cccd
  const bkRows = await pool.query(`SELECT id, tenant_info_json FROM bookings WHERE tenant_info_json IS NOT NULL AND tenant_info_json ? 'cccd'`);
  let bookingsMigrated = 0;
  for (const row of bkRows.rows) {
    const info = row.tenant_info_json || {};
    if (info.cccd && !isEncryptedCccd(String(info.cccd))) {
      const updated = { ...info, cccd: encryptCccd(String(info.cccd)) };
      await pool.query(`UPDATE bookings SET tenant_info_json = $2::jsonb WHERE id = $1`, [row.id, JSON.stringify(updated)]);
      bookingsMigrated++;
    }
  }
  console.log(`[Migrate] Encrypted legacy CCCD records: users=${usersMigrated}, bookings=${bookingsMigrated}.`);
}

async function ensureLeastPrivilegeAppRole(pool, { dbName, adminUser, appUser, appPassword }) {
  const roleRes = await pool.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [appUser]);
  const appIdent = quoteIdent(appUser);
  const adminIdent = quoteIdent(adminUser);
  const dbIdent = quoteIdent(dbName);
  const pwdLit = quoteLiteral(appPassword);

  if (roleRes.rowCount === 0) {
    await pool.query(`CREATE ROLE ${appIdent} NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT LOGIN PASSWORD ${pwdLit}`);
    console.log(`[Migrate] Created least-privilege role ${appUser}.`);
  } else {
    await pool.query(`ALTER ROLE ${appIdent} NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT LOGIN PASSWORD ${pwdLit}`);
    console.log(`[Migrate] Updated least-privilege role ${appUser}.`);
  }

  // Ensure PUBLIC cannot create objects in schema public
  await pool.query(`REVOKE CREATE ON SCHEMA public FROM PUBLIC`);
  await pool.query(`REVOKE ALL PRIVILEGES ON DATABASE ${dbIdent} FROM ${appIdent}`);
  await pool.query(`REVOKE ALL PRIVILEGES ON SCHEMA public FROM ${appIdent}`);
  await pool.query(`REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM ${appIdent}`);
  await pool.query(`REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM ${appIdent}`);

  // Grant minimum runtime permissions
  await pool.query(`GRANT CONNECT ON DATABASE ${dbIdent} TO ${appIdent}`);
  await pool.query(`GRANT USAGE ON SCHEMA public TO ${appIdent}`);
  await pool.query(`GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO ${appIdent}`);
  await pool.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${appIdent}`);

  // Only allow DELETE on users/bookings (for UserDB.softOrHardDeleteTenant)
  await pool.query(`GRANT DELETE ON TABLE users, bookings TO ${appIdent}`);

  // Explicitly block DELETE & TRUNCATE on financial/audit tables
  await pool.query(`REVOKE DELETE, TRUNCATE ON TABLE invoices, invoice_items, payments, utility_readings, staff_salaries, cashflow_entries FROM ${appIdent}`);

  // Ensure default privileges for any future tables created by admin
  await pool.query(`ALTER DEFAULT PRIVILEGES FOR ROLE ${adminIdent} IN SCHEMA public GRANT SELECT, INSERT, UPDATE ON TABLES TO ${appIdent}`);
  await pool.query(`ALTER DEFAULT PRIVILEGES FOR ROLE ${adminIdent} IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO ${appIdent}`);

  // Verify ownership stays with admin
  const ownedRes = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM pg_tables WHERE schemaname = 'public' AND tableowner = $1`,
    [appUser]
  );
  console.log(`[Migrate] Least-privilege grants applied. Tables owned by ${appUser}: ${ownedRes.rows[0].cnt}`);
}

async function main() {
  const host = process.env.PG_HOST || '127.0.0.1';
  const port = Number(process.env.PG_PORT || 5433);
  const database = process.env.PG_DATABASE || 'phongtrox';
  const adminUser = requireEnv('PG_ADMIN_USER');
  const adminPassword = requireEnv('PG_ADMIN_PASSWORD');
  const appUser = requireEnv('PG_APP_USER');
  const appPassword = requireEnv('PG_APP_PASSWORD');

  const pool = new Pool({ host, port, database, user: adminUser, password: adminPassword });
  try {
    await pool.query('SELECT 1');
    await ensureSchemaUpgrades(pool);
    await migratePlaintextCccd(pool);
    await ensureLeastPrivilegeAppRole(pool, { dbName: database, adminUser, appUser, appPassword });
    console.log('[Migrate] Done.');
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Migrate Fatal]', err.message);
    process.exit(1);
  });
}

module.exports = { ensureSchemaUpgrades, ensureLeastPrivilegeAppRole };

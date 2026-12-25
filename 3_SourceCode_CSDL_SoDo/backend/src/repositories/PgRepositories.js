const { pgPool } = require('../config/databases');
const { encryptCccd } = require('../utils/crypto');

class UserDB {
  static async findByUsername(username, client = pgPool) {
    const { rows } = await client.query('SELECT * FROM users WHERE username = $1 AND is_deleted = FALSE', [username]);
    return rows[0] || null;
  }

  static async findByPhone(phone, client = pgPool) {
    if (!phone) return null;
    const normalized = String(phone).replace(/\D/g, '');
    const { rows } = await client.query(
      `SELECT * FROM users WHERE is_deleted = FALSE AND regexp_replace(COALESCE(phone, ''), '\\D', '', 'g') = $1 LIMIT 1`,
      [normalized]
    );
    return rows[0] || null;
  }

  static async updatePassword(id, password_hash, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE users SET password_hash = $2 WHERE id = $1 AND is_deleted = FALSE
       RETURNING id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active, created_at`,
      [id, password_hash]
    );
    return rows[0] || null;
  }

  static async setActive(id, is_active, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE users SET is_active = $2 WHERE id = $1 AND is_deleted = FALSE
       RETURNING id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active, created_at`,
      [id, Boolean(is_active)]
    );
    return rows[0] || null;
  }

  static async updateManagedFloor(id, managed_floor, client = pgPool) {
    const val = managed_floor == null || managed_floor === '' ? null : Number(managed_floor);
    const { rows } = await client.query(
      `UPDATE users SET managed_floor = $2 WHERE id = $1 AND is_deleted = FALSE
       RETURNING id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active, created_at`,
      [id, val]
    );
    return rows[0] || null;
  }

  static async updatePermissions(id, permissions, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE users SET permissions = $2::jsonb WHERE id = $1 AND is_deleted = FALSE
       RETURNING id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active, created_at`,
      [id, JSON.stringify(permissions || {})]
    );
    return rows[0] || null;
  }

  static async findStaffByFloor(floor, client = pgPool) {
    const { rows } = await client.query(
      `SELECT id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active
       FROM users
       WHERE role = 'staff' AND is_active = TRUE AND is_deleted = FALSE AND managed_floor = $1
       ORDER BY id ASC LIMIT 1`,
      [Number(floor)]
    );
    return rows[0] || null;
  }

  static async findById(id, client = pgPool) {
    const { rows } = await client.query(
      'SELECT id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active, is_deleted, created_at FROM users WHERE id = $1 AND is_deleted = FALSE',
      [id]
    );
    return rows[0] || null;
  }

  static async listAll() {
    const { rows } = await pgPool.query(
      'SELECT id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active, created_at FROM users WHERE is_deleted = FALSE ORDER BY role ASC, managed_floor ASC NULLS LAST, id ASC'
    );
    return rows;
  }

  static async listByRole(role) {
    const { rows } = await pgPool.query(
      'SELECT id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active FROM users WHERE role = $1 AND is_active = TRUE AND is_deleted = FALSE ORDER BY managed_floor ASC NULLS LAST, id ASC',
      [role]
    );
    return rows;
  }

  static async create({ username, password_hash, full_name, phone, email, cccd, role, managed_floor = null, base_salary = 7000000, permissions = {} }, client = pgPool) {
    const encCccd = cccd ? encryptCccd(cccd) : null;
    const { rows } = await client.query(
      `INSERT INTO users (username, password_hash, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
       RETURNING id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active, created_at`,
      [username, password_hash, full_name, phone || null, email || null, encCccd, role, managed_floor, Number(base_salary || 0), JSON.stringify(permissions || {})]
    );
    return rows[0];
  }

  static async update(id, { full_name, phone, email, cccd, is_active, managed_floor, base_salary }) {
    const cleanCccd = (cccd === undefined || cccd === null || String(cccd).trim() === '' || String(cccd).includes('*'))
      ? null
      : encryptCccd(cccd);
    const { rows } = await pgPool.query(
      `UPDATE users
       SET full_name = COALESCE($2, full_name),
           phone = COALESCE($3, phone),
           email = COALESCE($4, email),
           cccd = COALESCE($5, cccd),
           is_active = COALESCE($6, is_active),
           managed_floor = COALESCE($7, managed_floor),
           base_salary = COALESCE($8, base_salary)
       WHERE id = $1 AND is_deleted = FALSE
       RETURNING id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active, created_at`,
      [id, full_name, phone, email, cleanCccd, is_active, managed_floor ?? null, base_salary != null ? Number(base_salary) : null]
    );
    return rows[0] || null;
  }

  static async softOrHardDeleteTenant(id, client = pgPool) {
    const [cRes, iRes, pRes, tRes] = await Promise.all([
      client.query('SELECT COUNT(*)::int AS cnt FROM contracts WHERE tenant_id = $1', [id]),
      client.query('SELECT COUNT(*)::int AS cnt FROM invoices WHERE tenant_id = $1', [id]),
      client.query('SELECT COUNT(*)::int AS cnt FROM payments WHERE tenant_id = $1', [id]),
      client.query('SELECT COUNT(*)::int AS cnt FROM maintenance_tickets WHERE tenant_id = $1', [id]),
    ]);
    const hasHistory = (cRes.rows[0].cnt + iRes.rows[0].cnt + pRes.rows[0].cnt + tRes.rows[0].cnt) > 0;

    // Release any held rooms from pending bookings owned by this tenant
    const bkRes = await client.query(`SELECT id, room_id, status FROM bookings WHERE tenant_id = $1`, [id]);
    for (const bk of bkRes.rows) {
      if (['CHO_DUYET', 'KHACH_CHOT_PHONG', 'CHO_CHU_DONG_DAU'].includes(bk.status)) {
        await client.query(`UPDATE rooms SET status = 'TRONG', updated_at = NOW() WHERE id = $1 AND status = 'DANG_GIU_CHO'`, [bk.room_id]);
      }
    }

    if (!hasHistory) {
      await client.query(`DELETE FROM bookings WHERE tenant_id = $1`, [id]);
      await client.query(`DELETE FROM users WHERE id = $1`, [id]);
      return { mode: 'HARD_DELETED' };
    }
    await client.query(
      `UPDATE bookings SET status = 'HUY', cancel_reason = 'Tài khoản khách đã bị xóa'
       WHERE tenant_id = $1 AND status IN ('CHO_DUYET', 'KHACH_CHOT_PHONG', 'CHO_CHU_DONG_DAU')`,
      [id]
    );
    await client.query(
      `UPDATE users
       SET is_deleted = TRUE,
           is_active = FALSE,
           deleted_at = NOW(),
           username = username || '_del_' || id,
           phone = NULL
       WHERE id = $1`,
      [id]
    );
    return { mode: 'SOFT_DELETED' };
  }
}

class RoomDB {
  static async listAll({ status, maxPrice, floor } = {}) {
    const params = [];
    const where = [];
    if (status && status !== 'ALL') {
      params.push(status);
      where.push(`r.status = $${params.length}`);
    }
    if (maxPrice && Number(maxPrice) > 0) {
      params.push(Number(maxPrice));
      where.push(`r.base_rent <= $${params.length}`);
    }
    if (floor != null && floor !== '') {
      params.push(Number(floor));
      where.push(`r.floor = $${params.length}`);
    }
    const sql = `
      SELECT r.*,
        ROUND(EXTRACT(EPOCH FROM (NOW() - r.preparing_since)) / 3600.0, 1) AS preparing_hours
      FROM rooms r
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY r.floor ASC, r.room_code ASC
    `;
    const { rows } = await pgPool.query(sql, params);
    return rows;
  }

  static async findById(id, client = pgPool) {
    const { rows } = await client.query(
      `SELECT r.*, ROUND(EXTRACT(EPOCH FROM (NOW() - r.preparing_since)) / 3600.0, 1) AS preparing_hours
       FROM rooms r WHERE r.id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  static async updateStatus(id, status, { preparing_since = undefined, cleaning_evidence_key = undefined } = {}, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE rooms
       SET status = $2::VARCHAR,
           preparing_since = CASE
             WHEN $3::BOOLEAN THEN NOW()
             WHEN $2::VARCHAR <> 'DANG_CHUAN_BI' THEN NULL
             ELSE preparing_since
           END,
           cleaning_evidence_key = COALESCE($4, cleaning_evidence_key),
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, status, preparing_since === 'NOW', cleaning_evidence_key ?? null]
    );
    return rows[0] || null;
  }

  static async create({ room_code, room_name, floor, area_m2, base_rent, description, public_image_key, image_source_url }) {
    const { rows } = await pgPool.query(
      `INSERT INTO rooms (room_code, room_name, floor, area_m2, base_rent, status, description, public_image_key, image_source_url)
       VALUES ($1, $2, $3, $4, $5, 'TRONG', $6, $7, $8)
       RETURNING *`,
      [room_code, room_name, Number(floor || 1), Number(area_m2), Number(base_rent), description || '', public_image_key || null, image_source_url || null]
    );
    return rows[0];
  }

  static async update(id, { room_name, floor, area_m2, base_rent, description, public_image_key, image_source_url }) {
    const { rows } = await pgPool.query(
      `UPDATE rooms
       SET room_name = COALESCE($2, room_name),
           floor = COALESCE($3, floor),
           area_m2 = COALESCE($4, area_m2),
           base_rent = COALESCE($5, base_rent),
           description = COALESCE($6, description),
           public_image_key = COALESCE($7, public_image_key),
           image_source_url = COALESCE($8, image_source_url),
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, room_name, floor != null ? Number(floor) : null, area_m2 != null ? Number(area_m2) : null, base_rent != null ? Number(base_rent) : null, description, public_image_key, image_source_url || null]
    );
    return rows[0] || null;
  }

  static async getOverduePreparing(hours = 48) {
    const { rows } = await pgPool.query(
      `SELECT r.*, ROUND(EXTRACT(EPOCH FROM (NOW() - r.preparing_since)) / 3600.0, 1) AS preparing_hours
       FROM rooms r
       WHERE r.status = 'DANG_CHUAN_BI'
         AND r.preparing_since IS NOT NULL
         AND NOW() - r.preparing_since > ($1 || ' hours')::INTERVAL
       ORDER BY r.preparing_since ASC`,
      [String(hours)]
    );
    return rows;
  }
}

class ServicePriceDB {
  static async listAll(client = pgPool) {
    const { rows } = await client.query('SELECT * FROM service_prices ORDER BY id ASC');
    return rows;
  }

  static async update(id, { service_name, unit, unit_price, is_active, updated_by }) {
    const { rows } = await pgPool.query(
      `UPDATE service_prices
       SET service_name = COALESCE($2, service_name),
           unit = COALESCE($3, unit),
           unit_price = COALESCE($4, unit_price),
           is_active = COALESCE($5, is_active),
           updated_by = $6,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, service_name, unit, unit_price != null ? Number(unit_price) : null, is_active, updated_by]
    );
    return rows[0] || null;
  }
}

class BookingDB {
  static async listAll({ floor, status } = {}) {
    const params = [];
    const where = [];
    if (floor != null && floor !== '') {
      params.push(Number(floor));
      where.push(`r.floor = $${params.length}`);
    }
    if (status && status !== 'ALL') {
      params.push(status);
      where.push(`b.status = $${params.length}`);
    }
    const { rows } = await pgPool.query(
      `SELECT b.*, r.room_code, r.room_name, r.floor, r.area_m2, r.base_rent, r.status AS room_status,
              st.full_name AS assigned_staff_name, st.username AS assigned_staff_username,
              (ten.cccd IS NOT NULL AND ten.cccd <> '') AS tenant_has_cccd
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       LEFT JOIN users st ON st.id = b.assigned_staff_id
       LEFT JOIN users ten ON ten.id = b.tenant_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY CASE
         WHEN b.status = 'CHO_CHU_DONG_DAU' THEN 0
         WHEN b.status = 'CHO_DUYET' THEN 1
         WHEN b.status = 'KHACH_CHOT_PHONG' THEN 2
         ELSE 3 END, b.created_at DESC`,
      params
    );
    return rows;
  }

  static async findById(id, client = pgPool) {
    const { rows } = await client.query(
      `SELECT b.*, r.room_code, r.room_name, r.floor, r.area_m2, r.base_rent, r.status AS room_status,
              st.full_name AS assigned_staff_name
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       LEFT JOIN users st ON st.id = b.assigned_staff_id
       WHERE b.id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  static async create({ room_id, tenant_id = null, assigned_staff_id = null, guest_name, guest_phone, guest_email, visit_date, note }, client = pgPool) {
    const { rows } = await client.query(
      `INSERT INTO bookings (room_id, tenant_id, assigned_staff_id, guest_name, guest_phone, guest_email, visit_date, note, status, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'CHO_DUYET', NOW() + INTERVAL '48 hours')
       RETURNING *`,
      [room_id, tenant_id, assigned_staff_id, guest_name, guest_phone, guest_email || null, visit_date, note || '']
    );
    return rows[0];
  }

  static async countPendingByPhoneOrTenant({ phone, tenantId }, client = pgPool) {
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    const conds = [];
    const params = [];
    if (cleanPhone) {
      params.push(cleanPhone);
      conds.push(`regexp_replace(COALESCE(guest_phone, ''), '\\D', '', 'g') = $${params.length}`);
    }
    if (tenantId != null) {
      params.push(Number(tenantId));
      conds.push(`tenant_id = $${params.length}`);
    }
    if (!conds.length) return 0;
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS cnt FROM bookings WHERE status IN ('CHO_DUYET', 'KHACH_CHOT_PHONG', 'CHO_CHU_DONG_DAU') AND (${conds.join(' OR ')})`,
      params
    );
    return rows[0]?.cnt || 0;
  }

  static async listByTenantOrPhone({ tenantId, phone }) {
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    const conds = [`b.tenant_id = $1`];
    const params = [Number(tenantId)];
    if (cleanPhone) {
      params.push(cleanPhone);
      conds.push(`regexp_replace(COALESCE(b.guest_phone, ''), '\\D', '', 'g') = $${params.length}`);
    }
    const { rows } = await pgPool.query(
      `SELECT b.*, r.room_code, r.room_name, r.base_rent, r.floor, r.area_m2, r.status AS room_status,
              st.full_name AS assigned_staff_name, st.phone AS assigned_staff_phone
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       LEFT JOIN users st ON st.id = b.assigned_staff_id
       WHERE ${conds.join(' OR ')}
       ORDER BY b.created_at DESC`,
      params
    );
    return rows;
  }

  static async markViewingConfirmed(id, { viewing_note, staffId }, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE bookings
       SET status = 'KHACH_CHOT_PHONG',
           viewing_note = $2,
           viewed_at = NOW(),
           processed_by = $3
       WHERE id = $1
       RETURNING *`,
      [id, viewing_note || 'Khách đã xem phòng và đồng ý chốt thuê', staffId]
    );
    return rows[0] || null;
  }

  static async submitTenantInfo(id, { tenantId, tenant_info_json }, client = pgPool) {
    const safeInfo = { ...(tenant_info_json || {}) };
    if (safeInfo.cccd) safeInfo.cccd = encryptCccd(safeInfo.cccd);
    const { rows } = await client.query(
      `UPDATE bookings
       SET status = 'CHO_CHU_DONG_DAU',
           tenant_id = COALESCE(tenant_id, $2),
           tenant_info_json = $3::jsonb,
           submitted_info_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, tenantId, JSON.stringify(safeInfo)]
    );
    return rows[0] || null;
  }

  static async expireStale(client = pgPool) {
    const { rows } = await client.query(
      `UPDATE bookings
       SET status = 'HUY',
           cancel_reason = COALESCE(cancel_reason, 'Tự động hủy do quá 48 giờ chưa xác nhận')
       WHERE status = 'CHO_DUYET'
         AND COALESCE(expires_at, created_at + INTERVAL '48 hours') < NOW()
       RETURNING *`
    );
    return rows;
  }

  static async cancelByTenant(id, reason, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE bookings
       SET status = 'HUY',
           cancel_reason = $2
       WHERE id = $1
       RETURNING *`,
      [id, reason || 'Khách thuê tự hủy giữ chỗ']
    );
    return rows[0] || null;
  }

  static async countPendingByRoom(roomId, client = pgPool) {
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS cnt FROM bookings WHERE room_id = $1 AND status IN ('CHO_DUYET', 'KHACH_CHOT_PHONG', 'CHO_CHU_DONG_DAU')`,
      [roomId]
    );
    return rows[0]?.cnt || 0;
  }

  static async updateStatus(id, status, processed_by, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE bookings SET status = $2, processed_by = $3 WHERE id = $1 RETURNING *`,
      [id, status, processed_by]
    );
    return rows[0] || null;
  }
}

class ContractDB {
  static async listAll() {
    const { rows } = await pgPool.query(
      `SELECT c.*, r.room_code, r.room_name, r.floor, r.status AS room_status,
              u.full_name AS tenant_name, u.phone AS tenant_phone, u.email AS tenant_email, u.cccd AS tenant_cccd,
              s.full_name AS staff_name,
              stmp.full_name AS stamped_by_name,
              (c.end_date - CURRENT_DATE)::int AS days_remaining
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN users u ON u.id = c.tenant_id
       JOIN users s ON s.id = c.staff_id
       LEFT JOIN users stmp ON stmp.id = c.stamped_by
       ORDER BY CASE WHEN c.status = 'TERMINATED' THEN 1 ELSE 0 END, c.end_date ASC, c.created_at DESC`
    );
    return rows;
  }

  static async listActive() {
    const { rows } = await pgPool.query(
      `SELECT c.*, r.room_code, r.room_name, r.floor, u.full_name AS tenant_name, u.phone AS tenant_phone,
              (c.end_date - CURRENT_DATE)::int AS days_remaining
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN users u ON u.id = c.tenant_id
       WHERE c.status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED', 'CHECKOUT_PENDING_APPROVAL')
       ORDER BY r.room_code ASC`
    );
    return rows;
  }

  static async listActiveWithDebt() {
    const { rows } = await pgPool.query(
      `SELECT c.*, r.room_code, r.room_name, r.floor, u.full_name AS tenant_name, u.phone AS tenant_phone,
              (c.end_date - CURRENT_DATE)::int AS days_remaining,
              req_u.full_name AS checkout_requested_by_name,
              COALESCE((
                SELECT SUM(i.total_amount) FROM invoices i
                WHERE i.contract_id = c.id AND i.status IN ('CHO_THANH_TOAN', 'QUA_HAN')
              ), 0) AS unpaid_debt_live,
              COALESCE((
                SELECT COUNT(*)::int FROM invoices i
                WHERE i.contract_id = c.id AND i.status IN ('CHO_THANH_TOAN', 'QUA_HAN')
              ), 0) AS unpaid_count,
              COALESCE((
                SELECT COUNT(*)::int FROM invoices i
                WHERE i.contract_id = c.id AND i.status = 'CHO_DOI_SOAT'
              ), 0) AS pending_reconcile_count
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN users u ON u.id = c.tenant_id
       LEFT JOIN users req_u ON req_u.id = c.checkout_requested_by
       WHERE c.status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED', 'CHECKOUT_PENDING_APPROVAL')
       ORDER BY CASE WHEN c.status = 'CHECKOUT_PENDING_APPROVAL' THEN 0 ELSE 1 END, r.room_code ASC`
    );
    return rows;
  }

  static async listByTenant(tenantId) {
    const { rows } = await pgPool.query(
      `SELECT c.*, r.room_code, r.room_name, r.area_m2, r.floor, r.status AS room_status,
              s.full_name AS staff_name,
              (c.end_date - CURRENT_DATE)::int AS days_remaining
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN users s ON s.id = c.staff_id
       WHERE c.tenant_id = $1
       ORDER BY c.created_at DESC`,
      [tenantId]
    );
    return rows;
  }

  static async findById(id, client = pgPool) {
    const { rows } = await client.query(
      `SELECT c.*, r.room_code, r.room_name, r.status AS room_status,
              u.full_name AS tenant_name, u.phone AS tenant_phone, u.email AS tenant_email
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN users u ON u.id = c.tenant_id
       WHERE c.id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  static async create(data, client = pgPool) {
    const { rows } = await client.query(
      `INSERT INTO contracts
       (contract_code, room_id, tenant_id, staff_id, stamped_by, stamped_at, booking_id, start_date, end_date, monthly_rent, deposit_amount, status, checkin_evidence_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'ACTIVE',$12)
       RETURNING *`,
      [
        data.contract_code, data.room_id, data.tenant_id, data.staff_id,
        data.stamped_by || data.staff_id, data.stamped_at || new Date(),
        data.booking_id || null, data.start_date, data.end_date,
        Number(data.monthly_rent), Number(data.deposit_amount), data.checkin_evidence_key || null,
      ]
    );
    return rows[0];
  }

  static async updateRequest(id, status, requested_date, request_reason, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE contracts
       SET status = $2, requested_date = $3, request_reason = $4
       WHERE id = $1
       RETURNING *`,
      [id, status, requested_date || null, request_reason || '']
    );
    return rows[0] || null;
  }

  static async terminate(id, { checkout_evidence_key, damage_fee, external_cleaning_fee, unpaid_debt = 0, deposit_refund, tenant_owe_more = 0, checkout_note = '' }, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE contracts
       SET status = 'TERMINATED',
           checkout_evidence_key = COALESCE($2, checkout_evidence_key),
           damage_fee = $3,
           external_cleaning_fee = $4,
           unpaid_debt = $5,
           deposit_refund = $6,
           tenant_owe_more = $7,
           checkout_note = COALESCE(NULLIF($8, ''), checkout_note),
           terminated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        checkout_evidence_key || null,
        Number(damage_fee || 0),
        Number(external_cleaning_fee || 0),
        Number(unpaid_debt || 0),
        Math.max(0, Number(deposit_refund || 0)),
        Math.max(0, Number(tenant_owe_more || 0)),
        checkout_note || '',
      ]
    );
    return rows[0] || null;
  }

  static async markCheckoutPendingApproval(id, { checkout_evidence_key, damage_fee, external_cleaning_fee, unpaid_debt = 0, deposit_refund, tenant_owe_more = 0, checkout_requested_by, checkout_note = '' }, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE contracts
       SET status = 'CHECKOUT_PENDING_APPROVAL',
           checkout_evidence_key = $2,
           damage_fee = $3,
           external_cleaning_fee = $4,
           unpaid_debt = $5,
           deposit_refund = $6,
           tenant_owe_more = $7,
           checkout_requested_by = $8,
           checkout_note = $9
       WHERE id = $1
       RETURNING *`,
      [
        id,
        checkout_evidence_key || null,
        Number(damage_fee || 0),
        Number(external_cleaning_fee || 0),
        Number(unpaid_debt || 0),
        Math.max(0, Number(deposit_refund || 0)),
        Math.max(0, Number(tenant_owe_more || 0)),
        checkout_requested_by || null,
        checkout_note || '',
      ]
    );
    return rows[0] || null;
  }

  static async rejectCheckoutPending(id, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE contracts
       SET status = 'ACTIVE',
           checkout_evidence_key = NULL,
           damage_fee = 0,
           external_cleaning_fee = 0,
           unpaid_debt = 0,
           deposit_refund = NULL,
           tenant_owe_more = 0,
           checkout_requested_by = NULL,
           checkout_note = NULL
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    return rows[0] || null;
  }

  static async extendContract(id, { new_end_date, approved }, client = pgPool) {
    if (approved) {
      const { rows } = await client.query(
        `UPDATE contracts
         SET end_date = $2,
             status = 'ACTIVE',
             requested_date = NULL,
             request_reason = NULL
         WHERE id = $1
         RETURNING *`,
        [id, new_end_date]
      );
      return rows[0] || null;
    }
    const { rows } = await client.query(
      `UPDATE contracts
       SET status = 'ACTIVE',
           requested_date = NULL,
           request_reason = NULL
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    return rows[0] || null;
  }
}

class UtilityReadingDB {
  static async listAll({ floor } = {}) {
    const params = [];
    const where = [];
    if (floor != null && floor !== '') {
      params.push(Number(floor));
      where.push(`r.floor = $${params.length}`);
    }
    const { rows } = await pgPool.query(
      `SELECT ur.*, r.room_code, r.floor, u.full_name AS recorded_by_name
       FROM utility_readings ur
       JOIN rooms r ON r.id = ur.room_id
       JOIN users u ON u.id = ur.recorded_by
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY ur.billing_month DESC, r.room_code ASC`,
      params
    );
    return rows;
  }

  static async findLatestByRoom(roomId, client = pgPool) {
    const { rows } = await client.query(
      `SELECT * FROM utility_readings WHERE room_id = $1 ORDER BY billing_month DESC, id DESC LIMIT 1`,
      [roomId]
    );
    return rows[0] || null;
  }

  static async create(data, client = pgPool) {
    const { rows } = await client.query(
      `INSERT INTO utility_readings
       (room_id, contract_id, billing_month, old_electric, new_electric, old_water, new_water, meter_photo_key, recorded_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [
        data.room_id, data.contract_id, data.billing_month,
        Number(data.old_electric), Number(data.new_electric),
        Number(data.old_water), Number(data.new_water),
        data.meter_photo_key, data.recorded_by,
      ]
    );
    return rows[0];
  }
}

class InvoiceDB {
  static async listAll({ status, tenantId, floor } = {}) {
    const params = [];
    const where = [];
    if (status && status !== 'ALL') {
      params.push(status);
      where.push(`i.status = $${params.length}`);
    }
    if (tenantId != null) {
      params.push(tenantId);
      where.push(`i.tenant_id = $${params.length}`);
    }
    if (floor != null && floor !== '') {
      params.push(Number(floor));
      where.push(`r.floor = $${params.length}`);
    }
    const { rows } = await pgPool.query(
      `SELECT i.*, r.room_code, r.room_name, r.floor, u.full_name AS tenant_name,
              ur.old_electric, ur.new_electric, ur.old_water, ur.new_water, ur.meter_photo_key
       FROM invoices i
       JOIN rooms r ON r.id = i.room_id
       JOIN users u ON u.id = i.tenant_id
       LEFT JOIN utility_readings ur ON ur.id = i.utility_reading_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY i.billing_month DESC, i.id DESC`,
      params
    );

    if (!rows.length) return [];
    const ids = rows.map((x) => x.id);
    const itemsRes = await pgPool.query(
      'SELECT * FROM invoice_items WHERE invoice_id = ANY($1::int[]) ORDER BY id ASC',
      [ids]
    );
    const payRes = await pgPool.query(
      'SELECT * FROM payments WHERE invoice_id = ANY($1::int[]) ORDER BY submitted_at DESC',
      [ids]
    );
    return rows.map((inv) => ({
      ...inv,
      items: itemsRes.rows.filter((it) => it.invoice_id === inv.id),
      payments: payRes.rows.filter((p) => p.invoice_id === inv.id),
    }));
  }

  static async findById(id, client = pgPool) {
    const { rows } = await client.query(
      `SELECT i.*, r.room_code, r.floor, u.full_name AS tenant_name,
              ur.old_electric, ur.new_electric, ur.old_water, ur.new_water, ur.meter_photo_key
       FROM invoices i
       JOIN rooms r ON r.id = i.room_id
       JOIN users u ON u.id = i.tenant_id
       LEFT JOIN utility_readings ur ON ur.id = i.utility_reading_id
       WHERE i.id = $1`,
      [id]
    );
    if (!rows.length) return null;
    const inv = rows[0];
    const items = await client.query('SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY id ASC', [id]);
    const payments = await client.query('SELECT * FROM payments WHERE invoice_id = $1 ORDER BY submitted_at DESC', [id]);
    return { ...inv, items: items.rows, payments: payments.rows };
  }

  static async create(data, client = pgPool) {
    const { rows } = await client.query(
      `INSERT INTO invoices
       (invoice_code, contract_id, room_id, tenant_id, utility_reading_id, billing_month, due_date, total_amount, status, issued_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        data.invoice_code, data.contract_id, data.room_id, data.tenant_id,
        data.utility_reading_id || null, data.billing_month, data.due_date,
        Number(data.total_amount), data.status || 'CHO_THANH_TOAN', data.issued_by,
      ]
    );
    return rows[0];
  }

  static async addItem(invoiceId, item, client = pgPool) {
    const { rows } = await client.query(
      `INSERT INTO invoice_items (invoice_id, item_type, description, quantity, unit_price, amount)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [invoiceId, item.item_type, item.description, Number(item.quantity), Number(item.unit_price), Number(item.amount)]
    );
    return rows[0];
  }

  static async updateStatus(id, status, { paid_at = false, payment_method = null } = {}, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE invoices
       SET status = $2::VARCHAR,
           paid_at = CASE WHEN $3::BOOLEAN THEN NOW() ELSE paid_at END,
           payment_method = COALESCE($4::VARCHAR, payment_method)
       WHERE id = $1
       RETURNING *`,
      [id, status, paid_at, payment_method]
    );
    return rows[0] || null;
  }

  static async markReminded(id, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE invoices
       SET remind_count = COALESCE(remind_count, 0) + 1,
           last_reminded_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    return rows[0] || null;
  }

  static async markOverdue(client = pgPool) {
    const { rows } = await client.query(
      `UPDATE invoices
       SET status = 'QUA_HAN'
       WHERE status = 'CHO_THANH_TOAN' AND due_date < CURRENT_DATE
       RETURNING *`
    );
    return rows;
  }

  static async findUnsettledByContract(contractId, client = pgPool) {
    const { rows } = await client.query(
      `SELECT * FROM invoices
       WHERE contract_id = $1 AND status IN ('CHO_THANH_TOAN', 'QUA_HAN', 'CHO_DOI_SOAT')
       ORDER BY billing_month ASC, id ASC`,
      [contractId]
    );
    return rows;
  }

  static async voidInvoice(id, { void_reason, voided_by }, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE invoices
       SET status = 'DA_HUY',
           void_reason = $2,
           voided_by = $3,
           voided_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, void_reason, voided_by]
    );
    return rows[0] || null;
  }
}

class PaymentDB {
  static async findById(id, client = pgPool) {
    const { rows } = await client.query(
      `SELECT p.*, i.invoice_code, i.room_id, r.room_code, r.floor, i.status AS invoice_status
       FROM payments p
       JOIN invoices i ON i.id = p.invoice_id
       JOIN rooms r ON r.id = i.room_id
       WHERE p.id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  static async create(data, client = pgPool) {
    const { rows } = await client.query(
      `INSERT INTO payments (invoice_id, tenant_id, amount, payment_method, transaction_ref, receipt_image_key, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [
        data.invoice_id,
        data.tenant_id,
        Number(data.amount),
        data.payment_method || 'ONLINE',
        data.transaction_ref || null,
        data.receipt_image_key || null,
        data.status || 'CHO_DOI_SOAT',
      ]
    );
    return rows[0];
  }

  static async reconcile(id, { status, reconciled_by, reconcile_note }, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE payments
       SET status = $2, reconciled_by = $3, reconcile_note = $4, reconciled_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, status, reconciled_by, reconcile_note || '']
    );
    return rows[0] || null;
  }
}

class MaintenanceTicketDB {
  static async listAll({ status, tenantId, technicianId, floor } = {}) {
    const params = [];
    const where = [];
    if (status && status !== 'ALL') {
      params.push(status);
      where.push(`t.status = $${params.length}`);
    }
    if (tenantId != null) {
      params.push(tenantId);
      where.push(`t.tenant_id = $${params.length}`);
    }
    if (technicianId != null) {
      params.push(technicianId);
      where.push(`t.technician_id = $${params.length}`);
    }
    if (floor != null && floor !== '') {
      params.push(Number(floor));
      where.push(`r.floor = $${params.length}`);
    }
    const { rows } = await pgPool.query(
      `SELECT t.*, r.room_code, r.room_name, r.floor,
              ten.full_name AS tenant_name,
              tech.full_name AS technician_name,
              st.full_name AS staff_name
       FROM maintenance_tickets t
       JOIN rooms r ON r.id = t.room_id
       JOIN users ten ON ten.id = t.tenant_id
       LEFT JOIN users tech ON tech.id = t.technician_id
       LEFT JOIN users st ON st.id = t.assigned_staff_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY t.created_at DESC`,
      params
    );
    return rows;
  }

  static async findById(id, client = pgPool) {
    const { rows } = await client.query(
      `SELECT t.*, r.room_code, r.room_name, r.floor,
              ten.full_name AS tenant_name,
              tech.full_name AS technician_name
       FROM maintenance_tickets t
       JOIN rooms r ON r.id = t.room_id
       JOIN users ten ON ten.id = t.tenant_id
       LEFT JOIN users tech ON tech.id = t.technician_id
       WHERE t.id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  static async create(data, client = pgPool) {
    const status = data.status || 'MOI_TAO';
    const { rows } = await client.query(
      `INSERT INTO maintenance_tickets
       (ticket_code, room_id, contract_id, tenant_id, assigned_staff_id, technician_id, title, description, priority, status, issue_photo_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        data.ticket_code,
        data.room_id,
        data.contract_id || null,
        data.tenant_id,
        data.assigned_staff_id || null,
        data.technician_id || null,
        data.title,
        data.description,
        data.priority || 'TRUNG_BINH',
        status,
        data.issue_photo_key || null,
      ]
    );
    return rows[0];
  }

  static async assign(id, { assigned_staff_id, technician_id }, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE maintenance_tickets
       SET assigned_staff_id = $2, technician_id = $3, status = 'DA_PHAN_CONG', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, assigned_staff_id, technician_id]
    );
    return rows[0] || null;
  }

  static async submitQuote(id, { estimated_cost, cost_bearer }, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE maintenance_tickets
       SET estimated_cost = $2, cost_bearer = $3, status = 'CHO_DUYET_CHI_PHI', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, Number(estimated_cost), cost_bearer]
    );
    return rows[0] || null;
  }

  static async startWork(id, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE maintenance_tickets SET status = 'DANG_XU_LY', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    return rows[0] || null;
  }

  static async approveCost(id, { approved, cost_bearer, approved_cost }, client = pgPool) {
    const nextStatus = approved ? 'DANG_XU_LY' : 'TU_CHOI';
    const { rows } = await client.query(
      `UPDATE maintenance_tickets
       SET status = $2,
           cost_bearer = $3,
           approved_cost = $4,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, nextStatus, cost_bearer, approved ? Number(approved_cost || 0) : 0]
    );
    return rows[0] || null;
  }

  static async complete(id, { completion_photo_key }, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE maintenance_tickets
       SET status = 'CHO_NHAN_VIEN_DUYET',
           completion_photo_key = $2,
           completed_at = NOW(),
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, completion_photo_key]
    );
    return rows[0] || null;
  }

  static async staffApproveCompletion(id, { approved, staffId, note }, client = pgPool) {
    if (approved) {
      const { rows } = await client.query(
        `UPDATE maintenance_tickets
         SET status = 'HOAN_THANH',
             approved_completion_by = $2,
             approved_completion_note = $3,
             confirmed_at = NOW(),
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id, staffId, note || '']
      );
      return rows[0] || null;
    }
    const { rows } = await client.query(
      `UPDATE maintenance_tickets
       SET status = 'DANG_XU_LY',
           approved_completion_by = $2,
           approved_completion_note = $3,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, staffId, note || 'Yêu cầu thợ sửa chữa lại']
    );
    return rows[0] || null;
  }

  static async confirm(id, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE maintenance_tickets
       SET status = 'HOAN_THANH',
           confirmed_at = NOW(),
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    return rows[0] || null;
  }

  static async findUnbilledTenantCharges(roomId, client = pgPool) {
    const { rows } = await client.query(
      `SELECT * FROM maintenance_tickets
       WHERE room_id = $1
         AND status = 'HOAN_THANH'
         AND cost_bearer = 'tenant'
         AND approved_cost > 0
         AND billed_invoice_id IS NULL`,
      [roomId]
    );
    return rows;
  }

  static async markBilled(ticketIds, invoiceId, client = pgPool) {
    if (!ticketIds.length) return;
    await client.query(
      `UPDATE maintenance_tickets SET billed_invoice_id = $2, updated_at = NOW() WHERE id = ANY($1::int[])`,
      [ticketIds, invoiceId]
    );
  }

  static async unbillByInvoice(invoiceId, client = pgPool) {
    await client.query(
      `UPDATE maintenance_tickets SET billed_invoice_id = NULL, updated_at = NOW() WHERE billed_invoice_id = $1`,
      [invoiceId]
    );
  }
}

class StaffTaskDB {
  static async listAll({ assigned_to } = {}) {
    const params = [];
    const where = [];
    if (assigned_to != null) {
      params.push(assigned_to);
      where.push(`st.assigned_to = $${params.length}`);
    }
    const { rows } = await pgPool.query(
      `SELECT st.*, r.room_code, a.full_name AS assigned_to_name, c.full_name AS created_by_name
       FROM staff_tasks st
       LEFT JOIN rooms r ON r.id = st.room_id
       JOIN users a ON a.id = st.assigned_to
       JOIN users c ON c.id = st.created_by
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY st.due_date ASC, st.id DESC`,
      params
    );
    return rows;
  }

  static async findById(id) {
    const { rows } = await pgPool.query('SELECT * FROM staff_tasks WHERE id = $1', [id]);
    return rows[0] || null;
  }

  static async create(data) {
    const { rows } = await pgPool.query(
      `INSERT INTO staff_tasks (task_code, title, description, room_id, assigned_to, created_by, due_date, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'CHUA_LAM')
       RETURNING *`,
      [data.task_code, data.title, data.description || '', data.room_id || null, data.assigned_to, data.created_by, data.due_date]
    );
    return rows[0];
  }

  static async updateStatus(id, { status, evidence_key }) {
    const { rows } = await pgPool.query(
      `UPDATE staff_tasks
       SET status = $2,
           evidence_key = COALESCE($3, evidence_key),
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, status, evidence_key || null]
    );
    return rows[0] || null;
  }

  static async reassign(id, assigned_to) {
    const { rows } = await pgPool.query(
      `UPDATE staff_tasks
       SET assigned_to = $2,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, assigned_to]
    );
    return rows[0] || null;
  }
}

class StaffSalaryDB {
  static async listByMonth(month) {
    const { rows } = await pgPool.query(
      `SELECT u.id AS staff_id, u.username, u.full_name, u.phone, u.managed_floor, u.base_salary AS default_base_salary,
              ss.id AS salary_id, ss.salary_month, ss.base_salary, ss.bonus, ss.deduction, ss.net_salary,
              ss.payment_method, COALESCE(ss.status, 'CHUA_TRA') AS status, ss.note, ss.paid_at,
              p.full_name AS paid_by_name
       FROM users u
       LEFT JOIN staff_salaries ss ON ss.staff_id = u.id AND ss.salary_month = $1
       LEFT JOIN users p ON p.id = ss.paid_by
       WHERE u.role = 'staff' AND u.is_deleted = FALSE
       ORDER BY u.managed_floor ASC NULLS LAST, u.id ASC`,
      [month]
    );
    return rows;
  }

  static async listByStaff(staffId) {
    const { rows } = await pgPool.query(
      `SELECT ss.*, p.full_name AS paid_by_name
       FROM staff_salaries ss
       LEFT JOIN users p ON p.id = ss.paid_by
       WHERE ss.staff_id = $1
       ORDER BY ss.salary_month DESC, ss.id DESC`,
      [staffId]
    );
    return rows;
  }

  static async paySalary({ staff_id, salary_month, base_salary, bonus, deduction, net_salary, payment_method, note, paid_by }, client = pgPool) {
    const { rows } = await client.query(
      `INSERT INTO staff_salaries (staff_id, salary_month, base_salary, bonus, deduction, net_salary, payment_method, status, note, paid_by, paid_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'DA_TRA',$8,$9,NOW())
       ON CONFLICT (staff_id, salary_month) DO UPDATE
       SET base_salary = EXCLUDED.base_salary,
           bonus = EXCLUDED.bonus,
           deduction = EXCLUDED.deduction,
           net_salary = EXCLUDED.net_salary,
           payment_method = EXCLUDED.payment_method,
           status = 'DA_TRA',
           note = EXCLUDED.note,
           paid_by = EXCLUDED.paid_by,
           paid_at = NOW()
       RETURNING *`,
      [staff_id, salary_month, Number(base_salary), Number(bonus), Number(deduction), Number(net_salary), payment_method || 'ONLINE', note || '', paid_by]
    );
    return rows[0];
  }
}

class CashflowDB {
  static async listAll({ entryType, floor, month, createdBy } = {}) {
    const params = [];
    const where = [];
    if (entryType && ['THU', 'CHI'].includes(entryType)) {
      params.push(entryType);
      where.push(`cf.entry_type = $${params.length}`);
    }
    if (floor != null && floor !== '') {
      params.push(Number(floor));
      where.push(`cf.floor = $${params.length}`);
    }
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      params.push(month);
      where.push(`to_char(cf.entry_date, 'YYYY-MM') = $${params.length}`);
    }
    if (createdBy != null) {
      params.push(Number(createdBy));
      where.push(`cf.created_by = $${params.length}`);
    }
    const { rows } = await pgPool.query(
      `SELECT cf.*, r.room_code, u.full_name AS created_by_name, u.role AS created_by_role
       FROM cashflow_entries cf
       LEFT JOIN rooms r ON r.id = cf.room_id
       JOIN users u ON u.id = cf.created_by
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY cf.entry_date DESC, cf.id DESC`,
      params
    );
    return rows;
  }

  static async create(data, client = pgPool) {
    const { rows } = await client.query(
      `INSERT INTO cashflow_entries
       (entry_code, entry_type, category, title, amount, payment_method, entry_date, floor, room_id, note, evidence_key, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        data.entry_code,
        data.entry_type,
        data.category,
        data.title,
        Number(data.amount),
        data.payment_method || 'CASH',
        data.entry_date,
        data.floor != null && data.floor !== '' ? Number(data.floor) : null,
        data.room_id != null && data.room_id !== '' ? Number(data.room_id) : null,
        data.note || '',
        data.evidence_key || null,
        data.created_by,
      ]
    );
    return rows[0];
  }

  static async getTotals({ month, floor } = {}) {
    const params = [];
    const where = [];
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      params.push(month);
      where.push(`to_char(entry_date, 'YYYY-MM') = $${params.length}`);
    }
    if (floor != null && floor !== '') {
      params.push(Number(floor));
      where.push(`floor = $${params.length}`);
    }
    const { rows } = await pgPool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN entry_type = 'THU' THEN amount ELSE 0 END), 0) AS total_thu,
         COALESCE(SUM(CASE WHEN entry_type = 'CHI' THEN amount ELSE 0 END), 0) AS total_chi,
         COUNT(*) FILTER (WHERE entry_type = 'THU')::int AS count_thu,
         COUNT(*) FILTER (WHERE entry_type = 'CHI')::int AS count_chi
       FROM cashflow_entries
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`,
      params
    );
    return {
      total_thu: Number(rows[0].total_thu || 0),
      total_chi: Number(rows[0].total_chi || 0),
      count_thu: Number(rows[0].count_thu || 0),
      count_chi: Number(rows[0].count_chi || 0),
    };
  }

  static async getMonthlyBreakdown(months = 6) {
    const { rows } = await pgPool.query(
      `WITH m AS (
         SELECT to_char(date_trunc('month', CURRENT_DATE) - (n || ' months')::interval, 'YYYY-MM') AS ym
         FROM generate_series(0, $1::int - 1) AS n
       )
       SELECT m.ym AS month,
              COALESCE((SELECT SUM(i.total_amount) FROM invoices i WHERE i.status = 'DA_THANH_TOAN' AND i.billing_month = m.ym), 0) AS invoice_income,
              COALESCE((SELECT SUM(cf.amount) FROM cashflow_entries cf WHERE cf.entry_type = 'THU' AND to_char(cf.entry_date, 'YYYY-MM') = m.ym), 0) AS cashflow_income,
              COALESCE((SELECT SUM(cf.amount) FROM cashflow_entries cf WHERE cf.entry_type = 'CHI' AND to_char(cf.entry_date, 'YYYY-MM') = m.ym), 0) AS cashflow_expense,
              COALESCE((SELECT SUM(ss.net_salary) FROM staff_salaries ss WHERE ss.status = 'DA_TRA' AND ss.salary_month = m.ym), 0) AS salary_expense
       FROM m
       ORDER BY m.ym ASC`,
      [Number(months)]
    );
    return rows.map((r) => ({
      month: r.month,
      income: Number(r.invoice_income || 0) + Number(r.cashflow_income || 0),
      expense: Number(r.cashflow_expense || 0) + Number(r.salary_expense || 0),
      invoice_income: Number(r.invoice_income || 0),
      cashflow_income: Number(r.cashflow_income || 0),
      cashflow_expense: Number(r.cashflow_expense || 0),
      salary_expense: Number(r.salary_expense || 0),
    }));
  }
}

module.exports = {
  UserDB,
  RoomDB,
  ServicePriceDB,
  BookingDB,
  ContractDB,
  UtilityReadingDB,
  InvoiceDB,
  PaymentDB,
  MaintenanceTicketDB,
  StaffTaskDB,
  StaffSalaryDB,
  CashflowDB,
};

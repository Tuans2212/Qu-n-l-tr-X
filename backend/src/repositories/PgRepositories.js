const { pgPool } = require('../config/databases');

class UserDB {
  static async findByUsername(username) {
    const { rows } = await pgPool.query('SELECT * FROM users WHERE username = $1', [username]);
    return rows[0] || null;
  }

  static async findById(id, client = pgPool) {
    const { rows } = await client.query(
      'SELECT id, username, full_name, phone, email, cccd, role, is_active, created_at FROM users WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  static async listAll() {
    const { rows } = await pgPool.query(
      'SELECT id, username, full_name, phone, email, cccd, role, is_active, created_at FROM users ORDER BY id ASC'
    );
    return rows;
  }

  static async listByRole(role) {
    const { rows } = await pgPool.query(
      'SELECT id, username, full_name, phone, email, cccd, role, is_active FROM users WHERE role = $1 AND is_active = TRUE ORDER BY id ASC',
      [role]
    );
    return rows;
  }

  static async create({ username, password_hash, full_name, phone, email, cccd, role }, client = pgPool) {
    const { rows } = await client.query(
      `INSERT INTO users (username, password_hash, full_name, phone, email, cccd, role)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, username, full_name, phone, email, cccd, role, is_active, created_at`,
      [username, password_hash, full_name, phone || null, email || null, cccd || null, role]
    );
    return rows[0];
  }

  static async update(id, { full_name, phone, email, cccd, role, is_active }) {
    const { rows } = await pgPool.query(
      `UPDATE users
       SET full_name = COALESCE($2, full_name),
           phone = COALESCE($3, phone),
           email = COALESCE($4, email),
           cccd = COALESCE($5, cccd),
           role = COALESCE($6, role),
           is_active = COALESCE($7, is_active)
       WHERE id = $1
       RETURNING id, username, full_name, phone, email, cccd, role, is_active, created_at`,
      [id, full_name, phone, email, cccd, role, is_active]
    );
    return rows[0] || null;
  }
}

class RoomDB {
  static async listAll({ status, maxPrice } = {}) {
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
    const sql = `
      SELECT r.*,
        ROUND(EXTRACT(EPOCH FROM (NOW() - r.preparing_since)) / 3600.0, 1) AS preparing_hours
      FROM rooms r
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY r.room_code ASC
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

  static async create({ room_code, room_name, floor, area_m2, base_rent, description, public_image_key }) {
    const { rows } = await pgPool.query(
      `INSERT INTO rooms (room_code, room_name, floor, area_m2, base_rent, status, description, public_image_key)
       VALUES ($1, $2, $3, $4, $5, 'TRONG', $6, $7)
       RETURNING *`,
      [room_code, room_name, Number(floor || 1), Number(area_m2), Number(base_rent), description || '', public_image_key || null]
    );
    return rows[0];
  }

  static async update(id, { room_name, floor, area_m2, base_rent, description, public_image_key }) {
    const { rows } = await pgPool.query(
      `UPDATE rooms
       SET room_name = COALESCE($2, room_name),
           floor = COALESCE($3, floor),
           area_m2 = COALESCE($4, area_m2),
           base_rent = COALESCE($5, base_rent),
           description = COALESCE($6, description),
           public_image_key = COALESCE($7, public_image_key),
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, room_name, floor != null ? Number(floor) : null, area_m2 != null ? Number(area_m2) : null, base_rent != null ? Number(base_rent) : null, description, public_image_key]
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
  static async listAll() {
    const { rows } = await pgPool.query(
      `SELECT b.*, r.room_code, r.room_name, r.base_rent, r.status AS room_status
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       ORDER BY CASE WHEN b.status = 'CHO_DUYET' THEN 0 ELSE 1 END, b.created_at DESC`
    );
    return rows;
  }

  static async findById(id, client = pgPool) {
    const { rows } = await client.query(
      `SELECT b.*, r.room_code, r.room_name, r.base_rent, r.status AS room_status
       FROM bookings b JOIN rooms r ON r.id = b.room_id WHERE b.id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  static async create({ room_id, guest_name, guest_phone, guest_email, visit_date, note }, client = pgPool) {
    const { rows } = await client.query(
      `INSERT INTO bookings (room_id, guest_name, guest_phone, guest_email, visit_date, note, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'CHO_DUYET')
       RETURNING *`,
      [room_id, guest_name, guest_phone, guest_email || null, visit_date, note || '']
    );
    return rows[0];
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
      `SELECT c.*, r.room_code, r.room_name, r.status AS room_status,
              u.full_name AS tenant_name, u.phone AS tenant_phone, u.cccd AS tenant_cccd,
              s.full_name AS staff_name
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN users u ON u.id = c.tenant_id
       JOIN users s ON s.id = c.staff_id
       ORDER BY c.created_at DESC`
    );
    return rows;
  }

  static async listActive() {
    const { rows } = await pgPool.query(
      `SELECT c.*, r.room_code, r.room_name, u.full_name AS tenant_name, u.phone AS tenant_phone
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN users u ON u.id = c.tenant_id
       WHERE c.status IN ('ACTIVE', 'EXTEND_REQUESTED', 'CHECKOUT_REQUESTED')
       ORDER BY r.room_code ASC`
    );
    return rows;
  }

  static async listByTenant(tenantId) {
    const { rows } = await pgPool.query(
      `SELECT c.*, r.room_code, r.room_name, r.area_m2, r.floor, r.status AS room_status,
              s.full_name AS staff_name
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
       (contract_code, room_id, tenant_id, staff_id, booking_id, start_date, end_date, monthly_rent, deposit_amount, status, checkin_evidence_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'ACTIVE',$10)
       RETURNING *`,
      [
        data.contract_code, data.room_id, data.tenant_id, data.staff_id,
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

  static async terminate(id, { checkout_evidence_key, damage_fee, external_cleaning_fee, deposit_refund }, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE contracts
       SET status = 'TERMINATED',
           checkout_evidence_key = $2,
           damage_fee = $3,
           external_cleaning_fee = $4,
           deposit_refund = $5,
           terminated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, checkout_evidence_key || null, Number(damage_fee || 0), Number(external_cleaning_fee || 0), Number(deposit_refund || 0)]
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
  static async listAll() {
    const { rows } = await pgPool.query(
      `SELECT ur.*, r.room_code, u.full_name AS recorded_by_name
       FROM utility_readings ur
       JOIN rooms r ON r.id = ur.room_id
       JOIN users u ON u.id = ur.recorded_by
       ORDER BY ur.billing_month DESC, r.room_code ASC`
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
  static async listAll({ status, tenantId } = {}) {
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
    const { rows } = await pgPool.query(
      `SELECT i.*, r.room_code, r.room_name, u.full_name AS tenant_name,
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
      `SELECT i.*, r.room_code, u.full_name AS tenant_name,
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

  static async updateStatus(id, status, { paid_at = false } = {}, client = pgPool) {
    const { rows } = await client.query(
      `UPDATE invoices
       SET status = $2::VARCHAR,
           paid_at = CASE WHEN $3::BOOLEAN THEN NOW() ELSE paid_at END
       WHERE id = $1
       RETURNING *`,
      [id, status, paid_at]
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
}

class PaymentDB {
  static async findById(id, client = pgPool) {
    const { rows } = await client.query(
      `SELECT p.*, i.invoice_code, i.room_id, r.room_code, i.status AS invoice_status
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
      `INSERT INTO payments (invoice_id, tenant_id, amount, transaction_ref, receipt_image_key, status)
       VALUES ($1,$2,$3,$4,$5,'CHO_DOI_SOAT')
       RETURNING *`,
      [data.invoice_id, data.tenant_id, Number(data.amount), data.transaction_ref, data.receipt_image_key]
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
  static async listAll({ status, tenantId, technicianId } = {}) {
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
    const { rows } = await pgPool.query(
      `SELECT t.*, r.room_code, r.room_name,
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
      `SELECT t.*, r.room_code, r.room_name,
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
    const { rows } = await client.query(
      `INSERT INTO maintenance_tickets
       (ticket_code, room_id, contract_id, tenant_id, title, description, priority, status, issue_photo_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'MOI_TAO',$8)
       RETURNING *`,
      [data.ticket_code, data.room_id, data.contract_id || null, data.tenant_id, data.title, data.description, data.priority || 'TRUNG_BINH', data.issue_photo_key || null]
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
       SET status = 'CHO_KHACH_XAC_NHAN',
           completion_photo_key = $2,
           completed_at = NOW(),
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, completion_photo_key]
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
};

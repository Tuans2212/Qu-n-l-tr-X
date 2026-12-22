const { pgPool } = require('../config/databases');

/**
 * Kiểm tra quyền sở hữu (Ownership) cho tài nguyên ảnh trong bucket private-evidence.
 * key format: "private-evidence/..."
 */
async function canAccessPrivateObject(user, fullObjectKey) {
  if (!user || !fullObjectKey) return false;
  if (user.role === 'landlord') return true;

  if (user.role === 'staff') {
    // Staff có quyền xem minh chứng vận hành: check-in, check-out, cleaning, readings, receipts, issues, done, tasks
    return true;
  }

  if (user.role === 'tenant') {
    // Tenant chỉ được xem ảnh thuộc hợp đồng, chỉ số điện nước, hóa đơn, thanh toán hoặc phiếu bảo trì của CHÍNH MÌNH
    const checks = [
      pgPool.query(
        'SELECT 1 FROM contracts WHERE tenant_id = $1 AND (checkin_evidence_key = $2 OR checkout_evidence_key = $2) LIMIT 1',
        [user.id, fullObjectKey]
      ),
      pgPool.query(
        `SELECT 1 FROM utility_readings ur
         JOIN contracts c ON c.id = ur.contract_id
         WHERE c.tenant_id = $1 AND ur.meter_photo_key = $2 LIMIT 1`,
        [user.id, fullObjectKey]
      ),
      pgPool.query(
        'SELECT 1 FROM payments WHERE tenant_id = $1 AND receipt_image_key = $2 LIMIT 1',
        [user.id, fullObjectKey]
      ),
      pgPool.query(
        'SELECT 1 FROM maintenance_tickets WHERE tenant_id = $1 AND (issue_photo_key = $2 OR completion_photo_key = $2) LIMIT 1',
        [user.id, fullObjectKey]
      ),
    ];
    const results = await Promise.all(checks);
    return results.some((r) => r.rowCount > 0);
  }

  if (user.role === 'technician') {
    // Technician chỉ được xem ảnh của các phiếu bảo trì ĐƯỢC GÁN cho chính mình
    const { rowCount } = await pgPool.query(
      'SELECT 1 FROM maintenance_tickets WHERE technician_id = $1 AND (issue_photo_key = $2 OR completion_photo_key = $2) LIMIT 1',
      [user.id, fullObjectKey]
    );
    return rowCount > 0;
  }

  return false;
}

module.exports = { canAccessPrivateObject };

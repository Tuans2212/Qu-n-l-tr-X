const { getMongoDb } = require('../config/databases');
const { sanitizeForLog } = require('../utils/crypto');

/**
 * AuditLogMongoDB: BẤT BIẾN (Immutable) - Chỉ cung cấp insertLog & queryLogs.
 * Tuyệt đối KHÔNG có API update hoặc delete.
 */
class AuditLogMongoDB {
  static collection() {
    return getMongoDb().collection('audit_logs');
  }

  static async insertLog({
    action,
    actor_id,
    actor_role,
    actor_name,
    pg_ref_type,
    pg_ref_id,
    before_state = null,
    after_state = null,
    media_keys = [],
    note = '',
  }) {
    const doc = {
      action,
      actor_id: actor_id ?? null,
      actor_role: actor_role || 'tenant',
      actor_name: actor_name || 'Người thuê trọ (chưa đăng nhập)',
      pg_ref_type,
      pg_ref_id: pg_ref_id != null ? String(pg_ref_id) : null,
      before_state: sanitizeForLog(before_state),
      after_state: sanitizeForLog(after_state),
      media_keys: Array.isArray(media_keys) ? media_keys.filter(Boolean) : [],
      note: sanitizeForLog(note),
      created_at: new Date(),
    };
    const res = await AuditLogMongoDB.collection().insertOne(doc);
    return { ...doc, _id: res.insertedId };
  }

  static async queryLogs({ pg_ref_type, pg_ref_id, action, limit = 50 } = {}) {
    const filter = {};
    if (pg_ref_type) filter.pg_ref_type = pg_ref_type;
    if (pg_ref_id != null) filter.pg_ref_id = String(pg_ref_id);
    if (action) filter.action = action;
    return AuditLogMongoDB.collection()
      .find(filter)
      .sort({ created_at: -1 })
      .limit(Number(limit) || 50)
      .toArray();
  }
}

class InspectionMongoDB {
  static collection() {
    return getMongoDb().collection('room_inspections');
  }

  static async insertInspection({
    pg_ref_type = 'contract',
    pg_ref_id,
    room_id,
    room_code,
    contract_id,
    inspection_type, // 'CHECK_IN' | 'CHECK_OUT' | 'CLEANING_READY' | 'TENANT_REQUEST'
    checklist = [],
    note = '',
    media_keys = [],
    inspector_id,
    inspector_name,
  }) {
    const doc = {
      pg_ref_type,
      pg_ref_id: String(pg_ref_id),
      room_id: Number(room_id),
      room_code,
      contract_id: contract_id != null ? Number(contract_id) : null,
      inspection_type,
      checklist,
      note,
      media_keys: Array.isArray(media_keys) ? media_keys.filter(Boolean) : [],
      inspector_id: inspector_id ?? null,
      inspector_name: inspector_name || '',
      created_at: new Date(),
    };
    const res = await InspectionMongoDB.collection().insertOne(doc);
    return { ...doc, _id: res.insertedId };
  }

  static async findByContractOrRoom({ contract_id, room_id, limit = 20 } = {}) {
    const or = [];
    if (contract_id != null) or.push({ contract_id: Number(contract_id) });
    if (room_id != null) or.push({ room_id: Number(room_id) });
    const filter = or.length ? { $or: or } : {};
    return InspectionMongoDB.collection()
      .find(filter)
      .sort({ created_at: -1 })
      .limit(limit)
      .toArray();
  }

  static async searchByKeyword(keyword, limit = 20) {
    const rx = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    return InspectionMongoDB.collection()
      .find({ $or: [{ note: rx }, { room_code: rx }, { 'checklist.item': rx }, { 'checklist.status': rx }] })
      .sort({ created_at: -1 })
      .limit(limit)
      .toArray();
  }
}

class TicketTimelineMongoDB {
  static collection() {
    return getMongoDb().collection('ticket_timelines');
  }

  static async insertEvent({
    pg_ref_type = 'maintenance_ticket',
    pg_ref_id,
    ticket_code,
    room_code,
    event_type,
    summary,
    note = '',
    materials = [],
    proposed_cost_bearer = null,
    estimated_cost = 0,
    media_keys = [],
    actor_id,
    actor_name,
    actor_role,
  }) {
    const doc = {
      pg_ref_type,
      pg_ref_id: String(pg_ref_id),
      ticket_code,
      room_code,
      event_type,
      summary,
      note,
      materials: Array.isArray(materials) ? materials : [],
      proposed_cost_bearer,
      estimated_cost: Number(estimated_cost || 0),
      media_keys: Array.isArray(media_keys) ? media_keys.filter(Boolean) : [],
      actor_id: actor_id ?? null,
      actor_name: actor_name || '',
      actor_role: actor_role || '',
      created_at: new Date(),
    };
    const res = await TicketTimelineMongoDB.collection().insertOne(doc);
    return { ...doc, _id: res.insertedId };
  }

  static async findByTicketId(ticketId) {
    return TicketTimelineMongoDB.collection()
      .find({ pg_ref_id: String(ticketId) })
      .sort({ created_at: 1 })
      .toArray();
  }

  static async textSearch(keyword, limit = 30) {
    const q = (keyword || '').trim();
    if (!q) {
      return TicketTimelineMongoDB.collection()
        .find({})
        .sort({ created_at: -1 })
        .limit(limit)
        .toArray();
    }
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    // Combine MongoDB $text search fallback with regex for Vietnamese partial words
    const textHits = await TicketTimelineMongoDB.collection()
      .find({ $text: { $search: q } }, { projection: { score: { $meta: 'textScore' } } })
      .sort({ score: { $meta: 'textScore' }, created_at: -1 })
      .limit(limit)
      .toArray()
      .catch(() => []);
    if (textHits.length) return textHits;
    return TicketTimelineMongoDB.collection()
      .find({
        $or: [
          { summary: rx },
          { note: rx },
          { ticket_code: rx },
          { room_code: rx },
          { 'materials.name': rx },
        ],
      })
      .sort({ created_at: -1 })
      .limit(limit)
      .toArray();
  }
}

class NotificationMongoDB {
  static collection() {
    return getMongoDb().collection('notifications');
  }

  static async create({ user_id = null, target_role = null, title, message, pg_ref_type = null, pg_ref_id = null }) {
    const doc = {
      user_id: user_id != null ? Number(user_id) : null,
      target_role,
      title,
      message,
      pg_ref_type,
      pg_ref_id: pg_ref_id != null ? String(pg_ref_id) : null,
      is_read: false,
      created_at: new Date(),
    };
    const res = await NotificationMongoDB.collection().insertOne(doc);
    return { ...doc, _id: res.insertedId };
  }

  static async listForUser(user, limit = 20) {
    const filter = {
      $or: [{ user_id: user.id }, { target_role: user.role }],
    };
    return NotificationMongoDB.collection()
      .find(filter)
      .sort({ created_at: -1 })
      .limit(limit)
      .toArray();
  }
}

module.exports = {
  AuditLogMongoDB,
  InspectionMongoDB,
  TicketTimelineMongoDB,
  NotificationMongoDB,
};

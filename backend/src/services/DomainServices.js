const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { withPgTransaction, pgPool } = require('../config/databases');
const {
  UserDB, RoomDB, ServicePriceDB, BookingDB, ContractDB,
  UtilityReadingDB, InvoiceDB, PaymentDB, MaintenanceTicketDB, StaffTaskDB,
} = require('../repositories/PgRepositories');
const {
  AuditLogMongoDB, InspectionMongoDB, TicketTimelineMongoDB, NotificationMongoDB,
} = require('../repositories/MongoRepositories');
const { MinIOStorage } = require('../repositories/MinIOStorage');
const { signToken } = require('../middleware/auth');

function httpError(status, message, code = 'BUSINESS_ERROR') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

class AuthService {
  static async login(username, password) {
    if (!username || !password) {
      throw httpError(400, 'Vui lòng nhập tên đăng nhập và mật khẩu.');
    }
    const user = await UserDB.findByUsername(String(username).trim());
    if (!user || !user.is_active) {
      throw httpError(401, 'Tên đăng nhập không tồn tại hoặc đã bị khóa.', 'INVALID_CREDENTIALS');
    }
    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) {
      throw httpError(401, 'Mật khẩu không chính xác.', 'INVALID_CREDENTIALS');
    }
    const safeUser = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      phone: user.phone,
      email: user.email,
      cccd: user.cccd,
      role: user.role,
    };
    const token = signToken(safeUser);
    await AuditLogMongoDB.insertLog({
      action: 'LOGIN',
      actor_id: safeUser.id,
      actor_role: safeUser.role,
      actor_name: safeUser.full_name,
      pg_ref_type: 'user',
      pg_ref_id: safeUser.id,
      after_state: { role: safeUser.role, username: safeUser.username },
      note: 'Đăng nhập thành công vào hệ thống Quản lý Phòng trọ X',
    });
    return { token, user: safeUser };
  }
}

class BookingService {
  static async listPublicRooms({ status, maxPrice }) {
    const rooms = await RoomDB.listAll({ status: status || 'TRONG', maxPrice });
    return rooms.map((r) => ({
      ...r,
      public_image_url: r.public_image_key ? MinIOStorage.getPublicUrl(r.public_image_key) : null,
    }));
  }

  static async createBooking(payload) {
    const { room_id, guest_name, guest_phone, guest_email, visit_date, note } = payload;
    if (!room_id || !guest_name || !guest_phone || !visit_date) {
      throw httpError(400, 'Vui lòng điền đầy đủ phòng, họ tên, số điện thoại và ngày xem phòng.');
    }
    return withPgTransaction(async (client) => {
      const room = await RoomDB.findById(room_id, client);
      if (!room) throw httpError(404, 'Không tìm thấy phòng yêu cầu.');
      if (room.status !== 'TRONG') {
        throw httpError(409, `Phòng ${room.room_code} hiện không ở trạng thái Trống.`);
      }
      const booking = await BookingDB.create(
        { room_id, guest_name: guest_name.trim(), guest_phone: guest_phone.trim(), guest_email, visit_date, note },
        client
      );
      await RoomDB.updateStatus(room.id, 'DANG_GIU_CHO', {}, client);
      await AuditLogMongoDB.insertLog({
        action: 'BOOKING_CREATED',
        actor_id: null,
        actor_role: 'tenant_public',
        actor_name: guest_name.trim(),
        pg_ref_type: 'booking',
        pg_ref_id: booking.id,
        before_state: { room_code: room.room_code, room_status: 'TRONG' },
        after_state: { room_code: room.room_code, room_status: 'DANG_GIU_CHO', visit_date },
        note: `Người thuê trọ đặt giữ chỗ phòng ${room.room_code}`,
      });
      await NotificationMongoDB.create({
        target_role: 'staff',
        title: `Yêu cầu giữ chỗ phòng ${room.room_code}`,
        message: `${guest_name.trim()} (${guest_phone.trim()}) hẹn xem phòng ngày ${visit_date}.`,
        pg_ref_type: 'booking',
        pg_ref_id: booking.id,
      });
      return booking;
    });
  }
}

class ContractService {
  static async checkIn({ staff, payload, file }) {
    const {
      booking_id, room_id, tenant_name, tenant_cccd, tenant_phone, tenant_email,
      start_date, end_date, deposit_amount, checklist_json,
    } = payload;

    if (!start_date || !end_date || !tenant_name || !tenant_cccd) {
      throw httpError(400, 'Vui lòng nhập đầy đủ thông tin khách thuê và thời hạn hợp đồng.');
    }
    if (!file) {
      throw httpError(400, 'Bắt buộc đính kèm ảnh biên bản bàn giao Check-in.');
    }

    // Upload MinIO trước, nếu lỗi PG sẽ ROLLBACK và xóa tệp rác
    const uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'checkin', file);
    let result;
    try {
      result = await withPgTransaction(async (client) => {
        let targetRoomId = room_id ? Number(room_id) : null;
        let booking = null;
        if (booking_id) {
          booking = await BookingDB.findById(Number(booking_id), client);
          if (!booking) throw httpError(404, 'Không tìm thấy yêu cầu giữ chỗ.');
          if (booking.status !== 'CHO_DUYET') {
            throw httpError(409, 'Yêu cầu giữ chỗ này đã được xử lý trước đó.');
          }
          targetRoomId = booking.room_id;
        }
        const room = await RoomDB.findById(targetRoomId, client);
        if (!room) throw httpError(404, 'Không tìm thấy phòng để lập hợp đồng.');
        if (!['TRONG', 'DANG_GIU_CHO'].includes(room.status)) {
          throw httpError(409, `Phòng ${room.room_code} đang ở trạng thái ${room.status}, không thể lập hợp đồng.`);
        }

        // Tạo hoặc lấy tài khoản tenant theo SĐT/username
        const cleanPhone = String(tenant_phone || '0900000000').replace(/\D/g, '');
        const username = `tenant_${room.room_code.toLowerCase()}`;
        let tenant = await UserDB.findByUsername(username);
        if (!tenant) {
          const password_hash = await bcrypt.hash('123456', 10);
          tenant = await UserDB.create(
            {
              username,
              password_hash,
              full_name: tenant_name.trim(),
              phone: tenant_phone || cleanPhone,
              email: tenant_email || `${username}@phongtrox.local`,
              cccd: tenant_cccd.trim(),
              role: 'tenant',
            },
            client
          );
        }

        const contract_code = `HD-${room.room_code}-${Date.now().toString().slice(-4)}`;
        const contract = await ContractDB.create(
          {
            contract_code,
            room_id: room.id,
            tenant_id: tenant.id,
            staff_id: staff.id,
            booking_id: booking ? booking.id : null,
            start_date,
            end_date,
            monthly_rent: room.base_rent,
            deposit_amount: Number(deposit_amount ?? room.base_rent),
            checkin_evidence_key: uploadedKey,
          },
          client
        );

        if (booking) {
          await BookingDB.updateStatus(booking.id, 'DA_DUYET', staff.id, client);
        }
        await RoomDB.updateStatus(room.id, 'DANG_THUE', {}, client);

        return { contract, room, tenant, booking };
      });
    } catch (err) {
      // ROLLBACK CHỐNG FILE RÁC TRÊN MINIO (chỉ xóa khi PG transaction thất bại)
      await MinIOStorage.removeObject(uploadedKey);
      if (err.code === '23514' || /chk_contract_dates/i.test(err.message)) {
        throw httpError(400, 'Ngày kết thúc hợp đồng phải sau ngày bắt đầu (đã tự động xóa ảnh rác trên MinIO).', 'CONSTRAINT_VIOLATION');
      }
      if (err.code === '23505') {
        throw httpError(409, 'Phòng này đã có hợp đồng đang hiệu lực (đã tự động xóa ảnh rác trên MinIO).', 'DUPLICATE_ACTIVE_CONTRACT');
      }
      throw err;
    }

    let parsedChecklist = [];
    try {
      parsedChecklist = typeof checklist_json === 'string' && checklist_json.trim().startsWith('[')
        ? JSON.parse(checklist_json)
        : String(checklist_json || '').split('\n').map((s) => s.trim()).filter(Boolean).map((item) => ({ item, status: 'Tốt', note: '' }));
    } catch {
      parsedChecklist = [{ item: String(checklist_json || 'Bàn giao đủ nội thất cơ bản'), status: 'Tốt', note: '' }];
    }

    try {
      await InspectionMongoDB.insertInspection({
        pg_ref_type: 'contract',
        pg_ref_id: result.contract.id,
        room_id: result.room.id,
        room_code: result.room.room_code,
        contract_id: result.contract.id,
        inspection_type: 'CHECK_IN',
        checklist: parsedChecklist,
        note: `Biên bản bàn giao nhận phòng ${result.room.room_code} cho khách ${result.tenant.full_name}`,
        media_keys: [uploadedKey],
        inspector_id: staff.id,
        inspector_name: staff.full_name,
      });

      await AuditLogMongoDB.insertLog({
        action: 'CONTRACT_CHECKIN',
        actor_id: staff.id,
        actor_role: staff.role,
        actor_name: staff.full_name,
        pg_ref_type: 'contract',
        pg_ref_id: result.contract.id,
        before_state: { room_code: result.room.room_code, room_status: result.room.status },
        after_state: { room_code: result.room.room_code, room_status: 'DANG_THUE', contract_code: result.contract.contract_code },
        media_keys: [uploadedKey],
        note: `Lập hợp đồng ${result.contract.contract_code} và bàn giao phòng ${result.room.room_code}`,
      });
    } catch (mongoErr) {
      console.error('Non-fatal MongoDB log error after PG commit:', mongoErr.message);
    }

    return { ...result.contract, uploaded_key: uploadedKey };
  }

  static async tenantRequestAction({ user, contractId, actionType, requestedDate, reason }) {
    const contract = await ContractDB.findById(contractId);
    if (!contract) throw httpError(404, 'Không tìm thấy hợp đồng.');
    if (contract.tenant_id !== user.id) {
      throw httpError(403, 'Bạn chỉ được gửi yêu cầu trên hợp đồng của chính mình.', 'FORBIDDEN_OWNERSHIP');
    }
    if (contract.status === 'TERMINATED') {
      throw httpError(409, 'Hợp đồng đã thanh lý.');
    }
    const nextStatus = actionType === 'TRA_PHONG' ? 'CHECKOUT_REQUESTED' : 'EXTEND_REQUESTED';
    const updated = await ContractDB.updateRequest(contract.id, nextStatus, requestedDate, reason);
    await InspectionMongoDB.insertInspection({
      pg_ref_type: 'contract',
      pg_ref_id: contract.id,
      room_id: contract.room_id,
      room_code: contract.room_code,
      contract_id: contract.id,
      inspection_type: 'TENANT_REQUEST',
      checklist: [{ item: actionType === 'TRA_PHONG' ? 'Yêu cầu trả phòng' : 'Yêu cầu gia hạn', status: 'CHO_XU_LY', note: reason || '' }],
      note: `Khách thuê gửi yêu cầu ${actionType} ngày ${requestedDate || 'chưa rõ'}: ${reason || ''}`,
      inspector_id: user.id,
      inspector_name: user.full_name,
    });
    await NotificationMongoDB.create({
      target_role: 'staff',
      title: `Yêu cầu ${actionType === 'TRA_PHONG' ? 'trả phòng' : 'gia hạn'} - ${contract.room_code}`,
      message: `${user.full_name} gửi yêu cầu cho hợp đồng ${contract.contract_code}.`,
      pg_ref_type: 'contract',
      pg_ref_id: contract.id,
    });
    await AuditLogMongoDB.insertLog({
      action: actionType === 'TRA_PHONG' ? 'TENANT_REQUEST_CHECKOUT' : 'TENANT_REQUEST_EXTEND',
      actor_id: user.id,
      actor_role: user.role,
      actor_name: user.full_name,
      pg_ref_type: 'contract',
      pg_ref_id: contract.id,
      before_state: { status: contract.status },
      after_state: { status: nextStatus, requested_date: requestedDate },
      note: reason || '',
    });
    return updated;
  }

  static async approveExtension({ staff, contractId, newEndDate, approved, note }) {
    const result = await withPgTransaction(async (client) => {
      const contract = await ContractDB.findById(contractId, client);
      if (!contract) throw httpError(404, 'Không tìm thấy hợp đồng.');
      if (contract.status !== 'EXTEND_REQUESTED') {
        throw httpError(409, 'Hợp đồng này không có yêu cầu gia hạn đang chờ xử lý.');
      }
      let effectiveEndDate = newEndDate || contract.requested_date;
      if (approved) {
        if (!effectiveEndDate) {
          throw httpError(400, 'Vui lòng chọn ngày kết thúc mới để gia hạn hợp đồng.');
        }
        const newD = new Date(effectiveEndDate);
        const curD = new Date(contract.end_date);
        if (Number.isNaN(newD.getTime()) || newD <= curD) {
          throw httpError(400, 'Ngày kết thúc gia hạn phải sau ngày kết thúc hiện tại của hợp đồng.');
        }
      }
      const updated = await ContractDB.extendContract(
        contract.id,
        { new_end_date: effectiveEndDate, approved: Boolean(approved) },
        client
      );
      return { contract, updated, effectiveEndDate };
    });

    try {
      await AuditLogMongoDB.insertLog({
        action: approved ? 'CONTRACT_EXTENDED' : 'CONTRACT_EXTENSION_REJECTED',
        actor_id: staff.id,
        actor_role: staff.role,
        actor_name: staff.full_name,
        pg_ref_type: 'contract',
        pg_ref_id: result.contract.id,
        before_state: { status: result.contract.status, end_date: result.contract.end_date },
        after_state: { status: result.updated.status, end_date: result.updated.end_date },
        note: note || (approved ? `Gia hạn hợp đồng đến ${result.effectiveEndDate}` : 'Từ chối yêu cầu gia hạn hợp đồng'),
      });
      await NotificationMongoDB.create({
        user_id: result.contract.tenant_id,
        title: approved
          ? `Đã duyệt gia hạn hợp đồng ${result.contract.contract_code}`
          : `Từ chối yêu cầu gia hạn ${result.contract.contract_code}`,
        message: note || (approved
          ? `Thời hạn hợp đồng mới đến ngày ${String(result.effectiveEndDate).slice(0, 10)}.`
          : 'Vui lòng liên hệ nhân viên vận hành để biết thêm chi tiết.'),
        pg_ref_type: 'contract',
        pg_ref_id: result.contract.id,
      });
    } catch (mongoErr) {
      console.error('Non-fatal MongoDB log error after PG commit:', mongoErr.message);
    }

    return result.updated;
  }

  static async checkOut({ staff, contractId, payload, file }) {
    if (!file) throw httpError(400, 'Bắt buộc đính kèm ảnh kiểm kê Check-out.');
    const damage_fee = Number(payload.damage_fee || 0);
    const external_cleaning_fee = Number(payload.external_cleaning_fee || 0);
    if (damage_fee < 0 || external_cleaning_fee < 0) {
      throw httpError(400, 'Chi phí khấu trừ không được âm.');
    }
    const uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'checkout', file);
    let result;
    try {
      result = await withPgTransaction(async (client) => {
        const contract = await ContractDB.findById(contractId, client);
        if (!contract) throw httpError(404, 'Không tìm thấy hợp đồng.');
        if (contract.status === 'TERMINATED') {
          throw httpError(409, 'Hợp đồng này đã được thanh lý trước đó.');
        }
        const deposit_refund = Number(contract.deposit_amount) - damage_fee - external_cleaning_fee;
        const terminated = await ContractDB.terminate(
          contract.id,
          { checkout_evidence_key: uploadedKey, damage_fee, external_cleaning_fee, deposit_refund },
          client
        );
        await RoomDB.updateStatus(contract.room_id, 'DANG_CHUAN_BI', { preparing_since: 'NOW' }, client);
        return { contract, terminated, deposit_refund };
      });
    } catch (err) {
      await MinIOStorage.removeObject(uploadedKey);
      throw err;
    }

    try {
      await InspectionMongoDB.insertInspection({
        pg_ref_type: 'contract',
        pg_ref_id: result.contract.id,
        room_id: result.contract.room_id,
        room_code: result.contract.room_code,
        contract_id: result.contract.id,
        inspection_type: 'CHECK_OUT',
        checklist: [
          { item: 'Khấu trừ hư hại nội thất', status: damage_fee > 0 ? 'CO_KHAU_TRU' : 'DAT', note: `${damage_fee} đ` },
          { item: 'Phí vệ sinh ngoài', status: external_cleaning_fee > 0 ? 'CO_PHI' : 'KHONG', note: `${external_cleaning_fee} đ` },
        ],
        note: payload.note || `Thanh lý trả phòng ${result.contract.room_code}. Hoàn cọc: ${result.deposit_refund} đ`,
        media_keys: [uploadedKey],
        inspector_id: staff.id,
        inspector_name: staff.full_name,
      });

      await AuditLogMongoDB.insertLog({
        action: 'CONTRACT_CHECKOUT',
        actor_id: staff.id,
        actor_role: staff.role,
        actor_name: staff.full_name,
        pg_ref_type: 'contract',
        pg_ref_id: result.contract.id,
        before_state: { room_code: result.contract.room_code, room_status: 'DANG_THUE', contract_status: result.contract.status },
        after_state: { room_code: result.contract.room_code, room_status: 'DANG_CHUAN_BI', contract_status: 'TERMINATED', deposit_refund: result.deposit_refund },
        media_keys: [uploadedKey],
        note: `Thanh lý hợp đồng ${result.contract.contract_code}, chuyển phòng sang Đang chuẩn bị`,
      });
    } catch (mongoErr) {
      console.error('Non-fatal MongoDB log error after PG commit:', mongoErr.message);
    }
    return result.terminated;
  }

  static async confirmRoomReady({ staff, roomId, note, file }) {
    if (!file) throw httpError(400, 'Nhân viên vận hành bắt buộc tải ảnh xác nhận phòng đã vệ sinh đạt chuẩn.');
    const uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'cleaning', file);
    let result;
    try {
      result = await withPgTransaction(async (client) => {
        const room = await RoomDB.findById(roomId, client);
        if (!room) throw httpError(404, 'Không tìm thấy phòng.');
        if (room.status !== 'DANG_CHUAN_BI') {
          throw httpError(409, `Phòng ${room.room_code} không ở trạng thái Đang chuẩn bị.`);
        }
        const updated = await RoomDB.updateStatus(
          room.id,
          'TRONG',
          { cleaning_evidence_key: uploadedKey },
          client
        );
        return { before: room, after: updated };
      });
    } catch (err) {
      await MinIOStorage.removeObject(uploadedKey);
      throw err;
    }

    try {
      await InspectionMongoDB.insertInspection({
        pg_ref_type: 'room',
        pg_ref_id: result.after.id,
        room_id: result.after.id,
        room_code: result.after.room_code,
        contract_id: null,
        inspection_type: 'CLEANING_READY',
        checklist: [{ item: 'Kiểm tra vệ sinh & thiết bị sẵn sàng đón khách', status: 'DAT_CHUAN', note: note || '' }],
        note: note || `Staff ${staff.full_name} xác nhận phòng ${result.after.room_code} đã vệ sinh đạt chuẩn`,
        media_keys: [uploadedKey],
        inspector_id: staff.id,
        inspector_name: staff.full_name,
      });

      await AuditLogMongoDB.insertLog({
        action: 'ROOM_CONFIRMED_READY',
        actor_id: staff.id,
        actor_role: staff.role,
        actor_name: staff.full_name,
        pg_ref_type: 'room',
        pg_ref_id: result.after.id,
        before_state: { room_code: result.before.room_code, status: result.before.status, preparing_hours: result.before.preparing_hours },
        after_state: { room_code: result.after.room_code, status: 'TRONG' },
        media_keys: [uploadedKey],
        note: `Mở lại trạng thái Trống cho phòng ${result.after.room_code}`,
      });
    } catch (mongoErr) {
      console.error('Non-fatal MongoDB log error after PG commit:', mongoErr.message);
    }
    return result.after;
  }
}

class BillingService {
  static async recordReadingAndIssueInvoice({ staff, payload, file }) {
    const { room_id, billing_month, old_electric, new_electric, old_water, new_water } = payload;
    if (!room_id || !billing_month) {
      throw httpError(400, 'Vui lòng chọn phòng và kỳ hóa đơn (YYYY-MM).');
    }
    if (!file) {
      throw httpError(400, 'Bắt buộc đính kèm ảnh chụp đồng hồ điện/nước.');
    }

    const uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, `readings/${billing_month}`, file);
    let result;
    try {
      result = await withPgTransaction(async (client) => {
        const room = await RoomDB.findById(Number(room_id), client);
        if (!room) throw httpError(404, 'Không tìm thấy phòng.');
        const cRes = await client.query(
          `SELECT * FROM contracts WHERE room_id = $1 AND status IN ('ACTIVE','EXTEND_REQUESTED','CHECKOUT_REQUESTED') LIMIT 1`,
          [room.id]
        );
        if (!cRes.rows.length) {
          throw httpError(409, `Phòng ${room.room_code} hiện không có hợp đồng đang hiệu lực.`);
        }
        const contract = cRes.rows[0];

        // INSERT utility_readings -> PostgreSQL CHECK (new >= old) sẽ chặn dữ liệu sai!
        const reading = await UtilityReadingDB.create(
          {
            room_id: room.id,
            contract_id: contract.id,
            billing_month,
            old_electric: Number(old_electric),
            new_electric: Number(new_electric),
            old_water: Number(old_water),
            new_water: Number(new_water),
            meter_photo_key: uploadedKey,
            recorded_by: staff.id,
          },
          client
        );

        const prices = await ServicePriceDB.listAll(client);
        const priceMap = Object.fromEntries(prices.map((p) => [p.service_code, p]));
        const elecPrice = Number(priceMap.DIEN?.unit_price || 3800);
        const waterPrice = Number(priceMap.NUOC?.unit_price || 18000);
        const elecQty = Number(new_electric) - Number(old_electric);
        const waterQty = Number(new_water) - Number(old_water);

        const items = [
          {
            item_type: 'ROOM_RENT',
            description: `Tiền phòng ${room.room_code} kỳ ${billing_month}`,
            quantity: 1,
            unit_price: Number(contract.monthly_rent),
            amount: Number(contract.monthly_rent),
          },
          {
            item_type: 'ELECTRIC',
            description: `Tiền điện (${old_electric} → ${new_electric})`,
            quantity: elecQty,
            unit_price: elecPrice,
            amount: elecQty * elecPrice,
          },
          {
            item_type: 'WATER',
            description: `Tiền nước (${old_water} → ${new_water})`,
            quantity: waterQty,
            unit_price: waterPrice,
            amount: waterQty * waterPrice,
          },
        ];

        for (const code of ['RAC', 'WIFI']) {
          if (priceMap[code]?.is_active) {
            items.push({
              item_type: 'SERVICE',
              description: priceMap[code].service_name,
              quantity: 1,
              unit_price: Number(priceMap[code].unit_price),
              amount: Number(priceMap[code].unit_price),
            });
          }
        }

        // Tự động cộng phí bảo trì khách chịu (nếu có)
        const tenantCharges = await MaintenanceTicketDB.findUnbilledTenantCharges(room.id, client);
        for (const tk of tenantCharges) {
          items.push({
            item_type: 'MAINTENANCE_FEE',
            description: `Phí sửa chữa/bảo trì khách chịu (${tk.ticket_code}: ${tk.title})`,
            quantity: 1,
            unit_price: Number(tk.approved_cost),
            amount: Number(tk.approved_cost),
          });
        }

        const total_amount = items.reduce((s, it) => s + Number(it.amount), 0);
        const invoice_code = `INV-${billing_month.replace('-', '')}-${room.room_code}-${Date.now().toString().slice(-3)}`;
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 10);
        const due_date = dueDate.toISOString().slice(0, 10);

        const invoice = await InvoiceDB.create(
          {
            invoice_code,
            contract_id: contract.id,
            room_id: room.id,
            tenant_id: contract.tenant_id,
            utility_reading_id: reading.id,
            billing_month,
            due_date,
            total_amount,
            status: 'CHO_THANH_TOAN',
            issued_by: staff.id,
          },
          client
        );

        for (const it of items) {
          await InvoiceDB.addItem(invoice.id, it, client);
        }
        if (tenantCharges.length) {
          await MaintenanceTicketDB.markBilled(tenantCharges.map((t) => t.id), invoice.id, client);
        }

        return { room, contract, reading, invoice, items, tenantCharges };
      });
    } catch (err) {
      // ROLLBACK CHỐNG FILE RÁC MINIO (chỉ xóa khi PG transaction thất bại)
      await MinIOStorage.removeObject(uploadedKey);
      if (err.code === '23514' || /chk_meter_monotonic/i.test(err.message)) {
        throw httpError(
          400,
          'Chỉ số điện/nước mới không được nhỏ hơn chỉ số cũ! Ảnh vừa tải lên MinIO đã được tự động rollback để tránh file rác.',
          'METER_CONSTRAINT_VIOLATION'
        );
      }
      if (err.code === '23505') {
        throw httpError(
          409,
          `Phòng này đã được chốt chỉ số cho kỳ ${billing_month}! Ảnh vừa tải đã được rollback khỏi MinIO.`,
          'DUPLICATE_READING'
        );
      }
      throw err;
    }

    try {
      await AuditLogMongoDB.insertLog({
        action: 'UTILITY_AND_INVOICE_ISSUED',
        actor_id: staff.id,
        actor_role: staff.role,
        actor_name: staff.full_name,
        pg_ref_type: 'invoice',
        pg_ref_id: result.invoice.id,
        before_state: null,
        after_state: {
          invoice_code: result.invoice.invoice_code,
          room_code: result.room.room_code,
          billing_month,
          old_electric: Number(old_electric),
          new_electric: Number(new_electric),
          old_water: Number(old_water),
          new_water: Number(new_water),
          total_amount: result.invoice.total_amount,
        },
        media_keys: [uploadedKey],
        note: `Chốt điện nước & phát hành hóa đơn ${result.invoice.invoice_code}`,
      });

      await NotificationMongoDB.create({
        user_id: result.contract.tenant_id,
        title: `Hóa đơn mới kỳ ${billing_month}`,
        message: `Hóa đơn ${result.invoice.invoice_code} phòng ${result.room.room_code}: ${Number(result.invoice.total_amount).toLocaleString('vi-VN')} đ.`,
        pg_ref_type: 'invoice',
        pg_ref_id: result.invoice.id,
      });
    } catch (mongoErr) {
      console.error('Non-fatal MongoDB log error after PG commit:', mongoErr.message);
    }

    return { ...result, uploaded_key: uploadedKey };
  }

  static async submitPaymentProof({ user, invoiceId, payload, file }) {
    if (!file) throw httpError(400, 'Vui lòng đính kèm ảnh biên lai chuyển khoản.');
    const amount = Number(payload.amount || 0);
    const transaction_ref = String(payload.transaction_ref || '').trim();
    if (amount <= 0 || !transaction_ref) {
      throw httpError(400, 'Vui lòng nhập mã giao dịch và số tiền hợp lệ.');
    }

    const uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'receipts', file);
    let result;
    try {
      result = await withPgTransaction(async (client) => {
        const invoice = await InvoiceDB.findById(invoiceId, client);
        if (!invoice) throw httpError(404, 'Không tìm thấy hóa đơn.');
        if (invoice.tenant_id !== user.id) {
          throw httpError(403, 'Bạn chỉ được nộp minh chứng thanh toán cho hóa đơn của chính mình.', 'FORBIDDEN_OWNERSHIP');
        }
        if (invoice.status === 'DA_THANH_TOAN') {
          throw httpError(409, 'Hóa đơn này đã được thanh toán.');
        }
        const payment = await PaymentDB.create(
          {
            invoice_id: invoice.id,
            tenant_id: user.id,
            amount,
            transaction_ref,
            receipt_image_key: uploadedKey,
          },
          client
        );
        await InvoiceDB.updateStatus(invoice.id, 'CHO_DOI_SOAT', {}, client);
        return { invoice, payment };
      });
    } catch (err) {
      await MinIOStorage.removeObject(uploadedKey);
      throw err;
    }

    try {
      await NotificationMongoDB.create({
        target_role: 'staff',
        title: `Khách nộp biên lai ${result.invoice.invoice_code}`,
        message: `${user.full_name} gửi biên lai ${transaction_ref} (${amount.toLocaleString('vi-VN')} đ).`,
        pg_ref_type: 'invoice',
        pg_ref_id: result.invoice.id,
      });
    } catch (mongoErr) {
      console.error('Non-fatal MongoDB log error after PG commit:', mongoErr.message);
    }

    return result;
  }

  static async reconcilePayment({ staff, paymentId, approved, note }) {
    const result = await withPgTransaction(async (client) => {
      const payment = await PaymentDB.findById(paymentId, client);
      if (!payment) throw httpError(404, 'Không tìm thấy giao dịch thanh toán.');
      if (payment.status !== 'CHO_DOI_SOAT') {
        throw httpError(409, 'Giao dịch này đã được đối soát trước đó.');
      }
      const nextPayStatus = approved ? 'DA_XAC_NHAN' : 'TU_CHOI';
      const nextInvStatus = approved ? 'DA_THANH_TOAN' : 'CHO_THANH_TOAN';
      const updatedPay = await PaymentDB.reconcile(
        payment.id,
        { status: nextPayStatus, reconciled_by: staff.id, reconcile_note: note },
        client
      );
      const updatedInv = await InvoiceDB.updateStatus(
        payment.invoice_id,
        nextInvStatus,
        { paid_at: approved },
        client
      );
      return { payment, updatedPay, updatedInv };
    });

    await AuditLogMongoDB.insertLog({
      action: approved ? 'PAYMENT_RECONCILED_APPROVED' : 'PAYMENT_RECONCILED_REJECTED',
      actor_id: staff.id,
      actor_role: staff.role,
      actor_name: staff.full_name,
      pg_ref_type: 'invoice',
      pg_ref_id: result.payment.invoice_id,
      before_state: { invoice_status: 'CHO_DOI_SOAT', payment_status: 'CHO_DOI_SOAT' },
      after_state: { invoice_status: result.updatedInv.status, payment_status: result.updatedPay.status, amount: result.payment.amount },
      media_keys: [result.payment.receipt_image_key],
      note: note || (approved ? 'Đối soát hợp lệ, ghi nhận doanh thu' : 'Từ chối biên lai thanh toán'),
    });

    await NotificationMongoDB.create({
      user_id: result.payment.tenant_id,
      title: approved ? `Đã xác nhận thanh toán ${result.payment.invoice_code}` : `Biên lai ${result.payment.invoice_code} bị từ chối`,
      message: note || (approved ? 'Cảm ơn bạn đã thanh toán đúng hạn.' : 'Vui lòng kiểm tra và nộp lại minh chứng hợp lệ.'),
      pg_ref_type: 'invoice',
      pg_ref_id: result.payment.invoice_id,
    });

    return result;
  }
}

class MaintenanceService {
  static async createTicket({ user, payload, file }) {
    const { title, description, priority } = payload;
    if (!title || !description) {
      throw httpError(400, 'Vui lòng nhập tiêu đề và mô tả sự cố.');
    }
    let uploadedKey = null;
    if (file) {
      uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'maintenance/issues', file);
    }
    try {
      const result = await withPgTransaction(async (client) => {
        const cRes = await client.query(
          `SELECT c.*, r.room_code FROM contracts c JOIN rooms r ON r.id = c.room_id
           WHERE c.tenant_id = $1 AND c.status IN ('ACTIVE','EXTEND_REQUESTED','CHECKOUT_REQUESTED')
           ORDER BY c.id DESC LIMIT 1`,
          [user.id]
        );
        if (!cRes.rows.length) {
          throw httpError(409, 'Bạn hiện không có hợp đồng phòng đang hiệu lực.');
        }
        const contract = cRes.rows[0];
        const ticket_code = `BT-${contract.room_code}-${Date.now().toString().slice(-4)}`;
        const ticket = await MaintenanceTicketDB.create(
          {
            ticket_code,
            room_id: contract.room_id,
            contract_id: contract.id,
            tenant_id: user.id,
            title: title.trim(),
            description: description.trim(),
            priority: priority || 'TRUNG_BINH',
            issue_photo_key: uploadedKey,
          },
          client
        );
        return { ticket, contract };
      });

      await TicketTimelineMongoDB.insertEvent({
        pg_ref_id: result.ticket.id,
        ticket_code: result.ticket.ticket_code,
        room_code: result.contract.room_code,
        event_type: 'CREATED',
        summary: `Khách báo sự cố: ${title.trim()}`,
        note: description.trim(),
        media_keys: uploadedKey ? [uploadedKey] : [],
        actor_id: user.id,
        actor_name: user.full_name,
        actor_role: user.role,
      });

      await AuditLogMongoDB.insertLog({
        action: 'TICKET_CREATED',
        actor_id: user.id,
        actor_role: user.role,
        actor_name: user.full_name,
        pg_ref_type: 'maintenance_ticket',
        pg_ref_id: result.ticket.id,
        after_state: { ticket_code: result.ticket.ticket_code, status: 'MOI_TAO', room_code: result.contract.room_code },
        media_keys: uploadedKey ? [uploadedKey] : [],
        note: title.trim(),
      });

      await NotificationMongoDB.create({
        target_role: 'staff',
        title: `Phiếu bảo trì mới ${result.ticket.ticket_code}`,
        message: `Phòng ${result.contract.room_code}: ${title.trim()}`,
        pg_ref_type: 'maintenance_ticket',
        pg_ref_id: result.ticket.id,
      });
      return result.ticket;
    } catch (err) {
      if (uploadedKey) await MinIOStorage.removeObject(uploadedKey);
      throw err;
    }
  }

  static async assignTicket({ actor, ticketId, technicianId, note }) {
    const tech = await UserDB.findById(technicianId);
    if (!tech || tech.role !== 'technician') {
      throw httpError(400, 'Kỹ thuật viên được chọn không hợp lệ.');
    }
    const ticket = await MaintenanceTicketDB.findById(ticketId);
    if (!ticket) throw httpError(404, 'Không tìm thấy phiếu bảo trì.');
    const updated = await MaintenanceTicketDB.assign(ticket.id, {
      assigned_staff_id: actor.id,
      technician_id: tech.id,
    });
    await TicketTimelineMongoDB.insertEvent({
      pg_ref_id: ticket.id,
      ticket_code: ticket.ticket_code,
      room_code: ticket.room_code,
      event_type: 'ASSIGNED',
      summary: `Điều phối cho KTV ${tech.full_name}`,
      note: note || '',
      actor_id: actor.id,
      actor_name: actor.full_name,
      actor_role: actor.role,
    });
    await AuditLogMongoDB.insertLog({
      action: 'TICKET_ASSIGNED',
      actor_id: actor.id,
      actor_role: actor.role,
      actor_name: actor.full_name,
      pg_ref_type: 'maintenance_ticket',
      pg_ref_id: ticket.id,
      before_state: { status: ticket.status, technician_id: ticket.technician_id },
      after_state: { status: 'DA_PHAN_CONG', technician_id: tech.id, technician_name: tech.full_name },
      note: note || '',
    });
    await NotificationMongoDB.create({
      user_id: tech.id,
      title: `Bạn được gán phiếu ${ticket.ticket_code}`,
      message: `Phòng ${ticket.room_code}: ${ticket.title}`,
      pg_ref_type: 'maintenance_ticket',
      pg_ref_id: ticket.id,
    });
    return updated;
  }

  static async technicianStart({ user, ticketId, note }) {
    const ticket = await MaintenanceTicketDB.findById(ticketId);
    if (!ticket) throw httpError(404, 'Không tìm thấy phiếu bảo trì.');
    if (ticket.technician_id !== user.id) {
      throw httpError(403, 'Bạn chỉ được xử lý phiếu bảo trì được phân công cho chính mình.', 'FORBIDDEN_OWNERSHIP');
    }
    const updated = await MaintenanceTicketDB.startWork(ticket.id);
    await TicketTimelineMongoDB.insertEvent({
      pg_ref_id: ticket.id,
      ticket_code: ticket.ticket_code,
      room_code: ticket.room_code,
      event_type: 'STARTED_NO_MATERIALS',
      summary: 'Kỹ thuật viên bắt đầu sửa chữa (không tốn vật tư)',
      note: note || '',
      actor_id: user.id,
      actor_name: user.full_name,
      actor_role: user.role,
    });
    return updated;
  }

  static async technicianQuote({ user, ticketId, note, materials, costBearer }) {
    const ticket = await MaintenanceTicketDB.findById(ticketId);
    if (!ticket) throw httpError(404, 'Không tìm thấy phiếu bảo trì.');
    if (ticket.technician_id !== user.id) {
      throw httpError(403, 'Bạn chỉ được lập báo giá cho phiếu được phân công cho chính mình.', 'FORBIDDEN_OWNERSHIP');
    }
    const list = Array.isArray(materials) ? materials.filter((m) => m && m.name) : [];
    if (!list.length) throw httpError(400, 'Vui lòng thêm ít nhất 1 dòng vật tư/nhân công.');
    const normalized = list.map((m) => ({
      name: String(m.name).trim(),
      qty: Number(m.qty || 1),
      unit_price: Number(m.unit_price || 0),
      subtotal: Number(m.qty || 1) * Number(m.unit_price || 0),
    }));
    const estimated_cost = normalized.reduce((s, m) => s + m.subtotal, 0);
    const bearer = costBearer === 'tenant' ? 'tenant' : 'landlord';
    const updated = await MaintenanceTicketDB.submitQuote(ticket.id, { estimated_cost, cost_bearer: bearer });

    await TicketTimelineMongoDB.insertEvent({
      pg_ref_id: ticket.id,
      ticket_code: ticket.ticket_code,
      room_code: ticket.room_code,
      event_type: 'QUOTE_SUBMITTED',
      summary: `Báo giá vật tư ${estimated_cost.toLocaleString('vi-VN')} đ (đề xuất: ${bearer === 'tenant' ? 'Khách thuê' : 'Chủ trọ'})`,
      note: note || '',
      materials: normalized,
      proposed_cost_bearer: bearer,
      estimated_cost,
      actor_id: user.id,
      actor_name: user.full_name,
      actor_role: user.role,
    });
    await AuditLogMongoDB.insertLog({
      action: 'TICKET_QUOTE_SUBMITTED',
      actor_id: user.id,
      actor_role: user.role,
      actor_name: user.full_name,
      pg_ref_type: 'maintenance_ticket',
      pg_ref_id: ticket.id,
      before_state: { status: ticket.status },
      after_state: { status: 'CHO_DUYET_CHI_PHI', estimated_cost, cost_bearer: bearer },
      note: note || '',
    });
    await NotificationMongoDB.create({
      target_role: 'landlord',
      title: `Chờ duyệt báo giá ${ticket.ticket_code}`,
      message: `Phòng ${ticket.room_code}: ${estimated_cost.toLocaleString('vi-VN')} đ (${bearer}).`,
      pg_ref_type: 'maintenance_ticket',
      pg_ref_id: ticket.id,
    });
    return updated;
  }

  static async landlordApprove({ landlord, ticketId, approved, costBearer, note }) {
    const ticket = await MaintenanceTicketDB.findById(ticketId);
    if (!ticket) throw httpError(404, 'Không tìm thấy phiếu bảo trì.');
    if (ticket.status !== 'CHO_DUYET_CHI_PHI') {
      throw httpError(409, 'Phiếu này không ở trạng thái Chờ duyệt chi phí.');
    }
    const finalBearer = costBearer === 'tenant' ? 'tenant' : 'landlord';
    const updated = await MaintenanceTicketDB.approveCost(ticket.id, {
      approved: Boolean(approved),
      cost_bearer: finalBearer,
      approved_cost: approved ? ticket.estimated_cost : 0,
    });

    await TicketTimelineMongoDB.insertEvent({
      pg_ref_id: ticket.id,
      ticket_code: ticket.ticket_code,
      room_code: ticket.room_code,
      event_type: approved ? 'COST_APPROVED' : 'COST_REJECTED',
      summary: approved
        ? `Chủ trọ duyệt ${Number(ticket.estimated_cost).toLocaleString('vi-VN')} đ – Bên chịu phí: ${finalBearer === 'tenant' ? 'Khách thuê' : 'Chủ trọ'}`
        : 'Chủ trọ từ chối báo giá chi phí',
      note: note || '',
      proposed_cost_bearer: finalBearer,
      estimated_cost: ticket.estimated_cost,
      actor_id: landlord.id,
      actor_name: landlord.full_name,
      actor_role: landlord.role,
    });

    await AuditLogMongoDB.insertLog({
      action: approved ? 'TICKET_COST_APPROVED' : 'TICKET_COST_REJECTED',
      actor_id: landlord.id,
      actor_role: landlord.role,
      actor_name: landlord.full_name,
      pg_ref_type: 'maintenance_ticket',
      pg_ref_id: ticket.id,
      before_state: { status: 'CHO_DUYET_CHI_PHI', estimated_cost: ticket.estimated_cost },
      after_state: { status: updated.status, cost_bearer: finalBearer, approved_cost: updated.approved_cost },
      note: note || '',
    });
    return updated;
  }

  static async technicianComplete({ user, ticketId, note, file }) {
    const ticket = await MaintenanceTicketDB.findById(ticketId);
    if (!ticket) throw httpError(404, 'Không tìm thấy phiếu bảo trì.');
    if (ticket.technician_id !== user.id) {
      throw httpError(403, 'Bạn chỉ được hoàn thành phiếu được gán cho chính mình.', 'FORBIDDEN_OWNERSHIP');
    }
    if (!file) throw httpError(400, 'Bắt buộc đính kèm ảnh nghiệm thu hoàn thành sửa chữa.');
    const uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'maintenance/done', file);
    try {
      const updated = await MaintenanceTicketDB.complete(ticket.id, { completion_photo_key: uploadedKey });
      await TicketTimelineMongoDB.insertEvent({
        pg_ref_id: ticket.id,
        ticket_code: ticket.ticket_code,
        room_code: ticket.room_code,
        event_type: 'COMPLETED_WAITING_CONFIRM',
        summary: 'KTV hoàn thành sửa chữa, chờ khách nghiệm thu',
        note: note || '',
        media_keys: [uploadedKey],
        actor_id: user.id,
        actor_name: user.full_name,
        actor_role: user.role,
      });
      await AuditLogMongoDB.insertLog({
        action: 'TICKET_COMPLETED_BY_TECH',
        actor_id: user.id,
        actor_role: user.role,
        actor_name: user.full_name,
        pg_ref_type: 'maintenance_ticket',
        pg_ref_id: ticket.id,
        before_state: { status: ticket.status },
        after_state: { status: 'CHO_KHACH_XAC_NHAN' },
        media_keys: [uploadedKey],
        note: note || '',
      });
      return updated;
    } catch (err) {
      await MinIOStorage.removeObject(uploadedKey);
      throw err;
    }
  }

  static async tenantConfirm({ user, ticketId, note }) {
    const ticket = await MaintenanceTicketDB.findById(ticketId);
    if (!ticket) throw httpError(404, 'Không tìm thấy phiếu bảo trì.');
    if (ticket.tenant_id !== user.id) {
      throw httpError(403, 'Bạn chỉ được nghiệm thu phiếu bảo trì của phòng mình.', 'FORBIDDEN_OWNERSHIP');
    }
    if (ticket.status !== 'CHO_KHACH_XAC_NHAN') {
      throw httpError(409, 'Phiếu này chưa ở trạng thái chờ khách xác nhận.');
    }
    const updated = await MaintenanceTicketDB.confirm(ticket.id);
    await TicketTimelineMongoDB.insertEvent({
      pg_ref_id: ticket.id,
      ticket_code: ticket.ticket_code,
      room_code: ticket.room_code,
      event_type: 'TENANT_CONFIRMED',
      summary: 'Khách thuê đã xác nhận nghiệm thu hoàn thành',
      note: note || '',
      actor_id: user.id,
      actor_name: user.full_name,
      actor_role: user.role,
    });
    await AuditLogMongoDB.insertLog({
      action: 'TICKET_CONFIRMED',
      actor_id: user.id,
      actor_role: user.role,
      actor_name: user.full_name,
      pg_ref_type: 'maintenance_ticket',
      pg_ref_id: ticket.id,
      before_state: { status: 'CHO_KHACH_XAC_NHAN' },
      after_state: { status: 'HOAN_THANH', cost_bearer: ticket.cost_bearer, approved_cost: ticket.approved_cost },
      note: note || 'Đóng phiếu bảo trì & đồng bộ quyết toán chi phí',
    });
    return updated;
  }
}

class DashboardService {
  static async getSummary(user) {
    const isLandlord = user.role === 'landlord';
    const [rooms, overdueRooms, invStats, costStats, openTickets, recentAudits] = await Promise.all([
      RoomDB.listAll(),
      RoomDB.getOverduePreparing(48),
      pgPool.query(`
        SELECT
          COALESCE(SUM(CASE WHEN status = 'DA_THANH_TOAN' THEN total_amount ELSE 0 END), 0) AS revenue,
          COALESCE(SUM(CASE WHEN status = 'QUA_HAN' THEN total_amount ELSE 0 END), 0) AS overdue_debt,
          COALESCE(SUM(CASE WHEN status IN ('CHO_THANH_TOAN','CHO_DOI_SOAT') THEN total_amount ELSE 0 END), 0) AS pending_revenue,
          COUNT(*) FILTER (WHERE status = 'QUA_HAN') AS overdue_count
        FROM invoices
      `),
      pgPool.query(`
        SELECT COALESCE(SUM(approved_cost), 0) AS landlord_maintenance_cost
        FROM maintenance_tickets
        WHERE status = 'HOAN_THANH' AND cost_bearer = 'landlord'
      `),
      pgPool.query(`SELECT COUNT(*) AS open_count FROM maintenance_tickets WHERE status NOT IN ('HOAN_THANH','TU_CHOI')`),
      AuditLogMongoDB.queryLogs({ limit: 15 }),
    ]);

    const totalRooms = rooms.length;
    const rentedRooms = rooms.filter((r) => r.status === 'DANG_THUE').length;
    const emptyRooms = rooms.filter((r) => r.status === 'TRONG').length;
    const holdingRooms = rooms.filter((r) => r.status === 'DANG_GIU_CHO').length;
    const preparingRooms = rooms.filter((r) => r.status === 'DANG_CHUAN_BI').length;
    const revenue = Number(invStats.rows[0].revenue || 0);
    const expense = Number(costStats.rows[0].landlord_maintenance_cost || 0);

    return {
      role_scope: isLandlord ? 'FULL_LANDLORD' : 'LIMITED_STAFF',
      room_metrics: {
        total: totalRooms,
        rented: rentedRooms,
        empty: emptyRooms,
        holding: holdingRooms,
        preparing: preparingRooms,
        occupancy_rate: totalRooms ? Math.round((rentedRooms / totalRooms) * 100) : 0,
      },
      // Staff bị ẩn lợi nhuận ròng & tổng chi phí chủ trọ
      financials: isLandlord
        ? {
            revenue,
            expense,
            net_profit: revenue - expense,
            overdue_debt: Number(invStats.rows[0].overdue_debt || 0),
            pending_revenue: Number(invStats.rows[0].pending_revenue || 0),
            overdue_count: Number(invStats.rows[0].overdue_count || 0),
          }
        : {
            restricted: true,
            pending_revenue: Number(invStats.rows[0].pending_revenue || 0),
            overdue_count: Number(invStats.rows[0].overdue_count || 0),
          },
      open_tickets: Number(openTickets.rows[0].open_count || 0),
      overdue_preparing_rooms: overdueRooms,
      recent_audits: recentAudits,
    };
  }

  static async searchUnified(keyword, entityType = 'ALL') {
    const q = (keyword || '').trim();
    const results = [];

    if (entityType === 'ALL' || entityType === 'maintenance_ticket') {
      const timelines = await TicketTimelineMongoDB.textSearch(q, 20);
      const seen = new Set();
      for (const t of timelines) {
        if (seen.has(t.pg_ref_id)) continue;
        seen.add(t.pg_ref_id);
        results.push({
          source: 'MongoDB (ticket_timelines)',
          entity_type: 'maintenance_ticket',
          entity_id: t.pg_ref_id,
          code: t.ticket_code,
          room_code: t.room_code,
          summary: t.summary,
          note: t.note,
          materials: t.materials || [],
          created_at: t.created_at,
        });
      }
    }

    if ((entityType === 'ALL' || entityType === 'contract' || entityType === 'room') && q) {
      const inspections = await InspectionMongoDB.searchByKeyword(q, 15);
      for (const ins of inspections) {
        results.push({
          source: 'MongoDB (room_inspections)',
          entity_type: ins.pg_ref_type === 'room' ? 'room' : 'contract',
          entity_id: ins.pg_ref_id,
          code: `${ins.inspection_type}-${ins.room_code}`,
          room_code: ins.room_code,
          summary: ins.note,
          note: (ins.checklist || []).map((c) => `${c.item}: ${c.status}`).join('; '),
          materials: [],
          created_at: ins.created_at,
        });
      }
    }

    // Fallback list recent invoices/tickets when query empty
    if (!q && (entityType === 'ALL' || entityType === 'invoice')) {
      const invs = await InvoiceDB.listAll({});
      for (const inv of invs.slice(0, 6)) {
        results.push({
          source: 'PostgreSQL (invoices)',
          entity_type: 'invoice',
          entity_id: String(inv.id),
          code: inv.invoice_code,
          room_code: inv.room_code,
          summary: `Hóa đơn kỳ ${inv.billing_month} (${inv.status}) - ${Number(inv.total_amount).toLocaleString('vi-VN')} đ`,
          note: inv.tenant_name,
          materials: [],
          created_at: inv.created_at,
        });
      }
    }

    return results;
  }

  static async inspectEntity(entityType, entityId) {
    let pgRecord = null;
    let mongoDocs = { audit_logs: [], ticket_timelines: [], room_inspections: [] };
    const mediaKeys = new Set();

    if (entityType === 'invoice') {
      pgRecord = await InvoiceDB.findById(Number(entityId));
      if (!pgRecord) throw httpError(404, 'Không tìm thấy hóa đơn.');
      if (pgRecord.meter_photo_key) mediaKeys.add(pgRecord.meter_photo_key);
      for (const p of pgRecord.payments || []) {
        if (p.receipt_image_key) mediaKeys.add(p.receipt_image_key);
      }
      mongoDocs.audit_logs = await AuditLogMongoDB.queryLogs({ pg_ref_type: 'invoice', pg_ref_id: entityId, limit: 20 });
    } else if (entityType === 'maintenance_ticket') {
      pgRecord = await MaintenanceTicketDB.findById(Number(entityId));
      if (!pgRecord) throw httpError(404, 'Không tìm thấy phiếu bảo trì.');
      if (pgRecord.issue_photo_key) mediaKeys.add(pgRecord.issue_photo_key);
      if (pgRecord.completion_photo_key) mediaKeys.add(pgRecord.completion_photo_key);
      mongoDocs.ticket_timelines = await TicketTimelineMongoDB.findByTicketId(entityId);
      mongoDocs.audit_logs = await AuditLogMongoDB.queryLogs({ pg_ref_type: 'maintenance_ticket', pg_ref_id: entityId, limit: 20 });
      for (const ev of mongoDocs.ticket_timelines) {
        (ev.media_keys || []).forEach((k) => mediaKeys.add(k));
      }
    } else if (entityType === 'contract') {
      pgRecord = await ContractDB.findById(Number(entityId));
      if (!pgRecord) throw httpError(404, 'Không tìm thấy hợp đồng.');
      if (pgRecord.checkin_evidence_key) mediaKeys.add(pgRecord.checkin_evidence_key);
      if (pgRecord.checkout_evidence_key) mediaKeys.add(pgRecord.checkout_evidence_key);
      mongoDocs.room_inspections = await InspectionMongoDB.findByContractOrRoom({ contract_id: entityId });
      mongoDocs.audit_logs = await AuditLogMongoDB.queryLogs({ pg_ref_type: 'contract', pg_ref_id: entityId, limit: 20 });
    } else if (entityType === 'room') {
      pgRecord = await RoomDB.findById(Number(entityId));
      if (!pgRecord) throw httpError(404, 'Không tìm thấy phòng.');
      if (pgRecord.public_image_key) mediaKeys.add(pgRecord.public_image_key);
      if (pgRecord.cleaning_evidence_key) mediaKeys.add(pgRecord.cleaning_evidence_key);
      mongoDocs.room_inspections = await InspectionMongoDB.findByContractOrRoom({ room_id: entityId });
      mongoDocs.audit_logs = await AuditLogMongoDB.queryLogs({ pg_ref_type: 'room', pg_ref_id: entityId, limit: 20 });
    } else {
      throw httpError(400, 'Loại đối tượng tra cứu không hợp lệ.');
    }

    for (const log of mongoDocs.audit_logs) {
      (log.media_keys || []).forEach((k) => mediaKeys.add(k));
    }
    for (const ins of mongoDocs.room_inspections) {
      (ins.media_keys || []).forEach((k) => mediaKeys.add(k));
    }

    const minioMedia = [];
    for (const key of mediaKeys) {
      const presignedUrl = await MinIOStorage.getPresignedUrl(key, env.PRESIGN_EXPIRES_SECONDS);
      minioMedia.push({
        object_key: key,
        bucket: key.split('/')[0],
        presigned_url: presignedUrl,
        expires_in_seconds: env.PRESIGN_EXPIRES_SECONDS,
        access_mode: key.startsWith(`${env.PUBLIC_BUCKET}/`) ? 'PUBLIC' : 'PRIVATE_PRESIGNED_10M',
      });
    }

    return {
      entity_type: entityType,
      entity_id: String(entityId),
      postgresql: pgRecord,
      mongodb: mongoDocs,
      minio: minioMedia,
    };
  }
}

module.exports = {
  httpError,
  AuthService,
  BookingService,
  ContractService,
  BillingService,
  MaintenanceService,
  DashboardService,
};

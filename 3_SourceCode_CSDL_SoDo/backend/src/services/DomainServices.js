const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { withPgTransaction, pgPool } = require('../config/databases');
const {
  UserDB, RoomDB, ServicePriceDB, BookingDB, ContractDB,
  UtilityReadingDB, InvoiceDB, PaymentDB, MaintenanceTicketDB, StaffTaskDB, StaffSalaryDB, CashflowDB,
} = require('../repositories/PgRepositories');
const {
  AuditLogMongoDB, InspectionMongoDB, TicketTimelineMongoDB, NotificationMongoDB,
} = require('../repositories/MongoRepositories');
const { MinIOStorage } = require('../repositories/MinIOStorage');
const { signToken, resolvePermissions } = require('../middleware/auth');
const { encryptCccd, decryptCccd, maskCccd, presentContract } = require('../utils/crypto');

const STAFF_DEDUCTION_THRESHOLD = 500000;
const VN_PHONE_REGEX = /^(0|\+84)[35789][0-9]{8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{4,30}$/;

function normalizePhone(raw) {
  const s = String(raw || '').trim().replace(/[\s.-]/g, '');
  if (s.startsWith('+84')) return '0' + s.slice(3);
  return s;
}

const INVOICE_STATUS_VI = {
  CHO_THANH_TOAN: 'Chờ đóng tiền',
  CHO_DOI_SOAT: 'Chờ kiểm tra biên lai',
  DA_THANH_TOAN: 'Đã thu tiền',
  QUA_HAN: 'Quá hạn',
  DA_HUY: 'Đã hủy',
};

function httpError(status, message, code = 'BUSINESS_ERROR') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function assertStaffFloor(user, floor) {
  if (user && user.role === 'staff') {
    if (!user.managed_floor || Number(user.managed_floor) !== Number(floor)) {
      throw httpError(
        403,
        `Bạn chỉ được quản lý các phòng và yêu cầu thuộc Tầng ${user.managed_floor || '?'}.`,
        'FORBIDDEN_FLOOR'
      );
    }
  }
}

class AuthService {
  static async login(username, password, portal = null) {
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
    if (portal === 'customer' && user.role !== 'tenant') {
      throw httpError(
        403,
        'Tài khoản Chủ trọ / Quản lý / Kỹ thuật viên vui lòng đăng nhập tại Website Quản trị nội bộ (cổng 8081).',
        'WRONG_PORTAL'
      );
    }
    if (portal === 'admin' && user.role === 'tenant') {
      throw httpError(
        403,
        'Tài khoản Khách hàng vui lòng đăng nhập tại Website Đặt phòng trọ (cổng 8080).',
        'WRONG_PORTAL'
      );
    }
    const safeUser = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      phone: user.phone,
      email: user.email,
      cccd: maskCccd(user.cccd),
      has_cccd: Boolean(user.cccd && String(user.cccd).trim()),
      role: user.role,
      managed_floor: user.managed_floor,
      base_salary: Number(user.base_salary || 0),
      permissions: resolvePermissions(user.role, user.permissions),
    };
    const token = signToken(safeUser);
    await AuditLogMongoDB.insertLog({
      action: 'LOGIN',
      actor_id: safeUser.id,
      actor_role: safeUser.role,
      actor_name: safeUser.full_name,
      pg_ref_type: 'user',
      pg_ref_id: safeUser.id,
      after_state: { role: safeUser.role, username: safeUser.username, portal: portal || 'default' },
      note: `Đăng nhập thành công vào hệ thống Quản lý Phòng trọ X${portal ? ` (${portal})` : ''}`,
    });
    return { token, user: safeUser };
  }

  static async register(payload = {}) {
    if (payload.role !== undefined && payload.role !== 'tenant') {
      throw httpError(403, 'Cổng đăng ký công khai chỉ tạo tài khoản Người thuê trọ.', 'FORBIDDEN_ROLE_ASSIGNMENT');
    }
    const username = String(payload.username || '').trim();
    const password = String(payload.password || '');
    const confirmPassword = payload.confirm_password;
    const full_name = String(payload.full_name || '').trim();
    const phone = normalizePhone(payload.phone);
    const email = payload.email ? String(payload.email).trim() : null;
    const cccd = String(payload.cccd || '').trim().replace(/\s+/g, '');

    if (!USERNAME_REGEX.test(username)) {
      throw httpError(400, 'Tên đăng nhập gồm 4–30 ký tự (chữ không dấu, số hoặc dấu gạch dưới).');
    }
    if (password.length < 6) {
      throw httpError(400, 'Mật khẩu phải có tối thiểu 6 ký tự.');
    }
    if (confirmPassword !== undefined && password !== String(confirmPassword)) {
      throw httpError(400, 'Mật khẩu xác nhận không khớp.');
    }
    if (full_name.length < 2) {
      throw httpError(400, 'Vui lòng nhập họ và tên đầy đủ.');
    }
    if (!/^\d{9,12}$/.test(cccd)) {
      throw httpError(400, 'Bắt buộc nhập số CCCD/CMND hợp lệ (9–12 chữ số) ngay khi đăng ký tài khoản.', 'CCCD_REQUIRED');
    }
    if (!VN_PHONE_REGEX.test(phone)) {
      throw httpError(400, 'Số điện thoại không đúng định dạng Việt Nam (ví dụ: 0909123456).');
    }
    if (email && !EMAIL_REGEX.test(email)) {
      throw httpError(400, 'Địa chỉ email không hợp lệ.');
    }

    const existingUser = await UserDB.findByUsername(username);
    if (existingUser) {
      throw httpError(409, 'Tên đăng nhập này đã có người sử dụng.', 'DUPLICATE_USERNAME');
    }
    const existingPhone = await UserDB.findByPhone(phone);
    if (existingPhone) {
      throw httpError(409, 'Số điện thoại này đã được đăng ký tài khoản khác.', 'DUPLICATE_PHONE');
    }

    const password_hash = await bcrypt.hash(password, 10);
    const created = await UserDB.create({
      username,
      password_hash,
      full_name,
      phone,
      email,
      cccd,
      role: 'tenant',
    });

    const safeUser = {
      id: created.id,
      username: created.username,
      full_name: created.full_name,
      phone: created.phone,
      email: created.email,
      cccd: maskCccd(created.cccd),
      has_cccd: true,
      role: created.role,
      permissions: {},
    };
    const token = signToken(safeUser);
    try {
      await AuditLogMongoDB.insertLog({
        action: 'USER_REGISTERED',
        actor_id: safeUser.id,
        actor_role: 'tenant',
        actor_name: safeUser.full_name,
        pg_ref_type: 'user',
        pg_ref_id: safeUser.id,
        after_state: { username: safeUser.username, phone: safeUser.phone, role: 'tenant', has_cccd: true },
        note: 'Người thuê tự đăng ký tài khoản kèm CCCD qua website khách hàng',
      });
    } catch (e) {
      console.error('Non-fatal MongoDB log error:', e.message);
    }
    return { token, user: safeUser };
  }
}

class BookingService {
  static async expireStaleBookings() {
    let expired = [];
    try {
      expired = await withPgTransaction(async (client) => {
        const rows = await BookingDB.expireStale(client);
        for (const bk of rows) {
          const room = await RoomDB.findById(bk.room_id, client);
          if (room && room.status === 'DANG_GIU_CHO') {
            const pendingCount = await BookingDB.countPendingByRoom(room.id, client);
            if (pendingCount === 0) {
              await RoomDB.updateStatus(room.id, 'TRONG', {}, client);
            }
          }
        }
        return rows;
      });
    } catch (err) {
      console.error('[BookingService.expireStaleBookings]', err.message);
      return [];
    }
    for (const bk of expired) {
      AuditLogMongoDB.insertLog({
        action: 'BOOKING_AUTO_EXPIRED',
        actor_id: null,
        actor_role: 'system',
        actor_name: 'Hệ thống tự động',
        pg_ref_type: 'booking',
        pg_ref_id: bk.id,
        before_state: { status: 'CHO_DUYET' },
        after_state: { status: 'HUY' },
        note: 'Tự động hủy phiếu giữ chỗ quá 48 giờ và mở lại phòng trống',
      }).catch(() => {});
    }
    return expired;
  }

  static async listPublicRooms({ status, maxPrice, floor }) {
    await BookingService.expireStaleBookings();
    const rooms = await RoomDB.listAll({ status: status || 'TRONG', maxPrice, floor });
    return rooms.map((r) => ({
      ...r,
      public_image_url: r.public_image_key ? MinIOStorage.getPublicUrl(r.public_image_key) : null,
    }));
  }

  static async createBooking(payload, authUser = null) {
    await BookingService.expireStaleBookings();
    if (!authUser || authUser.role !== 'tenant') {
      throw httpError(
        401,
        'Vui lòng tạo tài khoản (có sẵn CCCD) hoặc đăng nhập trước khi đặt lịch xem / giữ chỗ phòng trọ.',
        'AUTH_REQUIRED'
      );
    }
    const dbUser = await UserDB.findById(authUser.id);
    if (!dbUser || !dbUser.cccd || !String(dbUser.cccd).trim()) {
      throw httpError(
        400,
        'Tài khoản của bạn chưa có số CCCD. Vui lòng cập nhật CCCD trước khi đặt lịch hẹn xem phòng.',
        'CCCD_REQUIRED'
      );
    }
    const { room_id, visit_date, note } = payload;
    const guest_name = String(payload.guest_name || dbUser.full_name || '').trim();
    const guest_phone = String(payload.guest_phone || dbUser.phone || '').trim();
    const guest_email = payload.guest_email !== undefined ? payload.guest_email : dbUser.email;

    if (!room_id || !guest_name || !guest_phone || !visit_date) {
      throw httpError(400, 'Vui lòng điền đầy đủ phòng, họ tên, số điện thoại và ngày xem phòng.');
    }
    const cleanPhone = normalizePhone(guest_phone);
    if (!VN_PHONE_REGEX.test(cleanPhone)) {
      throw httpError(400, 'Số điện thoại không đúng định dạng Việt Nam (ví dụ: 0909123456).');
    }
    const cleanEmail = guest_email ? String(guest_email).trim() : null;
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      throw httpError(400, 'Địa chỉ email không hợp lệ.');
    }
    const todayISO = new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(visit_date)) || String(visit_date) < todayISO) {
      throw httpError(400, 'Ngày hẹn xem phòng phải từ hôm nay trở đi.');
    }
    const tenantId = dbUser.id;

    return withPgTransaction(async (client) => {
      const pendingCnt = await BookingDB.countPendingByPhoneOrTenant({ phone: cleanPhone, tenantId }, client);
      if (pendingCnt >= 1) {
        throw httpError(
          409,
          'Bạn đang có 1 yêu cầu giữ chỗ chờ xác nhận. Vui lòng chờ xử lý hoặc hủy yêu cầu cũ trước khi đặt thêm.',
          'BOOKING_LIMIT_REACHED'
        );
      }
      const room = await RoomDB.findById(Number(room_id), client);
      if (!room) throw httpError(404, 'Không tìm thấy phòng yêu cầu.');
      if (room.status !== 'TRONG') {
        throw httpError(409, `Phòng ${room.room_code} hiện không ở trạng thái Trống.`);
      }
      const floorStaff = await UserDB.findStaffByFloor(room.floor, client);
      const booking = await BookingDB.create(
        {
          room_id: room.id,
          tenant_id: tenantId,
          assigned_staff_id: floorStaff ? floorStaff.id : null,
          guest_name: guest_name.trim(),
          guest_phone: cleanPhone,
          guest_email: cleanEmail,
          visit_date,
          note,
        },
        client
      );
      await RoomDB.updateStatus(room.id, 'DANG_GIU_CHO', {}, client);
      await AuditLogMongoDB.insertLog({
        action: 'BOOKING_CREATED',
        actor_id: tenantId,
        actor_role: tenantId ? 'tenant' : 'tenant_public',
        actor_name: guest_name.trim(),
        pg_ref_type: 'booking',
        pg_ref_id: booking.id,
        before_state: { room_code: room.room_code, room_status: 'TRONG' },
        after_state: { room_code: room.room_code, floor: room.floor, room_status: 'DANG_GIU_CHO', assigned_staff_id: floorStaff?.id || null, visit_date },
        note: `Khách đặt lịch xem phòng ${room.room_code} (Tầng ${room.floor})`,
      });
      await NotificationMongoDB.create({
        user_id: floorStaff ? floorStaff.id : null,
        target_role: floorStaff ? null : 'landlord',
        title: `Lịch dẫn khách xem phòng ${room.room_code}`,
        message: `${guest_name.trim()} (${cleanPhone}) hẹn xem phòng ngày ${visit_date}.`,
        pg_ref_type: 'booking',
        pg_ref_id: booking.id,
      });
      return { ...booking, assigned_staff_name: floorStaff?.full_name || null };
    });
  }

  static async recordViewingResult({ actor, bookingId, agreed, note }) {
    const result = await withPgTransaction(async (client) => {
      const booking = await BookingDB.findById(bookingId, client);
      if (!booking) throw httpError(404, 'Không tìm thấy lịch hẹn xem phòng.');
      assertStaffFloor(actor, booking.floor);
      if (booking.status !== 'CHO_DUYET') {
        throw httpError(409, 'Lịch hẹn xem phòng này đã được cập nhật trước đó.');
      }
      if (agreed) {
        const updated = await BookingDB.markViewingConfirmed(booking.id, { viewing_note: note, staffId: actor.id }, client);
        return { booking, updated, agreed: true };
      }
      const updated = await BookingDB.updateStatus(booking.id, 'TU_CHOI', actor.id, client);
      await RoomDB.updateStatus(booking.room_id, 'TRONG', {}, client);
      return { booking, updated, agreed: false };
    });

    try {
      await AuditLogMongoDB.insertLog({
        action: result.agreed ? 'BOOKING_VIEWING_CONFIRMED' : 'BOOKING_REJECTED',
        actor_id: actor.id,
        actor_role: actor.role,
        actor_name: actor.full_name,
        pg_ref_type: 'booking',
        pg_ref_id: result.booking.id,
        before_state: { status: 'CHO_DUYET' },
        after_state: { status: result.updated.status },
        note: note || (result.agreed ? 'Khách đã xem phòng và đồng ý chốt phòng' : 'Khách không chốt phòng, mở lại Trống'),
      });
      if (result.booking.tenant_id) {
        await NotificationMongoDB.create({
          user_id: result.booking.tenant_id,
          title: result.agreed
            ? `Phòng ${result.booking.room_code} đã chốt — Mời điền thông tin hợp đồng`
            : `Đã đóng lịch xem phòng ${result.booking.room_code}`,
          message: result.agreed
            ? 'Vui lòng vào mục Tìm phòng & Giữ chỗ để điền đầy đủ CCCD, địa chỉ và thời hạn thuê để Chủ trọ đóng dấu.'
            : (note || 'Cảm ơn bạn đã đến xem phòng.'),
          pg_ref_type: 'booking',
          pg_ref_id: result.booking.id,
        });
      }
    } catch (e) { console.error('Non-fatal MongoDB log error:', e.message); }
    return result.updated;
  }

  static async transferToLandlord({ actor, bookingId, payload = {} }) {
    const start_date = String(payload.start_date || '').trim() || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const end_date = String(payload.end_date || '').trim() || new Date(Date.now() + 368 * 86400000).toISOString().slice(0, 10);
    const permanent_address = String(payload.permanent_address || '').trim() || 'Đã đối chiếu CCCD khi xem phòng trực tiếp';
    const viewing_note = String(payload.note || '').trim() || 'Khách đã xem phòng, đồng ý chốt thuê. Quản lý chuyển hồ sơ sang Chủ trọ ký.';
    if (end_date <= start_date) {
      throw httpError(400, 'Ngày kết thúc hợp đồng phải sau ngày bắt đầu.');
    }

    const result = await withPgTransaction(async (client) => {
      const booking = await BookingDB.findById(bookingId, client);
      if (!booking) throw httpError(404, 'Không tìm thấy lịch hẹn xem phòng.');
      assertStaffFloor(actor, booking.floor);
      if (!['CHO_DUYET', 'KHACH_CHOT_PHONG'].includes(booking.status)) {
        throw httpError(409, 'Hồ sơ này không ở trạng thái có thể chuyển cho Chủ trọ ký.');
      }

      const cleanPhone = normalizePhone(booking.guest_phone);
      let tenant = booking.tenant_id ? await UserDB.findById(booking.tenant_id, client) : null;
      if (!tenant && cleanPhone) tenant = await UserDB.findByPhone(cleanPhone, client);

      let plainCccd = String(payload.cccd || '').trim().replace(/\s+/g, '');
      if ((!plainCccd || plainCccd.includes('*')) && tenant?.cccd) {
        plainCccd = decryptCccd(tenant.cccd);
      }
      if (!plainCccd || !/^\d{9,12}$/.test(plainCccd)) {
        throw httpError(400, 'Hồ sơ khách chưa có số CCCD hợp lệ (9–12 số). Vui lòng nhập bổ sung CCCD trước khi chuyển Chủ trọ ký.');
      }

      const info = {
        full_name: String(payload.full_name || tenant?.full_name || booking.guest_name).trim(),
        cccd: encryptCccd(plainCccd),
        phone: normalizePhone(payload.phone || tenant?.phone || booking.guest_phone),
        permanent_address,
        start_date,
        end_date,
        deposit_amount: Number(payload.deposit_amount ?? booking.base_rent),
        note: viewing_note,
        transferred_by_id: actor.id,
        transferred_by_name: actor.full_name,
      };

      const { rows } = await client.query(
        `UPDATE bookings
         SET status = 'CHO_CHU_DONG_DAU',
             tenant_id = COALESCE(tenant_id, $2),
             viewing_note = $3,
             viewed_at = COALESCE(viewed_at, NOW()),
             tenant_info_json = $4::jsonb,
             submitted_info_at = NOW(),
             processed_by = $5
         WHERE id = $1
         RETURNING *`,
        [booking.id, tenant?.id || null, viewing_note, JSON.stringify(info), actor.id]
      );
      return { booking, updated: rows[0], info };
    });

    try {
      await AuditLogMongoDB.insertLog({
        action: 'BOOKING_TRANSFERRED_TO_LANDLORD',
        actor_id: actor.id,
        actor_role: actor.role,
        actor_name: actor.full_name,
        pg_ref_type: 'booking',
        pg_ref_id: result.booking.id,
        before_state: { status: result.booking.status },
        after_state: { status: 'CHO_CHU_DONG_DAU', room_code: result.booking.room_code, start_date, end_date },
        note: `Quản lý ${actor.full_name} chuyển hồ sơ hợp đồng phòng ${result.booking.room_code} cho Chủ trọ ký`,
      });
      await NotificationMongoDB.create({
        target_role: 'landlord',
        title: `Hồ sơ phòng ${result.booking.room_code} chờ Chủ trọ ký`,
        message: `Quản lý ${actor.full_name} đã chốt khách ${result.info.full_name} (${start_date} → ${end_date}).`,
        pg_ref_type: 'booking',
        pg_ref_id: result.booking.id,
      });
      if (result.updated.tenant_id) {
        await NotificationMongoDB.create({
          user_id: result.updated.tenant_id,
          title: `Hồ sơ phòng ${result.booking.room_code} đã chuyển Chủ trọ ký`,
          message: `Quản lý ${actor.full_name} đã chuyển hồ sơ của bạn sang Chủ trọ đóng dấu hợp đồng.`,
          pg_ref_type: 'booking',
          pg_ref_id: result.booking.id,
        });
      }
    } catch (e) { console.error('Non-fatal MongoDB log error:', e.message); }
    return result.updated;
  }

  static async submitTenantInfo({ user, bookingId, payload }) {
    const dbUser = await UserDB.findById(user.id);
    const full_name = String(payload.full_name || user.full_name || '').trim();
    let cccd = String(payload.cccd || '').trim().replace(/\s+/g, '');
    if ((!cccd || cccd.includes('*')) && dbUser?.cccd) {
      cccd = decryptCccd(dbUser.cccd);
    }
    const phone = normalizePhone(payload.phone || user.phone);
    const permanent_address = String(payload.permanent_address || '').trim();
    const start_date = String(payload.start_date || '').trim();
    const end_date = String(payload.end_date || '').trim();

    if (!full_name || cccd.length < 9 || !VN_PHONE_REGEX.test(phone) || !permanent_address || !start_date || !end_date) {
      throw httpError(400, 'Vui lòng điền đầy đủ họ tên, CCCD (từ 9 số), SĐT, địa chỉ thường trú và ngày thuê.');
    }
    if (end_date <= start_date) {
      throw httpError(400, 'Ngày kết thúc hợp đồng phải sau ngày bắt đầu.');
    }

    const result = await withPgTransaction(async (client) => {
      const booking = await BookingDB.findById(bookingId, client);
      if (!booking) throw httpError(404, 'Không tìm thấy phiếu giữ chỗ.');
      const userPhone = normalizePhone(user.phone);
      const bkPhone = normalizePhone(booking.guest_phone);
      const owns = booking.tenant_id === user.id || (userPhone && userPhone === bkPhone);
      if (!owns) {
        throw httpError(403, 'Bạn chỉ được gửi thông tin cho phiếu giữ chỗ của chính mình.', 'FORBIDDEN_OWNERSHIP');
      }
      if (booking.status !== 'KHACH_CHOT_PHONG') {
        throw httpError(409, 'Phiếu này chưa ở bước chờ khách điền thông tin (nhân viên cần xác nhận khách đã xem và chốt phòng trước).');
      }
      const info = { full_name, cccd, phone, permanent_address, start_date, end_date, note: String(payload.note || '').trim() };
      const updated = await BookingDB.submitTenantInfo(booking.id, { tenantId: user.id, tenant_info_json: info }, client);
      await client.query(`UPDATE users SET cccd = COALESCE(NULLIF(cccd, ''), $2), full_name = $3 WHERE id = $1`, [user.id, encryptCccd(cccd), full_name]);
      return { booking, updated, info };
    });

    try {
      await AuditLogMongoDB.insertLog({
        action: 'BOOKING_TENANT_INFO_SUBMITTED',
        actor_id: user.id,
        actor_role: user.role,
        actor_name: user.full_name,
        pg_ref_type: 'booking',
        pg_ref_id: result.booking.id,
        before_state: { status: 'KHACH_CHOT_PHONG' },
        after_state: { status: 'CHO_CHU_DONG_DAU', room_code: result.booking.room_code },
        note: `Khách điền đầy đủ thông tin thuê phòng ${result.booking.room_code}, chờ Chủ trọ đóng dấu`,
      });
      await NotificationMongoDB.create({
        target_role: 'landlord',
        title: `Chờ đóng dấu hợp đồng phòng ${result.booking.room_code}`,
        message: `${full_name} đã điền đầy đủ CCCD và thời hạn thuê (${start_date} → ${end_date}).`,
        pg_ref_type: 'booking',
        pg_ref_id: result.booking.id,
      });
    } catch (e) { console.error('Non-fatal MongoDB log error:', e.message); }
    return result.updated;
  }

  static async landlordStamp({ landlord, bookingId, approved, deposit_amount, note, file }) {
    let uploadedKey = null;
    if (approved && file) {
      uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'checkin', file);
    }
    let result;
    try {
      result = await withPgTransaction(async (client) => {
        const booking = await BookingDB.findById(bookingId, client);
        if (!booking) throw httpError(404, 'Không tìm thấy phiếu giữ chỗ.');
        if (booking.status !== 'CHO_CHU_DONG_DAU') {
          throw httpError(409, 'Hồ sơ này không ở trạng thái chờ Chủ trọ đóng dấu xác nhận.');
        }

        if (!approved) {
          const updated = await BookingDB.updateStatus(booking.id, 'TU_CHOI', landlord.id, client);
          await RoomDB.updateStatus(booking.room_id, 'TRONG', {}, client);
          return { booking, updated, approved: false };
        }

        const room = await RoomDB.findById(booking.room_id, client);
        const info = booking.tenant_info_json || {};
        const cleanPhone = normalizePhone(info.phone || booking.guest_phone);
        let tenant = booking.tenant_id ? await UserDB.findById(booking.tenant_id, client) : null;
        if (!tenant && cleanPhone) {
          tenant = await UserDB.findByPhone(cleanPhone, client);
        }
        if (!tenant) {
          const suffix = cleanPhone || `${Date.now().toString().slice(-6)}`;
          let username = `khach_${suffix}`;
          const clash = await UserDB.findByUsername(username, client);
          if (clash) username = `khach_${suffix}_${Math.floor(1000 + Math.random() * 9000)}`;
          const randomPwd = crypto.randomBytes(9).toString('base64url');
          const password_hash = await bcrypt.hash(randomPwd, 10);
          tenant = await UserDB.create(
            {
              username,
              password_hash,
              full_name: info.full_name || booking.guest_name,
              phone: cleanPhone || null,
              email: booking.guest_email || `${username}@phongtrox.local`,
              cccd: info.cccd ? decryptCccd(info.cccd) : null,
              role: 'tenant',
            },
            client
          );
        }

        const startDate = info.start_date || new Date().toISOString().slice(0, 10);
        const endDate = info.end_date || new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);
        const contract_code = `HD-${room.room_code}-${Date.now().toString().slice(-4)}`;
        const contract = await ContractDB.create(
          {
            contract_code,
            room_id: room.id,
            tenant_id: tenant.id,
            staff_id: booking.assigned_staff_id || landlord.id,
            stamped_by: landlord.id,
            stamped_at: new Date(),
            booking_id: booking.id,
            start_date: startDate,
            end_date: endDate,
            monthly_rent: room.base_rent,
            deposit_amount: Number(deposit_amount ?? room.base_rent),
            checkin_evidence_key: uploadedKey,
          },
          client
        );

        await BookingDB.updateStatus(booking.id, 'DA_DUYET', landlord.id, client);
        await RoomDB.updateStatus(room.id, 'DANG_THUE', {}, client);
        return { booking, room, tenant, contract, approved: true };
      });
    } catch (err) {
      if (uploadedKey) await MinIOStorage.removeObject(uploadedKey);
      throw err;
    }

    try {
      await AuditLogMongoDB.insertLog({
        action: result.approved ? 'CONTRACT_STAMPED' : 'BOOKING_REJECTED',
        actor_id: landlord.id,
        actor_role: 'landlord',
        actor_name: landlord.full_name,
        pg_ref_type: result.approved ? 'contract' : 'booking',
        pg_ref_id: result.approved ? result.contract.id : result.booking.id,
        before_state: { status: 'CHO_CHU_DONG_DAU' },
        after_state: result.approved ? { status: 'ACTIVE', contract_code: result.contract.contract_code } : { status: 'TU_CHOI' },
        media_keys: uploadedKey ? [uploadedKey] : [],
        note: note || (result.approved ? `Chủ trọ đã đóng dấu xác nhận hợp đồng ${result.contract.contract_code}` : 'Chủ trọ từ chối hồ sơ thuê phòng'),
      });
      if (result.approved && result.tenant) {
        await NotificationMongoDB.create({
          user_id: result.tenant.id,
          title: `Hợp đồng ${result.contract.contract_code} đã được đóng dấu`,
          message: `Chúc mừng bạn đã nhận phòng ${result.room.room_code}!`,
          pg_ref_type: 'contract',
          pg_ref_id: result.contract.id,
        });
      }
    } catch (e) { console.error('Non-fatal MongoDB log error:', e.message); }
    return result.approved ? result.contract : result.updated;
  }

  static async cancelMyBooking({ user, bookingId, reason }) {
    return withPgTransaction(async (client) => {
      const booking = await BookingDB.findById(bookingId, client);
      if (!booking) throw httpError(404, 'Không tìm thấy yêu cầu giữ chỗ.');
      const userPhone = normalizePhone(user.phone);
      const bkPhone = normalizePhone(booking.guest_phone);
      const owns = booking.tenant_id === user.id || (userPhone && userPhone === bkPhone);
      if (!owns) {
        throw httpError(403, 'Bạn chỉ được hủy yêu cầu giữ chỗ của chính mình.', 'FORBIDDEN_OWNERSHIP');
      }
      if (booking.status !== 'CHO_DUYET') {
        throw httpError(409, 'Chỉ có thể hủy yêu cầu giữ chỗ đang chờ xác nhận.');
      }
      const updated = await BookingDB.cancelByTenant(booking.id, reason || 'Khách thuê tự hủy yêu cầu giữ chỗ', client);
      const room = await RoomDB.findById(booking.room_id, client);
      if (room && room.status === 'DANG_GIU_CHO') {
        const remaining = await BookingDB.countPendingByRoom(room.id, client);
        if (remaining === 0) {
          await RoomDB.updateStatus(room.id, 'TRONG', {}, client);
        }
      }
      return updated;
    });
  }
}

class ContractService {
  static async checkIn({ staff, payload, file }) {
    const {
      booking_id, room_id, tenant_name, tenant_cccd, tenant_phone, tenant_email,
      start_date, end_date, deposit_amount, checklist_json,
    } = payload;

    if (!start_date || !end_date || !tenant_name) {
      throw httpError(400, 'Vui lòng nhập đầy đủ thông tin khách thuê và thời hạn hợp đồng.');
    }
    const rawCccdInput = String(tenant_cccd || '').trim();
    const isMaskedCccdInput = rawCccdInput.includes('*');
    if (!rawCccdInput && !payload.tenant_id && !booking_id) {
      throw httpError(400, 'Vui lòng nhập đầy đủ thông tin khách thuê và số CCCD.');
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

        // Định danh khách thuê theo tenant_id hoặc SĐT duy nhất (KHÔNG dùng tenant_${room_code})
        const cleanPhone = normalizePhone(tenant_phone || (booking ? booking.guest_phone : ''));
        const requestedTenantId = payload.tenant_id ? Number(payload.tenant_id) : (booking?.tenant_id ? Number(booking.tenant_id) : null);
        let tenant = null;

        if (requestedTenantId) {
          const picked = await UserDB.findById(requestedTenantId, client);
          if (!picked || picked.role !== 'tenant' || !picked.is_active) {
            throw httpError(400, 'Tài khoản người thuê được chọn không hợp lệ hoặc đã bị khóa.');
          }
          tenant = picked;
          const plainNewCccd = rawCccdInput && !isMaskedCccdInput ? rawCccdInput : null;
          if ((!tenant.cccd && plainNewCccd) || (!tenant.phone && cleanPhone)) {
            await client.query(
              `UPDATE users SET cccd = COALESCE(NULLIF(cccd, ''), $2), phone = COALESCE(NULLIF(phone, ''), $3), email = COALESCE(NULLIF(email, ''), $4) WHERE id = $1`,
              [tenant.id, plainNewCccd ? encryptCccd(plainNewCccd) : null, cleanPhone || null, tenant_email || null]
            );
          }
          if (!tenant.cccd && !plainNewCccd) {
            throw httpError(400, 'Tài khoản này chưa có CCCD, vui lòng nhập số CCCD.');
          }
        } else if (cleanPhone) {
          const byPhone = await UserDB.findByPhone(cleanPhone, client);
          if (byPhone) {
            if (byPhone.role !== 'tenant') {
              throw httpError(409, 'Số điện thoại này thuộc tài khoản nhân sự, không thể dùng lập hợp đồng thuê phòng.');
            }
            const existingPlainCccd = byPhone.cccd ? decryptCccd(byPhone.cccd) : '';
            if (existingPlainCccd && rawCccdInput && !isMaskedCccdInput && existingPlainCccd.trim() !== rawCccdInput) {
              throw httpError(409, 'Số điện thoại đã gắn với tài khoản có số CCCD khác. Vui lòng chọn đúng tài khoản người thuê.');
            }
            tenant = byPhone;
          }
        }

        if (!tenant) {
          if (!rawCccdInput || isMaskedCccdInput) {
            throw httpError(400, 'Vui lòng nhập số CCCD hợp lệ cho khách thuê mới.');
          }
          const suffix = cleanPhone || `${Date.now().toString().slice(-6)}`;
          let username = `khach_${suffix}`;
          const clash = await UserDB.findByUsername(username, client);
          if (clash) {
            username = `khach_${suffix}_${Math.floor(1000 + Math.random() * 9000)}`;
          }
          const randomPwd = crypto.randomBytes(9).toString('base64url');
          const password_hash = await bcrypt.hash(randomPwd, 10);
          tenant = await UserDB.create(
            {
              username,
              password_hash,
              full_name: tenant_name.trim(),
              phone: cleanPhone || tenant_phone || null,
              email: tenant_email || `${username}@phongtrox.local`,
              cccd: rawCccdInput,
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

    return { ...result.contract, tenant_username: result.tenant.username, uploaded_key: uploadedKey };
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
    if (damage_fee < 0 || external_cleaning_fee < 0 || Number.isNaN(damage_fee) || Number.isNaN(external_cleaning_fee)) {
      throw httpError(400, 'Chi phí khấu trừ không được âm hoặc không hợp lệ.');
    }
    const checkoutNote = String(payload.note || '').trim();
    const uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'checkout', file);
    let result;
    try {
      result = await withPgTransaction(async (client) => {
        const contract = await ContractDB.findById(contractId, client);
        if (!contract) throw httpError(404, 'Không tìm thấy hợp đồng.');
        if (contract.status === 'TERMINATED') {
          throw httpError(409, 'Hợp đồng này đã được thanh lý trước đó.');
        }

        const unsettled = await InvoiceDB.findUnsettledByContract(contract.id, client);
        const pendingReconcile = unsettled.filter((i) => i.status === 'CHO_DOI_SOAT');
        if (pendingReconcile.length > 0) {
          throw httpError(
            409,
            `Còn ${pendingReconcile.length} hóa đơn đang chờ đối soát biên lai. Vui lòng xác nhận hoặc từ chối biên lai trước khi trả phòng.`,
            'PENDING_RECONCILE_INVOICE'
          );
        }
        const unpaid_debt = unsettled
          .filter((i) => ['CHO_THANH_TOAN', 'QUA_HAN'].includes(i.status))
          .reduce((sum, i) => sum + Number(i.total_amount || 0), 0);

        const deposit = Number(contract.deposit_amount || 0);
        const total_deduction = unpaid_debt + damage_fee + external_cleaning_fee;
        const deposit_refund = Math.max(0, deposit - total_deduction);
        const tenant_owe_more = Math.max(0, total_deduction - deposit);

        const staffFeeTotal = damage_fee + external_cleaning_fee;
        if (staff.role === 'staff' && staffFeeTotal > STAFF_DEDUCTION_THRESHOLD) {
          const pending = await ContractDB.markCheckoutPendingApproval(
            contract.id,
            {
              checkout_evidence_key: uploadedKey,
              damage_fee,
              external_cleaning_fee,
              unpaid_debt,
              deposit_refund,
              tenant_owe_more,
              checkout_requested_by: staff.id,
              checkout_note: checkoutNote,
            },
            client
          );
          return { contract, terminated: pending, deposit_refund, unpaid_debt, tenant_owe_more, pending_approval: true };
        }

        const terminated = await ContractDB.terminate(
          contract.id,
          {
            checkout_evidence_key: uploadedKey,
            damage_fee,
            external_cleaning_fee,
            unpaid_debt,
            deposit_refund,
            tenant_owe_more,
            checkout_note: checkoutNote,
          },
          client
        );
        await RoomDB.updateStatus(contract.room_id, 'DANG_CHUAN_BI', { preparing_since: 'NOW' }, client);
        return { contract, terminated, deposit_refund, unpaid_debt, tenant_owe_more, pending_approval: false };
      });
    } catch (err) {
      await MinIOStorage.removeObject(uploadedKey);
      throw err;
    }

    try {
      if (result.pending_approval) {
        await AuditLogMongoDB.insertLog({
          action: 'CONTRACT_CHECKOUT_PENDING_APPROVAL',
          actor_id: staff.id,
          actor_role: staff.role,
          actor_name: staff.full_name,
          pg_ref_type: 'contract',
          pg_ref_id: result.contract.id,
          before_state: { status: result.contract.status },
          after_state: { status: 'CHECKOUT_PENDING_APPROVAL', damage_fee, external_cleaning_fee, unpaid_debt: result.unpaid_debt, deposit_refund: result.deposit_refund, tenant_owe_more: result.tenant_owe_more },
          media_keys: [uploadedKey],
          note: `Phí khấu trừ vượt ngưỡng 500.000 đ, chuyển chờ Chủ trọ duyệt`,
        });
        await NotificationMongoDB.create({
          target_role: 'landlord',
          title: `Chờ duyệt khấu trừ trả phòng ${result.contract.room_code}`,
          message: `${staff.full_name} đề xuất khấu trừ ${(damage_fee + external_cleaning_fee).toLocaleString('vi-VN')} đ cho hợp đồng ${result.contract.contract_code}.`,
          pg_ref_type: 'contract',
          pg_ref_id: result.contract.id,
        });
        return { ...result.terminated, pending_approval: true };
      }

      await InspectionMongoDB.insertInspection({
        pg_ref_type: 'contract',
        pg_ref_id: result.contract.id,
        room_id: result.contract.room_id,
        room_code: result.contract.room_code,
        contract_id: result.contract.id,
        inspection_type: 'CHECK_OUT',
        checklist: [
          { item: 'Công nợ hóa đơn cấn trừ', status: result.unpaid_debt > 0 ? 'CAN_TRU' : 'KHONG_NO', note: `${result.unpaid_debt} đ` },
          { item: 'Khấu trừ hư hại nội thất', status: damage_fee > 0 ? 'CO_KHAU_TRU' : 'DAT', note: `${damage_fee} đ` },
          { item: 'Phí vệ sinh ngoài', status: external_cleaning_fee > 0 ? 'CO_PHI' : 'KHONG', note: `${external_cleaning_fee} đ` },
        ],
        note: checkoutNote || `Thanh lý trả phòng ${result.contract.room_code}. Hoàn cọc: ${result.deposit_refund} đ${result.tenant_owe_more > 0 ? ` (Khách bù thêm: ${result.tenant_owe_more} đ)` : ''}`,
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
        after_state: { room_code: result.contract.room_code, room_status: 'DANG_CHUAN_BI', contract_status: 'TERMINATED', unpaid_debt: result.unpaid_debt, deposit_refund: result.deposit_refund, tenant_owe_more: result.tenant_owe_more },
        media_keys: [uploadedKey],
        note: `Thanh lý hợp đồng ${result.contract.contract_code}, chuyển phòng sang Đang chuẩn bị`,
      });
    } catch (mongoErr) {
      console.error('Non-fatal MongoDB log error after PG commit:', mongoErr.message);
    }
    return { ...result.terminated, pending_approval: false };
  }

  static async approveCheckout({ landlord, contractId, approved, damage_fee, external_cleaning_fee, note }) {
    const result = await withPgTransaction(async (client) => {
      const contract = await ContractDB.findById(contractId, client);
      if (!contract) throw httpError(404, 'Không tìm thấy hợp đồng.');
      if (contract.status !== 'CHECKOUT_PENDING_APPROVAL') {
        throw httpError(409, 'Hợp đồng này không ở trạng thái chờ duyệt trả phòng.');
      }

      if (!approved) {
        const reverted = await ContractDB.rejectCheckoutPending(contract.id, client);
        return { contract, updated: reverted, approved: false };
      }

      const unsettled = await InvoiceDB.findUnsettledByContract(contract.id, client);
      const pendingReconcile = unsettled.filter((i) => i.status === 'CHO_DOI_SOAT');
      if (pendingReconcile.length > 0) {
        throw httpError(409, 'Còn hóa đơn đang chờ đối soát biên lai. Vui lòng xử lý trước khi duyệt trả phòng.', 'PENDING_RECONCILE_INVOICE');
      }
      const unpaid_debt = unsettled
        .filter((i) => ['CHO_THANH_TOAN', 'QUA_HAN'].includes(i.status))
        .reduce((sum, i) => sum + Number(i.total_amount || 0), 0);

      const finalDmg = damage_fee !== undefined ? Number(damage_fee) : Number(contract.damage_fee || 0);
      const finalCln = external_cleaning_fee !== undefined ? Number(external_cleaning_fee) : Number(contract.external_cleaning_fee || 0);
      if (finalDmg < 0 || finalCln < 0) {
        throw httpError(400, 'Chi phí khấu trừ không được âm.');
      }
      const deposit = Number(contract.deposit_amount || 0);
      const total_deduction = unpaid_debt + finalDmg + finalCln;
      const deposit_refund = Math.max(0, deposit - total_deduction);
      const tenant_owe_more = Math.max(0, total_deduction - deposit);

      const terminated = await ContractDB.terminate(
        contract.id,
        {
          checkout_evidence_key: contract.checkout_evidence_key,
          damage_fee: finalDmg,
          external_cleaning_fee: finalCln,
          unpaid_debt,
          deposit_refund,
          tenant_owe_more,
          checkout_note: note || contract.checkout_note || '',
        },
        client
      );
      await RoomDB.updateStatus(contract.room_id, 'DANG_CHUAN_BI', { preparing_since: 'NOW' }, client);
      return { contract, updated: terminated, approved: true, finalDmg, finalCln, unpaid_debt, deposit_refund, tenant_owe_more };
    });

    try {
      await AuditLogMongoDB.insertLog({
        action: result.approved ? 'CONTRACT_CHECKOUT_APPROVED' : 'CONTRACT_CHECKOUT_REJECTED',
        actor_id: landlord.id,
        actor_role: landlord.role,
        actor_name: landlord.full_name,
        pg_ref_type: 'contract',
        pg_ref_id: result.contract.id,
        before_state: { status: 'CHECKOUT_PENDING_APPROVAL' },
        after_state: result.approved
          ? { status: 'TERMINATED', damage_fee: result.finalDmg, external_cleaning_fee: result.finalCln, unpaid_debt: result.unpaid_debt, deposit_refund: result.deposit_refund, tenant_owe_more: result.tenant_owe_more }
          : { status: 'ACTIVE' },
        note: note || (result.approved ? 'Chủ trọ duyệt khấu trừ và thanh lý trả phòng' : 'Chủ trọ từ chối mức khấu trừ trả phòng'),
      });
      if (result.contract.checkout_requested_by) {
        await NotificationMongoDB.create({
          user_id: result.contract.checkout_requested_by,
          title: result.approved
            ? `Đã duyệt thanh lý phòng ${result.contract.room_code}`
            : `Từ chối khấu trừ phòng ${result.contract.room_code}`,
          message: note || (result.approved ? 'Hợp đồng đã kết thúc, phòng chuyển sang Đang dọn.' : 'Vui lòng kiểm tra và lập lại đề xuất khấu trừ.'),
          pg_ref_type: 'contract',
          pg_ref_id: result.contract.id,
        });
      }
    } catch (e) {
      console.error('Non-fatal MongoDB log error:', e.message);
    }
    return result.updated;
  }

  static async confirmRoomReady({ staff, roomId, note, file }) {
    if (!file) throw httpError(400, 'Nhân viên vận hành bắt buộc tải ảnh xác nhận phòng đã vệ sinh đạt chuẩn.');
    const roomCheck = await RoomDB.findById(roomId);
    if (!roomCheck) throw httpError(404, 'Không tìm thấy phòng.');
    assertStaffFloor(staff, roomCheck.floor);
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
    const paymentMethod = String(payload.payment_method || 'ONLINE').toUpperCase() === 'CASH' ? 'CASH' : 'ONLINE';
    const amount = Number(payload.amount || 0);
    if (amount <= 0) {
      throw httpError(400, 'Số tiền thanh toán phải lớn hơn 0.');
    }
    let transaction_ref = String(payload.transaction_ref || '').trim();
    if (paymentMethod === 'ONLINE') {
      if (!file) throw httpError(400, 'Vui lòng đính kèm ảnh biên lai chuyển khoản Online.');
      if (!transaction_ref) throw httpError(400, 'Vui lòng nhập mã giao dịch chuyển khoản.');
    } else {
      transaction_ref = transaction_ref || `TIEN_MAT-${Date.now().toString().slice(-6)}`;
    }

    let uploadedKey = null;
    if (file) {
      uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'receipts', file);
    }
    let result;
    try {
      result = await withPgTransaction(async (client) => {
        const invoice = await InvoiceDB.findById(invoiceId, client);
        if (!invoice) throw httpError(404, 'Không tìm thấy hóa đơn.');
        if (invoice.tenant_id !== user.id) {
          throw httpError(403, 'Bạn chỉ được nộp xác nhận thanh toán cho hóa đơn của chính mình.', 'FORBIDDEN_OWNERSHIP');
        }
        if (invoice.status === 'DA_THANH_TOAN') {
          throw httpError(409, 'Hóa đơn này đã được thanh toán.');
        }
        if (invoice.status === 'DA_HUY') {
          throw httpError(409, 'Hóa đơn này đã bị hủy.');
        }
        const payment = await PaymentDB.create(
          {
            invoice_id: invoice.id,
            tenant_id: user.id,
            amount,
            payment_method: paymentMethod,
            transaction_ref,
            receipt_image_key: uploadedKey,
            status: 'CHO_DOI_SOAT',
          },
          client
        );
        await InvoiceDB.updateStatus(invoice.id, 'CHO_DOI_SOAT', { payment_method: paymentMethod }, client);
        const floorStaff = await UserDB.findStaffByFloor(invoice.floor, client);
        return { invoice, payment, floorStaff };
      });
    } catch (err) {
      if (uploadedKey) await MinIOStorage.removeObject(uploadedKey);
      throw err;
    }

    try {
      await NotificationMongoDB.create({
        user_id: result.floorStaff ? result.floorStaff.id : null,
        target_role: result.floorStaff ? null : 'landlord',
        title: paymentMethod === 'CASH'
          ? `Khách báo đóng tiền mặt ${result.invoice.invoice_code}`
          : `Khách nộp biên lai CK ${result.invoice.invoice_code}`,
        message: `${user.full_name} (${amount.toLocaleString('vi-VN')} đ) — Vui lòng xác nhận đã nhận đủ hay chưa.`,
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
      assertStaffFloor(staff, payment.floor);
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
        { paid_at: approved, payment_method: payment.payment_method },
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
      after_state: { invoice_status: result.updatedInv.status, payment_status: result.updatedPay.status, amount: result.payment.amount, payment_method: result.payment.payment_method },
      media_keys: result.payment.receipt_image_key ? [result.payment.receipt_image_key] : [],
      note: note || (approved ? 'Xác nhận đã nhận đủ tiền' : 'Chưa nhận được / từ chối thanh toán'),
    });

    await NotificationMongoDB.create({
      user_id: result.payment.tenant_id,
      title: approved ? `Đã xác nhận thu đủ ${result.payment.invoice_code}` : `Thanh toán ${result.payment.invoice_code} chưa hợp lệ`,
      message: note || (approved ? 'Cảm ơn bạn đã thanh toán.' : 'Nhân viên chưa nhận đủ tiền, vui lòng kiểm tra lại.'),
      pg_ref_type: 'invoice',
      pg_ref_id: result.payment.invoice_id,
    });

    return result;
  }

  static async confirmDirectPayment({ staff, invoiceId, payment_method = 'CASH', paid_enough = true, note = '' }) {
    const method = String(payment_method).toUpperCase() === 'ONLINE' ? 'ONLINE' : 'CASH';
    const result = await withPgTransaction(async (client) => {
      const invoice = await InvoiceDB.findById(invoiceId, client);
      if (!invoice) throw httpError(404, 'Không tìm thấy hóa đơn.');
      assertStaffFloor(staff, invoice.floor);
      if (invoice.status === 'DA_THANH_TOAN') {
        throw httpError(409, 'Hóa đơn này đã được thanh toán.');
      }
      if (invoice.status === 'DA_HUY') {
        throw httpError(409, 'Hóa đơn này đã bị hủy.');
      }

      if (!paid_enough) {
        // Đánh dấu chưa thu đủ và nhắc khách
        await InvoiceDB.markReminded(invoice.id, client);
        for (const p of (invoice.payments || []).filter((x) => x.status === 'CHO_DOI_SOAT')) {
          await PaymentDB.reconcile(p.id, { status: 'TU_CHOI', reconciled_by: staff.id, reconcile_note: note || 'Chưa thu đủ tiền' }, client);
        }
        if (invoice.status === 'CHO_DOI_SOAT') {
          await InvoiceDB.updateStatus(invoice.id, 'CHO_THANH_TOAN', {}, client);
        }
        return { invoice, paid_enough: false };
      }

      const pendingPays = (invoice.payments || []).filter((x) => x.status === 'CHO_DOI_SOAT');
      if (pendingPays.length) {
        for (const p of pendingPays) {
          await PaymentDB.reconcile(p.id, { status: 'DA_XAC_NHAN', reconciled_by: staff.id, reconcile_note: note || `Xác nhận thu đủ (${method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'})` }, client);
        }
      } else {
        const pay = await PaymentDB.create(
          {
            invoice_id: invoice.id,
            tenant_id: invoice.tenant_id,
            amount: Number(invoice.total_amount),
            payment_method: method,
            transaction_ref: method === 'CASH' ? `TIEN_MAT-${Date.now().toString().slice(-6)}` : `CK_XAC_NHAN-${Date.now().toString().slice(-6)}`,
            receipt_image_key: null,
            status: 'CHO_DOI_SOAT',
          },
          client
        );
        await PaymentDB.reconcile(pay.id, { status: 'DA_XAC_NHAN', reconciled_by: staff.id, reconcile_note: note || `Nhân viên xác nhận đã thu đủ (${method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'})` }, client);
      }

      const updatedInv = await InvoiceDB.updateStatus(invoice.id, 'DA_THANH_TOAN', { paid_at: true, payment_method: method }, client);
      return { invoice, updatedInv, paid_enough: true, method };
    });

    try {
      await AuditLogMongoDB.insertLog({
        action: result.paid_enough ? 'PAYMENT_RECONCILED_APPROVED' : 'INVOICE_REMINDED',
        actor_id: staff.id,
        actor_role: staff.role,
        actor_name: staff.full_name,
        pg_ref_type: 'invoice',
        pg_ref_id: result.invoice.id,
        before_state: { status: result.invoice.status },
        after_state: result.paid_enough ? { status: 'DA_THANH_TOAN', payment_method: method } : { status: 'CHO_THANH_TOAN' },
        note: note || (result.paid_enough ? `Xác nhận đã thu đủ (${method === 'CASH' ? 'Tiền mặt' : 'Online'})` : 'Báo khách chưa thu đủ tiền'),
      });
      await NotificationMongoDB.create({
        user_id: result.invoice.tenant_id,
        title: result.paid_enough
          ? `Đã thu đủ hóa đơn ${result.invoice.invoice_code}`
          : `Chưa nhận đủ tiền hóa đơn ${result.invoice.invoice_code}`,
        message: note || (result.paid_enough ? 'Cảm ơn bạn đã thanh toán.' : 'Vui lòng liên hệ nhân viên tầng để kiểm tra lại.'),
        pg_ref_type: 'invoice',
        pg_ref_id: result.invoice.id,
      });
    } catch (e) { console.error('Non-fatal MongoDB log error:', e.message); }
    return result;
  }

  static async remindInvoice({ staff, invoiceId, message }) {
    const invoice = await InvoiceDB.findById(invoiceId);
    if (!invoice) throw httpError(404, 'Không tìm thấy hóa đơn.');
    assertStaffFloor(staff, invoice.floor);
    if (['DA_THANH_TOAN', 'DA_HUY'].includes(invoice.status)) {
      throw httpError(409, 'Hóa đơn này đã hoàn tất hoặc đã hủy.');
    }
    const updated = await InvoiceDB.markReminded(invoice.id);
    const noteText = String(message || '').trim()
      || `Nhắc nhở đóng hóa đơn ${invoice.invoice_code} phòng ${invoice.room_code} (${Number(invoice.total_amount).toLocaleString('vi-VN')} đ).`;
    await NotificationMongoDB.create({
      user_id: invoice.tenant_id,
      title: `Nhắc đóng tiền phòng ${invoice.room_code} kỳ ${invoice.billing_month}`,
      message: noteText,
      pg_ref_type: 'invoice',
      pg_ref_id: invoice.id,
    });
    await AuditLogMongoDB.insertLog({
      action: 'INVOICE_REMINDED',
      actor_id: staff.id,
      actor_role: staff.role,
      actor_name: staff.full_name,
      pg_ref_type: 'invoice',
      pg_ref_id: invoice.id,
      note: noteText,
    });
    return updated;
  }

  static async voidInvoice({ landlord, invoiceId, reason }) {
    const cleanReason = String(reason || '').trim();
    if (cleanReason.length < 5) {
      throw httpError(400, 'Vui lòng nhập lý do hủy hóa đơn (tối thiểu 5 ký tự).');
    }
    const result = await withPgTransaction(async (client) => {
      const invoice = await InvoiceDB.findById(invoiceId, client);
      if (!invoice) throw httpError(404, 'Không tìm thấy hóa đơn.');
      if (invoice.status === 'DA_THANH_TOAN') {
        throw httpError(409, 'Không thể hủy hóa đơn đã thu tiền thành công.');
      }
      if (invoice.status === 'DA_HUY') {
        throw httpError(409, 'Hóa đơn này đã được hủy trước đó.');
      }
      const voided = await InvoiceDB.voidInvoice(invoice.id, { void_reason: cleanReason, voided_by: landlord.id }, client);
      for (const p of (invoice.payments || []).filter((x) => x.status === 'CHO_DOI_SOAT')) {
        await PaymentDB.reconcile(p.id, { status: 'TU_CHOI', reconciled_by: landlord.id, reconcile_note: `Hóa đơn đã hủy: ${cleanReason}` }, client);
      }
      await MaintenanceTicketDB.unbillByInvoice(invoice.id, client);
      return { invoice, voided };
    });

    try {
      await AuditLogMongoDB.insertLog({
        action: 'INVOICE_VOIDED',
        actor_id: landlord.id,
        actor_role: landlord.role,
        actor_name: landlord.full_name,
        pg_ref_type: 'invoice',
        pg_ref_id: result.invoice.id,
        before_state: { status: result.invoice.status, total_amount: result.invoice.total_amount },
        after_state: { status: 'DA_HUY', void_reason: cleanReason },
        note: `Hủy hóa đơn ${result.invoice.invoice_code}: ${cleanReason}`,
      });
      await NotificationMongoDB.create({
        user_id: result.invoice.tenant_id,
        title: `Hóa đơn ${result.invoice.invoice_code} đã được hủy`,
        message: `Lý do: ${cleanReason}. Vui lòng theo dõi hóa đơn điều chỉnh mới.`,
        pg_ref_type: 'invoice',
        pg_ref_id: result.invoice.id,
      });
    } catch (e) {
      console.error('Non-fatal MongoDB log error:', e.message);
    }
    return result.voided;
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
          `SELECT c.*, r.room_code, r.floor FROM contracts c JOIN rooms r ON r.id = c.room_id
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
        const floorStaff = await UserDB.findStaffByFloor(contract.floor, client);
        return { ticket, contract, floorStaff };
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
        user_id: result.floorStaff ? result.floorStaff.id : null,
        target_role: result.floorStaff ? null : 'landlord',
        title: `Phiếu bảo trì mới ${result.ticket.ticket_code} (Tầng ${result.contract.floor})`,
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

  static async staffCreateAndAssign({ actor, payload, file }) {
    const roomId = Number(payload.room_id);
    const technicianId = Number(payload.technician_id);
    const title = String(payload.title || '').trim();
    const description = String(payload.description || '').trim();
    const priority = ['THAP', 'TRUNG_BINH', 'CAO', 'KHAN_CAP'].includes(payload.priority) ? payload.priority : 'TRUNG_BINH';
    if (!roomId || !technicianId || !title || !description) {
      throw httpError(400, 'Vui lòng chọn phòng, kỹ thuật viên và nhập tiêu đề, mô tả công việc.');
    }
    const tech = await UserDB.findById(technicianId);
    if (!tech || tech.role !== 'technician' || !tech.is_active) {
      throw httpError(400, 'Kỹ thuật viên được chọn không hợp lệ.');
    }
    let uploadedKey = null;
    if (file) {
      uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'maintenance/issues', file);
    }
    try {
      const result = await withPgTransaction(async (client) => {
        const room = await RoomDB.findById(roomId, client);
        if (!room) throw httpError(404, 'Không tìm thấy phòng.');
        assertStaffFloor(actor, room.floor);
        const cRes = await client.query(
          `SELECT id, tenant_id FROM contracts WHERE room_id = $1 AND status IN ('ACTIVE','EXTEND_REQUESTED','CHECKOUT_REQUESTED') ORDER BY id DESC LIMIT 1`,
          [room.id]
        );
        const activeContract = cRes.rows[0] || null;
        const ticket_code = `BT-${room.room_code}-${Date.now().toString().slice(-4)}`;
        const ticket = await MaintenanceTicketDB.create(
          {
            ticket_code,
            room_id: room.id,
            contract_id: activeContract ? activeContract.id : null,
            tenant_id: activeContract ? activeContract.tenant_id : actor.id,
            assigned_staff_id: actor.id,
            technician_id: tech.id,
            title,
            description,
            priority,
            status: 'DA_PHAN_CONG',
            issue_photo_key: uploadedKey,
          },
          client
        );
        return { ticket, room };
      });
      await TicketTimelineMongoDB.insertEvent({
        pg_ref_id: result.ticket.id,
        ticket_code: result.ticket.ticket_code,
        room_code: result.room.room_code,
        event_type: 'ASSIGNED',
        summary: `Quản lý ${actor.full_name} tạo & phân công KTV ${tech.full_name}`,
        note: description,
        media_keys: uploadedKey ? [uploadedKey] : [],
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
        pg_ref_id: result.ticket.id,
        after_state: { ticket_code: result.ticket.ticket_code, status: 'DA_PHAN_CONG', technician_id: tech.id, room_code: result.room.room_code },
        media_keys: uploadedKey ? [uploadedKey] : [],
        note: `Quản lý tạo và điều phối trực tiếp cho KTV ${tech.full_name}`,
      });
      await NotificationMongoDB.create({
        user_id: tech.id,
        title: `Phiếu sửa chữa mới ${result.ticket.ticket_code}`,
        message: `Phòng ${result.room.room_code}: ${title} (giao bởi Quản lý ${actor.full_name})`,
        pg_ref_type: 'maintenance_ticket',
        pg_ref_id: result.ticket.id,
      });
      return { ...result.ticket, room_code: result.room.room_code, technician_name: tech.full_name };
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
    assertStaffFloor(actor, ticket.floor);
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
      const floorStaff = await UserDB.findStaffByFloor(ticket.floor);
      await TicketTimelineMongoDB.insertEvent({
        pg_ref_id: ticket.id,
        ticket_code: ticket.ticket_code,
        room_code: ticket.room_code,
        event_type: 'COMPLETED_WAITING_STAFF_APPROVAL',
        summary: 'KTV hoàn thành sửa chữa, chờ nhân viên tầng duyệt',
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
        after_state: { status: 'CHO_NHAN_VIEN_DUYET' },
        media_keys: [uploadedKey],
        note: note || '',
      });
      await NotificationMongoDB.create({
        user_id: floorStaff ? floorStaff.id : null,
        target_role: floorStaff ? null : 'landlord',
        title: `Chờ duyệt sửa chữa xong ${ticket.ticket_code}`,
        message: `Phòng ${ticket.room_code}: KTV ${user.full_name} đã tải ảnh hoàn thành.`,
        pg_ref_type: 'maintenance_ticket',
        pg_ref_id: ticket.id,
      });
      return updated;
    } catch (err) {
      await MinIOStorage.removeObject(uploadedKey);
      throw err;
    }
  }

  static async staffApproveCompletion({ staff, ticketId, approved, note }) {
    const ticket = await MaintenanceTicketDB.findById(ticketId);
    if (!ticket) throw httpError(404, 'Không tìm thấy phiếu bảo trì.');
    assertStaffFloor(staff, ticket.floor);
    if (ticket.status !== 'CHO_NHAN_VIEN_DUYET') {
      throw httpError(409, 'Phiếu này chưa ở trạng thái chờ nhân viên duyệt.');
    }
    const updated = await MaintenanceTicketDB.staffApproveCompletion(ticket.id, {
      approved: Boolean(approved),
      staffId: staff.id,
      note,
    });
    await TicketTimelineMongoDB.insertEvent({
      pg_ref_id: ticket.id,
      ticket_code: ticket.ticket_code,
      room_code: ticket.room_code,
      event_type: approved ? 'STAFF_APPROVED_COMPLETION' : 'STAFF_REJECTED_COMPLETION',
      summary: approved ? 'Nhân viên tầng đã duyệt hoàn thành sửa chữa' : 'Nhân viên yêu cầu kỹ thuật viên sửa lại',
      note: note || '',
      actor_id: staff.id,
      actor_name: staff.full_name,
      actor_role: staff.role,
    });
    await AuditLogMongoDB.insertLog({
      action: approved ? 'TICKET_STAFF_APPROVED' : 'TICKET_STAFF_REJECTED',
      actor_id: staff.id,
      actor_role: staff.role,
      actor_name: staff.full_name,
      pg_ref_type: 'maintenance_ticket',
      pg_ref_id: ticket.id,
      before_state: { status: 'CHO_NHAN_VIEN_DUYET' },
      after_state: { status: updated.status },
      note: note || '',
    });
    if (ticket.technician_id) {
      await NotificationMongoDB.create({
        user_id: ticket.technician_id,
        title: approved ? `Đã duyệt phiếu ${ticket.ticket_code}` : `Yêu cầu sửa lại ${ticket.ticket_code}`,
        message: note || (approved ? 'Công việc đã hoàn tất đạt yêu cầu.' : 'Vui lòng kiểm tra và xử lý lại.'),
        pg_ref_type: 'maintenance_ticket',
        pg_ref_id: ticket.id,
      });
    }
    if (approved) {
      await NotificationMongoDB.create({
        user_id: ticket.tenant_id,
        title: `Đã sửa xong sự cố ${ticket.ticket_code}`,
        message: `Nhân viên tầng đã nghiệm thu đạt yêu cầu phòng ${ticket.room_code}.`,
        pg_ref_type: 'maintenance_ticket',
        pg_ref_id: ticket.id,
      });
    }
    return updated;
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

class CashflowService {
  static async listEntries(user, { entryType, floor, month } = {}) {
    const scopeFloor = user.role === 'staff' ? user.managed_floor : (floor != null && floor !== '' ? Number(floor) : undefined);
    const [entries, totals, invRes] = await Promise.all([
      CashflowDB.listAll({ entryType, floor: scopeFloor, month }),
      CashflowDB.getTotals({ month, floor: scopeFloor }),
      pgPool.query(
        `SELECT COALESCE(SUM(i.total_amount), 0) AS invoice_revenue
         FROM invoices i
         JOIN rooms r ON r.id = i.room_id
         WHERE i.status = 'DA_THANH_TOAN'
           ${month && /^\d{4}-\d{2}$/.test(month) ? `AND i.billing_month = '${month}'` : ''}
           ${scopeFloor != null ? `AND r.floor = ${Number(scopeFloor)}` : ''}`
      ),
    ]);
    const invoice_revenue = Number(invRes.rows[0].invoice_revenue || 0);
    return {
      floor: scopeFloor || null,
      entries: entries.map((e) => ({
        ...e,
        amount: Number(e.amount || 0),
        evidence_url: e.evidence_key ? MinIOStorage.getMediaUrl(e.evidence_key, user.id) : null,
      })),
      summary: {
        ...totals,
        balance: totals.total_thu - totals.total_chi,
        invoice_revenue,
        combined_income: totals.total_thu + invoice_revenue,
      },
    };
  }

  static async createEntry({ actor, payload, file }) {
    const entry_type = String(payload.entry_type || '').toUpperCase();
    const category = String(payload.category || '').trim();
    const title = String(payload.title || '').trim();
    const amount = Number(payload.amount || 0);
    const payment_method = String(payload.payment_method || 'CASH').toUpperCase() === 'ONLINE' ? 'ONLINE' : 'CASH';
    const entry_date = String(payload.entry_date || new Date().toISOString().slice(0, 10)).trim();
    const note = String(payload.note || '').trim();
    const room_id = payload.room_id ? Number(payload.room_id) : null;

    if (!['THU', 'CHI'].includes(entry_type)) throw httpError(400, 'Loại phiếu phải là THU hoặc CHI.');
    if (category.length < 2) throw httpError(400, 'Vui lòng chọn hoặc nhập danh mục thu/chi.');
    if (title.length < 3) throw httpError(400, 'Vui lòng nhập nội dung phiếu thu/chi.');
    if (!Number.isFinite(amount) || amount <= 0) throw httpError(400, 'Số tiền phải lớn hơn 0.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entry_date)) throw httpError(400, 'Ngày chứng từ không hợp lệ (YYYY-MM-DD).');

    let floor = payload.floor != null && payload.floor !== '' ? Number(payload.floor) : null;
    if (actor.role === 'staff') {
      floor = actor.managed_floor ? Number(actor.managed_floor) : null;
    }
    if (room_id) {
      const room = await RoomDB.findById(room_id);
      if (!room) throw httpError(404, 'Không tìm thấy phòng được chọn.');
      assertStaffFloor(actor, room.floor);
      floor = room.floor;
    }

    let uploadedKey = null;
    if (file) {
      uploadedKey = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'cashflow', file);
    }
    const prefix = entry_type === 'THU' ? 'THU' : 'CHI';
    const entry_code = `${prefix}-${entry_date.replace(/-/g, '').slice(0, 6)}-${Date.now().toString().slice(-4)}`;
    let entry;
    try {
      entry = await CashflowDB.create({
        entry_code,
        entry_type,
        category,
        title,
        amount,
        payment_method,
        entry_date,
        floor,
        room_id,
        note,
        evidence_key: uploadedKey,
        created_by: actor.id,
      });
    } catch (err) {
      if (uploadedKey) await MinIOStorage.removeObject(uploadedKey);
      throw err;
    }

    try {
      await AuditLogMongoDB.insertLog({
        action: 'CASHFLOW_CREATED',
        actor_id: actor.id,
        actor_role: actor.role,
        actor_name: actor.full_name,
        pg_ref_type: 'cashflow',
        pg_ref_id: entry.id,
        after_state: { entry_code, entry_type, category, amount, payment_method, floor },
        media_keys: uploadedKey ? [uploadedKey] : [],
        note: `${entry_type === 'THU' ? 'Phiếu Thu' : 'Phiếu Chi'}: ${title} (${amount.toLocaleString('vi-VN')} đ)`,
      });
      if (actor.role === 'staff') {
        await NotificationMongoDB.create({
          target_role: 'landlord',
          title: `${entry_type === 'THU' ? 'Thu' : 'Chi'} vận hành mới: ${amount.toLocaleString('vi-VN')} đ`,
          message: `Quản lý ${actor.full_name} lập phiếu "${title}" (${category}).`,
          pg_ref_type: 'cashflow',
          pg_ref_id: entry.id,
        });
      }
    } catch (e) { console.error('Non-fatal MongoDB log error:', e.message); }

    return {
      ...entry,
      amount: Number(entry.amount || 0),
      evidence_url: uploadedKey ? MinIOStorage.getMediaUrl(uploadedKey, actor.id) : null,
    };
  }
}

class DashboardService {
  static async getTodoSummary(user) {
    const items = [];
    const badges = {
      MHDashboardVaTraCuu: 0,
      MHCanLamHomNay: 0,
      MHXuLyYeuCauKhach: 0,
      MHLapHopDong: 0,
      MHHoSoHopDong: 0,
      MHThanhLyTraPhong: 0,
      MHQuanLyThuChi: 0,
      MHDoiSoatThuNgan: 0,
      MHDieuPhoiBaoTri: 0,
      MHDuyetChiPhiBaoTri: 0,
      MHXuLyKyThuat: 0,
      MHCongViecVanHanh: 0,
    };

    if (user.role === 'landlord') {
      const [bkRes, ctRes, qtRes, expRes] = await Promise.all([
        pgPool.query(`SELECT COUNT(*)::int AS cnt FROM bookings WHERE status = 'CHO_CHU_DONG_DAU'`),
        pgPool.query(`SELECT COUNT(*)::int AS cnt FROM contracts WHERE status IN ('EXTEND_REQUESTED', 'CHECKOUT_REQUESTED', 'CHECKOUT_PENDING_APPROVAL')`),
        pgPool.query(`SELECT COUNT(*)::int AS cnt FROM maintenance_tickets WHERE status = 'CHO_DUYET_CHI_PHI'`),
        pgPool.query(`SELECT COUNT(*)::int AS cnt FROM contracts WHERE status <> 'TERMINATED' AND end_date <= CURRENT_DATE + 30`),
      ]);
      const stampCnt = bkRes.rows[0].cnt;
      const ctCnt = ctRes.rows[0].cnt;
      const quoteCnt = qtRes.rows[0].cnt;
      const expCnt = expRes.rows[0].cnt;
      badges.MHLapHopDong = stampCnt;
      badges.MHThanhLyTraPhong = ctCnt;
      badges.MHDuyetChiPhiBaoTri = quoteCnt;
      badges.MHHoSoHopDong = expCnt;
      badges.MHDashboardVaTraCuu = stampCnt + ctCnt + quoteCnt + expCnt;

      if (stampCnt > 0) items.push({ level: 'urgent', count: `${stampCnt} hồ sơ`, title: 'Hợp đồng Quản lý chuyển chờ ký', desc: 'Khách đã xem & chốt phòng, chờ Chủ trọ ký đóng dấu.', btn: 'Ký hợp đồng', view: 'MHLapHopDong' });
      if (expCnt > 0) items.push({ level: 'urgent', count: `${expCnt} hợp đồng`, title: 'Hợp đồng sắp hết hạn (≤30 ngày)', desc: 'Kiểm tra hồ sơ đã ký để chủ động gia hạn hoặc tìm khách.', btn: 'Xem hồ sơ', view: 'MHHoSoHopDong' });
      if (ctCnt > 0) items.push({ level: 'warn', count: `${ctCnt} hợp đồng`, title: 'Yêu cầu gia hạn / trả phòng', desc: 'Cần Chủ trọ phê duyệt hợp đồng.', btn: 'Xem ngay', view: 'MHThanhLyTraPhong' });
      if (quoteCnt > 0) items.push({ level: 'warn', count: `${quoteCnt} báo giá`, title: 'Báo giá vật tư chờ duyệt', desc: 'Kỹ thuật viên đang chờ duyệt chi phí.', btn: 'Duyệt chi phí', view: 'MHDuyetChiPhiBaoTri' });
    } else if (user.role === 'staff') {
      const fl = user.managed_floor ? Number(user.managed_floor) : -1;
      const [bkRes, clnRes, invRes, tkNewRes, tkAppRes, taskRes] = await Promise.all([
        pgPool.query(`SELECT COUNT(*)::int AS cnt FROM bookings b JOIN rooms r ON r.id = b.room_id WHERE r.floor = $1 AND b.status IN ('CHO_DUYET', 'KHACH_CHOT_PHONG')`, [fl]),
        pgPool.query(`SELECT COUNT(*)::int AS cnt FROM rooms WHERE floor = $1 AND status = 'DANG_CHUAN_BI'`, [fl]),
        pgPool.query(`SELECT COUNT(*)::int AS cnt FROM invoices i JOIN rooms r ON r.id = i.room_id WHERE r.floor = $1 AND i.status IN ('CHO_DOI_SOAT', 'QUA_HAN', 'CHO_THANH_TOAN')`, [fl]),
        pgPool.query(`SELECT COUNT(*)::int AS cnt FROM maintenance_tickets t JOIN rooms r ON r.id = t.room_id WHERE r.floor = $1 AND t.status = 'MOI_TAO'`, [fl]),
        pgPool.query(`SELECT COUNT(*)::int AS cnt FROM maintenance_tickets t JOIN rooms r ON r.id = t.room_id WHERE r.floor = $1 AND t.status = 'CHO_NHAN_VIEN_DUYET'`, [fl]),
        pgPool.query(`SELECT COUNT(*)::int AS cnt FROM staff_tasks WHERE assigned_to = $1 AND status <> 'HOAN_THANH'`, [user.id]),
      ]);
      const bkCnt = bkRes.rows[0].cnt;
      const clnCnt = clnRes.rows[0].cnt;
      const invCnt = invRes.rows[0].cnt;
      const tkNew = tkNewRes.rows[0].cnt;
      const tkApp = tkAppRes.rows[0].cnt;
      const taskCnt = taskRes.rows[0].cnt;

      badges.MHXuLyYeuCauKhach = bkCnt + clnCnt;
      badges.MHDoiSoatThuNgan = invCnt;
      badges.MHDieuPhoiBaoTri = tkNew + tkApp;
      badges.MHCongViecVanHanh = taskCnt;
      badges.MHCanLamHomNay = bkCnt + clnCnt + invCnt + tkNew + tkApp + taskCnt;

      if (bkCnt > 0) items.push({ level: 'info', count: `${bkCnt} khách`, title: `Tiếp khách & chuyển HĐ Tầng ${fl}`, desc: 'Nếu khách chốt, chuyển thẳng hồ sơ sang Chủ trọ ký.', btn: 'Tiếp khách', view: 'MHXuLyYeuCauKhach' });
      if (clnCnt > 0) items.push({ level: 'warn', count: `${clnCnt} phòng`, title: `Phòng cần dọn vệ sinh Tầng ${fl}`, desc: 'Chụp ảnh & xác nhận đã dọn sạch.', btn: 'Cập nhật dọn', view: 'MHXuLyYeuCauKhach' });
      if (invCnt > 0) items.push({ level: 'urgent', count: `${invCnt} hóa đơn`, title: `Thu tiền & nhắc nợ Tầng ${fl}`, desc: 'Xác nhận chuyển khoản/tiền mặt hoặc gửi nhắc.', btn: 'Thu tiền', view: 'MHDoiSoatThuNgan' });
      if (tkNew > 0) items.push({ level: 'warn', count: `${tkNew} sự cố`, title: `Sắp xếp KTV sửa Tầng ${fl}`, desc: 'Phân công kỹ thuật viên cho sự cố mới.', btn: 'Giao KTV', view: 'MHDieuPhoiBaoTri' });
      if (tkApp > 0) items.push({ level: 'info', count: `${tkApp} phiếu`, title: `Duyệt sửa chữa xong Tầng ${fl}`, desc: 'Kiểm tra ảnh nghiệm thu của kỹ thuật viên.', btn: 'Duyệt ngay', view: 'MHDieuPhoiBaoTri' });
      if (taskCnt > 0) items.push({ level: 'info', count: `${taskCnt} việc`, title: 'Công việc Chủ trọ giao', desc: 'Cập nhật tiến độ công việc được giao.', btn: 'Xem việc', view: 'MHCongViecVanHanh' });
    } else if (user.role === 'technician') {
      const tkRes = await pgPool.query(
        `SELECT COUNT(*)::int AS cnt FROM maintenance_tickets WHERE technician_id = $1 AND status IN ('DA_PHAN_CONG', 'DANG_XU_LY')`,
        [user.id]
      );
      const cnt = tkRes.rows[0].cnt;
      badges.MHXuLyKyThuat = cnt;
      badges.MHCanLamHomNay = cnt;
      if (cnt > 0) items.push({ level: 'info', count: `${cnt} phiếu`, title: 'Sự cố cần sửa chữa', desc: 'Khảo sát, báo giá hoặc tải ảnh hoàn thành.', btn: 'Mở danh sách', view: 'MHXuLyKyThuat' });
    }

    return {
      total_count: items.length ? (user.role === 'landlord' ? badges.MHDashboardVaTraCuu : badges.MHCanLamHomNay) : 0,
      items,
      nav_badges: badges,
    };
  }

  static async getSummary(user) {
    const isLandlord = user.role === 'landlord';
    const [rooms, overdueRooms, invStats, costStats, salaryStats, cfTotals, monthlySeries, ctStats, openTickets, recentAudits] = await Promise.all([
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
      pgPool.query(`SELECT COALESCE(SUM(net_salary), 0) AS salary_paid FROM staff_salaries WHERE status = 'DA_TRA'`),
      CashflowDB.getTotals({}),
      isLandlord ? CashflowDB.getMonthlyBreakdown(6) : Promise.resolve([]),
      pgPool.query(`
        SELECT
          COUNT(*) FILTER (WHERE status <> 'TERMINATED')::int AS active_contracts,
          COUNT(*) FILTER (WHERE status <> 'TERMINATED' AND end_date <= CURRENT_DATE + 30)::int AS expiring_30_count,
          COUNT(*) FILTER (WHERE status <> 'TERMINATED' AND end_date > CURRENT_DATE + 30 AND end_date <= CURRENT_DATE + 60)::int AS expiring_60_count,
          COUNT(*) FILTER (WHERE status = 'TERMINATED')::int AS terminated_count
        FROM contracts
      `),
      pgPool.query(`SELECT COUNT(*) AS open_count FROM maintenance_tickets WHERE status NOT IN ('HOAN_THANH','TU_CHOI')`),
      AuditLogMongoDB.queryLogs({ limit: 15 }),
    ]);

    const totalRooms = rooms.length;
    const rentedRooms = rooms.filter((r) => r.status === 'DANG_THUE').length;
    const emptyRooms = rooms.filter((r) => r.status === 'TRONG').length;
    const holdingRooms = rooms.filter((r) => r.status === 'DANG_GIU_CHO').length;
    const preparingRooms = rooms.filter((r) => r.status === 'DANG_CHUAN_BI').length;
    const invoiceRevenue = Number(invStats.rows[0].revenue || 0);
    const maintenanceExpense = Number(costStats.rows[0].landlord_maintenance_cost || 0);
    const salaryExpense = Number(salaryStats.rows[0].salary_paid || 0);
    const cashflowIncome = cfTotals.total_thu;
    const cashflowExpense = cfTotals.total_chi;
    const totalRevenue = invoiceRevenue + cashflowIncome;
    const totalExpense = maintenanceExpense + salaryExpense + cashflowExpense;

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
      contract_metrics: ctStats.rows[0],
      financials: isLandlord
        ? {
            revenue: totalRevenue,
            invoice_revenue: invoiceRevenue,
            cashflow_income: cashflowIncome,
            expense: maintenanceExpense,
            maintenance_expense: maintenanceExpense,
            salary_expense: salaryExpense,
            cashflow_expense: cashflowExpense,
            total_expense: totalExpense,
            net_profit: totalRevenue - totalExpense,
            overdue_debt: Number(invStats.rows[0].overdue_debt || 0),
            pending_revenue: Number(invStats.rows[0].pending_revenue || 0),
            overdue_count: Number(invStats.rows[0].overdue_count || 0),
            monthly_series: monthlySeries,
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
          summary: `Hóa đơn kỳ ${inv.billing_month} (${INVOICE_STATUS_VI[inv.status] || inv.status}) - ${Number(inv.total_amount).toLocaleString('vi-VN')} đ`,
          note: inv.tenant_name,
          materials: [],
          created_at: inv.created_at,
        });
      }
    }

    return results;
  }

  static async inspectEntity(entityType, entityId, user = null) {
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
      const presignedUrl = MinIOStorage.getMediaUrl(key, user?.id || null, env.PRESIGN_EXPIRES_SECONDS);
      minioMedia.push({
        object_key: key,
        bucket: key.split('/')[0],
        presigned_url: presignedUrl,
        expires_in_seconds: env.PRESIGN_EXPIRES_SECONDS,
        access_mode: key.startsWith(`${env.PUBLIC_BUCKET}/`) ? 'PUBLIC' : 'PRIVATE_SIGNED_PROXY',
      });
    }

    return {
      entity_type: entityType,
      entity_id: String(entityId),
      postgresql: entityType === 'contract' ? presentContract(pgRecord) : pgRecord,
      mongodb: mongoDocs,
      minio: minioMedia,
    };
  }
}

module.exports = {
  httpError,
  assertStaffFloor,
  AuthService,
  BookingService,
  ContractService,
  BillingService,
  MaintenanceService,
  CashflowService,
  DashboardService,
};

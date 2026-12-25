const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { pgPool, getMongoDb } = require('../config/databases');
const { requireAuth, requireRole, requirePermission, resolvePermissions, DEFAULT_ROLE_PERMISSIONS } = require('../middleware/auth');
const { canAccessPrivateObject } = require('../middleware/ownership');
const { upload, handleMulterError } = require('../middleware/upload');
const {
  loginFailedLimiter, loginBurstLimiter, registerLimiter, bookingLimiter,
} = require('../middleware/rateLimit');
const { verifyPrivateMediaSignature } = require('../utils/mediaSign');
const {
  UserDB, RoomDB, ServicePriceDB, BookingDB, ContractDB,
  UtilityReadingDB, InvoiceDB, MaintenanceTicketDB, StaffTaskDB, StaffSalaryDB,
} = require('../repositories/PgRepositories');
const { AuditLogMongoDB, NotificationMongoDB } = require('../repositories/MongoRepositories');
const { MinIOStorage } = require('../repositories/MinIOStorage');
const { presentUser, presentBooking, presentContract, decryptCccd } = require('../utils/crypto');
const {
  httpError, assertStaffFloor, AuthService, BookingService, ContractService,
  BillingService, MaintenanceService, CashflowService, DashboardService,
} = require('../services/DomainServices');

const router = express.Router();

// Ngăn cache trình duyệt để mọi thay đổi hiển thị ngay lập tức
router.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function parseId(raw, label = 'ID') {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) {
    throw httpError(400, `${label} không hợp lệ.`);
  }
  return n;
}

// ============================================================================
// HEALTH CHECK (Kiểm tra đồng bộ cả 3 kho PG + Mongo + MinIO)
// ============================================================================
router.get('/health', asyncHandler(async (req, res) => {
  await pgPool.query('SELECT 1');
  await getMongoDb().command({ ping: 1 });
  const pubExists = await MinIOStorage.listObjects(env.PUBLIC_BUCKET).then(() => true);
  res.json({ status: 'ok', postgres: true, mongodb: true, minio: pubExists, timestamp: new Date().toISOString() });
}));

// ============================================================================
// MEDIA PROXY (Đi qua backend: KHÔNG trả localhost:9000, hoạt động qua Cloudflare Tunnel)
// ============================================================================
router.get('/media/public/*', asyncHandler(async (req, res) => {
  const rawRel = String(req.params[0] || '').trim();
  if (!rawRel) throw httpError(400, 'Thiếu đường dẫn ảnh công khai.');
  let decoded = '';
  try {
    decoded = rawRel.split('/').map(decodeURIComponent).join('/');
  } catch {
    throw httpError(400, 'Đường dẫn ảnh không hợp lệ.');
  }
  const key = `${env.PUBLIC_BUCKET}/${decoded}`;
  try {
    const { stat, stream } = await MinIOStorage.getObjectStream(key);
    const ext = decoded.toLowerCase().split('.').pop();
    const extMime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : ext === 'pdf' ? 'application/pdf' : 'image/png';
    res.setHeader('Content-Type', stat.metaData?.['content-type'] || extMime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=300');
    stream.on('error', () => {
      if (!res.headersSent) res.status(404).end();
    });
    stream.pipe(res);
  } catch {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Không tìm thấy hình ảnh.' });
  }
}));

router.get('/media/private', asyncHandler(async (req, res) => {
  const key = String(req.query.key || '').trim();
  const uid = String(req.query.uid || '').trim();
  const exp = String(req.query.exp || '').trim();
  const sig = String(req.query.sig || '').trim();

  if (!verifyPrivateMediaSignature({ key, uid, exp, sig })) {
    return res.status(401).json({
      error: 'INVALID_OR_EXPIRED_SIGNATURE',
      message: 'Liên kết ảnh riêng tư không hợp lệ hoặc đã hết hạn.',
    });
  }
  if (!key.startsWith(`${env.PRIVATE_BUCKET}/`)) {
    return res.status(403).json({
      error: 'FORBIDDEN_BUCKET',
      message: 'Chỉ hỗ trợ truy cập kho minh chứng riêng tư.',
    });
  }

  const { rows } = await pgPool.query(
    'SELECT id, username, role, is_active FROM users WHERE id = $1 AND is_deleted = FALSE',
    [Number(uid)]
  );
  if (!rows.length || !rows[0].is_active) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Tài khoản không hợp lệ hoặc đã bị khóa.',
    });
  }

  const allowed = await canAccessPrivateObject(rows[0], key);
  if (!allowed) {
    return res.status(403).json({
      error: 'FORBIDDEN_OWNERSHIP',
      message: 'Bạn không có quyền truy cập tệp minh chứng riêng tư này.',
    });
  }

  try {
    const { stat, stream } = await MinIOStorage.getObjectStream(key);
    res.setHeader('Content-Type', stat.metaData?.['content-type'] || 'image/png');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    stream.on('error', () => {
      if (!res.headersSent) res.status(404).end();
    });
    stream.pipe(res);
  } catch {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Không tìm thấy tệp minh chứng.' });
  }
}));

router.get('/media/view', requireAuth, asyncHandler(async (req, res) => {
  const key = String(req.query.key || '').trim();
  if (!key) throw httpError(400, 'Thiếu tham số key.');
  if (key.startsWith(`${env.PRIVATE_BUCKET}/`)) {
    const allowed = await canAccessPrivateObject(req.user, key);
    if (!allowed) {
      return res.status(403).json({
        error: 'FORBIDDEN_OWNERSHIP',
        message: 'Bạn không có quyền truy cập tệp minh chứng riêng tư này.',
      });
    }
  } else if (!key.startsWith(`${env.PUBLIC_BUCKET}/`)) {
    return res.status(403).json({ error: 'FORBIDDEN_BUCKET', message: 'Đường dẫn tệp không hợp lệ.' });
  }
  const { stat, stream } = await MinIOStorage.getObjectStream(key);
  res.setHeader('Content-Type', stat.metaData?.['content-type'] || 'image/png');
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  stream.pipe(res);
}));

router.get('/media/presign', requireAuth, asyncHandler(async (req, res) => {
  const key = String(req.query.key || '').trim();
  if (!key) throw httpError(400, 'Thiếu tham số key.');
  if (key.startsWith(`${env.PRIVATE_BUCKET}/`)) {
    const allowed = await canAccessPrivateObject(req.user, key);
    if (!allowed) {
      return res.status(403).json({
        error: 'FORBIDDEN_OWNERSHIP',
        message: 'Bạn không có quyền xin liên kết xem cho tệp riêng tư này.',
      });
    }
  } else if (!key.startsWith(`${env.PUBLIC_BUCKET}/`)) {
    return res.status(403).json({ error: 'FORBIDDEN_BUCKET', message: 'Đường dẫn tệp không hợp lệ.' });
  }
  const url = MinIOStorage.getMediaUrl(key, req.user.id, env.PRESIGN_EXPIRES_SECONDS);
  res.json({ object_key: key, presigned_url: url, expires_in_seconds: env.PRESIGN_EXPIRES_SECONDS });
}));

// ============================================================================
// UC01: MHDatGiuCho (Khách hàng xem phòng công khai; BẮT BUỘC đăng nhập có CCCD khi đặt lịch)
// ============================================================================
router.get('/public/rooms', asyncHandler(async (req, res) => {
  const rooms = await BookingService.listPublicRooms({
    status: req.query.status || 'TRONG',
    maxPrice: req.query.maxPrice,
    floor: req.query.floor,
  });
  res.json(rooms);
}));

const handleCreateBooking = asyncHandler(async (req, res) => {
  const booking = await BookingService.createBooking(req.body || {}, req.user);
  res.status(201).json({
    message: 'Đặt lịch hẹn xem phòng thành công! Quản lý tầng phụ trách sẽ liên hệ đón bạn.',
    booking,
  });
});
router.post('/public/bookings', requireAuth, requireRole(['tenant']), bookingLimiter, handleCreateBooking);
router.post('/bookings', requireAuth, requireRole(['tenant']), bookingLimiter, handleCreateBooking);

router.get('/bookings/my', requireAuth, requireRole(['tenant']), asyncHandler(async (req, res) => {
  await BookingService.expireStaleBookings();
  const bookings = await BookingDB.listByTenantOrPhone({ tenantId: req.user.id, phone: req.user.phone });
  res.json(bookings.map(presentBooking));
}));

router.post('/bookings/:id/cancel', requireAuth, requireRole(['tenant']), asyncHandler(async (req, res) => {
  const booking = await BookingService.cancelMyBooking({
    user: req.user,
    bookingId: parseId(req.params.id, 'Mã giữ chỗ'),
    reason: req.body?.reason,
  });
  res.json({ message: 'Đã hủy yêu cầu giữ chỗ và mở lại phòng trống.', booking });
}));

// Bước 2: Quản lý tầng dẫn khách xem phòng & xác nhận khách đồng ý chốt phòng
router.post('/bookings/:id/viewing-result', requireAuth, requireRole(['staff', 'landlord']), requirePermission('manage_bookings'), asyncHandler(async (req, res) => {
  const agreed = req.body?.agreed !== false;
  const booking = await BookingService.recordViewingResult({
    actor: req.user,
    bookingId: parseId(req.params.id, 'Mã lịch hẹn'),
    agreed,
    note: req.body?.note,
  });
  res.json({
    message: agreed
      ? 'Đã ghi nhận khách đồng ý chốt phòng. Bạn có thể chuyển thẳng cho Chủ trọ ký hoặc chờ khách bổ sung thông tin.'
      : 'Đã cập nhật khách không chốt phòng và mở lại Trống.',
    booking,
  });
}));

// Bước 2B: Quản lý chuyển thẳng hồ sơ hợp đồng (tự lấy CCCD khách đã đăng ký) sang Chủ trọ ký
router.post('/bookings/:id/transfer-to-landlord', requireAuth, requireRole(['staff', 'landlord']), requirePermission('manage_bookings'), asyncHandler(async (req, res) => {
  const booking = await BookingService.transferToLandlord({
    actor: req.user,
    bookingId: parseId(req.params.id, 'Mã lịch hẹn'),
    payload: req.body || {},
  });
  res.json({
    message: 'Đã chuyển hồ sơ hợp đồng sang Chủ trọ chờ ký & đóng dấu!',
    booking,
  });
}));

// Bước 3: Khách thuê điền đầy đủ thông tin sau khi chốt phòng
router.post('/bookings/:id/submit-tenant-info', requireAuth, requireRole(['tenant']), asyncHandler(async (req, res) => {
  const booking = await BookingService.submitTenantInfo({
    user: req.user,
    bookingId: parseId(req.params.id, 'Mã phiếu giữ chỗ'),
    payload: req.body || {},
  });
  res.json({ message: 'Đã gửi thông tin hợp đồng! Chờ Chủ trọ đóng dấu xác nhận.', booking });
}));

// Bước 4: Chủ trọ (duy nhất) đóng dấu xác nhận & lập hợp đồng
router.post(
  '/bookings/:id/landlord-stamp',
  requireAuth,
  requireRole(['landlord']),
  upload.single('evidence'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const approved = String(req.body?.approved ?? 'true') !== 'false';
    const out = await BookingService.landlordStamp({
      landlord: req.user,
      bookingId: parseId(req.params.id, 'Mã phiếu giữ chỗ'),
      approved,
      deposit_amount: req.body?.deposit_amount,
      note: req.body?.note,
      file: req.file,
    });
    res.json({
      message: approved
        ? 'Chủ trọ đã đóng dấu xác nhận và kích hoạt hợp đồng!'
        : 'Đã từ chối hồ sơ thuê và mở lại phòng trống.',
      result: out,
    });
  })
);

// Khu vực nhân viên tầng: xem lịch dẫn xem, phòng cần dọn và 4 phòng tầng mình phụ trách
router.get('/staff/floor-requests', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  await BookingService.expireStaleBookings();
  const floorFilter = req.user.role === 'staff' ? req.user.managed_floor : (req.query.floor ? Number(req.query.floor) : undefined);
  const [bookings, rooms, mySalaries] = await Promise.all([
    BookingDB.listAll({ floor: floorFilter }),
    RoomDB.listAll({ status: 'ALL', floor: floorFilter }),
    req.user.role === 'staff' ? StaffSalaryDB.listByStaff(req.user.id) : Promise.resolve([]),
  ]);
  res.json({
    floor: floorFilter || null,
    bookings: bookings
      .filter((b) => ['CHO_DUYET', 'KHACH_CHOT_PHONG', 'CHO_CHU_DONG_DAU'].includes(b.status))
      .map(presentBooking),
    preparing_rooms: rooms.filter((r) => r.status === 'DANG_CHUAN_BI'),
    rooms: rooms.map((r) => ({
      ...r,
      public_image_url: r.public_image_key ? MinIOStorage.getPublicUrl(r.public_image_key) : null,
    })),
    my_salaries: mySalaries,
  });
}));

router.get('/staff/my-salaries', requireAuth, requireRole(['staff']), asyncHandler(async (req, res) => {
  res.json(await StaffSalaryDB.listByStaff(req.user.id));
}));

// ============================================================================
// UC02: MHDangNhap & Đăng ký (chỉ tạo cứng role = 'tenant')
// ============================================================================
router.post('/auth/register', registerLimiter, asyncHandler(async (req, res) => {
  const result = await AuthService.register(req.body);
  res.status(201).json({
    message: 'Đăng ký tài khoản người thuê thành công!',
    ...result,
  });
}));

router.post('/auth/login', loginBurstLimiter, loginFailedLimiter, asyncHandler(async (req, res) => {
  const { username, password, portal } = req.body;
  const result = await AuthService.login(username, password, portal || null);
  res.json(result);
}));

router.get('/auth/me', requireAuth, asyncHandler(async (req, res) => {
  const notifications = await NotificationMongoDB.listForUser(req.user, 10);
  let has_active_contract = true;
  if (req.user.role === 'tenant') {
    const { rowCount } = await pgPool.query(
      `SELECT 1 FROM contracts WHERE tenant_id = $1 AND status <> 'TERMINATED' LIMIT 1`,
      [req.user.id]
    );
    has_active_contract = rowCount > 0;
  }
  res.json({ user: req.user, notifications, has_active_contract });
}));

// ============================================================================
// UC03: MHLapHopDong (CHỈ Landlord quản lý hợp đồng!)
// ============================================================================
router.get('/contracts/bookings', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  await BookingService.expireStaleBookings();
  const [bookings, rooms, contracts, tenants] = await Promise.all([
    BookingDB.listAll(),
    RoomDB.listAll({ status: 'ALL' }),
    ContractDB.listAll(),
    UserDB.listByRole('tenant'),
  ]);
  res.json({
    bookings: bookings.map(presentBooking),
    available_rooms: rooms.filter((r) => ['TRONG', 'DANG_GIU_CHO'].includes(r.status)),
    contracts: contracts.map(presentContract),
    tenants: tenants.map(presentUser),
  });
}));

// Chủ trọ xem đầy đủ CCCD khi cần đối chiếu đóng dấu hợp đồng (có ghi audit không lộ số CCCD)
router.get('/contracts/bookings/:id/cccd', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const bookingId = parseId(req.params.id, 'Mã phiếu giữ chỗ');
  const booking = await BookingDB.findById(bookingId);
  if (!booking) throw httpError(404, 'Không tìm thấy phiếu giữ chỗ.');
  const encVal = booking.tenant_info_json?.cccd || null;
  if (!encVal) throw httpError(404, 'Hồ sơ này chưa có số CCCD.');
  const fullCccd = decryptCccd(encVal);
  await AuditLogMongoDB.insertLog({
    action: 'CCCD_VIEWED',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'booking',
    pg_ref_id: booking.id,
    note: `Chủ trọ mở xem đầy đủ CCCD hồ sơ giữ chỗ phòng ${booking.room_code}`,
  });
  res.json({ booking_id: booking.id, cccd: fullCccd });
}));

// Chủ trọ xem tất cả hồ sơ hợp đồng đã ký kèm đếm ngược ngày hết hạn
router.get('/contracts/signed', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const contracts = await ContractDB.listAll();
  const mapped = contracts.map((c) => {
    const days = Number(c.days_remaining);
    let expiry_status = 'ACTIVE_OK';
    if (c.status === 'TERMINATED') expiry_status = 'TERMINATED';
    else if (days < 0) expiry_status = 'EXPIRED';
    else if (days <= 30) expiry_status = 'EXPIRING_30';
    else if (days <= 60) expiry_status = 'EXPIRING_60';
    return presentContract({
      ...c,
      days_remaining: days,
      expiry_status,
    });
  });
  const summary = {
    total: mapped.length,
    active: mapped.filter((c) => c.status !== 'TERMINATED').length,
    expiring_30: mapped.filter((c) => c.expiry_status === 'EXPIRING_30').length,
    expiring_60: mapped.filter((c) => c.expiry_status === 'EXPIRING_60').length,
    expired: mapped.filter((c) => c.expiry_status === 'EXPIRED').length,
    terminated: mapped.filter((c) => c.expiry_status === 'TERMINATED').length,
  };
  res.json({ contracts: mapped, summary });
}));

// Chủ trọ xem đầy đủ CCCD của khách trên hợp đồng đã ký (có ghi audit)
router.get('/contracts/:id/cccd', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const contractId = parseId(req.params.id, 'Mã hợp đồng');
  const { rows } = await pgPool.query(
    `SELECT c.id, c.contract_code, r.room_code, u.cccd
     FROM contracts c
     JOIN rooms r ON r.id = c.room_id
     JOIN users u ON u.id = c.tenant_id
     WHERE c.id = $1`,
    [contractId]
  );
  if (!rows.length) throw httpError(404, 'Không tìm thấy hợp đồng.');
  if (!rows[0].cccd) throw httpError(404, 'Tài khoản khách thuê chưa có CCCD.');
  const fullCccd = decryptCccd(rows[0].cccd);
  await AuditLogMongoDB.insertLog({
    action: 'CCCD_VIEWED',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'contract',
    pg_ref_id: rows[0].id,
    note: `Chủ trọ mở xem đầy đủ CCCD hợp đồng ${rows[0].contract_code} (phòng ${rows[0].room_code})`,
  });
  res.json({ contract_id: rows[0].id, cccd: fullCccd });
}));

router.post('/contracts/bookings/:id/reject', requireAuth, requireRole(['landlord', 'staff']), requirePermission('manage_bookings'), asyncHandler(async (req, res) => {
  const booking = await BookingDB.findById(Number(req.params.id));
  if (!booking) throw httpError(404, 'Không tìm thấy yêu cầu giữ chỗ.');
  assertStaffFloor(req.user, booking.floor);
  await BookingDB.updateStatus(booking.id, 'TU_CHOI', req.user.id);
  await RoomDB.updateStatus(booking.room_id, 'TRONG');
  await AuditLogMongoDB.insertLog({
    action: 'BOOKING_REJECTED',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'booking',
    pg_ref_id: booking.id,
    before_state: { status: booking.status, room_status: 'DANG_GIU_CHO' },
    after_state: { status: 'TU_CHOI', room_status: 'TRONG' },
    note: req.body?.note || 'Từ chối giữ chỗ, trả phòng về Trống',
  });
  res.json({ message: 'Đã từ chối giữ chỗ và mở lại trạng thái Trống.' });
}));

router.post(
  '/contracts/checkin',
  requireAuth,
  requireRole(['landlord']),
  upload.single('evidence'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const contract = await ContractService.checkIn({ staff: req.user, payload: req.body, file: req.file });
    res.status(201).json({ message: 'Lập hợp đồng và bàn giao phòng thành công.', contract });
  })
);

// ============================================================================
// UC05: MHThanhLyTraPhong (CHỈ Landlord quản lý hợp đồng)
// ============================================================================
router.get('/contracts/active-and-preparing', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const [active_contracts, allRooms] = await Promise.all([
    ContractDB.listActiveWithDebt(),
    RoomDB.listAll({ status: 'ALL' }),
  ]);
  res.json({
    active_contracts,
    preparing_rooms: allRooms.filter((r) => r.status === 'DANG_CHUAN_BI'),
  });
}));

// ============================================================================
// UC04: MHHopDongCuaToi (Tenant)
// ============================================================================
router.get('/contracts/my', requireAuth, requireRole(['tenant']), asyncHandler(async (req, res) => {
  const contracts = await ContractDB.listByTenant(req.user.id);
  const enriched = await Promise.all(
    contracts.map(async (c) => ({
      ...c,
      checkin_url: c.checkin_evidence_key ? MinIOStorage.getMediaUrl(c.checkin_evidence_key, req.user.id) : null,
      checkout_url: c.checkout_evidence_key ? MinIOStorage.getMediaUrl(c.checkout_evidence_key, req.user.id) : null,
    }))
  );
  res.json(enriched);
}));

router.get('/contracts/:id', requireAuth, asyncHandler(async (req, res) => {
  const contractId = parseId(req.params.id, 'Mã hợp đồng');
  const contract = await ContractDB.findById(contractId);
  if (!contract) throw httpError(404, 'Không tìm thấy hợp đồng.');
  if (req.user.role === 'tenant' && contract.tenant_id !== req.user.id) {
    throw httpError(403, 'Bạn không có quyền xem hợp đồng của phòng khác.', 'FORBIDDEN_OWNERSHIP');
  }
  if (req.user.role === 'technician') {
    throw httpError(403, 'Kỹ thuật viên không có quyền xem hợp đồng.');
  }
  res.json(contract);
}));

router.post('/contracts/:id/request-action', requireAuth, requireRole(['tenant']), asyncHandler(async (req, res) => {
  const { action_type, requested_date, reason } = req.body;
  const updated = await ContractService.tenantRequestAction({
    user: req.user,
    contractId: parseId(req.params.id, 'Mã hợp đồng'),
    actionType: action_type,
    requestedDate: requested_date,
    reason,
  });
  res.json({ message: 'Đã gửi yêu cầu thành công.', contract: updated });
}));

router.post(
  '/contracts/:id/extend',
  requireAuth,
  requireRole(['landlord']),
  asyncHandler(async (req, res) => {
    const approved = req.body.approved !== false;
    const updated = await ContractService.approveExtension({
      staff: req.user,
      contractId: parseId(req.params.id, 'Mã hợp đồng'),
      newEndDate: req.body.new_end_date,
      approved,
      note: req.body.note,
    });
    res.json({
      message: approved
        ? 'Đã duyệt gia hạn hợp đồng và cập nhật thời hạn mới.'
        : 'Đã từ chối yêu cầu gia hạn và khôi phục trạng thái đang hiệu lực.',
      contract: updated,
    });
  })
);

router.post(
  '/contracts/:id/checkout',
  requireAuth,
  requireRole(['landlord']),
  upload.single('evidence'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const terminated = await ContractService.checkOut({
      staff: req.user,
      contractId: parseId(req.params.id, 'Mã hợp đồng'),
      payload: req.body,
      file: req.file,
    });
    res.json({
      message: terminated.pending_approval
        ? 'Phí khấu trừ vượt ngưỡng 500.000 đ — đã chuyển yêu cầu chờ Chủ trọ phê duyệt.'
        : 'Thanh lý check-out thành công. Phòng đã chuyển sang Đang chuẩn bị.',
      contract: terminated,
      pending_approval: Boolean(terminated.pending_approval),
    });
  })
);

router.post(
  '/contracts/:id/checkout-approve',
  requireAuth,
  requireRole(['landlord']),
  asyncHandler(async (req, res) => {
    const approved = req.body?.approved !== false;
    const updated = await ContractService.approveCheckout({
      landlord: req.user,
      contractId: parseId(req.params.id, 'Mã hợp đồng'),
      approved,
      damage_fee: req.body?.damage_fee,
      external_cleaning_fee: req.body?.external_cleaning_fee,
      note: req.body?.note,
    });
    res.json({
      message: approved
        ? 'Đã duyệt khấu trừ và hoàn tất thanh lý trả phòng.'
        : 'Đã từ chối đề xuất khấu trừ, hợp đồng quay về Đang hiệu lực.',
      contract: updated,
    });
  })
);

router.post(
  '/contracts/rooms/:roomId/confirm-ready',
  requireAuth,
  requireRole(['staff', 'landlord']),
  requirePermission('manage_cleaning'),
  upload.single('evidence'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const room = await ContractService.confirmRoomReady({
      staff: req.user,
      roomId: parseId(req.params.roomId, 'Mã phòng'),
      note: req.body?.note,
      file: req.file,
    });
    res.json({ message: `Đã xác nhận vệ sinh đạt chuẩn. Phòng ${room.room_code} đã mở lại Trống.`, room });
  })
);

// ============================================================================
// UC06: MHChotDienNuoc (Staff theo tầng & Landlord)
// ============================================================================
router.get('/billing/rooms-for-reading', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const floorFilter = req.user.role === 'staff' ? req.user.managed_floor : undefined;
  const [activeContracts, readings, prices] = await Promise.all([
    ContractDB.listActive(),
    UtilityReadingDB.listAll({ floor: floorFilter }),
    ServicePriceDB.listAll(),
  ]);
  const allRooms = await RoomDB.listAll({ status: 'ALL', floor: floorFilter });
  const allowedRoomIds = new Set(allRooms.map((r) => r.id));
  const scopedContracts = activeContracts.filter((c) => allowedRoomIds.has(c.room_id));
  const rooms = await Promise.all(
    scopedContracts.map(async (c) => {
      const latest = await UtilityReadingDB.findLatestByRoom(c.room_id);
      const pendingCharges = await MaintenanceTicketDB.findUnbilledTenantCharges(c.room_id);
      return {
        room_id: c.room_id,
        room_code: c.room_code,
        room_name: c.room_name,
        contract_code: c.contract_code,
        tenant_name: c.tenant_name,
        last_electric: latest ? latest.new_electric : 0,
        last_water: latest ? latest.new_water : 0,
        last_month: latest ? latest.billing_month : null,
        pending_maintenance_fee: pendingCharges.reduce((s, t) => s + Number(t.approved_cost || 0), 0),
      };
    })
  );
  res.json({ rooms, readings, prices, floor: floorFilter || null });
}));

router.post(
  '/billing/readings-and-invoice',
  requireAuth,
  requireRole(['staff', 'landlord']),
  requirePermission('manage_billing'),
  upload.single('meter_photo'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const rCheck = await RoomDB.findById(Number(req.body.room_id));
    if (rCheck) assertStaffFloor(req.user, rCheck.floor);
    const out = await BillingService.recordReadingAndIssueInvoice({
      staff: req.user,
      payload: req.body,
      file: req.file,
    });
    res.status(201).json({
      message: `Chốt điện nước và phát hành hóa đơn ${out.invoice.invoice_code} thành công.`,
      ...out,
    });
  })
);

// ============================================================================
// UC07: MHHoaDonCuaToi (Tenant)
// ============================================================================
router.get('/billing/my-invoices', requireAuth, requireRole(['tenant']), asyncHandler(async (req, res) => {
  const invoices = await InvoiceDB.listAll({ tenantId: req.user.id });
  const enriched = await Promise.all(
    invoices.map(async (inv) => ({
      ...inv,
      meter_photo_url: inv.meter_photo_key ? MinIOStorage.getMediaUrl(inv.meter_photo_key, req.user.id) : null,
      payments: inv.payments.map((p) => ({
        ...p,
        receipt_url: p.receipt_image_key ? MinIOStorage.getMediaUrl(p.receipt_image_key, req.user.id) : null,
      })),
    }))
  );
  res.json(enriched);
}));

router.get('/billing/invoices/:id', requireAuth, asyncHandler(async (req, res) => {
  const inv = await InvoiceDB.findById(parseId(req.params.id, 'Mã hóa đơn'));
  if (!inv) throw httpError(404, 'Không tìm thấy hóa đơn.');
  if (req.user.role === 'tenant' && inv.tenant_id !== req.user.id) {
    throw httpError(403, 'Bạn không có quyền xem hóa đơn của phòng khác.', 'FORBIDDEN_OWNERSHIP');
  }
  if (req.user.role === 'technician') {
    throw httpError(403, 'Kỹ thuật viên không có quyền xem hóa đơn.');
  }
  res.json(inv);
}));

router.post(
  '/billing/invoices/:id/payment-proof',
  requireAuth,
  requireRole(['tenant']),
  upload.single('receipt'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const out = await BillingService.submitPaymentProof({
      user: req.user,
      invoiceId: Number(req.params.id),
      payload: req.body,
      file: req.file,
    });
    res.status(201).json({
      message: 'Đã nộp minh chứng chuyển khoản. Hóa đơn đang chờ nhân viên đối soát.',
      ...out,
    });
  })
);

// ============================================================================
// UC08: MHDoiSoatThuNgan (Staff theo tầng & Landlord)
// ============================================================================
router.get('/billing/invoices', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const floorFilter = req.user.role === 'staff' ? req.user.managed_floor : (req.query.floor ? Number(req.query.floor) : undefined);
  const invoices = await InvoiceDB.listAll({ status: req.query.status || 'ALL', floor: floorFilter });
  const enriched = await Promise.all(
    invoices.map(async (inv) => ({
      ...inv,
      meter_photo_url: inv.meter_photo_key ? MinIOStorage.getMediaUrl(inv.meter_photo_key, req.user.id) : null,
      payments: inv.payments.map((p) => ({
        ...p,
        receipt_url: p.receipt_image_key ? MinIOStorage.getMediaUrl(p.receipt_image_key, req.user.id) : null,
      })),
    }))
  );
  res.json(enriched);
}));

router.post('/billing/payments/:id/reconcile', requireAuth, requireRole(['staff', 'landlord']), requirePermission('manage_billing'), asyncHandler(async (req, res) => {
  const { approved, note } = req.body;
  const out = await BillingService.reconcilePayment({
    staff: req.user,
    paymentId: Number(req.params.id),
    approved: Boolean(approved),
    note,
  });
  res.json({
    message: approved ? 'Xác nhận đã thu đủ tiền thành công!' : 'Đã ghi nhận chưa nhận được / từ chối thanh toán.',
    ...out,
  });
}));

router.post('/billing/invoices/:id/confirm-direct', requireAuth, requireRole(['staff', 'landlord']), requirePermission('manage_billing'), asyncHandler(async (req, res) => {
  const out = await BillingService.confirmDirectPayment({
    staff: req.user,
    invoiceId: parseId(req.params.id, 'Mã hóa đơn'),
    payment_method: req.body?.payment_method || 'CASH',
    paid_enough: req.body?.paid_enough !== false,
    note: req.body?.note || '',
  });
  res.json({
    message: out.paid_enough
      ? `Đã xác nhận thu đủ hóa đơn ${out.invoice.invoice_code}!`
      : `Đã báo khách chưa thu đủ tiền hóa đơn ${out.invoice.invoice_code}.`,
    ...out,
  });
}));

router.post('/billing/invoices/:id/remind', requireAuth, requireRole(['staff', 'landlord']), requirePermission('manage_billing'), asyncHandler(async (req, res) => {
  const updated = await BillingService.remindInvoice({
    staff: req.user,
    invoiceId: parseId(req.params.id, 'Mã hóa đơn'),
    message: req.body?.message,
  });
  res.json({
    message: `Đã gửi thông báo nhắc đóng tiền cho hóa đơn ${updated.invoice_code}.`,
    invoice: updated,
  });
}));

router.post('/billing/invoices/mark-overdue', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const rows = await InvoiceDB.markOverdue();
  res.json({ message: `Đã cập nhật ${rows.length} hóa đơn quá hạn.`, updated: rows });
}));

router.post('/billing/invoices/:id/void', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const voided = await BillingService.voidInvoice({
    landlord: req.user,
    invoiceId: parseId(req.params.id, 'Mã hóa đơn'),
    reason: req.body?.reason,
  });
  res.json({ message: `Đã hủy hóa đơn ${voided.invoice_code} và giữ nguyên bản ghi kiểm toán.`, invoice: voided });
}));

// Chặn tuyệt đối xóa lịch sử hóa đơn/thanh toán qua API
router.delete('/billing/invoices/:id', requireAuth, asyncHandler(async (req, res) => {
  return res.status(403).json({
    error: 'IMMUTABLE_FINANCIAL_RECORD',
    message: 'Nghiêm cấm xóa lịch sử hóa đơn và chứng từ thu chi.',
  });
}));

// ============================================================================
// UC09: MHBaoTriKhachThue (Tenant)
// ============================================================================
router.get('/maintenance/my-tickets', requireAuth, requireRole(['tenant']), asyncHandler(async (req, res) => {
  const tickets = await MaintenanceTicketDB.listAll({ tenantId: req.user.id });
  const enriched = await Promise.all(
    tickets.map(async (t) => ({
      ...t,
      issue_photo_url: t.issue_photo_key ? MinIOStorage.getMediaUrl(t.issue_photo_key, req.user.id) : null,
      completion_photo_url: t.completion_photo_key ? MinIOStorage.getMediaUrl(t.completion_photo_key, req.user.id) : null,
    }))
  );
  res.json(enriched);
}));

router.post(
  '/maintenance/tickets',
  requireAuth,
  requireRole(['tenant']),
  upload.single('issue_photo'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const ticket = await MaintenanceService.createTicket({ user: req.user, payload: req.body, file: req.file });
    res.status(201).json({ message: `Đã gửi phiếu bảo trì ${ticket.ticket_code}.`, ticket });
  })
);

router.post('/maintenance/tickets/:id/confirm', requireAuth, requireRole(['tenant']), asyncHandler(async (req, res) => {
  const ticket = await MaintenanceService.tenantConfirm({
    user: req.user,
    ticketId: Number(req.params.id),
    note: req.body?.note,
  });
  res.json({ message: 'Đã xác nhận nghiệm thu hoàn thành sửa chữa.', ticket });
}));

// ============================================================================
// UC10: MHDieuPhoiBaoTri (CHỈ Staff tầng điều phối thợ & duyệt sửa chữa xong!)
// ============================================================================
router.get('/maintenance/tickets', requireAuth, requireRole(['staff']), asyncHandler(async (req, res) => {
  const [tickets, technicians, rooms] = await Promise.all([
    MaintenanceTicketDB.listAll({ status: req.query.status || 'ALL', floor: req.user.managed_floor }),
    UserDB.listByRole('technician'),
    RoomDB.listAll({ status: 'ALL', floor: req.user.managed_floor }),
  ]);
  const enriched = await Promise.all(
    tickets.map(async (t) => ({
      ...t,
      issue_photo_url: t.issue_photo_key ? MinIOStorage.getMediaUrl(t.issue_photo_key, req.user.id) : null,
      completion_photo_url: t.completion_photo_key ? MinIOStorage.getMediaUrl(t.completion_photo_key, req.user.id) : null,
    }))
  );
  res.json({ tickets: enriched, technicians, rooms, floor: req.user.managed_floor });
}));

// Quản lý tạo & sắp xếp trực tiếp Kỹ thuật viên bảo trì cho Chủ trọ
router.post(
  '/maintenance/tickets/staff-create',
  requireAuth,
  requireRole(['staff', 'landlord']),
  requirePermission('manage_maintenance'),
  upload.single('issue_photo'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const ticket = await MaintenanceService.staffCreateAndAssign({
      actor: req.user,
      payload: req.body || {},
      file: req.file,
    });
    res.status(201).json({
      message: `Đã tạo và giao phiếu ${ticket.ticket_code} cho kỹ thuật viên ${ticket.technician_name}.`,
      ticket,
    });
  })
);

router.post('/maintenance/tickets/:id/assign', requireAuth, requireRole(['staff']), requirePermission('manage_maintenance'), asyncHandler(async (req, res) => {
  const ticket = await MaintenanceService.assignTicket({
    actor: req.user,
    ticketId: Number(req.params.id),
    technicianId: Number(req.body.technician_id),
    note: req.body.note,
  });
  res.json({ message: 'Đã điều phối phiếu bảo trì cho kỹ thuật viên.', ticket });
}));

router.post('/maintenance/tickets/:id/staff-approve', requireAuth, requireRole(['staff']), requirePermission('manage_maintenance'), asyncHandler(async (req, res) => {
  const approved = req.body?.approved !== false;
  const ticket = await MaintenanceService.staffApproveCompletion({
    staff: req.user,
    ticketId: parseId(req.params.id, 'Mã phiếu bảo trì'),
    approved,
    note: req.body?.note,
  });
  res.json({
    message: approved ? 'Đã duyệt hoàn thành sửa chữa!' : 'Đã yêu cầu kỹ thuật viên sửa lại.',
    ticket,
  });
}));

// ============================================================================
// UC11: MHXuLyKyThuat (Technician - Ownership chặt chẽ)
// ============================================================================
router.get('/maintenance/assigned', requireAuth, requireRole(['technician']), asyncHandler(async (req, res) => {
  const tickets = await MaintenanceTicketDB.listAll({ technicianId: req.user.id });
  const enriched = await Promise.all(
    tickets.map(async (t) => ({
      ...t,
      issue_photo_url: t.issue_photo_key ? MinIOStorage.getMediaUrl(t.issue_photo_key, req.user.id) : null,
      completion_photo_url: t.completion_photo_key ? MinIOStorage.getMediaUrl(t.completion_photo_key, req.user.id) : null,
    }))
  );
  res.json(enriched);
}));

router.post('/maintenance/tickets/:id/start', requireAuth, requireRole(['technician']), asyncHandler(async (req, res) => {
  const ticket = await MaintenanceService.technicianStart({
    user: req.user,
    ticketId: Number(req.params.id),
    note: req.body?.note,
  });
  res.json({ message: 'Đã chuyển phiếu sang Đang xử lý.', ticket });
}));

router.post('/maintenance/tickets/:id/quote', requireAuth, requireRole(['technician']), requirePermission('submit_quote'), asyncHandler(async (req, res) => {
  const ticket = await MaintenanceService.technicianQuote({
    user: req.user,
    ticketId: Number(req.params.id),
    note: req.body.note,
    materials: req.body.materials,
    costBearer: req.body.cost_bearer,
  });
  res.json({ message: 'Đã gửi báo giá vật tư chờ Chủ trọ phê duyệt.', ticket });
}));

router.post(
  '/maintenance/tickets/:id/complete',
  requireAuth,
  requireRole(['technician']),
  requirePermission('complete_ticket'),
  upload.single('completion_photo'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const ticket = await MaintenanceService.technicianComplete({
      user: req.user,
      ticketId: Number(req.params.id),
      note: req.body?.note,
      file: req.file,
    });
    res.json({ message: 'Đã hoàn thành sửa chữa, chờ khách thuê nghiệm thu.', ticket });
  })
);

// ============================================================================
// UC12: MHDuyetChiPhiBaoTri (Chỉ Landlord!)
// ============================================================================
router.get('/maintenance/pending-approval', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const tickets = await MaintenanceTicketDB.listAll({});
  const { TicketTimelineMongoDB } = require('../repositories/MongoRepositories');
  const relevant = tickets.filter((t) => ['CHO_DUYET_CHI_PHI', 'DANG_XU_LY', 'HOAN_THANH', 'TU_CHOI'].includes(t.status) && Number(t.estimated_cost) > 0);
  const enriched = await Promise.all(
    relevant.map(async (t) => ({
      ...t,
      issue_photo_url: t.issue_photo_key ? MinIOStorage.getMediaUrl(t.issue_photo_key, req.user.id) : null,
      timelines: await TicketTimelineMongoDB.findByTicketId(t.id),
    }))
  );
  res.json(enriched);
}));

router.post('/maintenance/tickets/:id/approve', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const ticket = await MaintenanceService.landlordApprove({
    landlord: req.user,
    ticketId: Number(req.params.id),
    approved: req.body.approved !== false,
    costBearer: req.body.cost_bearer,
    note: req.body.note,
  });
  res.json({
    message: req.body.approved !== false ? 'Đã phê duyệt chi phí & phân bổ bên chịu phí.' : 'Đã từ chối báo giá.',
    ticket,
  });
}));

// ============================================================================
// UC13: MHQuanTriHeThong (Chỉ Landlord!)
// ============================================================================
router.get('/admin/rooms', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const rooms = await RoomDB.listAll({ status: 'ALL' });
  res.json(rooms.map((r) => ({
    ...r,
    public_image_url: r.public_image_key ? MinIOStorage.getPublicUrl(r.public_image_key) : null,
  })));
}));

router.post('/admin/rooms', requireAuth, requireRole(['landlord']), upload.single('image'), handleMulterError, asyncHandler(async (req, res) => {
  let public_image_key = null;
  if (req.file) {
    public_image_key = await MinIOStorage.putUploadFile(env.PUBLIC_BUCKET, 'rooms', req.file);
  }
  try {
    const room = await RoomDB.create({ ...req.body, public_image_key });
    await AuditLogMongoDB.insertLog({
      action: 'ROOM_CREATED',
      actor_id: req.user.id,
      actor_role: req.user.role,
      actor_name: req.user.full_name,
      pg_ref_type: 'room',
      pg_ref_id: room.id,
      after_state: { room_code: room.room_code, base_rent: room.base_rent },
      media_keys: public_image_key ? [public_image_key] : [],
    });
    res.status(201).json({ message: 'Thêm phòng thành công.', room });
  } catch (err) {
    if (public_image_key) await MinIOStorage.removeObject(public_image_key);
    throw err;
  }
}));

router.put('/admin/rooms/:id', requireAuth, requireRole(['landlord']), upload.single('image'), handleMulterError, asyncHandler(async (req, res) => {
  const before = await RoomDB.findById(Number(req.params.id));
  if (!before) throw httpError(404, 'Không tìm thấy phòng.');
  let public_image_key = null;
  if (req.file) {
    public_image_key = await MinIOStorage.putUploadFile(env.PUBLIC_BUCKET, 'rooms', req.file);
  }
  const room = await RoomDB.update(Number(req.params.id), { ...req.body, public_image_key });
  await AuditLogMongoDB.insertLog({
    action: 'ROOM_UPDATED',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'room',
    pg_ref_id: room.id,
    before_state: { base_rent: before.base_rent, room_name: before.room_name },
    after_state: { base_rent: room.base_rent, room_name: room.room_name },
    media_keys: public_image_key ? [public_image_key] : [],
  });
  res.json({ message: 'Cập nhật phòng thành công.', room });
}));

router.get('/admin/service-prices', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  res.json(await ServicePriceDB.listAll());
}));

router.put('/admin/service-prices/:id', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const all = await ServicePriceDB.listAll();
  const before = all.find((x) => x.id === Number(req.params.id));
  const updated = await ServicePriceDB.update(Number(req.params.id), { ...req.body, updated_by: req.user.id });
  if (!updated) throw httpError(404, 'Không tìm thấy dịch vụ.');
  await AuditLogMongoDB.insertLog({
    action: 'SERVICE_PRICE_UPDATED',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'service_price',
    pg_ref_id: updated.id,
    before_state: before ? { unit_price: before.unit_price } : null,
    after_state: { unit_price: updated.unit_price, service_code: updated.service_code },
    note: `Chủ trọ cập nhật đơn giá ${updated.service_name}`,
  });
  res.json({ message: 'Cập nhật bảng giá dịch vụ thành công.', price: updated });
}));

router.get('/admin/users', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const users = await UserDB.listAll();
  res.json(users.map((u) => {
    const out = presentUser(u);
    out.permissions = resolvePermissions(u.role, u.permissions);
    return out;
  }));
}));

router.patch('/admin/users/:id/permissions', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const existing = await UserDB.findById(parseId(req.params.id, 'Mã tài khoản'));
  if (!existing) throw httpError(404, 'Không tìm thấy tài khoản.');
  if (!['staff', 'technician'].includes(existing.role)) {
    throw httpError(400, 'Chỉ cấp quyền chi tiết cho tài khoản Quản lý hoặc Kỹ thuật viên.');
  }
  const allowedKeys = Object.keys(DEFAULT_ROLE_PERMISSIONS[existing.role] || {});
  const incoming = req.body?.permissions && typeof req.body.permissions === 'object' ? req.body.permissions : {};
  const nextPerms = resolvePermissions(existing.role, existing.permissions);
  for (const key of allowedKeys) {
    if (key in incoming) nextPerms[key] = Boolean(incoming[key]);
  }
  const updated = await UserDB.updatePermissions(existing.id, nextPerms);
  await AuditLogMongoDB.insertLog({
    action: 'USER_PERMISSIONS_UPDATED',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'user',
    pg_ref_id: updated.id,
    before_state: { permissions: resolvePermissions(existing.role, existing.permissions) },
    after_state: { permissions: nextPerms },
    note: `Chủ trọ cập nhật quyền hạn cho ${updated.full_name} (${updated.username})`,
  });
  const out = presentUser(updated);
  out.permissions = resolvePermissions(updated.role, updated.permissions);
  res.json({ message: `Đã lưu phân quyền cho ${updated.full_name}.`, user: out });
}));

router.post('/admin/users', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const { username, password, full_name, phone, email, cccd, role, managed_floor, base_salary } = req.body;
  if (!username || !full_name || !role) throw httpError(400, 'Thiếu thông tin người dùng bắt buộc.');
  if (role === 'landlord') {
    throw httpError(403, 'Không thể tạo thêm tài khoản Chủ trọ.');
  }
  if (!['tenant', 'staff', 'technician'].includes(role)) {
    throw httpError(400, 'Vai trò không hợp lệ (chỉ hỗ trợ Nhân viên vận hành, Kỹ thuật viên, Người thuê trọ).');
  }
  const cleanPhone = phone ? String(phone).trim().replace(/[\s.-]/g, '').replace(/^\+84/, '0') : null;
  if (cleanPhone) {
    const dupPhone = await UserDB.findByPhone(cleanPhone);
    if (dupPhone) {
      throw httpError(409, 'Số điện thoại này đã được dùng cho một tài khoản khác.', 'DUPLICATE_PHONE');
    }
  }
  const rawPassword = String(password || '').trim();
  if (rawPassword.length < 8) {
    throw httpError(400, 'Vui lòng nhập mật khẩu ban đầu tối thiểu 8 ký tự.');
  }
  const password_hash = await bcrypt.hash(rawPassword, 10);
  const user = await UserDB.create({
    username: username.trim(),
    password_hash,
    full_name: full_name.trim(),
    phone: cleanPhone,
    email,
    cccd,
    role,
    managed_floor: role === 'staff' && managed_floor ? Number(managed_floor) : null,
    base_salary: base_salary != null ? Number(base_salary) : (role === 'staff' ? 7500000 : 0),
  });
  res.status(201).json({ message: 'Tạo tài khoản nhân sự thành công.', user: presentUser(user) });
}));

router.patch('/admin/users/:id/floor', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const existing = await UserDB.findById(parseId(req.params.id, 'Mã tài khoản'));
  if (!existing) throw httpError(404, 'Không tìm thấy tài khoản.');
  if (existing.role !== 'staff') {
    throw httpError(400, 'Chỉ phân tầng quản lý cho tài khoản Nhân viên vận hành.');
  }
  const floor = req.body?.managed_floor ? Number(req.body.managed_floor) : null;
  if (floor !== null && (floor < 1 || floor > 4 || !Number.isInteger(floor))) {
    throw httpError(400, 'Tầng quản lý phải từ 1 đến 4.');
  }
  const user = await UserDB.updateManagedFloor(existing.id, floor);
  await AuditLogMongoDB.insertLog({
    action: 'STAFF_FLOOR_ASSIGNED',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'user',
    pg_ref_id: user.id,
    before_state: { managed_floor: existing.managed_floor },
    after_state: { managed_floor: user.managed_floor },
    note: `Phân công ${user.full_name} quản lý Tầng ${user.managed_floor || 'Chưa gán'}`,
  });
  res.json({ message: `Đã cập nhật ${user.full_name} quản lý Tầng ${user.managed_floor || 'chưa gán'}.`, user: presentUser(user) });
}));

router.delete('/admin/users/:id', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'Mã tài khoản');
  const existing = await UserDB.findById(id);
  if (!existing) throw httpError(404, 'Không tìm thấy tài khoản.');
  if (existing.role !== 'tenant') {
    throw httpError(403, 'Chỉ được xóa tài khoản của Người thuê trọ. Với nhân viên, hãy dùng nút Khóa.');
  }
  const { rowCount: activeCt } = await pgPool.query(
    `SELECT 1 FROM contracts WHERE tenant_id = $1 AND status <> 'TERMINATED' LIMIT 1`,
    [id]
  );
  if (activeCt > 0) {
    throw httpError(409, 'Khách này đang có hợp đồng thuê hiệu lực. Vui lòng thanh lý hợp đồng trước khi xóa tài khoản.');
  }
  const outcome = await UserDB.softOrHardDeleteTenant(id);
  await AuditLogMongoDB.insertLog({
    action: 'TENANT_ACCOUNT_DELETED',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'user',
    pg_ref_id: id,
    before_state: { username: existing.username, full_name: existing.full_name, phone: existing.phone },
    after_state: outcome,
    note: `Chủ trọ xóa tài khoản khách ${existing.full_name}`,
  });
  res.json({ message: `Đã xóa tài khoản khách ${existing.full_name}.`, ...outcome });
}));

// ============================================================================
// THANH TOÁN LƯƠNG NHÂN VIÊN (CHỈ Landlord!)
// ============================================================================
router.get('/admin/salaries', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(String(req.query.month || ''))
    ? String(req.query.month)
    : new Date().toISOString().slice(0, 7);
  const rows = await StaffSalaryDB.listByMonth(month);
  res.json({ month, salaries: rows });
}));

router.post('/admin/salaries/pay', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const staff_id = parseId(req.body?.staff_id, 'Mã nhân viên');
  const salary_month = String(req.body?.salary_month || '').trim();
  if (!/^\d{4}-\d{2}$/.test(salary_month)) {
    throw httpError(400, 'Tháng lương không hợp lệ (YYYY-MM).');
  }
  const staffUser = await UserDB.findById(staff_id);
  if (!staffUser || staffUser.role !== 'staff') {
    throw httpError(400, 'Nhân viên không hợp lệ.');
  }
  const base_salary = Number(req.body?.base_salary ?? staffUser.base_salary ?? 7500000);
  const bonus = Number(req.body?.bonus || 0);
  const deduction = Number(req.body?.deduction || 0);
  if (base_salary < 0 || bonus < 0 || deduction < 0) {
    throw httpError(400, 'Số tiền lương/thưởng/khấu trừ không được âm.');
  }
  const net_salary = Math.max(0, base_salary + bonus - deduction);
  const payment_method = String(req.body?.payment_method || 'ONLINE').toUpperCase() === 'CASH' ? 'CASH' : 'ONLINE';
  const note = String(req.body?.note || '').trim();

  const record = await StaffSalaryDB.paySalary({
    staff_id,
    salary_month,
    base_salary,
    bonus,
    deduction,
    net_salary,
    payment_method,
    note,
    paid_by: req.user.id,
  });
  await NotificationMongoDB.create({
    user_id: staff_id,
    title: `Đã nhận lương tháng ${salary_month}`,
    message: `Chủ trọ đã thanh toán ${net_salary.toLocaleString('vi-VN')} đ (${payment_method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'}).`,
    pg_ref_type: 'user',
    pg_ref_id: staff_id,
  });
  await AuditLogMongoDB.insertLog({
    action: 'STAFF_SALARY_PAID',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'user',
    pg_ref_id: staff_id,
    after_state: { salary_month, net_salary, payment_method },
    note: `Thanh toán lương tháng ${salary_month} cho ${staffUser.full_name}`,
  });
  res.json({ message: `Đã thanh toán lương tháng ${salary_month} cho ${staffUser.full_name} (${net_salary.toLocaleString('vi-VN')} đ).`, salary: record });
}));

router.put('/admin/users/:id', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const existing = await UserDB.findById(Number(req.params.id));
  if (!existing) throw httpError(404, 'Không tìm thấy tài khoản.');
  if (req.body.role !== undefined) {
    throw httpError(403, 'Vai trò tài khoản được khóa cứng ngay khi tạo, không thể thay đổi.');
  }
  if (existing.role === 'landlord' && req.body.is_active === false) {
    throw httpError(403, 'Không thể vô hiệu hóa tài khoản Chủ trọ.');
  }
  const user = await UserDB.update(existing.id, req.body);
  res.json({ message: 'Cập nhật thông tin tài khoản thành công.', user: presentUser(user) });
}));

router.patch('/admin/users/:id/toggle-active', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const existing = await UserDB.findById(parseId(req.params.id, 'Mã tài khoản'));
  if (!existing) throw httpError(404, 'Không tìm thấy tài khoản.');
  if (existing.role === 'landlord') {
    throw httpError(403, 'Không thể khóa tài khoản Chủ trọ.');
  }
  const nextActive = req.body?.is_active !== undefined ? Boolean(req.body.is_active) : !existing.is_active;
  const user = await UserDB.setActive(existing.id, nextActive);
  await AuditLogMongoDB.insertLog({
    action: 'USER_STATUS_UPDATED',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'user',
    pg_ref_id: user.id,
    before_state: { is_active: existing.is_active },
    after_state: { is_active: user.is_active },
    note: `${user.is_active ? 'Mở khóa' : 'Khóa'} tài khoản ${user.username}`,
  });
  res.json({
    message: user.is_active ? `Đã mở khóa tài khoản ${user.username}.` : `Đã khóa tài khoản ${user.username}.`,
    user: presentUser(user),
  });
}));

router.post('/admin/users/:id/reset-password', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const existing = await UserDB.findById(parseId(req.params.id, 'Mã tài khoản'));
  if (!existing) throw httpError(404, 'Không tìm thấy tài khoản.');
  const newPassword = String(req.body?.new_password || '').trim();
  if (newPassword.length < 8) {
    throw httpError(400, 'Mật khẩu mới phải có tối thiểu 8 ký tự.');
  }
  const hash = await bcrypt.hash(newPassword, 10);
  const user = await UserDB.updatePassword(existing.id, hash);
  await AuditLogMongoDB.insertLog({
    action: 'USER_PASSWORD_RESET',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'user',
    pg_ref_id: user.id,
    note: `Chủ trọ đặt lại mật khẩu cho tài khoản ${user.username}`,
  });
  res.json({ message: `Đã đặt lại mật khẩu cho tài khoản ${user.username}.`, user: presentUser(user) });
}));

// ============================================================================
// UC14: MHCongViecVanHanh (Landlord giao việc, Staff cập nhật)
// ============================================================================
router.get('/admin/tasks', requireAuth, requireRole(['landlord', 'staff']), asyncHandler(async (req, res) => {
  const [tasks, staffList, rooms] = await Promise.all([
    StaffTaskDB.listAll(req.user.role === 'staff' ? { assigned_to: req.user.id } : {}),
    UserDB.listByRole('staff'),
    RoomDB.listAll({ status: 'ALL' }),
  ]);
  const enriched = await Promise.all(
    tasks.map(async (t) => ({
      ...t,
      evidence_url: t.evidence_key ? MinIOStorage.getMediaUrl(t.evidence_key, req.user.id) : null,
    }))
  );
  res.json({ tasks: enriched, staff_list: staffList, rooms });
}));

router.post('/admin/tasks', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const { title, description, room_id, assigned_to, due_date } = req.body;
  if (!title || !assigned_to || !due_date) {
    throw httpError(400, 'Vui lòng nhập tiêu đề, nhân viên thực hiện và hạn hoàn thành.');
  }
  const task_code = `CV-${Date.now().toString().slice(-5)}`;
  const task = await StaffTaskDB.create({
    task_code,
    title: title.trim(),
    description,
    room_id: room_id ? Number(room_id) : null,
    assigned_to: Number(assigned_to),
    created_by: req.user.id,
    due_date,
  });
  await NotificationMongoDB.create({
    user_id: Number(assigned_to),
    title: `Công việc mới: ${task.title}`,
    message: `Hạn hoàn thành: ${due_date}`,
    pg_ref_type: 'staff_task',
    pg_ref_id: task.id,
  });
  await AuditLogMongoDB.insertLog({
    action: 'TASK_ASSIGNED',
    actor_id: req.user.id,
    actor_role: req.user.role,
    actor_name: req.user.full_name,
    pg_ref_type: 'staff_task',
    pg_ref_id: task.id,
    after_state: { task_code, status: 'CHUA_LAM', assigned_to: Number(assigned_to) },
  });
  res.status(201).json({ message: 'Giao việc thành công.', task });
}));

router.patch(
  '/admin/tasks/:id/status',
  requireAuth,
  requireRole(['landlord', 'staff']),
  upload.single('evidence'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const task = await StaffTaskDB.findById(Number(req.params.id));
    if (!task) throw httpError(404, 'Không tìm thấy công việc.');
    if (req.user.role === 'staff' && task.assigned_to !== req.user.id) {
      throw httpError(403, 'Bạn chỉ được cập nhật công việc được giao cho mình.', 'FORBIDDEN_OWNERSHIP');
    }
    let evidence_key = null;
    if (req.file) {
      evidence_key = await MinIOStorage.putUploadFile(env.PRIVATE_BUCKET, 'tasks', req.file);
    }
    const updated = await StaffTaskDB.updateStatus(task.id, { status: req.body.status, evidence_key });
    await AuditLogMongoDB.insertLog({
      action: 'TASK_STATUS_UPDATED',
      actor_id: req.user.id,
      actor_role: req.user.role,
      actor_name: req.user.full_name,
      pg_ref_type: 'staff_task',
      pg_ref_id: task.id,
      before_state: { status: task.status },
      after_state: { status: updated.status },
      media_keys: evidence_key ? [evidence_key] : [],
    });
    res.json({ message: 'Cập nhật tiến độ công việc thành công.', task: updated });
  })
);

router.patch(
  '/admin/tasks/:id/assign',
  requireAuth,
  requireRole(['landlord']),
  asyncHandler(async (req, res) => {
    const assigned_to = Number(req.body.assigned_to);
    const task = await StaffTaskDB.findById(Number(req.params.id));
    if (!task) throw httpError(404, 'Không tìm thấy công việc.');
    const staffUsers = await UserDB.listByRole('staff');
    const target = staffUsers.find((u) => u.id === assigned_to && u.is_active);
    if (!target) {
      throw httpError(400, 'Nhân viên được chọn không hợp lệ hoặc đã ngừng hoạt động.');
    }
    const updated = await StaffTaskDB.reassign(task.id, assigned_to);
    await NotificationMongoDB.create({
      user_id: assigned_to,
      title: `Bạn được giao công việc: ${task.title}`,
      message: `Hạn hoàn thành: ${String(task.due_date).slice(0, 10)}`,
      pg_ref_type: 'staff_task',
      pg_ref_id: task.id,
    });
    await AuditLogMongoDB.insertLog({
      action: 'TASK_REASSIGNED',
      actor_id: req.user.id,
      actor_role: req.user.role,
      actor_name: req.user.full_name,
      pg_ref_type: 'staff_task',
      pg_ref_id: task.id,
      before_state: { assigned_to: task.assigned_to },
      after_state: { assigned_to },
      note: `Giao lại việc cho ${target.full_name}`,
    });
    res.json({
      message: `Đã giao lại việc cho ${target.full_name}.`,
      task: { ...updated, assigned_to_name: target.full_name },
    });
  })
);

// ============================================================================
// SỔ THU – CHI VẬN HÀNH (Quản lý & Chủ trọ — bảo vệ bất biến)
// ============================================================================
router.get('/cashflow', requireAuth, requireRole(['landlord', 'staff']), asyncHandler(async (req, res) => {
  const out = await CashflowService.listEntries(req.user, {
    entryType: req.query.entry_type || 'ALL',
    floor: req.query.floor,
    month: req.query.month,
  });
  const rooms = await RoomDB.listAll({
    status: 'ALL',
    floor: req.user.role === 'staff' ? req.user.managed_floor : undefined,
  });
  res.json({ ...out, rooms });
}));

router.post(
  '/cashflow',
  requireAuth,
  requireRole(['landlord', 'staff']),
  requirePermission('manage_cashflow'),
  upload.single('evidence'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const entry = await CashflowService.createEntry({
      actor: req.user,
      payload: req.body || {},
      file: req.file,
    });
    res.status(201).json({
      message: `Đã ghi nhận phiếu ${entry.entry_type === 'THU' ? 'Thu' : 'Chi'} ${entry.entry_code} (${entry.amount.toLocaleString('vi-VN')} đ).`,
      entry,
    });
  })
);

router.delete('/cashflow/:id', requireAuth, asyncHandler(async (req, res) => {
  return res.status(403).json({
    error: 'IMMUTABLE_FINANCIAL_RECORD',
    message: 'Nghiêm cấm xóa chứng từ trong sổ Thu – Chi.',
  });
}));

// ============================================================================
// UC15: Hôm nay cần làm theo vai trò & tầng + Live Nav Badges
// ============================================================================
router.get('/todo/today', requireAuth, requireRole(['landlord', 'staff', 'technician']), asyncHandler(async (req, res) => {
  res.json(await DashboardService.getTodoSummary(req.user));
}));

router.get('/dashboard/summary', requireAuth, requireRole(['landlord', 'staff']), asyncHandler(async (req, res) => {
  res.json(await DashboardService.getSummary(req.user));
}));

router.get('/dashboard/nav-badges', requireAuth, requireRole(['landlord', 'staff', 'technician']), asyncHandler(async (req, res) => {
  const todo = await DashboardService.getTodoSummary(req.user);
  res.json(todo.nav_badges);
}));

router.get('/dashboard/search', requireAuth, requireRole(['landlord', 'staff']), asyncHandler(async (req, res) => {
  const results = await DashboardService.searchUnified(req.query.q || '', req.query.entityType || 'ALL');
  res.json({ query: req.query.q || '', results });
}));

router.get('/dashboard/inspector/:entityType/:entityId', requireAuth, requireRole(['landlord', 'staff']), asyncHandler(async (req, res) => {
  const data = await DashboardService.inspectEntity(req.params.entityType, req.params.entityId, req.user);
  res.json(data);
}));

module.exports = router;

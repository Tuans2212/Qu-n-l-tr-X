const express = require('express');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { pgPool, getMongoDb } = require('../config/databases');
const { requireAuth, requireRole } = require('../middleware/auth');
const { canAccessPrivateObject } = require('../middleware/ownership');
const { upload, handleMulterError } = require('../middleware/upload');
const {
  UserDB, RoomDB, ServicePriceDB, BookingDB, ContractDB,
  UtilityReadingDB, InvoiceDB, MaintenanceTicketDB, StaffTaskDB,
} = require('../repositories/PgRepositories');
const { AuditLogMongoDB, NotificationMongoDB } = require('../repositories/MongoRepositories');
const { MinIOStorage } = require('../repositories/MinIOStorage');
const {
  httpError, AuthService, BookingService, ContractService,
  BillingService, MaintenanceService, DashboardService,
} = require('../services/DomainServices');

const router = express.Router();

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
// MEDIA PROXY / PRESIGNED URL (Bảo mật 2 lớp RBAC + Ownership)
// ============================================================================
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
  }
  const { stat, stream } = await MinIOStorage.getObjectStream(key);
  res.setHeader('Content-Type', stat.metaData?.['content-type'] || 'image/png');
  res.setHeader('Cache-Control', 'private, max-age=300');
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
        message: 'Bạn không có quyền xin Presigned URL cho tệp riêng tư này.',
      });
    }
  }
  const url = await MinIOStorage.getPresignedUrl(key, env.PRESIGN_EXPIRES_SECONDS);
  res.json({ object_key: key, presigned_url: url, expires_in_seconds: env.PRESIGN_EXPIRES_SECONDS });
}));

// ============================================================================
// UC01: MHDatGiuCho (Khách vãng lai - công khai)
// ============================================================================
router.get('/public/rooms', asyncHandler(async (req, res) => {
  const rooms = await BookingService.listPublicRooms({
    status: req.query.status || 'TRONG',
    maxPrice: req.query.maxPrice,
  });
  res.json(rooms);
}));

router.post('/public/bookings', asyncHandler(async (req, res) => {
  const booking = await BookingService.createBooking(req.body);
  res.status(201).json({
    message: 'Gửi yêu cầu đặt lịch xem phòng/giữ chỗ thành công! Nhân viên sẽ sớm liên hệ xác nhận.',
    booking,
  });
}));

// ============================================================================
// UC02: MHDangNhap (Đăng nhập & lấy profile phân quyền)
// ============================================================================
router.post('/auth/login', asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const result = await AuthService.login(username, password);
  res.json(result);
}));

router.get('/auth/me', requireAuth, asyncHandler(async (req, res) => {
  const notifications = await NotificationMongoDB.listForUser(req.user, 10);
  res.json({ user: req.user, notifications });
}));

// ============================================================================
// UC03: MHLapHopDong (Staff)
// ============================================================================
router.get('/contracts/bookings', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const [bookings, rooms, contracts] = await Promise.all([
    BookingDB.listAll(),
    RoomDB.listAll({ status: 'ALL' }),
    ContractDB.listAll(),
  ]);
  res.json({
    bookings,
    available_rooms: rooms.filter((r) => ['TRONG', 'DANG_GIU_CHO'].includes(r.status)),
    contracts,
  });
}));

router.post('/contracts/bookings/:id/reject', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const booking = await BookingDB.findById(Number(req.params.id));
  if (!booking) throw httpError(404, 'Không tìm thấy yêu cầu giữ chỗ.');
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
  requireRole(['staff', 'landlord']),
  upload.single('evidence'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const contract = await ContractService.checkIn({ staff: req.user, payload: req.body, file: req.file });
    res.status(201).json({ message: 'Lập hợp đồng và bàn giao phòng thành công.', contract });
  })
);

// ============================================================================
// UC05: MHThanhLyTraPhong (Staff) - Đặt TRƯỚC route động /contracts/:id để tránh NaN!
// ============================================================================
router.get('/contracts/active-and-preparing', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const [active_contracts, allRooms] = await Promise.all([
    ContractDB.listActive(),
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
      checkin_url: c.checkin_evidence_key ? await MinIOStorage.getPresignedUrl(c.checkin_evidence_key) : null,
      checkout_url: c.checkout_evidence_key ? await MinIOStorage.getPresignedUrl(c.checkout_evidence_key) : null,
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
  requireRole(['staff', 'landlord']),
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
  requireRole(['staff', 'landlord']),
  upload.single('evidence'),
  handleMulterError,
  asyncHandler(async (req, res) => {
    const terminated = await ContractService.checkOut({
      staff: req.user,
      contractId: parseId(req.params.id, 'Mã hợp đồng'),
      payload: req.body,
      file: req.file,
    });
    res.json({ message: 'Thanh lý check-out thành công. Phòng đã chuyển sang Đang chuẩn bị.', contract: terminated });
  })
);

router.post(
  '/contracts/rooms/:roomId/confirm-ready',
  requireAuth,
  requireRole(['staff', 'landlord']),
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
// UC06: MHChotDienNuoc (Staff)
// ============================================================================
router.get('/billing/rooms-for-reading', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const [activeContracts, readings, prices] = await Promise.all([
    ContractDB.listActive(),
    UtilityReadingDB.listAll(),
    ServicePriceDB.listAll(),
  ]);
  const rooms = await Promise.all(
    activeContracts.map(async (c) => {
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
  res.json({ rooms, readings, prices });
}));

router.post(
  '/billing/readings-and-invoice',
  requireAuth,
  requireRole(['staff', 'landlord']),
  upload.single('meter_photo'),
  handleMulterError,
  asyncHandler(async (req, res) => {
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
      meter_photo_url: inv.meter_photo_key ? await MinIOStorage.getPresignedUrl(inv.meter_photo_key) : null,
      payments: await Promise.all(
        inv.payments.map(async (p) => ({
          ...p,
          receipt_url: p.receipt_image_key ? await MinIOStorage.getPresignedUrl(p.receipt_image_key) : null,
        }))
      ),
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
// UC08: MHDoiSoatThuNgan (Staff & Landlord)
// ============================================================================
router.get('/billing/invoices', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const invoices = await InvoiceDB.listAll({ status: req.query.status || 'ALL' });
  const enriched = await Promise.all(
    invoices.map(async (inv) => ({
      ...inv,
      meter_photo_url: inv.meter_photo_key ? await MinIOStorage.getPresignedUrl(inv.meter_photo_key) : null,
      payments: await Promise.all(
        inv.payments.map(async (p) => ({
          ...p,
          receipt_url: p.receipt_image_key ? await MinIOStorage.getPresignedUrl(p.receipt_image_key) : null,
        }))
      ),
    }))
  );
  res.json(enriched);
}));

router.post('/billing/payments/:id/reconcile', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const { approved, note } = req.body;
  const out = await BillingService.reconcilePayment({
    staff: req.user,
    paymentId: Number(req.params.id),
    approved: Boolean(approved),
    note,
  });
  res.json({
    message: approved ? 'Xác nhận thu tiền thành công và đã đồng bộ doanh thu.' : 'Đã từ chối minh chứng chuyển khoản.',
    ...out,
  });
}));

router.post('/billing/invoices/mark-overdue', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const rows = await InvoiceDB.markOverdue();
  res.json({ message: `Đã cập nhật ${rows.length} hóa đơn quá hạn.`, updated: rows });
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
      issue_photo_url: t.issue_photo_key ? await MinIOStorage.getPresignedUrl(t.issue_photo_key) : null,
      completion_photo_url: t.completion_photo_key ? await MinIOStorage.getPresignedUrl(t.completion_photo_key) : null,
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
// UC10: MHDieuPhoiBaoTri (Staff & Landlord)
// ============================================================================
router.get('/maintenance/tickets', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const [tickets, technicians] = await Promise.all([
    MaintenanceTicketDB.listAll({ status: req.query.status || 'ALL' }),
    UserDB.listByRole('technician'),
  ]);
  const enriched = await Promise.all(
    tickets.map(async (t) => ({
      ...t,
      issue_photo_url: t.issue_photo_key ? await MinIOStorage.getPresignedUrl(t.issue_photo_key) : null,
      completion_photo_url: t.completion_photo_key ? await MinIOStorage.getPresignedUrl(t.completion_photo_key) : null,
    }))
  );
  res.json({ tickets: enriched, technicians });
}));

router.post('/maintenance/tickets/:id/assign', requireAuth, requireRole(['staff', 'landlord']), asyncHandler(async (req, res) => {
  const ticket = await MaintenanceService.assignTicket({
    actor: req.user,
    ticketId: Number(req.params.id),
    technicianId: Number(req.body.technician_id),
    note: req.body.note,
  });
  res.json({ message: 'Đã điều phối phiếu bảo trì cho kỹ thuật viên.', ticket });
}));

// ============================================================================
// UC11: MHXuLyKyThuat (Technician - Ownership chặt chẽ)
// ============================================================================
router.get('/maintenance/assigned', requireAuth, requireRole(['technician']), asyncHandler(async (req, res) => {
  const tickets = await MaintenanceTicketDB.listAll({ technicianId: req.user.id });
  const enriched = await Promise.all(
    tickets.map(async (t) => ({
      ...t,
      issue_photo_url: t.issue_photo_key ? await MinIOStorage.getPresignedUrl(t.issue_photo_key) : null,
      completion_photo_url: t.completion_photo_key ? await MinIOStorage.getPresignedUrl(t.completion_photo_key) : null,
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

router.post('/maintenance/tickets/:id/quote', requireAuth, requireRole(['technician']), asyncHandler(async (req, res) => {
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
      issue_photo_url: t.issue_photo_key ? await MinIOStorage.getPresignedUrl(t.issue_photo_key) : null,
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
  res.json(await UserDB.listAll());
}));

router.post('/admin/users', requireAuth, requireRole(['landlord']), asyncHandler(async (req, res) => {
  const { username, password, full_name, phone, email, cccd, role } = req.body;
  if (!username || !full_name || !role) throw httpError(400, 'Thiếu thông tin người dùng bắt buộc.');
  if (role === 'landlord') {
    throw httpError(403, 'Không thể tạo thêm tài khoản Chủ trọ.');
  }
  if (!['tenant', 'staff', 'technician'].includes(role)) {
    throw httpError(400, 'Vai trò không hợp lệ (chỉ hỗ trợ Nhân viên vận hành, Kỹ thuật viên, Người thuê trọ).');
  }
  const password_hash = await bcrypt.hash(password || '123456', 10);
  const user = await UserDB.create({ username: username.trim(), password_hash, full_name: full_name.trim(), phone, email, cccd, role });
  res.status(201).json({ message: 'Tạo tài khoản nhân sự thành công.', user });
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
  res.json({ message: 'Cập nhật thông tin tài khoản thành công.', user });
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
      evidence_url: t.evidence_key ? await MinIOStorage.getPresignedUrl(t.evidence_key) : null,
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
// UC15: MHDashboardVaTraCuu (Landlord toàn quyền, Staff giới hạn)
// ============================================================================
router.get('/dashboard/summary', requireAuth, requireRole(['landlord', 'staff']), asyncHandler(async (req, res) => {
  res.json(await DashboardService.getSummary(req.user));
}));

router.get('/dashboard/search', requireAuth, requireRole(['landlord', 'staff']), asyncHandler(async (req, res) => {
  const results = await DashboardService.searchUnified(req.query.q || '', req.query.entityType || 'ALL');
  res.json({ query: req.query.q || '', results });
}));

router.get('/dashboard/inspector/:entityType/:entityId', requireAuth, requireRole(['landlord', 'staff']), asyncHandler(async (req, res) => {
  const data = await DashboardService.inspectEntity(req.params.entityType, req.params.entityId);
  res.json(data);
}));

module.exports = router;

// Thành phần giao diện dùng chung: biểu tượng, hộp xác nhận, thông báo, tải ảnh kéo thả, bản đồ nhãn tiếng Việt

window.UI = (function () {
  const icons = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/></svg>',
    rooms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    contract: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    water: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="11" rx="1"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    money: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4"/></svg>',
  };

  const STATUS_MAP = {
    TRONG: ['chip-green', 'check', 'Phòng trống'],
    DANG_GIU_CHO: ['chip-yellow', 'clock', 'Đang giữ chỗ'],
    DANG_THUE: ['chip-blue', 'users', 'Đang thuê'],
    DANG_CHUAN_BI: ['chip-orange', 'clock', 'Đang dọn phòng'],
    CHO_DUYET: ['chip-yellow', 'clock', 'Chờ dẫn xem'],
    KHACH_CHOT_PHONG: ['chip-blue', 'check', 'Khách chốt – Chờ điền hồ sơ'],
    CHO_CHU_DONG_DAU: ['chip-orange', 'contract', 'Chờ Chủ trọ đóng dấu'],
    DA_DUYET: ['chip-green', 'check', 'Đã đóng dấu / Duyệt'],
    TU_CHOI: ['chip-red', 'x', 'Đã từ chối'],
    HUY: ['chip-gray', 'x', 'Đã hủy'],
    ACTIVE: ['chip-green', 'check', 'Đang hiệu lực'],
    EXTEND_REQUESTED: ['chip-yellow', 'calendar', 'Xin gia hạn'],
    CHECKOUT_REQUESTED: ['chip-orange', 'alert', 'Báo trả phòng'],
    CHECKOUT_PENDING_APPROVAL: ['chip-orange', 'clock', 'Chờ duyệt khấu trừ'],
    TERMINATED: ['chip-gray', 'check', 'Đã kết thúc'],
    CHO_THANH_TOAN: ['chip-yellow', 'clock', 'Chờ đóng tiền'],
    CHO_DOI_SOAT: ['chip-blue', 'image', 'Chờ kiểm tra biên lai'],
    DA_THANH_TOAN: ['chip-green', 'check', 'Đã thu tiền'],
    QUA_HAN: ['chip-red', 'alert', 'Quá hạn'],
    DA_HUY: ['chip-gray', 'x', 'Đã hủy'],
    DA_XAC_NHAN: ['chip-green', 'check', 'Đã xác nhận'],
    MOI_TAO: ['chip-yellow', 'alert', 'Mới báo'],
    DA_PHAN_CONG: ['chip-blue', 'users', 'Đã giao thợ'],
    CHO_DUYET_CHI_PHI: ['chip-orange', 'money', 'Chờ duyệt giá'],
    DANG_XU_LY: ['chip-blue', 'wrench', 'Đang sửa'],
    CHO_NHAN_VIEN_DUYET: ['chip-orange', 'clock', 'Chờ nhân viên duyệt'],
    CHO_KHACH_XAC_NHAN: ['chip-yellow', 'clock', 'Chờ kiểm tra'],
    HOAN_THANH: ['chip-green', 'check', 'Xong'],
    CHUA_LAM: ['chip-gray', 'clock', 'Chưa làm'],
    DANG_LAM: ['chip-blue', 'wrench', 'Đang làm'],
    YEU_CAU_LAM_LAI: ['chip-red', 'repeat', 'Cần làm lại'],
    THAP: ['chip-gray', 'clock', 'Thấp'],
    TRUNG_BINH: ['chip-yellow', 'clock', 'Trung bình'],
    CAO: ['chip-orange', 'alert', 'Cao'],
    KHAN_CAP: ['chip-red', 'alert', 'Gấp'],
  };

  const ACTION_LABELS = {
    LOGIN: 'Đăng nhập vào hệ thống',
    USER_REGISTERED: 'Người thuê tự đăng ký tài khoản',
    USER_STATUS_UPDATED: 'Khóa / Mở khóa tài khoản',
    USER_PASSWORD_RESET: 'Đặt lại mật khẩu tài khoản',
    BOOKING_CREATED: 'Khách đặt lịch xem phòng',
    BOOKING_VIEWING_CONFIRMED: 'Quản lý xác nhận khách chốt phòng',
    BOOKING_TRANSFERRED_TO_LANDLORD: 'Quản lý chuyển hồ sơ cho Chủ trọ ký',
    BOOKING_TENANT_INFO_SUBMITTED: 'Khách đã điền thông tin thuê phòng',
    BOOKING_REJECTED: 'Từ chối yêu cầu giữ chỗ',
    BOOKING_AUTO_EXPIRED: 'Tự động hủy giữ chỗ quá 48 giờ',
    CONTRACT_STAMPED: 'Chủ trọ ký & đóng dấu hợp đồng',
    CONTRACT_CHECKIN: 'Lập hợp đồng và bàn giao phòng',
    INVOICE_REMINDED: 'Gửi thông báo nhắc đóng tiền',
    TICKET_STAFF_APPROVED: 'Quản lý duyệt hoàn thành sửa chữa',
    TICKET_STAFF_REJECTED: 'Quản lý yêu cầu thợ sửa lại',
    STAFF_FLOOR_ASSIGNED: 'Phân công tầng quản lý',
    USER_PERMISSIONS_UPDATED: 'Chủ trọ cập nhật quyền nhân viên',
    STAFF_SALARY_PAID: 'Chủ trọ thanh toán lương nhân viên',
    TENANT_ACCOUNT_DELETED: 'Chủ trọ xóa tài khoản khách thuê',
    CASHFLOW_CREATED: 'Ghi nhận phiếu Thu / Chi vận hành',
    CCCD_VIEWED: 'Chủ trọ đối chiếu CCCD',
    TENANT_REQUEST_CHECKOUT: 'Khách báo muốn trả phòng',
    TENANT_REQUEST_EXTEND: 'Khách xin gia hạn hợp đồng',
    CONTRACT_EXTENDED: 'Đồng ý gia hạn hợp đồng',
    CONTRACT_EXTENSION_REJECTED: 'Từ chối gia hạn hợp đồng',
    CONTRACT_CHECKOUT: 'Thanh lý trả phòng và hoàn cọc',
    CONTRACT_CHECKOUT_PENDING_APPROVAL: 'Đề xuất khấu trừ chờ Chủ trọ duyệt',
    CONTRACT_CHECKOUT_APPROVED: 'Chủ trọ duyệt khấu trừ trả phòng',
    CONTRACT_CHECKOUT_REJECTED: 'Chủ trọ từ chối khấu trừ trả phòng',
    ROOM_CONFIRMED_READY: 'Xác nhận phòng đã dọn xong',
    UTILITY_AND_INVOICE_ISSUED: 'Chốt điện nước và tạo hóa đơn',
    PAYMENT_RECONCILED_APPROVED: 'Xác nhận đã thu tiền hóa đơn',
    PAYMENT_RECONCILED_REJECTED: 'Từ chối biên lai chưa hợp lệ',
    INVOICE_VOIDED: 'Hủy hóa đơn (có lý do kiểm toán)',
    TICKET_CREATED: 'Khách gửi phiếu báo sự cố',
    TICKET_ASSIGNED: 'Giao thợ phụ trách sửa chữa',
    TICKET_QUOTE_SUBMITTED: 'Thợ gửi báo giá vật tư',
    TICKET_COST_APPROVED: 'Chủ trọ duyệt chi phí sửa chữa',
    TICKET_COST_REJECTED: 'Chủ trọ yêu cầu báo giá lại',
    TICKET_COMPLETED_BY_TECH: 'Thợ báo đã sửa chữa xong',
    TICKET_CONFIRMED: 'Khách xác nhận đã sửa xong',
    ROOM_CREATED: 'Thêm phòng mới',
    ROOM_UPDATED: 'Cập nhật thông tin phòng',
    SERVICE_PRICE_UPDATED: 'Thay đổi đơn giá dịch vụ',
    TASK_ASSIGNED: 'Giao công việc cho nhân viên',
    TASK_REASSIGNED: 'Chuyển công việc sang nhân viên khác',
    TASK_STATUS_UPDATED: 'Cập nhật tiến độ công việc',
  };

  const ENTITY_LABELS = {
    invoice: 'Hóa đơn',
    maintenance_ticket: 'Phiếu sửa chữa',
    contract: 'Hợp đồng',
    room: 'Phòng trọ',
    staff_task: 'Công việc',
    service_price: 'Bảng giá dịch vụ',
    booking: 'Lịch xem phòng',
    user: 'Tài khoản',
    cashflow: 'Sổ Thu – Chi',
  };

  const AVATAR_COLORS = ['#0e6b7c', '#1e5aa8', '#047857', '#9a3412', '#6d28d9', '#be123c'];

  const HELP_GUIDE = {
    MHDashboardVaTraCuu: [
      'Xem mục "Hôm nay cần làm" ở trên cùng để ưu tiên việc gấp nhất.',
      'Bấm thẳng vào các thẻ số lớn hoặc thẻ cảnh báo để mở màn hình xử lý.',
      'Gõ tên phòng, tên khách hoặc thiết bị vào ô tìm kiếm để mở hồ sơ chi tiết.',
    ],
    MHCongViecVanHanh: [
      'Kéo thẻ công việc sang cột khác để đổi trạng thái ngay (không cần bấm nút Lưu).',
      'Chuyển sang "Theo nhân viên" rồi kéo thẻ từ người này sang người khác để giao lại việc.',
      'Không quen kéo thả? Bấm trực tiếp vào thẻ để đổi trạng thái và người làm bằng nút bấm lớn.',
    ],
    MHQuanTriHeThong: [
      'Bấm vào từng ô phòng để xem nhanh thông tin hoặc thực hiện việc tiếp theo.',
      'Kéo ảnh từ máy tính thả trực tiếp vào ô phòng để đổi ảnh phòng ngay.',
      'Bấm dấu cộng (+) hoặc trừ (−) để chỉnh giá dịch vụ, sau đó bấm Lưu giá.',
    ],
    MHDieuPhoiBaoTri: [
      'Kéo thẻ phiếu ở cột "Mới báo" thả vào tên kỹ thuật viên bên phải để giao việc.',
      'Cũng có thể bấm nút "Chọn thợ" ngay trên thẻ phiếu để giao bằng bấm chuột.',
      'Theo dõi tiến độ sửa chữa theo từng cột từ Mới báo đến Xong.',
    ],
    MHDuyetChiPhiBaoTri: [
      'Xem kỹ ảnh sự cố, danh sách vật tư và tổng tiền trước khi quyết định.',
      'Bấm "Đồng ý – Chủ trọ trả" hoặc "Đồng ý – Khách chịu phí" tùy nguyên nhân hỏng hóc.',
      'Nếu thấy giá chưa hợp lý, bấm "Từ chối báo giá" để thợ khảo sát lại.',
    ],
    MHChotDienNuoc: [
      'Bấm chọn phòng cần ghi số ở phía trên.',
      'Gõ số điện và số nước mới, tiền sẽ tự động tính ngay bên dưới.',
      'Kéo ảnh đồng hồ vào khung nét đứt rồi bấm "Chốt số & Tạo hóa đơn".',
    ],
    MHDoiSoatThuNgan: [
      'Với hóa đơn quá hạn, bấm "Chép tin nhắc" để gửi lời nhắc lịch sự cho khách.',
      'Kéo thẻ từ cột "Đã nộp biên lai" sang "Đã thu tiền" để xác nhận (sẽ hiện ảnh lớn để đối chiếu).',
      'Có thể bấm thẳng nút "Xác nhận thu tiền" trên từng thẻ nếu không muốn kéo thả.',
    ],
    MHLapHopDong: [
      'Bấm "Chọn lập hợp đồng" hoặc kéo thẻ khách giữ chỗ thả xuống biểu mẫu.',
      'Làm lần lượt 3 bước: Thông tin khách → Thời hạn & tiền cọc → Đồ đạc & ảnh bàn giao.',
      'Mọi thao tác đều có nút Quay lại để kiểm tra kỹ trước khi hoàn tất.',
    ],
    MHThanhLyTraPhong: [
      'Khu vực trên: duyệt hoặc từ chối các yêu cầu xin gia hạn của khách.',
      'Khu vực trái: nhập phí khấu trừ (nếu có) để xem sẵn số tiền cọc hoàn lại trước khi trả phòng.',
      'Khu vực phải: chọn phòng đã dọn xong, thả ảnh nghiệm thu và bấm mở lại phòng trống.',
    ],
  };

  function icon(name) {
    return icons[name] || '';
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function statusChip(code) {
    const [cls, ic, label] = STATUS_MAP[code] || ['chip-gray', 'clock', 'Khác'];
    return `<span class="chip ${cls}">${icon(ic)}<span>${esc(label)}</span></span>`;
  }

  function statusText(code) {
    return (STATUS_MAP[code] && STATUS_MAP[code][2]) || 'Khác';
  }

  function actionLabel(code) {
    return ACTION_LABELS[code] || 'Cập nhật thông tin';
  }

  function entityTypeLabel(type) {
    return ENTITY_LABELS[type] || 'Hồ sơ';
  }

  function errorText(err) {
    const raw = String((err && err.message) || err || '').trim();
    if (!raw) return 'Chưa thực hiện được, bạn vui lòng thử lại.';
    if (/Failed to fetch|NetworkError/i.test(raw)) return 'Mất kết nối mạng, vui lòng thử lại.';
    if (/HTTP 401/i.test(raw)) return 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.';
    if (/HTTP 403/i.test(raw)) return 'Bạn không có quyền thực hiện thao tác này.';
    if (/HTTP 404/i.test(raw)) return 'Không tìm thấy thông tin cần xem.';
    if (/HTTP 5\d\d/i.test(raw)) return 'Hệ thống đang bận, vui lòng thử lại sau ít phút.';
    return raw.replace(/check-in/gi, 'nhận phòng').replace(/check-out/gi, 'trả phòng').replace(/MinIO|PostgreSQL|MongoDB|Presigned/gi, 'hệ thống lưu trữ');
  }

  function avatar(name, seed = 0, lg = false) {
    const clean = String(name || 'N').trim();
    const parts = clean.split(/\s+/);
    const initials = parts.length >= 2
      ? (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
      : clean.slice(0, 2).toUpperCase();
    const hash = Array.from(clean).reduce((a, c) => a + c.charCodeAt(0), Number(seed) || 0);
    const color = AVATAR_COLORS[hash % AVATAR_COLORS.length];
    return `<span class="avatar ${lg ? 'avatar-lg' : ''}" style="background:${color};">${esc(initials)}</span>`;
  }

  function relativeDays(dateStr) {
    if (!dateStr) return { text: 'Chưa đặt hạn', overdue: false, today: false };
    const iso = String(dateStr).slice(0, 10);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [y, m, d] = iso.split('-').map(Number);
    const target = new Date(y, (m || 1) - 1, d || 1);
    const diff = Math.round((target - today) / 86400000);
    if (diff < 0) return { text: `Quá hạn ${Math.abs(diff)} ngày`, overdue: true, today: false };
    if (diff === 0) return { text: 'Hôm nay', overdue: false, today: true };
    if (diff === 1) return { text: 'Ngày mai', overdue: false, today: false };
    return { text: `Còn ${diff} ngày`, overdue: false, today: false };
  }

  function toast(msg, type = 'ok', opts = {}) {
    const area = document.getElementById('toastArea');
    if (!area) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.setAttribute('role', 'status');
    const undoBtnHtml = opts.onUndo
      ? `<button type="button" class="toast-undo">${esc(opts.undoLabel || 'Hoàn tác')}</button>`
      : '';
    el.innerHTML = `
      <span>${esc(msg)}</span>
      <span class="toast-actions">
        ${undoBtnHtml}
        <button type="button" class="toast-close" aria-label="Đóng thông báo">${icon('x')}</button>
      </span>
    `;
    area.appendChild(el);
    const remove = () => { if (el.parentNode) el.remove(); };
    el.querySelector('.toast-close').addEventListener('click', remove);
    if (opts.onUndo) {
      el.querySelector('.toast-undo').addEventListener('click', async () => {
        remove();
        try {
          await opts.onUndo();
        } catch (err) {
          toast(errorText(err), 'err');
        }
      });
    }
    setTimeout(remove, opts.duration || 5500);
  }

  function confirm({ title = 'Xác nhận thao tác', message = '', html = '', okText = 'Đồng ý', cancelText = 'Quay lại', danger = false }) {
    return new Promise((resolve) => {
      const bd = document.createElement('div');
      bd.className = 'confirm-backdrop';
      bd.innerHTML = `
        <div class="confirm-box" role="dialog" aria-modal="true">
          <h3 class="confirm-title">${esc(title)}</h3>
          <div class="confirm-msg">${html || esc(message)}</div>
          <div class="confirm-actions">
            <button type="button" class="btn btn-outline" data-act="cancel">${esc(cancelText)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-success'}" data-act="ok">${esc(okText)}</button>
          </div>
        </div>
      `;
      const done = (val) => { bd.remove(); resolve(val); };
      bd.querySelector('[data-act="cancel"]').addEventListener('click', () => done(false));
      bd.querySelector('[data-act="ok"]').addEventListener('click', () => done(true));
      bd.addEventListener('click', (e) => { if (e.target === bd) done(false); });
      document.body.appendChild(bd);
      bd.querySelector('[data-act="ok"]').focus();
    });
  }

  function empty(iconName, title, hint = '', actionHtml = '') {
    return `
      <div class="empty-state">
        ${icon(iconName || 'clock')}
        <div class="empty-title">${esc(title)}</div>
        ${hint ? `<div class="muted-sm">${esc(hint)}</div>` : ''}
        ${actionHtml || ''}
      </div>
    `;
  }

  function loading() {
    return `
      <div class="skeleton-grid">
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
      </div>
    `;
  }

  function moneyInput(inputEl, previewEl) {
    if (!inputEl) return;
    const sync = () => {
      if (previewEl) previewEl.textContent = `Số tiền: ${fmtMoney(inputEl.value)}`;
    };
    inputEl.addEventListener('input', sync);
    sync();
  }

  function dropzone(fileInputEl, opts = {}) {
    if (!fileInputEl || fileInputEl.dataset.dzBound) return;
    fileInputEl.dataset.dzBound = '1';
    if (fileInputEl.hasAttribute('required')) {
      fileInputEl.dataset.wasRequired = '1';
      fileInputEl.removeAttribute('required');
    }
    fileInputEl.style.position = 'absolute';
    fileInputEl.style.opacity = '0';
    fileInputEl.style.width = '1px';
    fileInputEl.style.height = '1px';
    fileInputEl.style.pointerEvents = 'none';

    const zone = document.createElement('div');
    zone.className = 'dropzone';
    zone.setAttribute('tabindex', '0');
    zone.setAttribute('role', 'button');
    zone.setAttribute('aria-label', opts.label || 'Chọn hoặc kéo thả ảnh vào đây');
    fileInputEl.parentNode.insertBefore(zone, fileInputEl.nextSibling);

    let previewUrl = '';
    const render = () => {
      const file = fileInputEl.files && fileInputEl.files[0];
      if (!file) {
        zone.innerHTML = `
          ${icon('upload')}
          <div class="dropzone-label">${esc(opts.label || 'Bấm để chọn ảnh hoặc kéo ảnh thả vào đây')}</div>
          <div class="dropzone-hint">${esc(opts.hint || 'Hỗ trợ ảnh JPG, PNG, PDF (tối đa 5MB)')}</div>
        `;
        return;
      }
      const isImg = file.type && file.type.startsWith('image/');
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = isImg ? URL.createObjectURL(file) : '';
      zone.innerHTML = `
        <div class="dropzone-preview">
          ${previewUrl ? `<img src="${previewUrl}" alt="Xem trước" />` : `<span style="padding:12px;">${icon('contract')}</span>`}
          <div class="dropzone-file-info">
            <div class="dropzone-file-name">${esc(file.name)}</div>
            <div class="muted-sm">${Math.max(1, Math.round(file.size / 1024))} KB – Đã sẵn sàng gửi</div>
          </div>
          <button type="button" class="btn btn-outline" data-dz-clear aria-label="Xóa ảnh">${icon('trash')}<span>Xóa</span></button>
        </div>
      `;
      zone.querySelector('[data-dz-clear]').addEventListener('click', (e) => {
        e.stopPropagation();
        fileInputEl.value = '';
        zone.classList.remove('invalid');
        render();
        if (opts.onFile) opts.onFile(null);
      });
    };

    const assignFile = (file) => {
      if (!file) return;
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInputEl.files = dt.files;
      zone.classList.remove('invalid');
      render();
      if (opts.onFile) opts.onFile(file);
    };

    zone.addEventListener('click', () => fileInputEl.click());
    zone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInputEl.click();
      }
    });
    fileInputEl.addEventListener('change', () => {
      zone.classList.remove('invalid');
      render();
      if (opts.onFile) opts.onFile(fileInputEl.files[0] || null);
    });
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        assignFile(e.dataTransfer.files[0]);
      }
    });
    render();
    return zone;
  }

  function openImageLightbox(url, caption = '') {
    const bd = document.createElement('div');
    bd.className = 'confirm-backdrop';
    bd.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;gap:14px;max-width:94vw;">
        <img class="lightbox-img" src="${esc(url)}" alt="${esc(caption)}" />
        <div class="flex-row">
          ${caption ? `<span style="color:#fff;font-size:18px;font-weight:700;">${esc(caption)}</span>` : ''}
          <a class="btn btn-primary" href="${esc(url)}" target="_blank" rel="noopener">Mở ảnh gốc</a>
          <button type="button" class="btn btn-outline" data-close>Đóng</button>
        </div>
      </div>
    `;
    const close = () => bd.remove();
    bd.querySelector('[data-close]').addEventListener('click', close);
    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    document.body.appendChild(bd);
  }

  function showHelp(viewKey) {
    const tips = HELP_GUIDE[viewKey] || [
      'Dùng thanh menu bên trái để chọn mục công việc cần làm.',
      'Bấm A+ ở góc trên bên phải nếu muốn phóng to chữ cho dễ đọc.',
      'Mọi thao tác quan trọng đều có hộp hỏi lại để tránh bấm nhầm.',
    ];
    confirm({
      title: 'Hướng dẫn nhanh',
      html: `<ol style="margin:0;padding-left:22px;display:flex;flex-direction:column;gap:12px;">
        ${tips.map((t) => `<li>${esc(t)}</li>`).join('')}
      </ol>`,
      okText: 'Đã hiểu',
      cancelText: 'Đóng',
    });
  }

  function openDrawer({ title, subtitle = '', bodyHtml }) {
    const existing = document.getElementById('uiSideDrawer');
    if (existing) existing.remove();
    const bd = document.createElement('div');
    bd.id = 'uiSideDrawer';
    bd.className = 'side-drawer-backdrop';
    bd.innerHTML = `
      <div class="side-drawer" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${esc(title)}</h2>
            ${subtitle ? `<div class="muted-sm">${esc(subtitle)}</div>` : ''}
          </div>
          <button type="button" class="btn btn-outline" data-drawer-close>${icon('x')}<span>Đóng</span></button>
        </div>
        <div class="side-drawer-body">${bodyHtml}</div>
      </div>
    `;
    const close = () => bd.remove();
    bd.querySelector('[data-drawer-close]').addEventListener('click', close);
    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    document.body.appendChild(bd);
    return { el: bd, close };
  }

  function mediaLabel(key) {
    const k = String(key || '');
    if (k.includes('meter')) return 'Ảnh đồng hồ điện nước';
    if (k.includes('receipt')) return 'Ảnh biên lai chuyển khoản';
    if (k.includes('checkin')) return 'Ảnh bàn giao nhận phòng';
    if (k.includes('checkout')) return 'Ảnh kiểm kê trả phòng';
    if (k.includes('clean')) return 'Ảnh vệ sinh hoàn tất';
    if (k.includes('issue')) return 'Ảnh hiện trường sự cố';
    if (k.includes('done') || k.includes('completion')) return 'Ảnh sau sửa chữa';
    if (k.includes('rooms/')) return 'Ảnh phòng trọ';
    return 'Ảnh đính kèm';
  }

  return {
    icons, icon, esc, statusChip, statusText, actionLabel, entityTypeLabel,
    errorText, avatar, relativeDays, toast, confirm, empty, loading,
    moneyInput, dropzone, openImageLightbox, showHelp, openDrawer, mediaLabel,
  };
})();

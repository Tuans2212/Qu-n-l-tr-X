// Điều hướng màn hình, phân quyền menu, cỡ chữ và cửa sổ hồ sơ chi tiết

const VIEW_META = {
  MHDatGiuCho: { label: 'Xem phòng trống', icon: 'home', title: 'Xem phòng trống', desc: 'Chọn phòng phù hợp và đặt lịch xem phòng', group: 'Công khai', roles: ['guest', 'tenant'] },
  MHDangNhap: { label: 'Đăng nhập', icon: 'lock', title: 'Đăng nhập', desc: 'Nhập tài khoản để vào phần quản lý của bạn', group: 'Tài khoản', roles: ['guest'] },
  MHDangKy: { label: 'Đăng ký', icon: 'users', title: 'Đăng ký tài khoản', desc: 'Tạo tài khoản người thuê (1 SĐT / 1 tài khoản)', group: 'Tài khoản', roles: ['guest'] },
  MHCanLamHomNay: { label: 'Cần làm hôm nay', icon: 'check', title: 'Việc cần làm hôm nay', desc: 'Hoàn thành xong mục nào sẽ tự động tắt khỏi danh sách', group: 'Tổng quan', roles: ['staff', 'technician'] },
  MHXuLyYeuCauKhach: { label: 'Dẫn xem & Dọn phòng', icon: 'users', title: 'Dẫn xem, dọn phòng & lương', desc: 'Xử lý khách hẹn xem, xác nhận phòng sạch tầng mình', group: 'Tầng phụ trách', roles: ['staff'] },
  MHLapHopDong: { label: 'Hợp đồng & Đóng dấu', icon: 'contract', title: 'Hợp đồng & Đóng dấu xác nhận', desc: 'Chủ trọ đóng dấu hồ sơ khách chốt và quản lý hợp đồng', group: 'Hợp đồng', roles: ['landlord'] },
  MHHopDongCuaToi: { label: 'Hợp đồng của tôi', icon: 'contract', title: 'Hợp đồng của tôi', desc: 'Xem thời hạn thuê, tiền cọc và gửi yêu cầu', group: 'Phòng của tôi', roles: ['tenant'] },
  MHThanhLyTraPhong: { label: 'Gia hạn & Trả phòng', icon: 'repeat', title: 'Gia hạn & Trả phòng', desc: 'Duyệt gia hạn và thanh lý hoàn cọc', group: 'Hợp đồng', roles: ['landlord'] },
  MHChotDienNuoc: { label: 'Ghi điện nước', icon: 'bolt', title: 'Ghi điện nước', desc: 'Chụp ảnh đồng hồ rồi nhập chỉ số mới', group: 'Điện nước & Thu tiền', roles: ['staff'] },
  MHHoaDonCuaToi: { label: 'Hóa đơn của tôi', icon: 'money', title: 'Hóa đơn của tôi', desc: 'Thanh toán Online (VietQR) hoặc Tiền mặt', group: 'Phòng của tôi', roles: ['tenant'] },
  MHDoiSoatThuNgan: { label: 'Thu tiền & Nhắc nợ', icon: 'money', title: 'Thu tiền & Nhắc đóng tiền', desc: 'Xác nhận đã thu đủ (Online / Tiền mặt) hoặc gửi nhắc', group: 'Điện nước & Thu tiền', roles: ['staff'] },
  MHBaoTriKhachThue: { label: 'Báo sửa chữa', icon: 'wrench', title: 'Báo sửa chữa', desc: 'Gửi ảnh sự cố và theo dõi xử lý', group: 'Phòng của tôi', roles: ['tenant'] },
  MHDieuPhoiBaoTri: { label: 'Điều phối & Duyệt sửa', icon: 'wrench', title: 'Điều phối thợ & Duyệt sửa chữa', desc: 'Phân công kỹ thuật viên và duyệt kết quả sửa xong', group: 'Sửa chữa', roles: ['staff'] },
  MHXuLyKyThuat: { label: 'Việc sửa chữa', icon: 'wrench', title: 'Việc sửa chữa được giao', desc: 'Khảo sát, báo giá vật tư và tải ảnh hoàn thành', group: 'Sửa chữa', roles: ['technician'] },
  MHDuyetChiPhiBaoTri: { label: 'Duyệt chi phí sửa', icon: 'money', title: 'Duyệt chi phí sửa chữa', desc: 'Xem báo giá vật tư và chọn bên chịu phí', group: 'Sửa chữa', roles: ['landlord'] },
  MHQuanTriHeThong: { label: 'Phòng & Bảng giá', icon: 'rooms', title: 'Phòng trọ & Bảng giá', desc: 'Sơ đồ 4 tầng × 4 phòng và đơn giá dịch vụ', group: 'Quản lý', roles: ['landlord'] },
  MHLuongNhanVien: { label: 'Lương nhân viên', icon: 'money', title: 'Thanh toán lương nhân viên', desc: 'Tính thưởng, khấu trừ và trả lương cho từng nhân viên', group: 'Quản lý', roles: ['landlord'] },
  MHQuanLyTaiKhoan: { label: 'Tài khoản & Nhân sự', icon: 'users', title: 'Tài khoản, Phân tầng & Khách', desc: 'Sắp xếp nhân viên quản lý tầng và xóa tài khoản khách', group: 'Quản lý', roles: ['landlord'] },
  MHCongViecVanHanh: { label: 'Công việc', icon: 'grid', title: 'Sắp xếp công việc nhân viên', desc: 'Giao việc theo tầng và theo dõi tiến độ', group: 'Quản lý', roles: ['landlord', 'staff'] },
  MHDashboardVaTraCuu: { label: 'Hôm nay cần làm', icon: 'check', title: 'Hôm nay cần làm', desc: 'Việc cần duyệt, tình hình 4 tầng và thu chi tổng quan', group: 'Tổng quan', roles: ['landlord'] },
};

// Menu cố định theo đúng phân quyền mới
const LANDLORD_NAV = [
  { key: 'MHDashboardVaTraCuu', label: 'Hôm nay cần làm', icon: 'check', views: ['MHDashboardVaTraCuu'] },
  { key: 'MHQuanTriHeThong', label: 'Phòng & Bảng giá', icon: 'rooms', views: ['MHQuanTriHeThong'] },
  { key: 'MHLapHopDong', label: 'Hợp đồng & Đóng dấu', icon: 'contract', views: ['MHLapHopDong', 'MHThanhLyTraPhong'] },
  { key: 'MHDuyetChiPhiBaoTri', label: 'Duyệt chi phí sửa', icon: 'wrench', views: ['MHDuyetChiPhiBaoTri'] },
  { key: 'MHLuongNhanVien', label: 'Lương nhân viên', icon: 'money', views: ['MHLuongNhanVien'] },
  { key: 'MHQuanLyTaiKhoan', label: 'Tài khoản & Nhân sự', icon: 'users', views: ['MHQuanLyTaiKhoan'] },
  { key: 'MHCongViecVanHanh', label: 'Giao việc nhân viên', icon: 'grid', views: ['MHCongViecVanHanh'] },
];

const STAFF_NAV = [
  { key: 'MHCanLamHomNay', label: 'Cần làm hôm nay', icon: 'check', views: ['MHCanLamHomNay'] },
  { key: 'MHXuLyYeuCauKhach', label: 'Dẫn xem & Dọn phòng', icon: 'users', views: ['MHXuLyYeuCauKhach'] },
  { key: 'MHChotDienNuoc', label: 'Điện nước & Thu tiền', icon: 'bolt', views: ['MHChotDienNuoc', 'MHDoiSoatThuNgan'] },
  { key: 'MHDieuPhoiBaoTri', label: 'Điều phối & Duyệt sửa', icon: 'wrench', views: ['MHDieuPhoiBaoTri'] },
  { key: 'MHCongViecVanHanh', label: 'Việc được giao', icon: 'grid', views: ['MHCongViecVanHanh'] },
];

const TECH_NAV = [
  { key: 'MHCanLamHomNay', label: 'Cần làm hôm nay', icon: 'check', views: ['MHCanLamHomNay'] },
  { key: 'MHXuLyKyThuat', label: 'Việc sửa chữa', icon: 'wrench', views: ['MHXuLyKyThuat'] },
];

const TENANT_NAV = [
  { key: 'MHHoaDonCuaToi', label: 'Hóa đơn của tôi', icon: 'money', views: ['MHHoaDonCuaToi'] },
  { key: 'MHHopDongCuaToi', label: 'Hợp đồng của tôi', icon: 'contract', views: ['MHHopDongCuaToi'] },
  { key: 'MHBaoTriKhachThue', label: 'Báo sửa chữa', icon: 'wrench', views: ['MHBaoTriKhachThue'] },
  { key: 'MHDatGiuCho', label: 'Tìm phòng & Giữ chỗ', icon: 'home', views: ['MHDatGiuCho'] },
];

const GUEST_NAV = [];

const NAV_BY_ROLE = {
  landlord: LANDLORD_NAV,
  staff: STAFF_NAV,
  technician: TECH_NAV,
  tenant: TENANT_NAV,
  guest: GUEST_NAV,
};

const SUBNAV_GROUPS = [
  { views: ['MHLapHopDong', 'MHThanhLyTraPhong'], items: [
    { view: 'MHLapHopDong', label: 'Hợp đồng & Đóng dấu', icon: 'contract' },
    { view: 'MHThanhLyTraPhong', label: 'Gia hạn & Trả phòng', icon: 'repeat' },
  ]},
  { views: ['MHChotDienNuoc', 'MHDoiSoatThuNgan'], items: [
    { view: 'MHChotDienNuoc', label: 'Ghi điện nước', icon: 'bolt' },
    { view: 'MHDoiSoatThuNgan', label: 'Thu tiền & Nhắc nợ', icon: 'money' },
  ]},
];

const DEFAULT_VIEW = {
  guest: 'MHDatGiuCho',
  landlord: 'MHDashboardVaTraCuu',
  staff: 'MHCanLamHomNay',
  technician: 'MHCanLamHomNay',
  tenant: 'MHHoaDonCuaToi',
};

const FONT_SCALES = ['sm', 'md', 'lg', 'xl'];

window.App = {
  user: null,
  currentView: null,
  pendingTaskRoomId: null,
  pendingTaskTitle: null,
  pendingContractRoomId: null,

  applyA11yFromStorage() {
    const scale = localStorage.getItem('ptx_font_scale') || 'md';
    document.documentElement.setAttribute('data-font-scale', FONT_SCALES.includes(scale) ? scale : 'md');
    const hc = localStorage.getItem('ptx_contrast') === '1';
    document.body.classList.toggle('high-contrast', hc);
    const btnContrast = document.getElementById('btnContrast');
    if (btnContrast) btnContrast.classList.toggle('active', hc);
  },

  changeFontScale(delta) {
    const cur = document.documentElement.getAttribute('data-font-scale') || 'md';
    const idx = Math.max(0, FONT_SCALES.indexOf(cur));
    const next = delta === 0 ? 'md' : FONT_SCALES[Math.min(FONT_SCALES.length - 1, Math.max(0, idx + delta))];
    document.documentElement.setAttribute('data-font-scale', next);
    localStorage.setItem('ptx_font_scale', next);
  },

  async bootstrap(forceView = null) {
    App.applyA11yFromStorage();
    const token = API.getToken();
    let hasActiveContract = true;
    if (token) {
      try {
        const me = await API.get('/api/auth/me');
        App.user = me.user;
        hasActiveContract = me.has_active_contract !== false;
      } catch {
        API.setToken('');
        App.user = null;
      }
    } else {
      App.user = null;
    }

    const role = App.user ? App.user.role : 'guest';
    document.body.classList.toggle('is-guest', role === 'guest');
    App.navBadges = {};
    App.renderUserCard(role);
    App.renderSidebar(role);
    if (['landlord', 'staff', 'technician'].includes(role)) {
      await App.refreshNavBadges();
    }
    const defaultForRole = role === 'tenant' && !hasActiveContract ? 'MHDatGiuCho' : DEFAULT_VIEW[role];
    const target = forceView && VIEW_META[forceView]?.roles.includes(role) ? forceView : defaultForRole;
    await App.navigate(target);
  },

  async refreshNavBadges() {
    const role = App.user ? App.user.role : 'guest';
    if (['landlord', 'staff', 'technician'].includes(role)) {
      try {
        App.navBadges = await API.get('/api/dashboard/nav-badges');
        App.applySidebarBadges();
        App.renderSubnav(App.currentView, role);
      } catch { /* ignore */ }
    }
  },

  applySidebarBadges() {
    const badges = App.navBadges || {};
    document.querySelectorAll('#sidebarNav .nav-item').forEach((btn) => {
      const views = (btn.dataset.views || btn.dataset.view || '').split(',');
      let total = 0;
      views.forEach((v) => { total += Number(badges[v] || 0); });
      const old = btn.querySelector('.nav-badge');
      if (old) old.remove();
      if (total > 0) {
        const span = document.createElement('span');
        span.className = 'nav-badge';
        span.textContent = total;
        btn.appendChild(span);
      }
    });
  },

  renderUserCard(role) {
    const card = document.getElementById('userCard');
    const logoutBtn = document.getElementById('btnLogout');
    const loginBtn = document.getElementById('btnQuickLogin');
    const guestBtn = document.getElementById('btnQuickGuest');

    if (App.user) {
      const floorChip = role === 'staff' && App.user.managed_floor
        ? ` <span class="u-role" style="background:#fef3c7;color:#92400e;">Tầng ${App.user.managed_floor}</span>`
        : '';
      card.innerHTML = `
        <div class="flex-row" style="gap:10px;flex-wrap:nowrap;">
          ${UI.avatar(App.user.full_name, App.user.id)}
          <div style="min-width:0;">
            <div class="u-name" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(App.user.full_name)}</div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;"><span class="u-role">${esc(ROLE_LABELS[role] || 'Người dùng')}</span>${floorChip}</div>
          </div>
        </div>
      `;
      logoutBtn.style.display = 'inline-flex';
      if (loginBtn) loginBtn.style.display = 'none';
      if (guestBtn) guestBtn.style.display = 'none';
    } else {
      card.innerHTML = `
        <div class="u-name">Khách xem phòng</div>
        <span class="u-role">Chưa đăng nhập</span>
      `;
      logoutBtn.style.display = 'none';
      if (loginBtn) loginBtn.style.display = 'none';
      if (guestBtn) guestBtn.style.display = 'none';
    }
  },

  renderSidebar(role) {
    const nav = document.getElementById('sidebarNav');
    const items = NAV_BY_ROLE[role] || GUEST_NAV;

    nav.innerHTML = items.map((it) => `
      <button type="button" class="nav-item" data-view="${it.key}" data-views="${it.views.join(',')}">
        <span class="nav-icon">${UI.icon(it.icon)}</span>
        <span class="nav-label">${esc(it.label)}</span>
      </button>
    `).join('');

    nav.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => App.navigate(btn.dataset.view));
    });
    App.applySidebarBadges();
  },

  renderSubnav(viewKey, role) {
    const wrap = document.getElementById('subnavArea');
    if (!wrap) return;
    const grp = SUBNAV_GROUPS.find((g) => g.views.includes(viewKey));
    if (!grp) {
      wrap.style.display = 'none';
      wrap.innerHTML = '';
      return;
    }
    const allowed = grp.items.filter((it) => VIEW_META[it.view]?.roles.includes(role));
    if (allowed.length <= 1) {
      wrap.style.display = 'none';
      wrap.innerHTML = '';
      return;
    }
    wrap.style.display = 'block';
    const badges = App.navBadges || {};
    wrap.innerHTML = `
      <div class="subnav-tabs" role="tablist">
        ${allowed.map((it) => {
          const cnt = Number(badges[it.view] || 0);
          return `
            <button type="button" role="tab" class="subnav-tab ${it.view === viewKey ? 'active' : ''}" data-subview="${it.view}">
              ${UI.icon(it.icon)}<span>${esc(it.label)}</span>
              ${cnt > 0 ? `<span class="subnav-badge">${cnt}</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>
    `;
    wrap.querySelectorAll('[data-subview]').forEach((b) => {
      b.addEventListener('click', () => App.navigate(b.dataset.subview));
    });
  },

  async navigate(viewKey) {
    const meta = VIEW_META[viewKey];
    if (!meta) return;
    const role = App.user ? App.user.role : 'guest';
    // Route guard: chặn mở view không thuộc quyền vai trò
    if (!meta.roles.includes(role)) {
      UI.toast('Bạn không có quyền mở màn hình này.', 'err');
      const fallback = DEFAULT_VIEW[role] || 'MHDatGiuCho';
      if (fallback !== viewKey) return App.navigate(fallback);
      return;
    }
    App.currentView = viewKey;
    document.body.classList.toggle('is-guest', role === 'guest');

    const titleEl = document.getElementById('pageTitle');
    const descEl = document.getElementById('pageDesc');
    if (viewKey === 'MHDashboardVaTraCuu' && App.user) {
      titleEl.textContent = role === 'staff' ? `Trang chủ vận hành` : `Xin chào, ${App.user.full_name}`;
      descEl.textContent = `Hôm nay là ${fmtDateFull(new Date())}`;
    } else if (viewKey === 'MHCongViecVanHanh' && role === 'staff') {
      titleEl.textContent = 'Công việc của tôi';
      descEl.textContent = 'Theo dõi và cập nhật tiến độ công việc được giao';
    } else {
      titleEl.textContent = meta.title;
      descEl.textContent = meta.desc;
    }

    document.querySelectorAll('.nav-item').forEach((b) => {
      const groupViews = (b.dataset.views || b.dataset.view || '').split(',');
      b.classList.toggle('active', groupViews.includes(viewKey));
    });

    App.renderSubnav(viewKey, role);

    const container = document.getElementById('viewContainer');
    container.innerHTML = UI.loading();
    try {
      await Views[viewKey](container);
    } catch (err) {
      const msg = UI.errorText(err);
      container.innerHTML = `<div class="card card-alert"><div class="card-title">Chưa mở được trang này</div><p>${esc(msg)}</p></div>`;
      UI.toast(msg, 'err');
    }
  },

  async openInspector(entityType, entityId) {
    const modal = document.getElementById('inspectorModal');
    const body = document.getElementById('inspectorBody');
    const sub = document.getElementById('inspectorSubtitle');
    modal.style.display = 'flex';
    sub.textContent = UI.entityTypeLabel(entityType);
    body.innerHTML = UI.loading();

    try {
      const data = await API.get(`/api/dashboard/inspector/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}`);
      const rec = data.postgresql || {};
      const typeLabel = UI.entityTypeLabel(entityType);

      let bannerTitle = typeLabel;
      let bannerAmount = '';
      let bannerStatus = rec.status || '';
      let kvItems = [];
      let extraSection = '';

      if (entityType === 'invoice') {
        bannerTitle = `Hóa đơn phòng ${rec.room_code || ''} – Kỳ ${rec.billing_month || ''}`;
        bannerAmount = fmtMoney(rec.total_amount);
        kvItems = [
          ['Phòng', rec.room_code || '—'],
          ['Người thuê', rec.tenant_name || '—'],
          ['Kỳ thanh toán', rec.billing_month || '—'],
          ['Hạn đóng tiền', fmtDate(rec.due_date)],
          ['Ngày đã thu', rec.paid_at ? fmtDateTime(rec.paid_at) : 'Chưa thu'],
          ['Tổng tiền', fmtMoney(rec.total_amount)],
        ];
        if ((rec.items || []).length) {
          extraSection += `
            <div class="card" style="box-shadow:none;">
              <div class="card-title" style="font-size:21px;">Chi tiết các khoản thu</div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Khoản thu</th><th>Số lượng</th><th>Đơn giá</th><th style="text-align:right;">Thành tiền</th></tr></thead>
                  <tbody>
                    ${rec.items.map((it) => `
                      <tr>
                        <td><b>${esc(it.description)}</b></td>
                        <td>${esc(it.quantity)}</td>
                        <td>${fmtMoney(it.unit_price)}</td>
                        <td style="text-align:right;"><b>${fmtMoney(it.amount)}</b></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          `;
        }
        if ((rec.payments || []).length) {
          extraSection += `
            <div class="card" style="box-shadow:none;">
              <div class="card-title" style="font-size:21px;">Lần nộp tiền</div>
              ${rec.payments.map((p) => `
                <div class="search-card" style="margin-bottom:8px;">
                  <div class="search-card-main">
                    <div class="search-card-title">${fmtMoney(p.amount)} ${UI.statusChip(p.status)}</div>
                    <div class="search-card-sub">Ngày gửi: ${fmtDateTime(p.submitted_at)}${p.reconcile_note ? ` · ${esc(p.reconcile_note)}` : ''}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }
      } else if (entityType === 'maintenance_ticket') {
        bannerTitle = `${rec.room_code ? `Phòng ${rec.room_code} – ` : ''}${rec.title || 'Phiếu sửa chữa'}`;
        bannerAmount = rec.approved_cost > 0 ? fmtMoney(rec.approved_cost) : (rec.estimated_cost > 0 ? fmtMoney(rec.estimated_cost) : '');
        kvItems = [
          ['Phòng', rec.room_code || '—'],
          ['Mức độ', { rawHtml: UI.statusChip(rec.priority) }],
          ['Người báo', rec.tenant_name || '—'],
          ['Kỹ thuật viên', rec.technician_name || 'Chưa giao thợ'],
          ['Bên chịu phí', rec.cost_bearer === 'tenant' ? 'Người thuê trọ' : rec.cost_bearer === 'landlord' ? 'Chủ trọ' : 'Chưa chốt'],
          ['Chi phí dự kiến / duyệt', rec.approved_cost > 0 ? fmtMoney(rec.approved_cost) : fmtMoney(rec.estimated_cost || 0)],
        ];
        if (rec.description) {
          extraSection += `
            <div class="card" style="box-shadow:none;">
              <div class="card-title" style="font-size:21px;">Mô tả sự cố</div>
              <div style="font-size:18px;">${esc(rec.description)}</div>
            </div>
          `;
        }
      } else if (entityType === 'contract') {
        bannerTitle = `Hợp đồng phòng ${rec.room_code || ''} – ${rec.tenant_name || ''}`;
        bannerAmount = fmtMoney(rec.monthly_rent) + '/tháng';
        kvItems = [
          ['Phòng', `${rec.room_code || ''} ${rec.room_name ? '– ' + rec.room_name : ''}`],
          ['Người thuê', rec.tenant_name || '—'],
          ['Số điện thoại', rec.tenant_phone || '—'],
          ['Thời hạn', `${fmtDate(rec.start_date)} → ${fmtDate(rec.end_date)}`],
          ['Giá thuê tháng', fmtMoney(rec.monthly_rent)],
          ['Tiền đặt cọc', fmtMoney(rec.deposit_amount)],
        ];
      } else if (entityType === 'room') {
        bannerTitle = rec.room_name || `Phòng ${rec.room_code || ''}`;
        bannerAmount = fmtMoney(rec.base_rent) + '/tháng';
        kvItems = [
          ['Tên phòng', rec.room_name || '—'],
          ['Vị trí', `Tầng ${rec.floor || '—'} · ${rec.area_m2 || '—'} m²`],
          ['Giá thuê cơ bản', fmtMoney(rec.base_rent)],
          ['Trạng thái hiện tại', { rawHtml: UI.statusChip(rec.status) }],
          ['Ghi chú phòng', rec.description || '—'],
        ];
      }

      sub.textContent = bannerTitle;

      // Gộp dòng thời gian dễ đọc (không hiển thị bất kỳ mã kỹ thuật hay JSON nào)
      const timelineEntries = [];
      (data.mongodb?.ticket_timelines || []).forEach((ev) => {
        const matsHtml = (ev.materials || []).length
          ? `<div class="mt-8" style="background:#f8fafc;border-radius:10px;padding:10px 14px;">
              ${ev.materials.map((m) => `<div class="muted-sm">• ${esc(m.name)}: ${m.qty} × ${fmtMoney(m.unit_price)} = <b>${fmtMoney(m.subtotal || m.qty * m.unit_price)}</b></div>`).join('')}
            </div>`
          : '';
        timelineEntries.push({
          time: ev.created_at,
          title: ev.summary || 'Cập nhật sửa chữa',
          actor: `${ev.actor_name || 'Hệ thống'} (${ROLE_LABELS[ev.actor_role] || 'Nhân sự'})`,
          note: ev.note || '',
          extra: matsHtml,
        });
      });
      (data.mongodb?.room_inspections || []).forEach((ins) => {
        const insType = ins.inspection_type === 'CHECK_IN' ? 'Biên bản bàn giao nhận phòng'
          : ins.inspection_type === 'CHECK_OUT' ? 'Biên bản kiểm kê trả phòng' : 'Xác nhận phòng sạch';
        const chkHtml = (ins.checklist || []).length
          ? `<div class="mt-8" style="background:#f8fafc;border-radius:10px;padding:10px 14px;">
              ${ins.checklist.map((c) => `<div class="muted-sm">• <b>${esc(c.item)}</b>: ${esc(c.status)}${c.note ? ` (${esc(c.note)})` : ''}</div>`).join('')}
            </div>`
          : '';
        timelineEntries.push({
          time: ins.created_at,
          title: insType,
          actor: ins.inspector_name || 'Nhân viên vận hành',
          note: ins.note || '',
          extra: chkHtml,
        });
      });
      (data.mongodb?.audit_logs || []).forEach((a) => {
        timelineEntries.push({
          time: a.created_at,
          title: UI.actionLabel(a.action),
          actor: `${a.actor_name || 'Người dùng'} (${ROLE_LABELS[a.actor_role] || 'Nhân sự'})`,
          note: a.note || '',
          extra: '',
        });
      });
      timelineEntries.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));

      const mediaList = data.minio || [];

      body.innerHTML = `
        <div class="profile-banner">
          <div>
            <div class="flex-row" style="gap:10px;">
              <span class="chip chip-blue">${esc(typeLabel)}</span>
              ${bannerStatus ? UI.statusChip(bannerStatus) : ''}
            </div>
            <h3 class="profile-banner-title">${esc(bannerTitle)}</h3>
          </div>
          ${bannerAmount ? `<div class="profile-banner-amount">${esc(bannerAmount)}</div>` : ''}
        </div>

        <div class="profile-kv-grid">
          ${kvItems.map(([label, val]) => `
            <div class="profile-kv">
              <div class="profile-kv-label">${esc(label)}</div>
              <div class="profile-kv-val">${val && typeof val === 'object' && val.rawHtml ? val.rawHtml : esc(val)}</div>
            </div>
          `).join('')}
        </div>

        ${extraSection}

        <div class="card" style="box-shadow:none;">
          <div class="card-title" style="font-size:21px;">Lịch sử xử lý (${timelineEntries.length})</div>
          ${timelineEntries.length
            ? `<div class="timeline-list">
                ${timelineEntries.map((ev) => `
                  <div class="timeline-item">
                    <div class="timeline-title">${esc(ev.title)}</div>
                    <div class="timeline-meta">${esc(ev.actor)} · ${fmtDateTime(ev.time)}</div>
                    ${ev.note ? `<div class="mt-8" style="font-size:17px;">${esc(ev.note)}</div>` : ''}
                    ${ev.extra || ''}
                  </div>
                `).join('')}
              </div>`
            : UI.empty('clock', 'Chưa có lịch sử ghi nhận', 'Các thay đổi sau này sẽ tự động hiện ở đây.')}
        </div>

        <div class="card" style="box-shadow:none;">
          <div class="card-title" style="font-size:21px;">Hình ảnh đính kèm (${mediaList.length})</div>
          ${mediaList.length
            ? `<div class="gallery-grid">
                ${mediaList.map((m) => `
                  <div class="gallery-card">
                    <img src="${esc(m.presigned_url)}" alt="${esc(UI.mediaLabel(m.object_key))}" data-lightbox="${esc(m.presigned_url)}" data-cap="${esc(UI.mediaLabel(m.object_key))}" />
                    <div class="gallery-card-cap">
                      <span>${esc(UI.mediaLabel(m.object_key))}</span>
                      <a href="${esc(m.presigned_url)}" target="_blank" rel="noopener" style="color:var(--primary-dark);font-weight:700;">Xem lớn</a>
                    </div>
                  </div>
                `).join('')}
              </div>`
            : UI.empty('image', 'Chưa có hình ảnh đính kèm', 'Ảnh đồng hồ, biên lai hoặc kiểm kê sẽ hiện tại đây.')}
        </div>
      `;

      body.querySelectorAll('[data-lightbox]').forEach((img) => {
        img.addEventListener('click', () => UI.openImageLightbox(img.dataset.lightbox, img.dataset.cap));
      });
    } catch (err) {
      body.innerHTML = `<div class="card card-alert"><div class="card-title">Không mở được hồ sơ</div><p>${esc(UI.errorText(err))}</p></div>`;
    }
  },
};

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btnLogout').addEventListener('click', () => {
    API.setToken('');
    App.user = null;
    UI.toast('Đã đăng xuất.', 'ok');
    App.bootstrap('MHDangNhap');
  });
  document.getElementById('btnQuickLogin').addEventListener('click', () => App.navigate('MHDangNhap'));
  document.getElementById('btnQuickGuest').addEventListener('click', () => App.navigate('MHDatGiuCho'));

  // Public header bindings
  document.getElementById('publicBrandHome')?.addEventListener('click', () => App.navigate('MHDatGiuCho'));
  document.getElementById('pubNavRooms')?.addEventListener('click', () => App.navigate('MHDatGiuCho'));
  document.getElementById('pubBtnLogin')?.addEventListener('click', () => App.navigate('MHDangNhap'));
  document.getElementById('pubBtnRegister')?.addEventListener('click', () => App.navigate('MHDangKy'));
  document.getElementById('pubFontDown')?.addEventListener('click', () => App.changeFontScale(-1));
  document.getElementById('pubFontReset')?.addEventListener('click', () => App.changeFontScale(0));
  document.getElementById('pubFontUp')?.addEventListener('click', () => App.changeFontScale(1));
  document.getElementById('btnCloseInspector').addEventListener('click', () => {
    document.getElementById('inspectorModal').style.display = 'none';
  });
  document.getElementById('inspectorModal').addEventListener('click', (e) => {
    if (e.target.id === 'inspectorModal') e.target.style.display = 'none';
  });
  document.getElementById('btnFontDown').addEventListener('click', () => App.changeFontScale(-1));
  document.getElementById('btnFontReset').addEventListener('click', () => App.changeFontScale(0));
  document.getElementById('btnFontUp').addEventListener('click', () => App.changeFontScale(1));
  document.getElementById('btnContrast').addEventListener('click', (e) => {
    const on = document.body.classList.toggle('high-contrast');
    localStorage.setItem('ptx_contrast', on ? '1' : '0');
    e.currentTarget.classList.toggle('active', on);
  });
  document.getElementById('btnHelpFab').addEventListener('click', () => UI.showHelp(App.currentView));

  App.bootstrap();
});

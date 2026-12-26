// Website 2: Cổng Nội bộ (Chủ trọ · Quản lý · Kỹ thuật viên)

const VIEW_META = {
  MHDangNhap: { label: 'Đăng nhập', icon: 'lock', title: 'Đăng nhập Nội bộ', desc: 'Dành riêng cho Chủ trọ, Quản lý và Kỹ thuật viên', roles: ['guest'] },
  MHDashboardVaTraCuu: { label: 'Thống kê & Tiền bạc', icon: 'money', title: 'Thống kê & Quản lý tiền bạc', desc: 'Tổng thu chi, lãi ròng, hợp đồng sắp hết hạn và việc cần ký', roles: ['landlord'] },
  MHCanLamHomNay: { label: 'Cần làm hôm nay', icon: 'check', title: 'Việc cần làm hôm nay', desc: 'Hoàn thành xong mục nào sẽ tự động tắt khỏi danh sách', roles: ['staff', 'technician'] },
  MHXuLyYeuCauKhach: { label: 'Tiếp khách & Chuyển HĐ', icon: 'users', title: 'Tiếp khách, Chuyển hợp đồng & Dọn phòng', desc: 'Tiếp khách đặt xem, chốt phòng chuyển Chủ trọ ký, dọn phòng & lương', roles: ['staff'] },
  MHLapHopDong: { label: 'Ký hợp đồng', icon: 'contract', title: 'Ký & Đóng dấu hợp đồng', desc: 'Chủ trọ ký hợp đồng sau khi Quản lý chuyển hồ sơ lên', roles: ['landlord'] },
  MHHoSoHopDong: { label: 'Hồ sơ đã ký & Hạn HĐ', icon: 'calendar', title: 'Hồ sơ hợp đồng đã ký & Thời hạn', desc: 'Theo dõi tất cả hợp đồng đã ký và xem còn bao lâu hết hạn', roles: ['landlord'] },
  MHThanhLyTraPhong: { label: 'Gia hạn & Thanh lý', icon: 'repeat', title: 'Gia hạn & Thanh lý trả phòng', desc: 'Duyệt gia hạn hợp đồng và thanh lý hoàn cọc', roles: ['landlord'] },
  MHQuanLyThuChi: { label: 'Sổ Thu – Chi', icon: 'money', title: 'Quản lý Thu – Chi vận hành', desc: 'Ghi nhận các khoản thu/chi thực tế kèm chứng từ', roles: ['landlord', 'staff'] },
  MHChotDienNuoc: { label: 'Ghi điện nước', icon: 'bolt', title: 'Ghi chỉ số điện nước', desc: 'Chụp ảnh đồng hồ và phát hành hóa đơn hàng tháng', roles: ['staff'] },
  MHDoiSoatThuNgan: { label: 'Thu tiền phòng', icon: 'money', title: 'Thu tiền phòng & Nhắc nợ', desc: 'Xác nhận đã thu đủ (Online / Tiền mặt), gửi nhắc hoặc hủy hóa đơn lập sai', roles: ['staff', 'landlord'] },
  MHDieuPhoiBaoTri: { label: 'Sắp xếp Kỹ thuật viên', icon: 'wrench', title: 'Sắp xếp & Điều phối Kỹ thuật viên', desc: 'Giao việc sửa chữa cho KTV thay Chủ trọ và duyệt kết quả', roles: ['staff'] },
  MHXuLyKyThuat: { label: 'Việc sửa chữa', icon: 'wrench', title: 'Việc sửa chữa được giao', desc: 'Khảo sát, báo giá vật tư và tải ảnh hoàn thành', roles: ['technician'] },
  MHDuyetChiPhiBaoTri: { label: 'Duyệt chi phí sửa', icon: 'wrench', title: 'Duyệt chi phí sửa chữa', desc: 'Xem báo giá vật tư của KTV và chọn bên chịu phí', roles: ['landlord'] },
  MHLuongNhanVien: { label: 'Lương nhân viên', icon: 'money', title: 'Thanh toán lương nhân viên', desc: 'Tính thưởng, khấu trừ và trả lương cho Quản lý', roles: ['landlord'] },
  MHQuanLyTaiKhoan: { label: 'Tài khoản & Cấp quyền', icon: 'users', title: 'Quản lý tài khoản & Cấp quyền nhân viên', desc: 'Bật/tắt quyền chi tiết, phân tầng Quản lý, khóa/đặt lại MK và quản lý khách', roles: ['landlord'] },
  MHQuanTriHeThong: { label: 'Sơ đồ phòng & Bảng giá', icon: 'rooms', title: 'Sơ đồ phòng trọ & Bảng giá dịch vụ', desc: 'Quản lý 4 tầng (10 phòng/tầng – 40 phòng) và đơn giá điện, nước, dịch vụ', roles: ['landlord'] },
  MHCongViecVanHanh: { label: 'Giao việc Quản lý', icon: 'grid', title: 'Sắp xếp công việc Quản lý', desc: 'Giao việc theo tầng và theo dõi tiến độ', roles: ['landlord', 'staff'] },
};

const LANDLORD_NAV = [
  { key: 'MHDashboardVaTraCuu', label: 'Thống kê & Tiền bạc', icon: 'money', views: ['MHDashboardVaTraCuu'] },
  { key: 'MHLapHopDong', label: 'Ký hợp đồng', icon: 'contract', views: ['MHLapHopDong', 'MHThanhLyTraPhong'] },
  { key: 'MHHoSoHopDong', label: 'Hồ sơ đã ký & Hạn HĐ', icon: 'calendar', views: ['MHHoSoHopDong'] },
  { key: 'MHDuyetChiPhiBaoTri', label: 'Chi phí, Thu–Chi & Lương', icon: 'wrench', views: ['MHDuyetChiPhiBaoTri', 'MHQuanLyThuChi', 'MHLuongNhanVien', 'MHDoiSoatThuNgan'] },
  { key: 'MHQuanLyTaiKhoan', label: 'Tài khoản & Cấp quyền', icon: 'users', views: ['MHQuanLyTaiKhoan'] },
  { key: 'MHQuanTriHeThong', label: 'Sơ đồ phòng & Bảng giá', icon: 'rooms', views: ['MHQuanTriHeThong'] },
  { key: 'MHCongViecVanHanh', label: 'Giao việc Quản lý', icon: 'grid', views: ['MHCongViecVanHanh'] },
];

const STAFF_NAV = [
  { key: 'MHCanLamHomNay', label: 'Cần làm hôm nay', icon: 'check', views: ['MHCanLamHomNay'] },
  { key: 'MHXuLyYeuCauKhach', label: 'Tiếp khách & Chuyển HĐ', icon: 'users', views: ['MHXuLyYeuCauKhach'] },
  { key: 'MHQuanLyThuChi', label: 'Quản lý Thu – Chi', icon: 'money', views: ['MHQuanLyThuChi', 'MHChotDienNuoc', 'MHDoiSoatThuNgan'] },
  { key: 'MHDieuPhoiBaoTri', label: 'Sắp xếp Kỹ thuật viên', icon: 'wrench', views: ['MHDieuPhoiBaoTri'] },
  { key: 'MHCongViecVanHanh', label: 'Việc Chủ trọ giao', icon: 'grid', views: ['MHCongViecVanHanh'] },
];

const TECH_NAV = [
  { key: 'MHCanLamHomNay', label: 'Cần làm hôm nay', icon: 'check', views: ['MHCanLamHomNay'] },
  { key: 'MHXuLyKyThuat', label: 'Việc sửa chữa', icon: 'wrench', views: ['MHXuLyKyThuat'] },
];

const NAV_BY_ROLE = {
  landlord: LANDLORD_NAV,
  staff: STAFF_NAV,
  technician: TECH_NAV,
  guest: [],
};

const SUBNAV_GROUPS = [
  { views: ['MHLapHopDong', 'MHThanhLyTraPhong'], items: [
    { view: 'MHLapHopDong', label: 'Ký hợp đồng chờ duyệt', icon: 'contract' },
    { view: 'MHThanhLyTraPhong', label: 'Gia hạn & Thanh lý', icon: 'repeat' },
  ]},
  { views: ['MHDuyetChiPhiBaoTri', 'MHQuanLyThuChi', 'MHLuongNhanVien', 'MHDoiSoatThuNgan'], roles: ['landlord'], items: [
    { view: 'MHDuyetChiPhiBaoTri', label: 'Duyệt báo giá sửa', icon: 'wrench' },
    { view: 'MHQuanLyThuChi', label: 'Sổ Thu – Chi vận hành', icon: 'money' },
    { view: 'MHLuongNhanVien', label: 'Lương nhân viên', icon: 'users' },
    { view: 'MHDoiSoatThuNgan', label: 'Hóa đơn & Hủy HĐ sai', icon: 'check' },
  ]},
  { views: ['MHQuanLyThuChi', 'MHChotDienNuoc', 'MHDoiSoatThuNgan'], roles: ['staff'], items: [
    { view: 'MHQuanLyThuChi', label: 'Sổ Thu – Chi', icon: 'money' },
    { view: 'MHChotDienNuoc', label: 'Ghi điện nước', icon: 'bolt' },
    { view: 'MHDoiSoatThuNgan', label: 'Thu tiền phòng', icon: 'check' },
  ]},
];

const DEFAULT_VIEW = {
  guest: 'MHDangNhap',
  landlord: 'MHDashboardVaTraCuu',
  staff: 'MHCanLamHomNay',
  technician: 'MHCanLamHomNay',
};

const FONT_SCALES = ['sm', 'md', 'lg', 'xl'];

window.App = {
  user: null,
  currentView: null,
  pendingTaskRoomId: null,
  pendingTaskTitle: null,
  navBadges: {},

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
    if (token) {
      try {
        const me = await API.get('/api/auth/me');
        if (!['landlord', 'staff', 'technician'].includes(me.user.role)) {
          API.setToken('');
          App.user = null;
          UI.toast('Cổng này chỉ dành cho Chủ trọ, Quản lý và Kỹ thuật viên.', 'err');
        } else {
          App.user = me.user;
        }
      } catch {
        API.setToken('');
        App.user = null;
      }
    } else {
      App.user = null;
    }

    const role = App.user ? App.user.role : 'guest';
    document.body.classList.toggle('is-admin-login', role === 'guest');
    App.navBadges = {};
    App.renderUserCard(role);
    App.renderSidebar(role);
    if (role !== 'guest') {
      await App.refreshNavBadges();
    }
    const target = forceView && VIEW_META[forceView]?.roles.includes(role) ? forceView : DEFAULT_VIEW[role];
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
    if (App.user) {
      const floorChip = role === 'staff' && App.user.managed_floor
        ? ` <span class="u-role" style="background:#fef3c7;color:#92400e;">Tầng ${App.user.managed_floor}</span>`
        : '';
      card.innerHTML = `
        <div class="flex-row" style="gap:10px;flex-wrap:nowrap;">
          ${UI.avatar(App.user.full_name, App.user.id)}
          <div style="min-width:0;">
            <div class="u-name" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(App.user.full_name)}</div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;"><span class="u-role">${esc(ROLE_LABELS[role] || 'Nội bộ')}</span>${floorChip}</div>
          </div>
        </div>
      `;
      logoutBtn.style.display = 'inline-flex';
    } else {
      card.innerHTML = '';
      logoutBtn.style.display = 'none';
    }
  },

  renderSidebar(role) {
    const nav = document.getElementById('sidebarNav');
    const items = NAV_BY_ROLE[role] || [];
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
    const grp = SUBNAV_GROUPS.find((g) => g.views.includes(viewKey) && (!g.roles || g.roles.includes(role)));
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
    if (!meta.roles.includes(role)) {
      const fallback = DEFAULT_VIEW[role] || 'MHDangNhap';
      if (fallback !== viewKey) return App.navigate(fallback);
      return;
    }
    App.currentView = viewKey;
    document.body.classList.toggle('is-admin-login', role === 'guest');

    const titleEl = document.getElementById('pageTitle');
    const descEl = document.getElementById('pageDesc');
    if (viewKey === 'MHDashboardVaTraCuu' && App.user) {
      titleEl.textContent = `Thống kê & Quản lý tiền bạc`;
      descEl.textContent = `Chủ trọ ${App.user.full_name} · ${fmtDateFull(new Date())}`;
    } else if (viewKey === 'MHCongViecVanHanh' && role === 'staff') {
      titleEl.textContent = 'Việc Chủ trọ giao';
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
          extraSection += `<div class="card" style="box-shadow:none;"><div class="card-title" style="font-size:20px;">Chi tiết khoản thu</div><div class="table-wrap"><table><thead><tr><th>Khoản thu</th><th>SL</th><th>Đơn giá</th><th style="text-align:right;">Thành tiền</th></tr></thead><tbody>${rec.items.map((it) => `<tr><td><b>${esc(it.description)}</b></td><td>${esc(it.quantity)}</td><td>${fmtMoney(it.unit_price)}</td><td style="text-align:right;"><b>${fmtMoney(it.amount)}</b></td></tr>`).join('')}</tbody></table></div></div>`;
        }
      } else if (entityType === 'maintenance_ticket') {
        bannerTitle = `${rec.room_code ? `Phòng ${rec.room_code} – ` : ''}${rec.title || 'Phiếu sửa chữa'}`;
        bannerAmount = rec.approved_cost > 0 ? fmtMoney(rec.approved_cost) : (rec.estimated_cost > 0 ? fmtMoney(rec.estimated_cost) : '');
        kvItems = [
          ['Phòng', rec.room_code || '—'],
          ['Mức độ', { rawHtml: UI.statusChip(rec.priority) }],
          ['Kỹ thuật viên', rec.technician_name || 'Chưa giao thợ'],
          ['Bên chịu phí', rec.cost_bearer === 'tenant' ? 'Người thuê trọ' : rec.cost_bearer === 'landlord' ? 'Chủ trọ' : 'Chưa chốt'],
          ['Chi phí', rec.approved_cost > 0 ? fmtMoney(rec.approved_cost) : fmtMoney(rec.estimated_cost || 0)],
        ];
      } else if (entityType === 'contract') {
        bannerTitle = `Hợp đồng phòng ${rec.room_code || ''} – ${rec.tenant_name || ''}`;
        bannerAmount = fmtMoney(rec.monthly_rent) + '/tháng';
        kvItems = [
          ['Mã hợp đồng', rec.contract_code || '—'],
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
          ['Mã phòng', rec.room_code || '—'],
          ['Vị trí', `Tầng ${rec.floor || '—'} · ${rec.area_m2 || '—'} m²`],
          ['Giá thuê', fmtMoney(rec.base_rent)],
          ['Trạng thái', { rawHtml: UI.statusChip(rec.status) }],
        ];
      }

      sub.textContent = bannerTitle;
      const timelineEntries = [];
      (data.mongodb?.ticket_timelines || []).forEach((ev) => {
        timelineEntries.push({ time: ev.created_at, title: ev.summary, actor: ev.actor_name || 'Hệ thống', note: ev.note || '' });
      });
      (data.mongodb?.room_inspections || []).forEach((ins) => {
        timelineEntries.push({ time: ins.created_at, title: ins.inspection_type, actor: ins.inspector_name || 'Quản lý', note: ins.note || '' });
      });
      (data.mongodb?.audit_logs || []).forEach((a) => {
        timelineEntries.push({ time: a.created_at, title: UI.actionLabel(a.action), actor: a.actor_name || 'Hệ thống', note: a.note || '' });
      });
      timelineEntries.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
      const mediaList = data.minio || [];

      body.innerHTML = `
        <div class="profile-banner">
          <div>
            <div class="flex-row" style="gap:10px;"><span class="chip chip-blue">${esc(typeLabel)}</span>${bannerStatus ? UI.statusChip(bannerStatus) : ''}</div>
            <h3 class="profile-banner-title">${esc(bannerTitle)}</h3>
          </div>
          ${bannerAmount ? `<div class="profile-banner-amount">${esc(bannerAmount)}</div>` : ''}
        </div>
        <div class="profile-kv-grid">
          ${kvItems.map(([label, val]) => `<div class="profile-kv"><div class="profile-kv-label">${esc(label)}</div><div class="profile-kv-val">${val && typeof val === 'object' && val.rawHtml ? val.rawHtml : esc(val)}</div></div>`).join('')}
        </div>
        ${extraSection}
        <div class="card" style="box-shadow:none;"><div class="card-title" style="font-size:20px;">Lịch sử xử lý (${timelineEntries.length})</div>
          ${timelineEntries.length ? `<div class="timeline-list">${timelineEntries.map((ev) => `<div class="timeline-item"><div class="timeline-title">${esc(ev.title)}</div><div class="timeline-meta">${esc(ev.actor)} · ${fmtDateTime(ev.time)}</div>${ev.note ? `<div class="muted-sm mt-8">${esc(ev.note)}</div>` : ''}</div>`).join('')}</div>` : UI.empty('clock', 'Chưa có lịch sử', '')}
        </div>
        <div class="card" style="box-shadow:none;"><div class="card-title" style="font-size:20px;">Hình ảnh đính kèm (${mediaList.length})</div>
          ${mediaList.length ? `<div class="gallery-grid">${mediaList.map((m) => `<div class="gallery-card"><img src="${esc(m.presigned_url)}" alt="${esc(UI.mediaLabel(m.object_key))}" data-lightbox="${esc(m.presigned_url)}" data-cap="${esc(UI.mediaLabel(m.object_key))}" /><div class="gallery-card-cap"><span>${esc(UI.mediaLabel(m.object_key))}</span><a href="${esc(m.presigned_url)}" target="_blank" rel="noopener">Mở gốc</a></div></div>`).join('')}</div>` : UI.empty('image', 'Chưa có ảnh đính kèm', '')}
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
    UI.toast('Đã đăng xuất cổng quản trị.', 'ok');
    App.bootstrap('MHDangNhap');
  });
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

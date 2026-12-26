// Website 1: Cổng Khách hàng đặt phòng trọ (chỉ guest & tenant)

const VIEW_META = {
  MHDatGiuCho: { label: 'Tìm phòng & Giữ chỗ', icon: 'home', title: 'Tìm phòng & Đặt lịch xem', desc: 'Xem 40 phòng thực tế (4 tầng × 10 phòng) — Đăng ký tài khoản có CCCD để đặt lịch hẹn', roles: ['guest', 'tenant'] },
  MHDangNhap: { label: 'Đăng nhập', icon: 'lock', title: 'Đăng nhập Khách hàng', desc: 'Đăng nhập để đặt lịch xem phòng, xem hợp đồng và hóa đơn', roles: ['guest'] },
  MHDangKy: { label: 'Đăng ký tài khoản', icon: 'users', title: 'Đăng ký tài khoản (kèm CCCD)', desc: 'Bắt buộc tạo tài khoản có sẵn CCCD trước khi đặt lịch xem phòng', roles: ['guest'] },
  MHHoaDonCuaToi: { label: 'Hóa đơn của tôi', icon: 'money', title: 'Hóa đơn của tôi', desc: 'Thanh toán tiền phòng Online (VietQR) hoặc Tiền mặt', roles: ['tenant'] },
  MHHopDongCuaToi: { label: 'Hợp đồng của tôi', icon: 'contract', title: 'Hợp đồng của tôi', desc: 'Xem thời hạn thuê, ngày còn lại, tiền cọc và gửi yêu cầu', roles: ['tenant'] },
  MHBaoTriKhachThue: { label: 'Báo sửa chữa', icon: 'wrench', title: 'Báo sửa chữa', desc: 'Gửi ảnh sự cố và theo dõi tiến độ xử lý', roles: ['tenant'] },
};

const TENANT_NAV = [
  { key: 'MHDatGiuCho', label: 'Tìm phòng & Giữ chỗ', icon: 'home' },
  { key: 'MHHoaDonCuaToi', label: 'Hóa đơn của tôi', icon: 'money' },
  { key: 'MHHopDongCuaToi', label: 'Hợp đồng của tôi', icon: 'contract' },
  { key: 'MHBaoTriKhachThue', label: 'Báo sửa chữa', icon: 'wrench' },
];

const FONT_SCALES = ['sm', 'md', 'lg', 'xl'];

window.App = {
  user: null,
  currentView: null,
  pendingRoomId: null,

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
    let hasActiveContract = false;
    if (token) {
      try {
        const me = await API.get('/api/auth/me');
        if (me.user.role !== 'tenant') {
          API.setToken('');
          App.user = null;
          UI.toast('Website này chỉ dành cho Khách hàng. Vui lòng đăng nhập cổng Quản trị.', 'err');
        } else {
          App.user = me.user;
          hasActiveContract = Boolean(me.has_active_contract);
        }
      } catch {
        API.setToken('');
        App.user = null;
      }
    } else {
      App.user = null;
    }

    const role = App.user ? 'tenant' : 'guest';
    document.body.classList.toggle('is-guest', role === 'guest');
    App.renderUserCard(role);
    App.renderSidebar(role);

    let target = 'MHDatGiuCho';
    if (forceView && VIEW_META[forceView]?.roles.includes(role)) {
      target = forceView;
    } else if (role === 'tenant' && App.pendingRoomId) {
      target = 'MHDatGiuCho';
    } else if (role === 'tenant' && hasActiveContract) {
      target = 'MHHoaDonCuaToi';
    }
    await App.navigate(target);
  },

  renderUserCard(role) {
    const card = document.getElementById('userCard');
    const logoutBtn = document.getElementById('btnLogout');
    if (role === 'tenant' && App.user) {
      card.innerHTML = `
        <div class="flex-row" style="gap:10px;flex-wrap:nowrap;">
          ${UI.avatar(App.user.full_name, App.user.id)}
          <div style="min-width:0;">
            <div class="u-name" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(App.user.full_name)}</div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">
              <span class="u-role">Khách hàng</span>
              ${App.user.has_cccd ? `<span class="u-role" style="background:#d1fae5;color:#047857;">Đã có CCCD</span>` : `<span class="u-role" style="background:#fee2e2;color:#b91c1c;">Thiếu CCCD</span>`}
            </div>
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
    if (role !== 'tenant') {
      nav.innerHTML = '';
      return;
    }
    nav.innerHTML = TENANT_NAV.map((it) => `
      <button type="button" class="nav-item" data-view="${it.key}">
        <span class="nav-icon">${UI.icon(it.icon)}</span>
        <span class="nav-label">${esc(it.label)}</span>
      </button>
    `).join('');
    nav.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => App.navigate(btn.dataset.view));
    });
  },

  async navigate(viewKey) {
    const meta = VIEW_META[viewKey];
    if (!meta) return;
    const role = App.user ? 'tenant' : 'guest';
    if (!meta.roles.includes(role)) {
      return App.navigate('MHDatGiuCho');
    }
    App.currentView = viewKey;
    document.body.classList.toggle('is-guest', role === 'guest');
    document.getElementById('pageTitle').textContent = meta.title;
    document.getElementById('pageDesc').textContent = meta.desc;
    document.querySelectorAll('.nav-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === viewKey);
    });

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
};

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btnLogout').addEventListener('click', () => {
    API.setToken('');
    App.user = null;
    App.pendingRoomId = null;
    UI.toast('Đã đăng xuất tài khoản khách hàng.', 'ok');
    App.bootstrap('MHDatGiuCho');
  });
  document.getElementById('publicBrandHome')?.addEventListener('click', () => App.navigate('MHDatGiuCho'));
  document.getElementById('pubNavRooms')?.addEventListener('click', () => App.navigate('MHDatGiuCho'));
  document.getElementById('pubBtnLogin')?.addEventListener('click', () => App.navigate('MHDangNhap'));
  document.getElementById('pubBtnRegister')?.addEventListener('click', () => App.navigate('MHDangKy'));
  document.getElementById('pubFontDown')?.addEventListener('click', () => App.changeFontScale(-1));
  document.getElementById('pubFontReset')?.addEventListener('click', () => App.changeFontScale(0));
  document.getElementById('pubFontUp')?.addEventListener('click', () => App.changeFontScale(1));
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

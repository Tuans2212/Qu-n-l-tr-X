// Website 2: Đăng nhập Nội bộ (Chủ trọ · Quản lý · Kỹ thuật viên)

window.Views = window.Views || {};

Views.MHDangNhap = async function (container) {
  container.innerHTML = `
    <div class="portal-login-wrap">
      <div style="text-align:center;margin-bottom:24px;">
        <div class="brand-logo" style="width:54px;height:54px;margin:0 auto 12px;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:28px;height:28px;">
            <path d="M3 10.5L12 3l9 7.5" />
            <path d="M5 9.5V21h14V9.5" />
            <path d="M9 21v-6h6v6" />
          </svg>
        </div>
        <h1 style="margin:0;font-size:26px;font-weight:800;">Phòng Trọ X – Cổng Nội Bộ</h1>
        <p class="muted-sm" style="margin:6px 0 0;">Khu vực làm việc dành riêng cho <b>Chủ trọ</b>, <b>Quản lý</b> và <b>Kỹ thuật viên</b></p>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">Đăng nhập hệ thống quản trị</div>
          <form id="frmLogin" class="form-grid" style="grid-template-columns:1fr;">
            <div class="form-row">
              <label for="txtTenDangNhap">Tên đăng nhập</label>
              <input id="txtTenDangNhap" type="text" placeholder="Ví dụ: landlord, staff1, tech1" required />
            </div>
            <div class="form-row">
              <label for="txtMatKhau">Mật khẩu</label>
              <div class="pw-wrap">
                <input id="txtMatKhau" type="password" placeholder="Nhập mật khẩu" required />
                <button type="button" id="btnTogglePw" class="pw-toggle" aria-label="Hiện hoặc ẩn mật khẩu">${UI.icon('eye')}</button>
              </div>
            </div>
            <button id="btnDangNhap" type="submit" class="btn btn-primary btn-block">${UI.icon('lock')}<span>Đăng nhập Nội bộ</span></button>
          </form>
          <p class="muted-sm mt-12">Khách hàng đặt phòng vui lòng truy cập Website Khách hàng (cổng 8080).</p>
        </div>

        <div class="card">
          <div class="card-title">Phân công 3 vai trò nội bộ</div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div><strong>Chủ trọ (Admin):</strong> Ký hợp đồng sau khi Quản lý chuyển lên, thống kê tiền bạc, quản lý tài khoản &amp; cấp quyền nhân viên, theo dõi hồ sơ đã ký sắp hết hạn, duyệt chi phí &amp; trả lương.</div>
            <div><strong>Quản lý (Tầng 1–4):</strong> Tiếp khách đặt xem &amp; chốt chuyển Chủ trọ ký, ghi điện nước, quản lý sổ Thu – Chi, sắp xếp Kỹ thuật viên cho Chủ trọ và xác nhận dọn phòng.</div>
            <div><strong>Kỹ thuật viên:</strong> Tiếp nhận việc sửa chữa được Quản lý sắp xếp, gửi báo giá vật tư cho Chủ trọ duyệt và cập nhật ảnh hoàn thành.</div>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btnTogglePw').addEventListener('click', () => {
    const inp = container.querySelector('#txtMatKhau');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  });

  container.querySelector('#frmLogin').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/api/auth/login', {
        username: container.querySelector('#txtTenDangNhap').value.trim(),
        password: container.querySelector('#txtMatKhau').value,
        portal: 'admin',
      });
      API.setToken(res.token);
      toast(`Chào mừng ${res.user.full_name} (${ROLE_LABELS[res.user.role] || ''})`, 'ok');
      await App.bootstrap();
    } catch (err) {
      toast(err, 'err');
    }
  });
};

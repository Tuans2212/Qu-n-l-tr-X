// Đăng nhập & Đăng ký Khách hàng (bắt buộc nhập CCCD ngay từ đầu)

window.Views = window.Views || {};

Views.MHDangNhap = async function (container) {
  container.innerHTML = `
    <div class="grid-2" style="max-width:960px;margin:0 auto;">
      <div class="card">
        <div class="card-title">Đăng nhập Khách hàng</div>
        <p class="muted-sm" style="margin:-6px 0 14px;">Đăng nhập để đặt lịch xem phòng, theo dõi giữ chỗ, xem hợp đồng và đóng tiền phòng.</p>
        <form id="frmLogin" class="form-grid" style="grid-template-columns:1fr;">
          <div class="form-row">
            <label for="txtTenDangNhap">Tên đăng nhập</label>
            <input id="txtTenDangNhap" type="text" placeholder="Nhập tên đăng nhập" required />
          </div>
          <div class="form-row">
            <label for="txtMatKhau">Mật khẩu</label>
            <div class="pw-wrap">
              <input id="txtMatKhau" type="password" placeholder="Nhập mật khẩu" required />
              <button type="button" id="btnTogglePw" class="pw-toggle" aria-label="Hiện hoặc ẩn mật khẩu">${UI.icon('eye')}</button>
            </div>
          </div>
          <button id="btnDangNhap" type="submit" class="btn btn-primary btn-block">${UI.icon('lock')}<span>Đăng nhập</span></button>
        </form>
        <div class="mt-12" style="padding-top:12px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <span class="muted-sm">Chưa có tài khoản đặt phòng?</span>
          <button type="button" id="btnGoRegister" class="btn btn-success">Đăng ký có CCCD</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Quy định đặt lịch xem phòng</div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div><strong>1. Bắt buộc có tài khoản &amp; CCCD:</strong> Để giữ chỗ minh bạch và bảo vệ người thuê thật, bạn cần tạo tài khoản kèm số CCCD trước khi hẹn xem phòng.</div>
          <div><strong>2. Quản lý tầng tiếp đón:</strong> Mỗi tầng có một Quản lý phụ trách dẫn xem phòng trực tiếp.</div>
          <div><strong>3. Bảo mật thông tin:</strong> Số CCCD của bạn được mã hóa AES-256-GCM và chỉ Chủ trọ đối chiếu khi ký hợp đồng.</div>
          <div><strong>4. Dành cho nhân sự nội bộ:</strong> Chủ trọ, Quản lý và Kỹ thuật viên vui lòng sử dụng cổng quản trị riêng biệt.</div>
        </div>
        <button id="btnBackRooms" type="button" class="btn btn-outline btn-block mt-16">${UI.icon('home')}<span>Quay lại xem phòng</span></button>
      </div>
    </div>
  `;

  container.querySelector('#btnTogglePw').addEventListener('click', () => {
    const inp = container.querySelector('#txtMatKhau');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  });
  container.querySelector('#btnGoRegister').addEventListener('click', () => App.navigate('MHDangKy'));
  container.querySelector('#btnBackRooms').addEventListener('click', () => App.navigate('MHDatGiuCho'));

  container.querySelector('#frmLogin').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/api/auth/login', {
        username: container.querySelector('#txtTenDangNhap').value.trim(),
        password: container.querySelector('#txtMatKhau').value,
        portal: 'customer',
      });
      API.setToken(res.token);
      toast(`Chào mừng ${res.user.full_name}!`, 'ok');
      await App.bootstrap(App.pendingRoomId ? 'MHDatGiuCho' : null);
    } catch (err) {
      toast(err, 'err');
    }
  });
};

Views.MHDangKy = async function (container) {
  container.innerHTML = `
    <div class="grid-2" style="max-width:980px;margin:0 auto;">
      <div class="card">
        <div class="card-title">Đăng ký tài khoản Khách hàng</div>
        <p class="muted-sm" style="margin:-6px 0 14px;">Bắt buộc cung cấp <b>số CCCD/CMND hợp lệ (9–12 chữ số)</b> ngay từ đầu để đặt lịch hẹn xem và giữ chỗ phòng trọ.</p>
        <form id="frmRegister" class="form-grid" style="grid-template-columns:1fr;">
          <div class="form-row">
            <label for="regFullName">Họ và tên (theo CCCD) *</label>
            <input id="regFullName" type="text" placeholder="Ví dụ: Nguyễn Minh Khang" required />
          </div>
          <div class="form-row">
            <label for="regCccd">Số CCCD / CMND (9–12 số) *</label>
            <input id="regCccd" type="text" inputmode="numeric" maxlength="12" pattern="\\d{9,12}" placeholder="Ví dụ: 079201001234" required />
            <div class="muted-sm" style="font-size:12px;">Thông tin được mã hóa bảo mật và tự động đính kèm khi Quản lý chuyển hợp đồng cho Chủ trọ ký.</div>
          </div>
          <div class="form-row">
            <label for="regPhone">Số điện thoại liên hệ *</label>
            <input id="regPhone" type="text" placeholder="Ví dụ: 0909123456" required />
          </div>
          <div class="form-row">
            <label for="regUsername">Tên đăng nhập (4–30 ký tự, không dấu) *</label>
            <input id="regUsername" type="text" placeholder="Ví dụ: minhkhang2026" required />
          </div>
          <div class="form-row">
            <label for="regEmail">Email (không bắt buộc)</label>
            <input id="regEmail" type="email" placeholder="Ví dụ: khang@gmail.com" />
          </div>
          <div class="grid-2" style="gap:10px;">
            <div class="form-row">
              <label for="regPassword">Mật khẩu (tối thiểu 6 ký tự) *</label>
              <input id="regPassword" type="password" minlength="6" placeholder="Nhập mật khẩu" required />
            </div>
            <div class="form-row">
              <label for="regConfirm">Nhập lại mật khẩu *</label>
              <input id="regConfirm" type="password" minlength="6" placeholder="Nhập lại mật khẩu" required />
            </div>
          </div>
          <button id="btnSubmitRegister" type="submit" class="btn btn-success btn-block">${UI.icon('check')}<span>Tạo tài khoản &amp; Tiếp tục đặt phòng</span></button>
        </form>
        <div class="mt-12" style="padding-top:12px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <span class="muted-sm">Đã có tài khoản?</span>
          <button type="button" id="btnBackLogin" class="btn btn-outline">Đăng nhập</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Lợi ích khi đăng ký sẵn CCCD</div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div><strong>1. Đặt lịch ngay lập tức:</strong> Chọn bất kỳ phòng trống nào trong 4 tầng (6–7 phòng mỗi tầng) để hẹn xem trực tiếp.</div>
          <div><strong>2. Chốt phòng nhanh gọn:</strong> Sau khi xem phòng ưng ý, Quản lý sẽ chuyển thẳng hồ sơ sang Chủ trọ ký mà bạn không phải nhập lại CCCD.</div>
          <div><strong>3. Theo dõi hợp đồng &amp; hóa đơn:</strong> Kiểm tra ngày hết hạn hợp đồng, ảnh đồng hồ điện nước và thanh toán VietQR minh bạch.</div>
          <div><strong>4. Báo sửa chữa online:</strong> Gửi ảnh thiết bị cần sửa và theo dõi kỹ thuật viên xử lý.</div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btnBackLogin').addEventListener('click', () => App.navigate('MHDangNhap'));
  container.querySelector('#frmRegister').addEventListener('submit', async (e) => {
    e.preventDefault();
    const cccd = container.querySelector('#regCccd').value.trim().replace(/\s+/g, '');
    if (!/^\d{9,12}$/.test(cccd)) {
      return toast('Vui lòng nhập số CCCD/CMND hợp lệ từ 9 đến 12 chữ số.', 'err');
    }
    const payload = {
      full_name: container.querySelector('#regFullName').value.trim(),
      cccd,
      username: container.querySelector('#regUsername').value.trim(),
      phone: container.querySelector('#regPhone').value.trim(),
      email: container.querySelector('#regEmail').value.trim(),
      password: container.querySelector('#regPassword').value,
      confirm_password: container.querySelector('#regConfirm').value,
    };
    if (payload.password !== payload.confirm_password) {
      return toast('Mật khẩu xác nhận không khớp.', 'err');
    }
    try {
      const res = await API.post('/api/auth/register', payload);
      API.setToken(res.token);
      toast(res.message || 'Đăng ký tài khoản thành công!', 'ok');
      await App.bootstrap('MHDatGiuCho');
    } catch (err) {
      toast(err, 'err');
    }
  });
};

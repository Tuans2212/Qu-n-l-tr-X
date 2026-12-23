// Xem phòng trống, đặt lịch xem và đăng nhập

window.Views = window.Views || {};

Views.MHDatGiuCho = async function (container) {
  const isTenant = App.user && App.user.role === 'tenant';
  let rooms = await API.get('/api/public/rooms?status=TRONG');
  let myBookings = isTenant ? await API.get('/api/bookings/my').catch(() => []) : [];
  let selectedRoomId = rooms[0]?.id || '';
  const todayISO = new Date().toISOString().slice(0, 10);
  const defaultVisitISO = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);

  const renderMyBookings = () => {
    const wrap = container.querySelector('#myBookingsCard');
    if (!wrap || !isTenant) return;
    wrap.innerHTML = `
      <div class="card-title">Phiếu giữ chỗ của tôi (${myBookings.length})</div>
      <div class="search-list">
        ${myBookings.map((b) => `
          <div class="search-card">
            <div class="search-card-main">
              <div class="flex-row" style="gap:8px;margin-bottom:4px;">
                <span class="chip chip-gray">Phòng ${esc(b.room_code)}</span>
                ${badge(b.status)}
              </div>
              <div class="search-card-title">${esc(b.room_name || b.room_code)} – ${fmtMoney(b.base_rent)}/tháng</div>
              <div class="search-card-sub">
                Ngày hẹn xem: ${fmtDate(b.visit_date)}${b.assigned_staff_name ? ` · NV dẫn xem: <b>${esc(b.assigned_staff_name)}</b>` : ''}${b.cancel_reason ? ` · ${esc(b.cancel_reason)}` : (b.note ? ` · ${esc(b.note)}` : '')}
              </div>
              ${b.status === 'KHACH_CHOT_PHONG' ? `
                <form class="form-grid mt-12" data-fill-info-form="${b.id}" style="background:#f0f9fb;border:1px solid #bae6fd;border-radius:10px;padding:12px;">
                  <div class="form-row full"><strong style="color:var(--primary-dark);">Bạn đã chốt phòng! Vui lòng điền đủ thông tin để Chủ trọ đóng dấu hợp đồng:</strong></div>
                  <div class="form-row"><label>Họ và tên</label><input name="full_name" value="${esc(App.user.full_name || '')}" required /></div>
                  <div class="form-row"><label>Số CCCD (9–12 số)</label><input name="cccd" value="" placeholder="${App.user.has_cccd ? `Đã lưu (${esc(App.user.cccd)}) – nhập lại để xác nhận` : 'Ví dụ: 079201001234'}" required /></div>
                  <div class="form-row"><label>Số điện thoại</label><input name="phone" value="${esc(App.user.phone || b.guest_phone || '')}" required /></div>
                  <div class="form-row"><label>Địa chỉ thường trú</label><input name="permanent_address" placeholder="Số nhà, đường, phường/xã, tỉnh/TP" required /></div>
                  <div class="form-row"><label>Ngày bắt đầu thuê</label><input type="date" name="start_date" value="${todayISO}" required /></div>
                  <div class="form-row"><label>Ngày kết thúc hợp đồng</label><input type="date" name="end_date" value="${new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)}" required /></div>
                  <div class="form-row full"><button type="submit" class="btn btn-success">${UI.icon('check')}<span>Gửi thông tin chờ Chủ trọ đóng dấu</span></button></div>
                </form>
              ` : ''}
            </div>
            ${b.status === 'CHO_DUYET'
              ? `<button type="button" class="btn btn-danger" data-cancel-bk="${b.id}">Hủy giữ chỗ</button>`
              : ''}
          </div>
        `).join('') || UI.empty('calendar', 'Bạn chưa có phiếu giữ chỗ nào', 'Chọn phòng trống bên dưới để đặt lịch xem phòng.')}
      </div>
    `;
    wrap.querySelectorAll('[data-fill-info-form]').forEach((frm) => {
      frm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(frm);
        const payload = Object.fromEntries(fd.entries());
        try {
          const res = await API.post(`/api/bookings/${frm.dataset.fillInfoForm}/submit-tenant-info`, payload);
          toast(res.message, 'ok');
          myBookings = await API.get('/api/bookings/my');
          renderMyBookings();
        } catch (err) { toast(err, 'err'); }
      });
    });
    wrap.querySelectorAll('[data-cancel-bk]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = await UI.confirm({
          title: 'Hủy yêu cầu giữ chỗ?',
          message: 'Phòng sẽ được mở lại trạng thái Trống để người khác đặt.',
          okText: 'Đồng ý hủy',
          danger: true,
        });
        if (!ok) return;
        try {
          const res = await API.post(`/api/bookings/${btn.dataset.cancelBk}/cancel`, {});
          toast(res.message, 'ok');
          myBookings = await API.get('/api/bookings/my');
          rooms = await API.get(`/api/public/rooms?status=${encodeURIComponent(container.querySelector('#cbbTrangThaiLoc').value)}`);
          renderMyBookings();
          renderRooms();
        } catch (err) { toast(err, 'err'); }
      });
    });
  };

  const renderRooms = () => {
    const cards = rooms.map((r) => `
      <div class="room-card">
        <img src="${esc(r.public_image_url || '')}" alt="${esc(r.room_name)}" data-bg-on-error="1" />
        <div class="room-card-body">
          <div class="flex-row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px;">
            <strong class="room-card-title" title="${esc(r.room_name)}">${esc(r.room_name)}</strong>
            ${badge(r.status)}
          </div>
          <div class="room-price">${fmtMoney(r.base_rent)} <span class="muted-sm">/ tháng</span></div>
          <div class="muted-sm">Tầng ${r.floor} · Diện tích ${r.area_m2} m² · Phòng <b>${esc(r.room_code)}</b></div>
          <div class="muted-sm room-card-desc">${esc(r.description || '')}</div>
          ${r.status === 'TRONG'
            ? `<button class="btn btn-primary btn-block" data-pick="${r.id}">Chọn giữ chỗ phòng ${esc(r.room_code)}</button>`
            : `<button class="btn btn-outline btn-block" disabled>Hiện không thể đặt</button>`}
        </div>
      </div>
    `).join('');
    const el = container.querySelector('#dgvPhongTrong');
    if (el) {
      el.innerHTML = cards || UI.empty('home', 'Chưa tìm thấy phòng phù hợp', 'Bạn thử chọn xem tất cả các phòng hoặc nâng mức giá tối đa nhé.');
      el.querySelectorAll('img[data-bg-on-error]').forEach((img) => {
        img.addEventListener('error', () => { img.style.background = '#cbd5e1'; });
      });
    }

    container.querySelectorAll('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedRoomId = btn.dataset.pick;
        const sel = container.querySelector('#cbbPhongChon');
        if (sel) sel.value = selectedRoomId;
        container.querySelector('#bookingFormCard').scrollIntoView({ behavior: 'smooth' });
      });
    });

    const sel = container.querySelector('#cbbPhongChon');
    if (sel) {
      const empties = rooms.filter((x) => x.status === 'TRONG');
      sel.innerHTML = empties.map((r) => `<option value="${r.id}" ${String(r.id) === String(selectedRoomId) ? 'selected' : ''}>${esc(r.room_code)} – ${esc(r.room_name)} (${fmtMoney(r.base_rent)})</option>`).join('')
        || '<option value="">Hiện chưa có phòng trống</option>';
    }
  };

  container.innerHTML = `
    ${isTenant ? `<div id="myBookingsCard" class="card"></div>` : ''}

    <div class="card">
      <div class="card-title">Lọc phòng theo nhu cầu</div>
      <div class="form-grid" style="grid-template-columns:1fr 1fr auto;align-items:end;">
        <div class="form-row">
          <label for="cbbTrangThaiLoc">Tình trạng phòng</label>
          <select id="cbbTrangThaiLoc">
            <option value="TRONG" selected>Chỉ phòng đang trống</option>
            <option value="ALL">Tất cả các phòng</option>
            <option value="DANG_GIU_CHO">Đang có người giữ chỗ</option>
          </select>
        </div>
        <div class="form-row">
          <label for="txtGiaToiDa">Giá thuê tối đa (đồng/tháng)</label>
          <input id="txtGiaToiDa" type="number" placeholder="Ví dụ: 5000000" />
        </div>
        <button id="btnLocPhong" class="btn btn-primary">${UI.icon('search')}<span>Tìm phòng</span></button>
      </div>
    </div>

    <div id="dgvPhongTrong" class="room-cards"></div>

    <div id="bookingFormCard" class="card">
      <div class="card-title">Đặt lịch xem phòng &amp; giữ chỗ</div>
      <p class="muted-sm" style="margin:-4px 0 14px;">Mỗi số điện thoại/tài khoản được giữ tối đa 1 phòng chờ xác nhận. Phiếu tự động hủy sau 48 giờ nếu chưa xác nhận.</p>
      <form id="frmBooking" class="form-grid">
        <div class="form-row">
          <label for="cbbPhongChon">Chọn phòng muốn xem</label>
          <select id="cbbPhongChon" required></select>
        </div>
        <div class="form-row">
          <label for="dtpNgayXemPhong">Ngày hẹn xem phòng</label>
          <input id="dtpNgayXemPhong" type="date" min="${todayISO}" value="${defaultVisitISO}" required />
        </div>
        <div class="form-row">
          <label for="txtHoTenKhach">Họ và tên</label>
          <input id="txtHoTenKhach" type="text" value="${isTenant ? esc(App.user.full_name || '') : ''}" placeholder="Ví dụ: Nguyễn Hoàng Phúc" required />
        </div>
        <div class="form-row">
          <label for="txtSoDienThoai">Số điện thoại liên hệ</label>
          <input id="txtSoDienThoai" type="text" value="${isTenant ? esc(App.user.phone || '') : ''}" placeholder="Ví dụ: 0909123456" required />
        </div>
        <div class="form-row">
          <label for="txtEmailKhach">Email (không bắt buộc)</label>
          <input id="txtEmailKhach" type="email" value="${isTenant ? esc(App.user.email || '') : ''}" placeholder="Ví dụ: ten@gmail.com" />
        </div>
        <div class="form-row">
          <label for="txtGhiChu">Ghi chú thêm</label>
          <input id="txtGhiChu" type="text" placeholder="Giờ muốn đến xem hoặc thời gian dự kiến thuê" />
        </div>
        <div class="form-row full">
          <button id="btnGuiYeuCauGiuCho" type="submit" class="btn btn-success">${UI.icon('check')}<span>Gửi yêu cầu giữ chỗ</span></button>
        </div>
      </form>
    </div>
  `;
  renderRooms();
  renderMyBookings();

  container.querySelector('#btnLocPhong').addEventListener('click', async () => {
    const st = container.querySelector('#cbbTrangThaiLoc').value;
    const mp = container.querySelector('#txtGiaToiDa').value;
    rooms = await API.get(`/api/public/rooms?status=${encodeURIComponent(st)}&maxPrice=${encodeURIComponent(mp)}`);
    renderRooms();
  });

  container.querySelector('#frmBooking').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/api/public/bookings', {
        room_id: Number(container.querySelector('#cbbPhongChon').value),
        guest_name: container.querySelector('#txtHoTenKhach').value,
        guest_phone: container.querySelector('#txtSoDienThoai').value,
        guest_email: container.querySelector('#txtEmailKhach').value,
        visit_date: container.querySelector('#dtpNgayXemPhong').value,
        note: container.querySelector('#txtGhiChu').value,
      });
      toast(res.message, 'ok');
      rooms = await API.get(`/api/public/rooms?status=${encodeURIComponent(container.querySelector('#cbbTrangThaiLoc').value)}`);
      if (isTenant) myBookings = await API.get('/api/bookings/my').catch(() => myBookings);
      renderRooms();
      renderMyBookings();
      container.querySelector('#txtGhiChu').value = '';
      if (!isTenant) e.target.reset();
    } catch (err) {
      toast(err, 'err');
    }
  });
};

Views.MHDangNhap = async function (container) {
  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-title">Đăng nhập tài khoản</div>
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
        <p class="muted-sm mt-12">Dùng tài khoản đã được cấp để vào đúng khu vực công việc của bạn.</p>
        <div class="mt-12" style="padding-top:12px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <span class="muted-sm">Bạn là khách mới muốn thuê phòng?</span>
          <button type="button" id="btnGoRegister" class="btn btn-outline">Đăng ký ngay</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Ai dùng khu vực nào?</div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div><strong>Chủ trọ:</strong> Xem tổng quan, quản lý phòng, bảng giá, tài khoản, điều phối thợ, duyệt chi phí và giao việc.</div>
          <div><strong>Nhân viên vận hành:</strong> Đón khách nhận phòng, trả phòng, ghi điện nước, kiểm tra biên lai và thực hiện việc được giao.</div>
          <div><strong>Kỹ thuật viên:</strong> Xem sự cố được giao, lập báo giá vật tư và gửi ảnh sau khi sửa xong.</div>
          <div><strong>Người thuê trọ:</strong> Tìm phòng giữ chỗ, xem hợp đồng, hóa đơn tiền nhà, gửi ảnh chuyển khoản và báo hỏng thiết bị.</div>
        </div>
        <button id="btnVaoCheDoKhach" class="btn btn-outline btn-block mt-16">${UI.icon('home')}<span>Xem danh sách phòng trống</span></button>
      </div>
    </div>
  `;

  container.querySelector('#btnTogglePw').addEventListener('click', () => {
    const inp = container.querySelector('#txtMatKhau');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  });
  container.querySelector('#btnGoRegister').addEventListener('click', () => App.navigate('MHDangKy'));

  const doLogin = async (username, password) => {
    try {
      const res = await API.post('/api/auth/login', { username, password });
      API.setToken(res.token);
      toast(`Chào mừng ${res.user.full_name}`, 'ok');
      await App.bootstrap();
    } catch (err) {
      toast(err, 'err');
    }
  };

  container.querySelector('#frmLogin').addEventListener('submit', (e) => {
    e.preventDefault();
    doLogin(container.querySelector('#txtTenDangNhap').value, container.querySelector('#txtMatKhau').value);
  });

  container.querySelector('#btnVaoCheDoKhach').addEventListener('click', () => {
    API.setToken('');
    App.bootstrap('MHDatGiuCho');
  });
};

Views.MHDangKy = async function (container) {
  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-title">Đăng ký tài khoản người thuê</div>
        <p class="muted-sm" style="margin:-6px 0 14px;">Tài khoản tự đăng ký luôn có vai trò <b>Người thuê trọ</b> và không thể nâng quyền.</p>
        <form id="frmRegister" class="form-grid" style="grid-template-columns:1fr;">
          <div class="form-row">
            <label for="regFullName">Họ và tên</label>
            <input id="regFullName" type="text" placeholder="Ví dụ: Nguyễn Minh Khang" required />
          </div>
          <div class="form-row">
            <label for="regUsername">Tên đăng nhập (4–30 ký tự, không dấu)</label>
            <input id="regUsername" type="text" placeholder="Ví dụ: minhkhang2026" required />
          </div>
          <div class="form-row">
            <label for="regPhone">Số điện thoại</label>
            <input id="regPhone" type="text" placeholder="Ví dụ: 0909123456" required />
          </div>
          <div class="form-row">
            <label for="regEmail">Email (không bắt buộc)</label>
            <input id="regEmail" type="email" placeholder="Ví dụ: khang@gmail.com" />
          </div>
          <div class="form-row">
            <label for="regPassword">Mật khẩu (tối thiểu 6 ký tự)</label>
            <input id="regPassword" type="password" minlength="6" placeholder="Nhập mật khẩu" required />
          </div>
          <div class="form-row">
            <label for="regConfirm">Nhập lại mật khẩu</label>
            <input id="regConfirm" type="password" minlength="6" placeholder="Nhập lại mật khẩu" required />
          </div>
          <button id="btnSubmitRegister" type="submit" class="btn btn-success btn-block">${UI.icon('check')}<span>Tạo tài khoản</span></button>
        </form>
        <div class="mt-12" style="padding-top:12px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <span class="muted-sm">Đã có tài khoản?</span>
          <button type="button" id="btnBackLogin" class="btn btn-outline">Đăng nhập</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Lợi ích khi đăng ký tài khoản</div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div><strong>1. Theo dõi giữ chỗ:</strong> Xem trạng thái phiếu hẹn xem phòng (Chờ xác nhận, Đã duyệt, Hủy) và tự hủy nếu đổi kế hoạch.</div>
          <div><strong>2. Định danh riêng biệt:</strong> Khi ký hợp đồng, hồ sơ gắn thẳng vào tài khoản riêng của bạn — tuyệt đối không dùng chung hay lộ lịch sử người thuê cũ.</div>
          <div><strong>3. Quản lý minh bạch:</strong> Xem hóa đơn điện nước kèm ảnh đồng hồ, quét mã VietQR và gửi ảnh chuyển khoản trực tuyến.</div>
          <div><strong>4. Báo sửa chữa nhanh:</strong> Gửi ảnh thiết bị hỏng và xác nhận sau khi kỹ thuật viên sửa xong.</div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btnBackLogin').addEventListener('click', () => App.navigate('MHDangNhap'));
  container.querySelector('#frmRegister').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      full_name: container.querySelector('#regFullName').value.trim(),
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
      toast(res.message || 'Đăng ký thành công!', 'ok');
      await App.bootstrap();
    } catch (err) {
      toast(err, 'err');
    }
  });
};

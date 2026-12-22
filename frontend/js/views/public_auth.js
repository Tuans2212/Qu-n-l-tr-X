// Xem phòng trống, đặt lịch xem và đăng nhập

window.Views = window.Views || {};

Views.MHDatGiuCho = async function (container) {
  let rooms = await API.get('/api/public/rooms?status=TRONG');
  let selectedRoomId = rooms[0]?.id || '';

  const renderRooms = () => {
    const cards = rooms.map((r) => `
      <div class="room-card">
        <img src="${esc(r.public_image_url || '')}" alt="${esc(r.room_name)}" onerror="this.style.background='#cbd5e1'" />
        <div class="room-card-body">
          <div class="flex-row" style="justify-content:space-between;">
            <strong style="font-size:20px;">${esc(r.room_name)}</strong>
            ${badge(r.status)}
          </div>
          <div class="room-price">${fmtMoney(r.base_rent)} <span class="muted-sm">/ tháng</span></div>
          <div class="muted-sm">Tầng ${r.floor} · Diện tích ${r.area_m2} m² · Phòng <b>${esc(r.room_code)}</b></div>
          <div class="muted-sm">${esc(r.description || '')}</div>
          ${r.status === 'TRONG'
            ? `<button class="btn btn-primary btn-block mt-8" data-pick="${r.id}">Chọn giữ chỗ phòng ${esc(r.room_code)}</button>`
            : `<button class="btn btn-outline btn-block mt-8" disabled>Hiện không thể đặt</button>`}
        </div>
      </div>
    `).join('');
    const el = container.querySelector('#dgvPhongTrong');
    if (el) el.innerHTML = cards || UI.empty('home', 'Chưa tìm thấy phòng phù hợp', 'Bạn thử chọn xem tất cả các phòng hoặc nâng mức giá tối đa nhé.');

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
      sel.innerHTML = empties.map((r) => `<option value="${r.id}" ${String(r.id) === String(selectedRoomId) ? 'selected' : ''}>${esc(r.room_code)} – ${esc(r.room_name)} (${fmtMoney(r.base_rent)})</option>`).join('');
    }
  };

  container.innerHTML = `
    <div class="card">
      <div class="card-title">Lọc phòng theo nhu cầu</div>
      <div class="form-grid" style="grid-template-columns:1fr 1fr auto;align-items:end;">
        <div class="form-row">
          <label for="cbbTrangThaiLoc">Tình trạng phòng</label>
          <select id="cbbTrangThaiLoc">
            <option value="TRONG" selected>Chỉ phòng đang trống</option>
            <option value="ALL">Tất cả 8 phòng</option>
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
      <div class="card-title">Đặt lịch xem phòng & giữ chỗ</div>
      <form id="frmBooking" class="form-grid">
        <div class="form-row">
          <label for="cbbPhongChon">Chọn phòng muốn xem</label>
          <select id="cbbPhongChon" required></select>
        </div>
        <div class="form-row">
          <label for="dtpNgayXemPhong">Ngày hẹn xem phòng</label>
          <input id="dtpNgayXemPhong" type="date" value="${new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10)}" required />
        </div>
        <div class="form-row">
          <label for="txtHoTenKhach">Họ và tên</label>
          <input id="txtHoTenKhach" type="text" placeholder="Ví dụ: Nguyễn Hoàng Phúc" required />
        </div>
        <div class="form-row">
          <label for="txtSoDienThoai">Số điện thoại liên hệ</label>
          <input id="txtSoDienThoai" type="text" placeholder="Ví dụ: 0909123456" required />
        </div>
        <div class="form-row">
          <label for="txtEmailKhach">Email (không bắt buộc)</label>
          <input id="txtEmailKhach" type="email" placeholder="Ví dụ: ten@gmail.com" />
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
      renderRooms();
      e.target.reset();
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
      </div>

      <div class="card">
        <div class="card-title">Ai dùng khu vực nào?</div>
        <div style="display:flex;flex-direction:column;gap:14px;font-size:18px;">
          <div><strong>Chủ trọ:</strong> Xem việc cần làm hôm nay, quản lý phòng, bảng giá, điều phối thợ, duyệt chi phí sửa chữa và giao việc cho nhân viên.</div>
          <div><strong>Nhân viên vận hành:</strong> Đón khách nhận phòng, trả phòng, ghi điện nước, kiểm tra biên lai và thực hiện công việc được giao.</div>
          <div><strong>Kỹ thuật viên:</strong> Xem sự cố được giao, lập báo giá vật tư và gửi ảnh sau khi sửa xong.</div>
          <div><strong>Người thuê trọ:</strong> Xem hợp đồng, hóa đơn tiền nhà, gửi ảnh chuyển khoản và báo hỏng thiết bị.</div>
        </div>
        <button id="btnVaoCheDoKhach" class="btn btn-outline btn-block mt-16">${UI.icon('home')}<span>Xem danh sách phòng trống</span></button>
      </div>
    </div>
  `;

  container.querySelector('#btnTogglePw').addEventListener('click', () => {
    const inp = container.querySelector('#txtMatKhau');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  });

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

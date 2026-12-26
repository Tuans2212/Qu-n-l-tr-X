// Website 1: Danh sách phòng trọ (ảnh nguồn nhatot.com) & đặt lịch hẹn (bắt buộc tài khoản có CCCD)

window.Views = window.Views || {};

Views.MHDatGiuCho = async function (container) {
  const isTenant = App.user && App.user.role === 'tenant';
  let statusFilter = 'ALL';
  let floorFilter = '';
  let maxPriceFilter = '';
  let rooms = await API.get('/api/public/rooms?status=ALL');
  let myBookings = isTenant ? await API.get('/api/bookings/my').catch(() => []) : [];
  let selectedRoomId = App.pendingRoomId || rooms.find((r) => r.status === 'TRONG')?.id || '';
  if (App.pendingRoomId) App.pendingRoomId = null;

  const todayISO = new Date().toISOString().slice(0, 10);
  const defaultVisitISO = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);

  const countEmpty = rooms.filter((r) => r.status === 'TRONG').length;
  const floors = [...new Set(rooms.map((r) => Number(r.floor) || 1))].sort((a, b) => a - b);

  const renderMyBookings = () => {
    const wrap = container.querySelector('#myBookingsCard');
    if (!wrap || !isTenant) return;
    wrap.innerHTML = `
      <div class="card-title">Phiếu hẹn xem &amp; giữ chỗ của tôi (${myBookings.length})</div>
      <div class="search-list">
        ${myBookings.map((b) => `
          <div class="search-card">
            <div class="search-card-main">
              <div class="flex-row" style="gap:8px;margin-bottom:4px;">
                <span class="chip chip-gray">Phòng ${esc(b.room_code)} (Tầng ${b.floor})</span>
                ${badge(b.status)}
              </div>
              <div class="search-card-title">${esc(b.room_name || b.room_code)} – ${fmtMoney(b.base_rent)}/tháng</div>
              <div class="search-card-sub">
                Ngày hẹn xem: <b>${fmtDate(b.visit_date)}</b>${b.assigned_staff_name ? ` · Quản lý dẫn xem: <b>${esc(b.assigned_staff_name)}</b>${b.assigned_staff_phone ? ` (${esc(b.assigned_staff_phone)})` : ''}` : ''}${b.cancel_reason ? ` · ${esc(b.cancel_reason)}` : (b.note ? ` · ${esc(b.note)}` : '')}
              </div>
              ${b.status === 'KHACH_CHOT_PHONG' ? `
                <form class="form-grid mt-12" data-fill-info-form="${b.id}" style="background:#f0f9fb;border:1px solid #bae6fd;border-radius:10px;padding:12px;">
                  <div class="form-row full"><strong style="color:var(--primary-dark);">Bạn đã chốt phòng! Bổ sung thông tin để Chủ trọ ký hợp đồng (CCCD lấy tự động từ tài khoản):</strong></div>
                  <div class="form-row"><label>Họ và tên</label><input name="full_name" value="${esc(App.user.full_name || '')}" required /></div>
                  <div class="form-row"><label>Số CCCD đã đăng ký</label><input name="cccd" value="" placeholder="${App.user.has_cccd ? `Đã lưu (${esc(App.user.cccd)}) – để trống để dùng lại` : 'Nhập 9–12 số CCCD'}" ${App.user.has_cccd ? '' : 'required'} /></div>
                  <div class="form-row"><label>Số điện thoại</label><input name="phone" value="${esc(App.user.phone || b.guest_phone || '')}" required /></div>
                  <div class="form-row"><label>Địa chỉ thường trú</label><input name="permanent_address" placeholder="Số nhà, đường, phường/xã, tỉnh/TP" required /></div>
                  <div class="form-row"><label>Ngày bắt đầu thuê</label><input type="date" name="start_date" value="${todayISO}" required /></div>
                  <div class="form-row"><label>Ngày kết thúc hợp đồng</label><input type="date" name="end_date" value="${new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)}" required /></div>
                  <div class="form-row full"><button type="submit" class="btn btn-success">${UI.icon('check')}<span>Gửi thông tin chờ Chủ trọ ký</span></button></div>
                </form>
              ` : ''}
            </div>
            ${b.status === 'CHO_DUYET'
              ? `<button type="button" class="btn btn-danger" data-cancel-bk="${b.id}">Hủy giữ chỗ</button>`
              : ''}
          </div>
        `).join('') || UI.empty('calendar', 'Bạn chưa có lịch hẹn xem phòng nào', 'Chọn một phòng trống bên dưới để đặt lịch hẹn.')}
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
          message: 'Phòng sẽ được mở lại trạng thái Trống để khách khác đặt.',
          okText: 'Đồng ý hủy',
          danger: true,
        });
        if (!ok) return;
        try {
          const res = await API.post(`/api/bookings/${btn.dataset.cancelBk}/cancel`, {});
          toast(res.message, 'ok');
          myBookings = await API.get('/api/bookings/my');
          await reloadRooms();
          renderMyBookings();
        } catch (err) { toast(err, 'err'); }
      });
    });
  };

  const renderRooms = () => {
    const cards = rooms.map((r) => `
      <div class="room-card">
        <img src="${esc(r.public_image_url || '')}" alt="${esc(r.room_name)}" data-lb="${esc(r.public_image_url || '')}" data-cap="${esc(r.room_name)} – ${fmtMoney(r.base_rent)}/tháng" />
        <div class="room-card-body">
          <div class="flex-row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px;">
            <strong class="room-card-title" title="${esc(r.room_name)}">${esc(r.room_name)}</strong>
            ${badge(r.status)}
          </div>
          <div class="room-price">${fmtMoney(r.base_rent)} <span class="muted-sm">/ tháng</span></div>
          <div class="muted-sm">Tầng ${r.floor} · Diện tích ${r.area_m2} m² · Mã <b>${esc(r.room_code)}</b></div>
          <div class="muted-sm room-card-desc">${esc(r.description || '')}</div>
          ${r.image_source_url ? `<a class="room-source-tag" href="${esc(r.image_source_url)}" target="_blank" rel="noopener noreferrer">${r.image_source_url.includes('nhatot.com') ? 'Nguồn ảnh: nhatot.com' : 'Nguồn ảnh: phongtro123.com'}</a>` : ''}
          ${r.status === 'TRONG'
            ? `<button class="btn btn-primary btn-block" data-pick="${r.id}">${isTenant ? `Đặt lịch xem phòng ${esc(r.room_code)}` : `Đăng ký &amp; Đặt phòng ${esc(r.room_code)}`}</button>`
            : `<button class="btn btn-outline btn-block" disabled>Hiện không thể đặt</button>`}
        </div>
      </div>
    `).join('');

    const el = container.querySelector('#dgvPhongTrong');
    if (el) {
      el.innerHTML = cards || UI.empty('home', 'Không tìm thấy phòng phù hợp', 'Hãy thử chọn tầng khác hoặc tăng mức giá tối đa.');
      el.querySelectorAll('img[data-lb]').forEach((img) => {
        img.addEventListener('error', () => { img.style.background = '#e2e8f0'; });
        img.addEventListener('click', () => {
          if (img.dataset.lb) UI.openImageLightbox(img.dataset.lb, img.dataset.cap);
        });
      });
    }

    container.querySelectorAll('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pickedId = btn.dataset.pick;
        if (!isTenant) {
          App.pendingRoomId = pickedId;
          const goRegister = await UI.confirm({
            title: 'Yêu cầu tài khoản có sẵn CCCD',
            message: 'Để đặt lịch hẹn xem phòng và giữ chỗ, bạn bắt buộc phải tạo tài khoản có sẵn số CCCD (hoặc đăng nhập nếu đã có tài khoản).',
            okText: 'Đăng ký tài khoản (CCCD)',
            cancelText: 'Tôi đã có tài khoản',
          });
          if (goRegister) {
            App.navigate('MHDangKy');
          } else {
            App.navigate('MHDangNhap');
          }
          return;
        }
        selectedRoomId = pickedId;
        const sel = container.querySelector('#cbbPhongChon');
        if (sel) sel.value = selectedRoomId;
        container.querySelector('#bookingFormCard')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    const sel = container.querySelector('#cbbPhongChon');
    if (sel) {
      const empties = rooms.filter((x) => x.status === 'TRONG');
      sel.innerHTML = empties.map((r) => `<option value="${r.id}" ${String(r.id) === String(selectedRoomId) ? 'selected' : ''}>${esc(r.room_code)} – ${esc(r.room_name)} (${fmtMoney(r.base_rent)})</option>`).join('')
        || '<option value="">Hiện bộ lọc không có phòng trống</option>';
    }
  };

  const reloadRooms = async () => {
    const qs = new URLSearchParams();
    qs.set('status', statusFilter);
    if (floorFilter) qs.set('floor', floorFilter);
    if (maxPriceFilter) qs.set('maxPrice', maxPriceFilter);
    rooms = await API.get(`/api/public/rooms?${qs.toString()}`);
    renderRooms();
  };

  container.innerHTML = `
    <div class="hero-banner">
      <div>
        <div class="hero-badge">TP. Hồ Chí Minh · ${rooms.length} phòng · 4 tầng (10 phòng/tầng)</div>
        <h2>Tìm phòng trọ ưng ý – Đặt lịch xem trực tuyến</h2>
        <p>Hình ảnh phòng thực tế tham khảo từ <b>Nhà Tốt (nhatot.com)</b>. Hiện có <b>${countEmpty} phòng trống</b> sẵn sàng đón khách. Bắt buộc đăng ký tài khoản có sẵn CCCD trước khi đặt lịch giữ chỗ.</p>
      </div>
      <div class="hero-cta">
        ${isTenant
          ? `<button type="button" id="btnHeroScrollBook" class="btn btn-hero-light">Đặt lịch xem phòng</button>`
          : `<button type="button" id="btnHeroRegister" class="btn btn-hero-light">Đăng ký ngay (có CCCD)</button>
             <button type="button" id="btnHeroLogin" class="btn btn-hero-outline">Đăng nhập</button>`}
      </div>
    </div>

    ${isTenant ? `<div id="myBookingsCard" class="card"></div>` : ''}

    <div class="card">
      <div class="card-title">Lọc phòng theo tầng, tình trạng &amp; giá thuê</div>
      <div class="form-grid" style="grid-template-columns:1fr 1fr 1fr auto;align-items:end;">
        <div class="form-row">
          <label for="cbbTangLoc">Chọn tầng</label>
          <select id="cbbTangLoc">
            <option value="">Tất cả các tầng (4 tầng)</option>
            ${floors.map((fl) => `<option value="${fl}">Tầng ${fl}</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <label for="cbbTrangThaiLoc">Tình trạng phòng</label>
          <select id="cbbTrangThaiLoc">
            <option value="ALL" selected>Tất cả phòng (${rooms.length})</option>
            <option value="TRONG">Chỉ phòng đang trống (${countEmpty})</option>
            <option value="DANG_GIU_CHO">Đang giữ chỗ</option>
            <option value="DANG_THUE">Đã có người thuê</option>
          </select>
        </div>
        <div class="form-row">
          <label for="txtGiaToiDa">Giá thuê tối đa (đồng/tháng)</label>
          <input id="txtGiaToiDa" type="number" placeholder="Ví dụ: 4500000" />
        </div>
        <button id="btnLocPhong" class="btn btn-primary">${UI.icon('search')}<span>Tìm phòng</span></button>
      </div>
    </div>

    <div id="dgvPhongTrong" class="room-cards"></div>

    <div id="bookingFormCard" class="card">
      <div class="card-title">Đặt lịch hẹn xem phòng &amp; giữ chỗ</div>
      ${isTenant ? `
        <p class="muted-sm" style="margin:-4px 0 14px;">
          Đang đặt bằng tài khoản <b>${esc(App.user.full_name)}</b> · SĐT: <b>${esc(App.user.phone || '—')}</b> · CCCD: <b>${App.user.has_cccd ? esc(App.user.cccd) + ' (Đã xác thực)' : 'Chưa có'}</b>.
          Mỗi tài khoản giữ tối đa 1 phòng chờ xác nhận (tự động hủy sau 48 giờ nếu chưa xem).
        </p>
        <form id="frmBooking" class="form-grid">
          <div class="form-row">
            <label for="cbbPhongChon">Chọn phòng trống muốn xem</label>
            <select id="cbbPhongChon" required></select>
          </div>
          <div class="form-row">
            <label for="dtpNgayXemPhong">Ngày hẹn xem phòng</label>
            <input id="dtpNgayXemPhong" type="date" min="${todayISO}" value="${defaultVisitISO}" required />
          </div>
          <div class="form-row">
            <label for="txtHoTenKhach">Họ và tên</label>
            <input id="txtHoTenKhach" type="text" value="${esc(App.user.full_name || '')}" required />
          </div>
          <div class="form-row">
            <label for="txtSoDienThoai">Số điện thoại liên hệ</label>
            <input id="txtSoDienThoai" type="text" value="${esc(App.user.phone || '')}" required />
          </div>
          <div class="form-row">
            <label for="txtEmailKhach">Email (không bắt buộc)</label>
            <input id="txtEmailKhach" type="email" value="${esc(App.user.email || '')}" />
          </div>
          <div class="form-row">
            <label for="txtGhiChu">Ghi chú thêm (giờ xem phòng...)</label>
            <input id="txtGhiChu" type="text" placeholder="Ví dụ: Em ghé xem lúc 17h30 chiều" />
          </div>
          <div class="form-row full">
            <button id="btnGuiYeuCauGiuCho" type="submit" class="btn btn-success">${UI.icon('check')}<span>Xác nhận đặt lịch xem phòng</span></button>
          </div>
        </form>
      ` : `
        <div class="auth-lock-banner">
          <div>
            <strong>Bắt buộc đăng ký tài khoản (có sẵn CCCD) trước khi đặt lịch</strong>
            <span>Bạn có thể xem toàn bộ hình ảnh, giá thuê và diện tích phòng ở trên. Để đặt lịch hẹn xem hoặc giữ chỗ, vui lòng tạo tài khoản kèm số CCCD trước.</span>
          </div>
          <div class="flex-row">
            <button type="button" id="btnLockRegister" class="btn btn-primary">Đăng ký (có CCCD)</button>
            <button type="button" id="btnLockLogin" class="btn btn-outline">Đăng nhập</button>
          </div>
        </div>
      `}
    </div>
  `;

  renderRooms();
  renderMyBookings();

  container.querySelector('#btnHeroRegister')?.addEventListener('click', () => App.navigate('MHDangKy'));
  container.querySelector('#btnHeroLogin')?.addEventListener('click', () => App.navigate('MHDangNhap'));
  container.querySelector('#btnHeroScrollBook')?.addEventListener('click', () => {
    container.querySelector('#bookingFormCard')?.scrollIntoView({ behavior: 'smooth' });
  });
  container.querySelector('#btnLockRegister')?.addEventListener('click', () => App.navigate('MHDangKy'));
  container.querySelector('#btnLockLogin')?.addEventListener('click', () => App.navigate('MHDangNhap'));

  container.querySelector('#btnLocPhong').addEventListener('click', async () => {
    floorFilter = container.querySelector('#cbbTangLoc').value;
    statusFilter = container.querySelector('#cbbTrangThaiLoc').value;
    maxPriceFilter = container.querySelector('#txtGiaToiDa').value;
    await reloadRooms();
  });

  const frm = container.querySelector('#frmBooking');
  if (frm) {
    frm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const roomId = Number(container.querySelector('#cbbPhongChon').value);
      if (!roomId) return toast('Vui lòng chọn một phòng đang trống.', 'err');
      try {
        const res = await API.post('/api/public/bookings', {
          room_id: roomId,
          guest_name: container.querySelector('#txtHoTenKhach').value.trim(),
          guest_phone: container.querySelector('#txtSoDienThoai').value.trim(),
          guest_email: container.querySelector('#txtEmailKhach').value.trim(),
          visit_date: container.querySelector('#dtpNgayXemPhong').value,
          note: container.querySelector('#txtGhiChu').value.trim(),
        });
        toast(res.message, 'ok');
        await reloadRooms();
        myBookings = await API.get('/api/bookings/my').catch(() => myBookings);
        renderMyBookings();
        container.querySelector('#txtGhiChu').value = '';
      } catch (err) {
        toast(err, 'err');
      }
    });
  }
};

// Quản lý phòng & bảng giá, sắp xếp công việc nhân viên và trang chủ tổng quan

window.Views = window.Views || {};

function addDaysISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getWeekendISO() {
  const d = new Date();
  const diff = (6 - d.getDay() + 7) % 7 || 7;
  return addDaysISO(diff);
}

// Trang Phòng trọ & Bảng giá (đã tách Quản lý tài khoản sang MHQuanLyTaiKhoan)
Views.MHQuanTriHeThong = async function (container) {
  const [rooms, prices] = await Promise.all([
    API.get('/api/admin/rooms'),
    API.get('/api/admin/service-prices'),
  ]);

  const floors = [...new Set(rooms.map((r) => Number(r.floor) || 1))].sort((a, b) => a - b);
  const countBy = (st) => rooms.filter((r) => r.status === st).length;

  const serviceIcon = (code) => {
    const c = String(code || '').toUpperCase();
    if (c.includes('DIEN')) return 'bolt';
    if (c.includes('NUOC')) return 'water';
    if (c.includes('RAC')) return 'trash';
    if (c.includes('XE')) return 'building';
    return 'tag';
  };
  const serviceStep = (code) => {
    const c = String(code || '').toUpperCase();
    if (c.includes('DIEN')) return 100;
    if (c.includes('NUOC')) return 1000;
    return 10000;
  };

  const roleOrder = [
    ['landlord', 'Chủ trọ'],
    ['staff', 'Nhân viên vận hành'],
    ['technician', 'Kỹ thuật viên'],
    ['tenant', 'Người thuê trọ'],
  ];

  container.innerHTML = `
    <div class="card" id="cardRoomsUC13">
      <div class="card-title">
        <span>Sơ đồ phòng trọ theo tầng (${rooms.length} phòng)</span>
        <button type="button" id="btnToggleAddRoom" class="btn btn-primary">${UI.icon('plus')}<span>Thêm phòng mới</span></button>
      </div>

      <div class="flex-row" style="margin-bottom:18px;">
        <span class="chip chip-blue">Đang thuê: ${countBy('DANG_THUE')}</span>
        <span class="chip chip-green">Phòng trống: ${countBy('TRONG')}</span>
        <span class="chip chip-yellow">Đang giữ chỗ: ${countBy('DANG_GIU_CHO')}</span>
        <span class="chip chip-orange">Đang dọn phòng: ${countBy('DANG_CHUAN_BI')}</span>
        <span class="muted-sm">Mẹo: Bấm vào ô phòng để xem chi tiết, hoặc kéo ảnh từ máy tính thả lên ô phòng để đổi ảnh.</span>
      </div>

      ${floors.map((fl) => `
        <div class="floor-section">
          <div class="floor-title">Tầng ${fl}</div>
          <div class="floor-grid">
            ${rooms.filter((r) => (Number(r.floor) || 1) === fl).map((r) => `
              <div class="room-tile" data-room-id="${r.id}" tabindex="0" role="button" aria-label="${esc(r.room_name)}">
                ${r.public_image_url
                  ? `<img class="room-tile-img" src="${esc(r.public_image_url)}" alt="${esc(r.room_name)}" />`
                  : `<div class="room-tile-img" style="display:flex;align-items:center;justify-content:center;color:#64748b;font-weight:700;">Chưa có ảnh</div>`}
                <div class="room-tile-body">
                  <div class="flex-row" style="justify-content:space-between;gap:6px;">
                    <span class="room-tile-name">${esc(r.room_code)}</span>
                    ${badge(r.status)}
                  </div>
                  <div class="muted-sm" style="font-weight:600;">${esc(r.room_name)}</div>
                  <div class="room-tile-price">${fmtMoney(r.base_rent)} <span class="muted-sm">/ tháng</span></div>
                  <div class="muted-sm">Diện tích: ${r.area_m2} m²</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}

      <div id="addRoomWrap" class="card mt-16" style="display:none;background:var(--surface-alt);box-shadow:none;">
        <div class="card-title" style="font-size:21px;">Thêm phòng mới</div>
        <form id="frmAddRoom" class="form-grid">
          <div class="form-row"><label for="txtMaPhong">Tên ngắn phòng</label><input id="txtMaPhong" placeholder="Ví dụ: P303" required /></div>
          <div class="form-row"><label for="txtTenPhong">Tên phòng đầy đủ</label><input id="txtTenPhong" placeholder="Ví dụ: Phòng 303 – Ban công" required /></div>
          <div class="form-row"><label for="txtGiaThue">Giá thuê mỗi tháng (đồng)</label><input id="txtGiaThue" type="number" min="100000" step="100000" placeholder="Ví dụ: 4300000" required /><div id="lblGiaThueFmt" class="muted-sm"></div></div>
          <div class="form-row"><label for="txtDienTich">Diện tích (m²)</label><input id="txtDienTich" type="number" min="5" placeholder="Ví dụ: 27" required /></div>
          <div class="form-row"><label for="txtTangPhong">Tầng</label><input id="txtTangPhong" type="number" min="1" value="3" required /></div>
          <div class="form-row"><label for="txtMoTaPhong">Ghi chú phòng</label><input id="txtMoTaPhong" placeholder="Ví dụ: Có máy lạnh, ban công thoáng" /></div>
          <div class="form-row full">
            <label for="fileAnhPhongCongKhai">Ảnh đại diện phòng</label>
            <input id="fileAnhPhongCongKhai" type="file" accept="image/*" />
          </div>
          <div class="form-row full">
            <div class="flex-row">
              <button id="btnLuuPhong" type="submit" class="btn btn-primary">${UI.icon('check')}<span>Lưu phòng mới</span></button>
              <button type="button" id="btnCancelAddRoom" class="btn btn-outline">Đóng</button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <div class="card" id="gridPricesUC13">
      <div class="card-title">Bảng giá dịch vụ</div>
      <div class="price-cards" id="dgvBangGiaDichVu" style="grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));">
        ${prices.map((p) => {
          const step = serviceStep(p.service_code);
          return `
            <div class="price-card" data-price-card="${p.id}">
              <div class="price-card-top">
                <div class="price-card-name">${UI.icon(serviceIcon(p.service_code))}<span>${esc(p.service_name)}</span></div>
                <span class="chip chip-gray">/${esc(p.unit)}</span>
              </div>
              <div class="price-stepper">
                <button type="button" class="price-step-btn" data-step="${-step}" data-target="${p.id}" aria-label="Giảm giá">−</button>
                <input data-price-id="${p.id}" data-old="${Number(p.unit_price)}" data-name="${esc(p.service_name)}" type="number" min="0" step="${step}" value="${Number(p.unit_price)}" class="price-input-lg" />
                <button type="button" class="price-step-btn" data-step="${step}" data-target="${p.id}" aria-label="Tăng giá">+</button>
              </div>
              <div class="flex-row" style="justify-content:space-between;">
                <span class="muted-sm" data-price-fmt="${p.id}">Hiện tại: <b>${fmtMoney(p.unit_price)}</b></span>
                <button type="button" class="btn btn-success" data-save-price="${p.id}">${UI.icon('check')}<span>Lưu giá</span></button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  UI.dropzone(container.querySelector('#fileAnhPhongCongKhai'), {
    label: 'Bấm để chọn ảnh phòng hoặc kéo ảnh thả vào đây',
    hint: 'Ảnh sáng rõ sẽ giúp khách thuê dễ chọn phòng',
  });
  UI.moneyInput(container.querySelector('#txtGiaThue'), container.querySelector('#lblGiaThueFmt'));

  const addWrap = container.querySelector('#addRoomWrap');
  container.querySelector('#btnToggleAddRoom').addEventListener('click', () => {
    const show = addWrap.style.display === 'none';
    addWrap.style.display = show ? 'block' : 'none';
    if (show) addWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  container.querySelector('#btnCancelAddRoom').addEventListener('click', () => { addWrap.style.display = 'none'; });

  container.querySelector('#frmAddRoom').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('room_code', container.querySelector('#txtMaPhong').value.trim());
    fd.append('room_name', container.querySelector('#txtTenPhong').value.trim());
    fd.append('base_rent', container.querySelector('#txtGiaThue').value);
    fd.append('area_m2', container.querySelector('#txtDienTich').value);
    fd.append('floor', container.querySelector('#txtTangPhong').value || '3');
    fd.append('description', container.querySelector('#txtMoTaPhong').value || '');
    const f = container.querySelector('#fileAnhPhongCongKhai').files[0];
    if (f) fd.append('image', f);
    try {
      const res = await API.post('/api/admin/rooms', fd);
      UI.toast(res.message || 'Đã thêm phòng mới.', 'ok');
      Views.MHQuanTriHeThong(container);
    } catch (err) { UI.toast(UI.errorText(err), 'err'); }
  });

  // Bấm vào ô phòng → mở ngăn kéo chi tiết bên phải; kéo ảnh thả lên ô → cập nhật ảnh ngay
  const openRoomDrawer = (room) => {
    const actions = [];
    if (room.status === 'TRONG') {
      actions.push(`<button type="button" class="btn btn-primary btn-block" data-go-view="MHLapHopDong">${UI.icon('contract')}<span>Lập hợp đồng cho phòng này</span></button>`);
    } else if (room.status === 'DANG_GIU_CHO') {
      actions.push(`<button type="button" class="btn btn-primary btn-block" data-go-view="MHLapHopDong">${UI.icon('contract')}<span>Xem khách đang giữ chỗ</span></button>`);
    } else if (room.status === 'DANG_THUE') {
      actions.push(`<button type="button" class="btn btn-primary btn-block" data-go-view="MHChotDienNuoc">${UI.icon('bolt')}<span>Ghi điện nước phòng ${esc(room.room_code)}</span></button>`);
      actions.push(`<button type="button" class="btn btn-warn btn-block" data-go-view="MHThanhLyTraPhong">${UI.icon('repeat')}<span>Gia hạn hoặc trả phòng</span></button>`);
    } else if (room.status === 'DANG_CHUAN_BI') {
      actions.push(`<button type="button" class="btn btn-success btn-block" data-go-view="MHThanhLyTraPhong">${UI.icon('check')}<span>Xác nhận phòng đã dọn xong</span></button>`);
    }

    const drawer = UI.openDrawer({
      title: room.room_name,
      subtitle: `Tầng ${room.floor} · ${room.area_m2} m²`,
      bodyHtml: `
        ${room.public_image_url ? `<img src="${esc(room.public_image_url)}" alt="${esc(room.room_name)}" style="width:100%;height:220px;object-fit:cover;border-radius:14px;" />` : ''}
        <div class="flex-row" style="justify-content:space-between;">
          ${badge(room.status)}
          <div style="font-size:26px;font-weight:800;color:var(--primary-dark);">${fmtMoney(room.base_rent)} <span class="muted-sm">/ tháng</span></div>
        </div>
        ${room.description ? `<div style="font-size:18px;color:var(--muted);">${esc(room.description)}</div>` : ''}
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${actions.join('')}
          <button type="button" class="btn btn-outline btn-block" data-open-prof="room:${room.id}">${UI.icon('eye')}<span>Xem hồ sơ chi tiết</span></button>
        </div>
        <div class="card" style="box-shadow:none;background:var(--surface-alt);">
          <div class="card-title" style="font-size:19px;">Sửa nhanh thông tin phòng</div>
          <form id="frmQuickEditRoom" class="form-grid" style="grid-template-columns:1fr;">
            <div class="form-row"><label>Tên phòng</label><input id="qeRoomName" value="${esc(room.room_name)}" required /></div>
            <div class="form-row"><label>Giá thuê (đồng/tháng)</label><input id="qeRoomRent" type="number" value="${Number(room.base_rent)}" required /></div>
            <div class="form-row"><label>Đổi ảnh phòng</label><input id="qeRoomImg" type="file" accept="image/*" /></div>
            <button type="submit" class="btn btn-success">${UI.icon('check')}<span>Lưu thay đổi</span></button>
          </form>
        </div>
      `,
    });
    UI.dropzone(drawer.el.querySelector('#qeRoomImg'), { label: 'Kéo ảnh mới hoặc bấm để chọn' });
    drawer.el.querySelectorAll('[data-go-view]').forEach((b) => {
      b.addEventListener('click', () => { drawer.close(); App.navigate(b.dataset.goView); });
    });
    drawer.el.querySelector('[data-open-prof]').addEventListener('click', () => {
      drawer.close();
      App.openInspector('room', room.id);
    });
    drawer.el.querySelector('#frmQuickEditRoom').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData();
      fd.append('room_name', drawer.el.querySelector('#qeRoomName').value.trim());
      fd.append('base_rent', drawer.el.querySelector('#qeRoomRent').value);
      const file = drawer.el.querySelector('#qeRoomImg').files[0];
      if (file) fd.append('image', file);
      try {
        await API.put(`/api/admin/rooms/${room.id}`, fd);
        UI.toast(`Đã cập nhật phòng ${room.room_code}.`, 'ok');
        drawer.close();
        Views.MHQuanTriHeThong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  };

  container.querySelectorAll('.room-tile').forEach((tile) => {
    const room = rooms.find((r) => String(r.id) === tile.dataset.roomId);
    if (!room) return;
    tile.addEventListener('click', () => openRoomDrawer(room));
    tile.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRoomDrawer(room); } });
    tile.addEventListener('dragover', (e) => {
      if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); tile.classList.add('drag-over'); }
    });
    tile.addEventListener('dragleave', () => tile.classList.remove('drag-over'));
    tile.addEventListener('drop', async (e) => {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      tile.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      const fd = new FormData();
      fd.append('image', file);
      try {
        await API.put(`/api/admin/rooms/${room.id}`, fd);
        UI.toast(`Đã đổi ảnh phòng ${room.room_code}.`, 'ok');
        Views.MHQuanTriHeThong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  // Giá dịch vụ (+/- và xác nhận Giá cũ -> Giá mới)
  container.querySelectorAll('[data-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = container.querySelector(`[data-price-id="${btn.dataset.target}"]`);
      const next = Math.max(0, Number(inp.value || 0) + Number(btn.dataset.step));
      inp.value = next;
      const lbl = container.querySelector(`[data-price-fmt="${btn.dataset.target}"]`);
      if (lbl) lbl.innerHTML = `Giá mới: <b>${fmtMoney(next)}</b>`;
    });
  });
  container.querySelectorAll('[data-price-id]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const lbl = container.querySelector(`[data-price-fmt="${inp.dataset.priceId}"]`);
      if (lbl) lbl.innerHTML = `Giá mới: <b>${fmtMoney(inp.value)}</b>`;
    });
  });
  container.querySelectorAll('[data-save-price]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.savePrice;
      const inp = container.querySelector(`[data-price-id="${id}"]`);
      const oldVal = Number(inp.dataset.old || 0);
      const newVal = Number(inp.value || 0);
      if (oldVal === newVal) return UI.toast('Giá chưa thay đổi.', 'ok');
      const ok = await UI.confirm({
        title: `Đổi giá ${inp.dataset.name}?`,
        html: `<div style="font-size:20px;text-align:center;padding:8px 0;">
          <span style="color:var(--muted);">${fmtMoney(oldVal)}</span>
          <span style="margin:0 12px;font-weight:800;">→</span>
          <b style="color:var(--primary-dark);">${fmtMoney(newVal)}</b>
        </div>`,
        okText: 'Đồng ý lưu giá',
      });
      if (!ok) return;
      try {
        const res = await API.put(`/api/admin/service-prices/${id}`, { unit_price: newVal });
        inp.dataset.old = newVal;
        UI.toast(res.message || 'Đã cập nhật giá dịch vụ.', 'ok');
        const lbl = container.querySelector(`[data-price-fmt="${id}"]`);
        if (lbl) lbl.innerHTML = `Hiện tại: <b>${fmtMoney(newVal)}</b>`;
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

};

// Trang Cần làm hôm nay riêng cho Nhân viên & Kỹ thuật viên
Views.MHCanLamHomNay = async function (container) {
  const data = await API.get('/api/todo/today');
  const floorNote = App.user?.role === 'staff' && App.user?.managed_floor
    ? `Bạn đang phụ trách <b>Tầng ${App.user.managed_floor}</b>. Chỉ hiển thị các việc thuộc tầng mình.`
    : 'Danh sách việc sửa chữa đang được giao cho bạn.';

  container.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>Cần làm hôm nay (${data.total_count})</span>
        <span class="chip ${data.total_count > 0 ? 'chip-orange' : 'chip-green'}">${data.total_count > 0 ? `${data.total_count} việc chờ xử lý` : 'Đã hoàn thành tất cả'}</span>
      </div>
      <div class="muted-sm" style="margin-bottom:14px;">${floorNote} Khi hoàn thành từng mục, số đếm trên menu sẽ tự động tắt đi.</div>
      ${data.items.length ? `
        <div class="today-grid">
          ${data.items.map((it) => `
            <div class="today-card ${it.level}">
              <div>
                <div class="today-count">${esc(it.count)}</div>
                <div class="today-title mt-8">${esc(it.title)}</div>
                <div class="today-desc">${esc(it.desc)}</div>
              </div>
              <button type="button" class="btn ${it.level === 'urgent' ? 'btn-danger' : it.level === 'warn' ? 'btn-warn' : 'btn-primary'}" data-todo-jump="${it.view}">${esc(it.btn)}</button>
            </div>
          `).join('')}
        </div>
      ` : UI.empty('check', 'Không có công việc nào cần làm!', 'Mọi yêu cầu và sự cố hiện đã được xử lý sạch sẽ.')}
    </div>
  `;

  container.querySelectorAll('[data-todo-jump]').forEach((btn) => {
    btn.addEventListener('click', () => App.navigate(btn.dataset.todoJump));
  });
};

// Trang Thanh toán lương nhân viên (Chủ trọ)
Views.MHLuongNhanVien = async function (container) {
  let month = new Date().toISOString().slice(0, 7);
  const load = async () => {
    const data = await API.get(`/api/admin/salaries?month=${encodeURIComponent(month)}`);
    const totalPaid = data.salaries.filter((s) => s.status === 'DA_TRA').reduce((sum, s) => sum + Number(s.net_salary || 0), 0);
    container.innerHTML = `
      <div class="card">
        <div class="card-title">
          <span>Bảng lương nhân viên tháng ${esc(data.month)}</span>
          <div class="flex-row">
            <input id="inpSalaryMonth" type="month" value="${esc(data.month)}" style="width:170px;" />
            <span class="chip chip-green">Đã chi trả: ${fmtMoney(totalPaid)}</span>
          </div>
        </div>
        <div class="salary-list" style="display:flex;flex-direction:column;gap:10px;">
          ${data.salaries.map((s) => {
            const base = Number(s.base_salary ?? s.default_base_salary ?? 7500000);
            const bonus = Number(s.bonus || 0);
            const ded = Number(s.deduction || 0);
            const net = s.status === 'DA_TRA' ? Number(s.net_salary) : Math.max(0, base + bonus - ded);
            return `
              <div class="search-card" data-sal-row="${s.staff_id}" style="flex-direction:column;align-items:stretch;gap:10px;padding:12px 14px;">
                <div class="flex-row" style="justify-content:space-between;">
                  <div class="flex-row" style="gap:10px;">
                    ${UI.avatar(s.full_name, s.staff_id)}
                    <div>
                      <b>${esc(s.full_name)}</b> <span class="muted-sm">@${esc(s.username)}</span>
                      <div><span class="chip chip-blue" style="padding:2px 8px;font-size:12px;">${s.managed_floor ? `Tầng ${s.managed_floor}` : 'Chưa gán'}</span></div>
                    </div>
                  </div>
                  <div class="flex-row" style="gap:10px;">
                    <span class="muted-sm">Thực lĩnh: <b style="font-size:16px;color:var(--primary-dark);" data-sal-net="${s.staff_id}">${fmtMoney(net)}</b></span>
                    ${s.status === 'DA_TRA' ? `<span class="chip chip-green">Đã trả</span>` : `<span class="chip chip-yellow">Chưa trả</span>`}
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr 140px auto;gap:10px;align-items:end;border-top:1px solid var(--border);padding-top:10px;">
                  <div class="form-row"><label style="font-size:12px;">Lương cơ bản</label><input type="number" data-sal-base="${s.staff_id}" value="${base}" min="0" style="min-height:36px;padding:4px 8px;" /></div>
                  <div class="form-row"><label style="font-size:12px;">Thưởng</label><input type="number" data-sal-bonus="${s.staff_id}" value="${bonus}" min="0" style="min-height:36px;padding:4px 8px;" /></div>
                  <div class="form-row"><label style="font-size:12px;">Khấu trừ</label><input type="number" data-sal-ded="${s.staff_id}" value="${ded}" min="0" style="min-height:36px;padding:4px 8px;" /></div>
                  <div class="form-row"><label style="font-size:12px;">Hình thức</label>
                    <select data-sal-method="${s.staff_id}" style="min-height:36px;padding:4px 8px;">
                      <option value="ONLINE" ${s.payment_method !== 'CASH' ? 'selected' : ''}>Chuyển khoản</option>
                      <option value="CASH" ${s.payment_method === 'CASH' ? 'selected' : ''}>Tiền mặt</option>
                    </select>
                  </div>
                  <button type="button" class="btn ${s.status === 'DA_TRA' ? 'btn-outline' : 'btn-success'}" style="min-height:36px;" data-pay-sal="${s.staff_id}" data-name="${esc(s.full_name)}">
                    ${s.status === 'DA_TRA' ? 'Cập nhật' : 'Thanh toán'}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelector('#inpSalaryMonth').addEventListener('change', (e) => {
      month = e.target.value;
      load();
    });

    data.salaries.forEach((s) => {
      const recalc = () => {
        const b = Number(container.querySelector(`[data-sal-base="${s.staff_id}"]`).value || 0);
        const bo = Number(container.querySelector(`[data-sal-bonus="${s.staff_id}"]`).value || 0);
        const d = Number(container.querySelector(`[data-sal-ded="${s.staff_id}"]`).value || 0);
        container.querySelector(`[data-sal-net="${s.staff_id}"]`).textContent = fmtMoney(Math.max(0, b + bo - d));
      };
      ['base', 'bonus', 'ded'].forEach((k) => {
        container.querySelector(`[data-sal-${k}="${s.staff_id}"]`).addEventListener('input', recalc);
      });
    });

    container.querySelectorAll('[data-pay-sal]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.paySal);
        const base_salary = Number(container.querySelector(`[data-sal-base="${id}"]`).value || 0);
        const bonus = Number(container.querySelector(`[data-sal-bonus="${id}"]`).value || 0);
        const deduction = Number(container.querySelector(`[data-sal-ded="${id}"]`).value || 0);
        const payment_method = container.querySelector(`[data-sal-method="${id}"]`).value;
        const ok = await UI.confirm({
          title: `Thanh toán lương cho ${btn.dataset.name}?`,
          message: `Tháng ${month} · Thực lĩnh: ${fmtMoney(Math.max(0, base_salary + bonus - deduction))} (${payment_method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'}).`,
          okText: 'Xác nhận trả lương',
        });
        if (!ok) return;
        try {
          const res = await API.post('/api/admin/salaries/pay', { staff_id: id, salary_month: month, base_salary, bonus, deduction, payment_method });
          UI.toast(res.message, 'ok');
          await load();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    });
  };
  await load();
};

// Trang Tài khoản & Nhân sự riêng (Phân tầng nhân viên + Xóa tài khoản khách + Khóa/Mở khóa + Đặt lại MK)
Views.MHQuanLyTaiKhoan = async function (container) {
  const users = await API.get('/api/admin/users');
  const roleOrder = [
    ['landlord', 'Chủ trọ'],
    ['staff', 'Nhân viên vận hành'],
    ['technician', 'Kỹ thuật viên'],
    ['tenant', 'Người thuê trọ'],
  ];

  container.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>Quản lý tài khoản &amp; Nhân sự (${users.length})</span>
        <button type="button" id="btnOpenAddUser" class="btn btn-primary">${UI.icon('plus')}<span>Tạo tài khoản mới</span></button>
      </div>
      <div class="muted-sm" style="margin-bottom:14px;">
        Vai trò được <b>khóa cứng</b> ngay từ lúc lập tài khoản. Nếu đổi vị trí công việc, hãy khóa tài khoản cũ và tạo tài khoản mới để giữ sạch nhật ký hoạt động.
      </div>
      <div class="role-buckets" id="dgvNhanSu">
        ${roleOrder.map(([roleKey, roleName]) => {
          const group = users.filter((u) => u.role === roleKey);
          return `
            <div class="role-bucket">
              <div class="role-bucket-title">
                <span>${esc(roleName)}</span>
                <span class="flex-row" style="gap:6px;">
                  <span class="chip chip-gray" style="padding:2px 8px;font-size:11px;">${UI.icon('lock')}<span>Khóa cứng</span></span>
                  <span class="kanban-count">${group.length}</span>
                </span>
              </div>
              ${group.map((u) => `
                <div class="user-drag-card" style="flex-direction:column;align-items:stretch;gap:8px;${u.is_active ? '' : 'opacity:0.68;background:#f8fafc;'}">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <div class="user-drag-card-main">
                      ${UI.avatar(u.full_name, u.id)}
                      <div style="min-width:0;">
                        <div class="user-drag-name">${esc(u.full_name)}</div>
                        <div class="muted-sm">@${esc(u.username)} · ${esc(u.phone || 'Chưa có SĐT')}</div>
                      </div>
                    </div>
                    <span class="chip ${u.is_active ? 'chip-green' : 'chip-red'}">${u.is_active ? 'Hoạt động' : 'Đã khóa'}</span>
                  </div>
                  ${u.role === 'staff' ? `
                    <div class="flex-row" style="justify-content:space-between;gap:6px;border-top:1px solid var(--border);padding-top:8px;">
                      <span class="muted-sm">Quản lý tầng:</span>
                      <div class="flex-row" style="gap:6px;">
                        <select data-floor-sel="${u.id}" style="width:110px;min-height:32px;padding:2px 8px;font-size:13px;">
                          <option value="">Chưa gán</option>
                          ${[1,2,3,4].map((fl) => `<option value="${fl}" ${Number(u.managed_floor) === fl ? 'selected' : ''}>Tầng ${fl}</option>`).join('')}
                        </select>
                        <button type="button" class="btn btn-primary" style="min-height:32px;padding:4px 10px;font-size:12px;" data-save-floor="${u.id}">Lưu tầng</button>
                      </div>
                    </div>
                  ` : ''}
                  ${u.role !== 'landlord' ? `
                    <div class="flex-row" style="justify-content:flex-end;gap:6px;border-top:1px solid var(--border);padding-top:8px;">
                      <button type="button" class="btn btn-outline" style="min-height:32px;padding:4px 10px;font-size:12px;" data-reset-pw="${u.id}" data-uname="${esc(u.username)}">Đặt lại MK</button>
                      <button type="button" class="btn ${u.is_active ? 'btn-warn' : 'btn-success'}" style="min-height:32px;padding:4px 10px;font-size:12px;" data-toggle-u="${u.id}" data-next="${u.is_active ? '0' : '1'}" data-uname="${esc(u.username)}">${u.is_active ? 'Khóa' : 'Mở khóa'}</button>
                      ${u.role === 'tenant' ? `<button type="button" class="btn btn-danger" style="min-height:32px;padding:4px 10px;font-size:12px;" data-del-tenant="${u.id}" data-uname="${esc(u.full_name)}">Xóa khách</button>` : ''}
                    </div>
                  ` : ''}
                </div>
              `).join('') || '<div class="muted-sm" style="padding:10px 4px;">Chưa có tài khoản nào</div>'}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-save-floor]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.saveFloor;
      const floorVal = container.querySelector(`[data-floor-sel="${id}"]`).value;
      try {
        const res = await API.patch(`/api/admin/users/${id}/floor`, { managed_floor: floorVal ? Number(floorVal) : null });
        UI.toast(res.message, 'ok');
        Views.MHQuanLyTaiKhoan(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-del-tenant]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await UI.confirm({
        title: `Xóa tài khoản khách "${btn.dataset.uname}"?`,
        message: 'Khách không có hợp đồng đang thuê sẽ bị xóa khỏi hệ thống (lịch sử tài chính cũ vẫn bảo toàn nếu có).',
        okText: 'Xóa tài khoản',
        danger: true,
      });
      if (!ok) return;
      try {
        const res = await API.delete(`/api/admin/users/${btn.dataset.delTenant}`);
        UI.toast(res.message, 'ok');
        Views.MHQuanLyTaiKhoan(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-toggle-u]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextActive = btn.dataset.next === '1';
      const ok = await UI.confirm({
        title: nextActive ? `Mở khóa tài khoản ${btn.dataset.uname}?` : `Khóa tài khoản ${btn.dataset.uname}?`,
        message: nextActive ? 'Tài khoản này sẽ đăng nhập lại được bình thường.' : 'Tài khoản sẽ bị chặn đăng nhập nhưng lịch sử thao tác vẫn giữ nguyên.',
        okText: nextActive ? 'Mở khóa' : 'Khóa tài khoản',
        danger: !nextActive,
      });
      if (!ok) return;
      try {
        const res = await API.patch(`/api/admin/users/${btn.dataset.toggleU}/toggle-active`, { is_active: nextActive });
        UI.toast(res.message, 'ok');
        Views.MHQuanLyTaiKhoan(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-reset-pw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bd = document.createElement('div');
      bd.className = 'modal-backdrop';
      bd.innerHTML = `
        <div class="modal-panel modal-md" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2 class="modal-title">Đặt lại mật khẩu cho ${esc(btn.dataset.uname)}</h2>
            <button type="button" class="btn btn-outline" data-close-rp>Đóng</button>
          </div>
          <form id="frmResetPw" class="modal-body-scroll" novalidate>
            <div class="form-row">
              <label for="txtResetNewPw">Mật khẩu mới (tối thiểu 8 ký tự)</label>
              <input id="txtResetNewPw" type="password" placeholder="Nhập mật khẩu mới mạnh" autocomplete="new-password" />
            </div>
            <div class="flex-row" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" data-close-rp>Hủy</button>
              <button type="submit" class="btn btn-success">${UI.icon('check')}<span>Lưu mật khẩu mới</span></button>
            </div>
          </form>
        </div>
      `;
      const close = () => bd.remove();
      bd.querySelectorAll('[data-close-rp]').forEach((b) => b.addEventListener('click', close));
      bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
      bd.querySelector('#frmResetPw').addEventListener('submit', async (e) => {
        e.preventDefault();
        const new_password = bd.querySelector('#txtResetNewPw').value.trim();
        if (new_password.length < 8) {
          return UI.toast('Mật khẩu mới phải có tối thiểu 8 ký tự.', 'err');
        }
        try {
          const res = await API.post(`/api/admin/users/${btn.dataset.resetPw}/reset-password`, { new_password });
          UI.toast(res.message, 'ok');
          close();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
      document.body.appendChild(bd);
      bd.querySelector('#txtResetNewPw').focus();
    });
  });

  container.querySelector('#btnOpenAddUser').addEventListener('click', () => {
    let selectedRole = 'staff';
    const bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.innerHTML = `
      <div class="modal-panel modal-md" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h2 class="modal-title">Tạo tài khoản mới</h2>
          <button type="button" class="btn btn-outline" data-close-u>Đóng</button>
        </div>
        <form id="frmAddUser" class="modal-body-scroll" novalidate>
          <div class="form-row">
            <label>Chọn vai trò cố định (không thể đổi sau khi tạo)</label>
            <div class="quick-picks">
              <button type="button" class="quick-pick-btn active" data-new-role="staff">Nhân viên vận hành</button>
              <button type="button" class="quick-pick-btn" data-new-role="technician">Kỹ thuật viên</button>
              <button type="button" class="quick-pick-btn" data-new-role="tenant">Người thuê trọ</button>
            </div>
          </div>
          <div class="form-row">
            <label for="txtNewFullName">Họ và tên</label>
            <input id="txtNewFullName" type="text" placeholder="Ví dụ: Nguyễn Minh Tuấn" />
          </div>
          <div class="form-row">
            <label for="txtNewUsername">Tên đăng nhập</label>
            <input id="txtNewUsername" type="text" placeholder="Ví dụ: nhanvien4" />
          </div>
          <div class="form-row">
            <label for="txtNewPhone">Số điện thoại (duy nhất)</label>
            <input id="txtNewPhone" type="text" placeholder="Ví dụ: 0901234567" />
          </div>
          <div class="form-row" id="wrapNewFloor">
            <label for="cbbNewFloor">Phân công quản lý tầng (nhân viên)</label>
            <select id="cbbNewFloor">
              <option value="1">Tầng 1</option>
              <option value="2">Tầng 2</option>
              <option value="3">Tầng 3</option>
              <option value="4">Tầng 4</option>
            </select>
          </div>
          <div class="form-row">
            <label for="txtNewPassword">Mật khẩu ban đầu (tối thiểu 8 ký tự)</label>
            <input id="txtNewPassword" type="password" placeholder="Tối thiểu 8 ký tự" autocomplete="new-password" />
          </div>
          <div class="flex-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline" data-close-u>Quay lại</button>
            <button type="submit" class="btn btn-success">${UI.icon('check')}<span>Tạo tài khoản</span></button>
          </div>
        </form>
      </div>
    `;
    const close = () => bd.remove();
    bd.querySelectorAll('[data-close-u]').forEach((b) => b.addEventListener('click', close));
    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    bd.querySelectorAll('[data-new-role]').forEach((b) => {
      b.addEventListener('click', () => {
        selectedRole = b.dataset.newRole;
        bd.querySelectorAll('[data-new-role]').forEach((x) => x.classList.toggle('active', x === b));
        bd.querySelector('#wrapNewFloor').style.display = selectedRole === 'staff' ? '' : 'none';
      });
    });
    bd.querySelector('#frmAddUser').addEventListener('submit', async (e) => {
      e.preventDefault();
      const full_name = bd.querySelector('#txtNewFullName').value.trim();
      const username = bd.querySelector('#txtNewUsername').value.trim();
      const phone = bd.querySelector('#txtNewPhone').value.trim();
      const managed_floor = selectedRole === 'staff' ? Number(bd.querySelector('#cbbNewFloor').value) : null;
      const password = bd.querySelector('#txtNewPassword').value.trim();
      if (!full_name) return UI.toast('Vui lòng nhập họ và tên.', 'err');
      if (!username) return UI.toast('Vui lòng nhập tên đăng nhập.', 'err');
      if (password.length < 8) return UI.toast('Mật khẩu ban đầu phải có tối thiểu 8 ký tự.', 'err');
      try {
        const res = await API.post('/api/admin/users', { full_name, username, phone, password, role: selectedRole, managed_floor });
        UI.toast(res.message || 'Đã tạo tài khoản mới.', 'ok');
        close();
        Views.MHQuanLyTaiKhoan(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
    document.body.appendChild(bd);
    bd.querySelector('#txtNewFullName').focus();
  });
};

// Trang Sắp xếp công việc nhân viên (Bảng Kanban kéo thả + Theo nhân viên)
Views.MHCongViecVanHanh = async function (container) {
  const isLandlord = App.user?.role === 'landlord';
  const state = {
    viewMode: 'status', // 'status' | 'staff'
    filter: 'ALL',      // 'ALL' | 'OVERDUE' | staffId
    search: '',
    showAllDone: false,
    modalOpen: false,
    modalTitle: '',
    modalStaffId: '',
    modalRoomId: '',
  };

  if (App.pendingTaskRoomId || App.pendingTaskTitle) {
    state.modalOpen = true;
    state.modalRoomId = App.pendingTaskRoomId ? String(App.pendingTaskRoomId) : '';
    state.modalTitle = App.pendingTaskTitle || '';
    App.pendingTaskRoomId = null;
    App.pendingTaskTitle = null;
  }

  const DEFAULT_TEMPLATES = [
    'Dọn vệ sinh phòng',
    'Kiểm tra PCCC',
    'Thay bóng đèn hành lang',
    'Chụp ảnh công tơ điện nước',
    'Nhắc khách đóng tiền',
    'Thu gom rác & khóa cổng',
  ];
  const loadTemplates = () => {
    try {
      const saved = JSON.parse(localStorage.getItem('ptx_task_templates') || 'null');
      return Array.isArray(saved) && saved.length ? saved : DEFAULT_TEMPLATES;
    } catch { return DEFAULT_TEMPLATES; }
  };

  let data = await API.get('/api/admin/tasks');

  const COLS = [
    { key: 'CHUA_LAM', title: 'Chưa làm', icon: 'clock' },
    { key: 'DANG_LAM', title: 'Đang làm', icon: 'wrench' },
    { key: 'YEU_CAU_LAM_LAI', title: 'Cần làm lại', icon: 'repeat' },
    { key: 'HOAN_THANH', title: 'Hoàn thành', icon: 'check' },
  ];

  const getFilteredTasks = () => {
    const q = state.search.trim().toLowerCase();
    return data.tasks.filter((t) => {
      if (state.filter === 'OVERDUE') {
        const rel = UI.relativeDays(t.due_date);
        if (!rel.overdue || t.status === 'HOAN_THANH') return false;
      } else if (state.filter !== 'ALL') {
        if (String(t.assigned_to) !== String(state.filter)) return false;
      }
      if (q) {
        const hay = `${t.title || ''} ${t.description || ''} ${t.room_code || ''} ${t.assigned_to_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  };

  const changeTaskStatus = async (task, nextStatus, allowUndo = true) => {
    if (!task || task.status === nextStatus) return;
    const prevStatus = task.status;
    task.status = nextStatus;
    render();
    try {
      const fd = new FormData();
      fd.append('status', nextStatus);
      await API.patch(`/api/admin/tasks/${task.id}/status`, fd);
      UI.toast(`Đã chuyển "${task.title}" sang ${UI.statusText(nextStatus)}.`, 'ok', allowUndo ? {
        undoLabel: 'Hoàn tác',
        onUndo: async () => { await changeTaskStatus(task, prevStatus, false); },
      } : {});
    } catch (err) {
      task.status = prevStatus;
      render();
      UI.toast(UI.errorText(err), 'err');
    }
  };

  const reassignTask = async (task, nextStaffId, allowUndo = true) => {
    if (!isLandlord) {
      return UI.toast('Chỉ Chủ trọ mới được chuyển việc cho nhân viên khác.', 'err');
    }
    if (!task || String(task.assigned_to) === String(nextStaffId)) return;
    const prevStaffId = task.assigned_to;
    const prevStaffName = task.assigned_to_name;
    const targetStaff = data.staff_list.find((s) => String(s.id) === String(nextStaffId));
    if (!targetStaff) return;

    task.assigned_to = targetStaff.id;
    task.assigned_to_name = targetStaff.full_name;
    render();
    try {
      await API.patch(`/api/admin/tasks/${task.id}/assign`, { assigned_to: targetStaff.id });
      UI.toast(`Đã giao lại cho ${targetStaff.full_name}.`, 'ok', allowUndo ? {
        undoLabel: 'Hoàn tác',
        onUndo: async () => { await reassignTask(task, prevStaffId, false); },
      } : {});
    } catch (err) {
      task.assigned_to = prevStaffId;
      task.assigned_to_name = prevStaffName;
      render();
      UI.toast(UI.errorText(err), 'err');
    }
  };

  const openTaskDrawer = (task) => {
    const rel = UI.relativeDays(task.due_date);
    const drawer = UI.openDrawer({
      title: task.title,
      subtitle: `${task.room_code ? 'Phòng ' + task.room_code : 'Chung toàn nhà'} · Hạn ${fmtDate(task.due_date)} (${rel.text})`,
      bodyHtml: `
        <div class="flex-row">${badge(task.status)} ${rel.overdue && task.status !== 'HOAN_THANH' ? `<span class="chip chip-red">${UI.icon('alert')}<span>${esc(rel.text)}</span></span>` : ''}</div>
        ${task.description ? `<div style="font-size:18px;color:var(--text);">${esc(task.description)}</div>` : ''}
        <div class="profile-kv">
          <div class="profile-kv-label">Người đang phụ trách</div>
          <div class="flex-row mt-8">${UI.avatar(task.assigned_to_name, task.assigned_to)}<b style="font-size:19px;">${esc(task.assigned_to_name)}</b></div>
        </div>
        <div>
          <div style="font-weight:800;font-size:18px;margin-bottom:10px;">Đổi trạng thái công việc</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            ${COLS.map((c) => `
              <button type="button" class="btn ${task.status === c.key ? 'btn-primary' : 'btn-outline'}" data-dr-st="${c.key}">
                ${UI.icon(c.icon)}<span>${esc(c.title)}</span>
              </button>
            `).join('')}
          </div>
        </div>
        ${isLandlord ? `
          <div>
            <div style="font-weight:800;font-size:18px;margin-bottom:10px;">Chuyển việc cho nhân viên khác</div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${data.staff_list.map((s) => `
                <button type="button" class="btn ${String(s.id) === String(task.assigned_to) ? 'btn-primary' : 'btn-outline'}" style="justify-content:flex-start;" data-dr-staff="${s.id}">
                  ${UI.avatar(s.full_name, s.id)}
                  <span>${esc(s.full_name)}${String(s.id) === String(task.assigned_to) ? ' (Đang làm)' : ''}</span>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
      `,
    });
    drawer.el.querySelectorAll('[data-dr-st]').forEach((b) => {
      b.addEventListener('click', async () => { drawer.close(); await changeTaskStatus(task, b.dataset.drSt); });
    });
    drawer.el.querySelectorAll('[data-dr-staff]').forEach((b) => {
      b.addEventListener('click', async () => { drawer.close(); await reassignTask(task, b.dataset.drStaff); });
    });
  };

  const renderTaskCard = (t) => {
    const rel = UI.relativeDays(t.due_date);
    const isOverdue = rel.overdue && t.status !== 'HOAN_THANH';
    const canDrag = isLandlord || String(t.assigned_to) === String(App.user?.id);
    return `
      <div class="task-card ${isOverdue ? 'overdue' : ''} ${canDrag ? '' : 'not-draggable'}" draggable="${canDrag}" data-task-id="${t.id}" tabindex="0" role="button" aria-label="${esc(t.title)}">
        <div class="flex-row" style="justify-content:space-between;align-items:flex-start;gap:8px;">
          <div class="task-title">${esc(t.title)}</div>
        </div>
        ${t.description ? `<div class="task-desc">${esc(t.description)}</div>` : ''}
        <div class="task-meta">
          <span class="task-meta-room">${esc(t.room_code ? 'Phòng ' + t.room_code : 'Chung toàn nhà')}</span>
          <span class="task-meta-due ${isOverdue ? 'overdue' : ''}">${isOverdue ? 'Cảnh báo: ' : ''}${esc(rel.text)} (${fmtDate(t.due_date)})</span>
        </div>
        <div class="flex-row" style="justify-content:space-between;gap:8px;">
          <div class="task-assignee">
            ${UI.avatar(t.assigned_to_name, t.assigned_to)}
            <span>${esc(t.assigned_to_name)}</span>
          </div>
          ${state.viewMode === 'staff' ? badge(t.status) : ''}
        </div>
        <div class="task-card-actions">
          <button type="button" class="btn btn-outline" style="min-height:44px;padding:6px 12px;font-size:16px;flex:1;" data-open-task="${t.id}">Chi tiết / Đổi</button>
        </div>
      </div>
    `;
  };

  const render = () => {
    const templates = loadTemplates();
    const filtered = getFilteredTasks();
    const overdueCount = data.tasks.filter((t) => UI.relativeDays(t.due_date).overdue && t.status !== 'HOAN_THANH').length;
    const defaultDue = addDaysISO(1);
    const defaultStaff = state.modalStaffId || (data.staff_list[0]?.id ?? '');

    container.innerHTML = `
      <div class="card" style="padding:14px 16px;">
        <div class="flex-row" style="justify-content:space-between;gap:12px;">
          ${isLandlord ? `
          <div class="flex-row">
            <button type="button" id="btnModeStatus" class="btn ${state.viewMode === 'status' ? 'btn-primary' : 'btn-outline'}">${UI.icon('grid')}<span>Theo trạng thái</span></button>
            <button type="button" id="btnModeStaff" class="btn ${state.viewMode === 'staff' ? 'btn-primary' : 'btn-outline'}">${UI.icon('users')}<span>Theo nhân viên</span></button>
          </div>` : `<div class="muted-sm">Kéo thẻ công việc sang cột khác hoặc bấm <b>Chi tiết / Đổi</b> để cập nhật tiến độ.</div>`}
          <div class="flex-row">
            <input id="txtTimViec" type="text" placeholder="Tìm tên việc hoặc phòng..." value="${esc(state.search)}" style="width:240px;" />
            ${isLandlord ? `<button type="button" id="btnOpenNewTask" class="btn btn-success">${UI.icon('plus')}<span>Giao việc mới</span></button>` : ''}
          </div>
        </div>

        <div class="filter-chips mt-12">
          <button type="button" class="filter-chip ${state.filter === 'ALL' ? 'active' : ''}" data-filter="ALL">Tất cả (${data.tasks.length})</button>
          <button type="button" class="filter-chip ${state.filter === 'OVERDUE' ? 'active' : ''}" data-filter="OVERDUE">${UI.icon('alert')}<span>Quá hạn (${overdueCount})</span></button>
          ${isLandlord ? data.staff_list.map((s) => {
            const cnt = data.tasks.filter((t) => String(t.assigned_to) === String(s.id) && t.status !== 'HOAN_THANH').length;
            return `<button type="button" class="filter-chip ${String(state.filter) === String(s.id) ? 'active' : ''}" data-filter="${s.id}">${UI.avatar(s.full_name, s.id)}<span>${esc(s.full_name)} (${cnt})</span></button>`;
          }).join('') : ''}
        </div>
      </div>

      ${isLandlord ? `
      <div class="template-bar">
        <div class="flex-row" style="justify-content:space-between;">
          <span class="template-bar-title">Việc hay làm – Kéo thả vào cột hoặc nhân viên (hoặc bấm để giao nhanh)</span>
          <button type="button" id="btnAddTemplate" class="btn btn-outline" style="min-height:42px;padding:4px 12px;font-size:16px;">${UI.icon('plus')}<span>Thêm mẫu</span></button>
        </div>
        <div class="template-list">
          ${templates.map((tpl) => `
            <button type="button" class="template-chip" draggable="true" data-template="${esc(tpl)}">${UI.icon('plus')}<span>${esc(tpl)}</span></button>
          `).join('')}
        </div>
      </div>` : ''}

      ${state.viewMode === 'status' ? `
        <div class="kanban-board" id="dgvCongViec">
          ${COLS.map((col) => {
            let items = filtered.filter((t) => t.status === col.key);
            const hiddenDone = col.key === 'HOAN_THANH' && !state.showAllDone && items.length > 10 ? items.length - 10 : 0;
            if (hiddenDone > 0) items = items.slice(0, 10);
            return `
              <div class="kanban-col" data-drop-status="${col.key}">
                <div class="kanban-col-header">
                  <span class="flex-row" style="gap:8px;">${UI.icon(col.icon)}<span>${esc(col.title)}</span></span>
                  <span class="kanban-count">${filtered.filter((t) => t.status === col.key).length}</span>
                </div>
                ${items.map(renderTaskCard).join('') || `<div class="muted-sm" style="padding:18px 8px;text-align:center;">Kéo thẻ công việc thả vào đây</div>`}
                ${hiddenDone > 0 ? `<button type="button" id="btnShowAllDone" class="btn btn-outline btn-block">Xem thêm ${hiddenDone} việc đã xong</button>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="swimlane-list" id="dgvCongViec">
          ${data.staff_list.map((s) => {
            const items = filtered.filter((t) => String(t.assigned_to) === String(s.id));
            const openCnt = data.tasks.filter((t) => String(t.assigned_to) === String(s.id) && t.status !== 'HOAN_THANH').length;
            const loadPct = Math.min(100, openCnt * 20);
            const loadColor = openCnt >= 5 ? '#dc2626' : openCnt >= 3 ? '#d97706' : '#059669';
            const loadText = openCnt >= 5 ? 'Đang quá tải' : openCnt >= 3 ? 'Vừa sức' : 'Còn trống lịch';
            return `
              <div class="swimlane-row" data-drop-staff="${s.id}">
                <div class="swimlane-header">
                  <div class="swimlane-person">
                    ${UI.avatar(s.full_name, s.id, true)}
                    <div>
                      <div class="swimlane-name">${esc(s.full_name)}</div>
                      <div class="muted-sm">${openCnt} việc đang mở · Tổng ${items.length} việc</div>
                    </div>
                  </div>
                  <div class="workload-wrap">
                    <div class="workload-label">Mức tải: <b>${loadText}</b></div>
                    <div class="workload-bar"><div class="workload-fill" style="width:${loadPct}%;background:${loadColor};"></div></div>
                  </div>
                </div>
                <div class="swimlane-cards">
                  ${items.map(renderTaskCard).join('') || `<div class="muted-sm" style="padding:18px;border:2px dashed var(--border);border-radius:12px;">Kéo thẻ công việc thả vào hàng của ${esc(s.full_name)}</div>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}

      ${isLandlord && state.modalOpen ? `
        <div class="modal-backdrop" id="taskModalBackdrop">
          <div class="modal-panel modal-md" role="dialog" aria-modal="true">
            <div class="modal-header">
              <h2 class="modal-title">Giao công việc mới</h2>
              <button type="button" class="btn btn-outline" id="btnCloseTaskModal">Đóng</button>
            </div>
            <form id="frmAssignTask" class="modal-body-scroll">
              <div class="form-row">
                <label for="txtTieuDeCongViec">Việc cần làm</label>
                <input id="txtTieuDeCongViec" value="${esc(state.modalTitle)}" placeholder="Ví dụ: Dọn vệ sinh phòng P203" required />
              </div>
              <div class="form-row">
                <label>Hạn hoàn thành</label>
                <div class="quick-picks">
                  <button type="button" class="quick-pick-btn" data-due-pick="${addDaysISO(0)}">Hôm nay</button>
                  <button type="button" class="quick-pick-btn active" data-due-pick="${defaultDue}">Ngày mai</button>
                  <button type="button" class="quick-pick-btn" data-due-pick="${getWeekendISO()}">Cuối tuần</button>
                </div>
                <input id="dtpHanHoanThanh" type="date" value="${defaultDue}" required class="mt-8" />
              </div>
              <div class="form-row">
                <label for="cbbNhanVienThucHien">Giao cho nhân viên</label>
                <div class="quick-picks" style="margin-bottom:8px;">
                  ${data.staff_list.map((s) => `
                    <button type="button" class="quick-pick-btn ${String(s.id) === String(defaultStaff) ? 'active' : ''}" data-staff-pick="${s.id}">
                      ${UI.avatar(s.full_name, s.id)}<span>${esc(s.full_name)}</span>
                    </button>
                  `).join('')}
                </div>
                <select id="cbbNhanVienThucHien" style="display:none;">
                  ${data.staff_list.map((s) => `<option value="${s.id}" ${String(s.id) === String(defaultStaff) ? 'selected' : ''}>${esc(s.full_name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-row">
                <label for="cbbPhongViec">Liên quan phòng nào?</label>
                <div class="quick-picks" style="margin-bottom:8px;">
                  <button type="button" class="quick-pick-btn ${!state.modalRoomId ? 'active' : ''}" data-room-pick="">Chung toàn nhà</button>
                  ${data.rooms.map((r) => `
                    <button type="button" class="quick-pick-btn ${String(r.id) === String(state.modalRoomId) ? 'active' : ''}" data-room-pick="${r.id}">${esc(r.room_code)}</button>
                  `).join('')}
                </div>
                <select id="cbbPhongViec" style="display:none;">
                  <option value="">Chung toàn nhà</option>
                  ${data.rooms.map((r) => `<option value="${r.id}" ${String(r.id) === String(state.modalRoomId) ? 'selected' : ''}>${esc(r.room_code)}</option>`).join('')}
                </select>
              </div>
              <div class="form-row">
                <label for="txtMoTaCongViec">Ghi chú thêm (không bắt buộc)</label>
                <textarea id="txtMoTaCongViec" placeholder="Ghi rõ yêu cầu nếu cần..."></textarea>
              </div>
              <div class="flex-row" style="justify-content:flex-end;">
                <button type="button" class="btn btn-outline" id="btnCancelTaskModal">Quay lại</button>
                <button id="btnGiaoViec" type="submit" class="btn btn-success">${UI.icon('check')}<span>Giao việc ngay</span></button>
              </div>
            </form>
          </div>
        </div>
      ` : ''}
    `;

    // Bind navigation controls
    const btnMS = container.querySelector('#btnModeStatus');
    const btnMSt = container.querySelector('#btnModeStaff');
    if (btnMS) btnMS.addEventListener('click', () => { state.viewMode = 'status'; render(); });
    if (btnMSt) btnMSt.addEventListener('click', () => { state.viewMode = 'staff'; render(); });
    const searchInp = container.querySelector('#txtTimViec');
    searchInp.addEventListener('input', () => {
      state.search = searchInp.value;
      const pos = searchInp.selectionStart;
      render();
      const again = container.querySelector('#txtTimViec');
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    });
    container.querySelectorAll('[data-filter]').forEach((b) => {
      b.addEventListener('click', () => { state.filter = b.dataset.filter; render(); });
    });
    const showMore = container.querySelector('#btnShowAllDone');
    if (showMore) showMore.addEventListener('click', () => { state.showAllDone = true; render(); });

    const btnNew = container.querySelector('#btnOpenNewTask');
    if (btnNew) {
      btnNew.addEventListener('click', () => {
        state.modalTitle = ''; state.modalStaffId = ''; state.modalRoomId = ''; state.modalOpen = true; render();
      });
    }
    const btnAddTpl = container.querySelector('#btnAddTemplate');
    if (btnAddTpl) {
      btnAddTpl.addEventListener('click', () => {
        const name = window.prompt('Nhập tên mẫu công việc mới:');
        if (name && name.trim()) {
          const next = [...loadTemplates(), name.trim()];
          localStorage.setItem('ptx_task_templates', JSON.stringify(next));
          render();
        }
      });
    }

    // Drag state
    let dragPayload = null;
    container.querySelectorAll('[data-template]').forEach((tpl) => {
      tpl.addEventListener('click', () => {
        state.modalTitle = tpl.dataset.template; state.modalStaffId = ''; state.modalRoomId = ''; state.modalOpen = true; render();
      });
      tpl.addEventListener('dragstart', (e) => {
        dragPayload = { kind: 'template', title: tpl.dataset.template };
        e.dataTransfer.setData('text/plain', tpl.dataset.template);
      });
      tpl.addEventListener('dragend', () => { dragPayload = null; });
    });

    container.querySelectorAll('[data-task-id]').forEach((card) => {
      const task = data.tasks.find((t) => String(t.id) === card.dataset.taskId);
      if (!task) return;
      card.addEventListener('dragstart', (e) => {
        dragPayload = { kind: 'task', id: task.id };
        card.classList.add('dragging');
        e.dataTransfer.setData('text/plain', String(task.id));
      });
      card.addEventListener('dragend', () => { card.classList.remove('dragging'); dragPayload = null; });
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-open-task]')) return;
        openTaskDrawer(task);
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTaskDrawer(task); }
      });
    });
    container.querySelectorAll('[data-open-task]').forEach((b) => {
      b.addEventListener('click', () => {
        const task = data.tasks.find((t) => String(t.id) === b.dataset.openTask);
        if (task) openTaskDrawer(task);
      });
    });

    // Drop on status columns
    container.querySelectorAll('[data-drop-status]').forEach((col) => {
      col.addEventListener('dragover', (e) => { if (dragPayload) { e.preventDefault(); col.classList.add('drag-over'); } });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', async (e) => {
        col.classList.remove('drag-over');
        if (!dragPayload) return;
        e.preventDefault();
        if (dragPayload.kind === 'template') {
          state.modalTitle = dragPayload.title; state.modalStaffId = ''; state.modalRoomId = ''; state.modalOpen = true; render();
          return;
        }
        const task = data.tasks.find((t) => t.id === dragPayload.id);
        await changeTaskStatus(task, col.dataset.dropStatus);
      });
    });

    // Drop on staff swimlanes
    container.querySelectorAll('[data-drop-staff]').forEach((row) => {
      row.addEventListener('dragover', (e) => { if (dragPayload && isLandlord) { e.preventDefault(); row.classList.add('drag-over'); } });
      row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
      row.addEventListener('drop', async (e) => {
        row.classList.remove('drag-over');
        if (!dragPayload || !isLandlord) return;
        e.preventDefault();
        if (dragPayload.kind === 'template') {
          state.modalTitle = dragPayload.title; state.modalStaffId = row.dataset.dropStaff; state.modalRoomId = ''; state.modalOpen = true; render();
          return;
        }
        const task = data.tasks.find((t) => t.id === dragPayload.id);
        await reassignTask(task, row.dataset.dropStaff);
      });
    });

    // Modal form binding
    const frm = container.querySelector('#frmAssignTask');
    if (frm) {
      const closeModal = () => { state.modalOpen = false; render(); };
      container.querySelector('#btnCloseTaskModal').addEventListener('click', closeModal);
      container.querySelector('#btnCancelTaskModal').addEventListener('click', closeModal);
      container.querySelector('#taskModalBackdrop').addEventListener('click', (e) => { if (e.target.id === 'taskModalBackdrop') closeModal(); });

      container.querySelectorAll('[data-due-pick]').forEach((b) => {
        b.addEventListener('click', () => {
          container.querySelector('#dtpHanHoanThanh').value = b.dataset.duePick;
          container.querySelectorAll('[data-due-pick]').forEach((x) => x.classList.toggle('active', x === b));
        });
      });
      container.querySelectorAll('[data-staff-pick]').forEach((b) => {
        b.addEventListener('click', () => {
          container.querySelector('#cbbNhanVienThucHien').value = b.dataset.staffPick;
          container.querySelectorAll('[data-staff-pick]').forEach((x) => x.classList.toggle('active', x === b));
        });
      });
      container.querySelectorAll('[data-room-pick]').forEach((b) => {
        b.addEventListener('click', () => {
          container.querySelector('#cbbPhongViec').value = b.dataset.roomPick;
          container.querySelectorAll('[data-room-pick]').forEach((x) => x.classList.toggle('active', x === b));
        });
      });

      frm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await API.post('/api/admin/tasks', {
            title: container.querySelector('#txtTieuDeCongViec').value.trim(),
            description: container.querySelector('#txtMoTaCongViec').value.trim(),
            assigned_to: Number(container.querySelector('#cbbNhanVienThucHien').value),
            room_id: container.querySelector('#cbbPhongViec').value || null,
            due_date: container.querySelector('#dtpHanHoanThanh').value,
          });
          UI.toast(res.message || 'Đã giao việc mới.', 'ok');
          state.modalOpen = false;
          data = await API.get('/api/admin/tasks');
          render();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    }
  };

  render();
};

// Hôm nay cần làm (Chủ trọ): tổng quan 4 tầng, thu chi + lương, tìm kiếm & nhật ký
Views.MHDashboardVaTraCuu = async function (container) {
  const isLandlord = App.user?.role === 'landlord';
  const [summary, initialSearch, todoData] = await Promise.all([
    API.get('/api/dashboard/summary'),
    API.get('/api/dashboard/search?q=&entityType=ALL'),
    API.get('/api/todo/today').catch(() => ({ total_count: 0, items: [] })),
  ]);

  const rm = summary.room_metrics;
  const fin = summary.financials;
  const todayTasks = todoData.items || [];

  // Biểu đồ vòng tròn tỷ lệ phòng (SVG thuần)
  const totalR = Math.max(1, rm.total);
  const segs = [
    { label: 'Đang thuê', val: rm.rented, color: '#0e6b7c' },
    { label: 'Phòng trống', val: rm.empty, color: '#059669' },
    { label: 'Đang giữ chỗ', val: rm.holding, color: '#d97706' },
    { label: 'Đang dọn phòng', val: rm.preparing, color: '#dc2626' },
  ];
  const rCirc = 58;
  const circum = 2 * Math.PI * rCirc;
  let offset = 0;
  const donutSvg = `
    <svg width="160" height="160" viewBox="0 0 160 160" aria-label="Biểu đồ tình trạng phòng">
      <circle cx="80" cy="80" r="${rCirc}" fill="none" stroke="#e2e8f0" stroke-width="22" />
      ${segs.map((s) => {
        const dash = (s.val / totalR) * circum;
        const curOff = offset;
        offset += dash;
        if (!s.val) return '';
        return `<circle cx="80" cy="80" r="${rCirc}" fill="none" stroke="${s.color}" stroke-width="22"
          stroke-dasharray="${dash} ${circum - dash}" stroke-dashoffset="${-curOff}" transform="rotate(-90 80 80)" />`;
      }).join('')}
      <text x="80" y="76" text-anchor="middle" font-size="26" font-weight="800" fill="#111827">${rm.occupancy_rate}%</text>
      <text x="80" y="98" text-anchor="middle" font-size="14" font-weight="600" fill="#475569">Đã thuê</text>
    </svg>
  `;

  // Biểu đồ cột tài chính (Landlord) hoặc khối lượng công việc phòng (Staff)
  const barData = fin.restricted
    ? segs.map((s) => ({ label: s.label, val: s.val, text: `${s.val} phòng`, color: s.color }))
    : [
        { label: 'Đã thu', val: fin.revenue, text: fmtMoney(fin.revenue), color: '#059669' },
        { label: 'Chờ thu', val: fin.pending_revenue, text: fmtMoney(fin.pending_revenue), color: '#0e6b7c' },
        { label: 'Quá hạn', val: fin.overdue_debt || 0, text: fmtMoney(fin.overdue_debt || 0), color: '#dc2626' },
        { label: 'Chi sửa chữa', val: fin.expense, text: fmtMoney(fin.expense), color: '#d97706' },
      ];
  const maxBar = Math.max(1, ...barData.map((b) => b.val));

  const fmtSourceLabel = (src) => {
    const s = String(src || '');
    if (s.includes('ticket_timelines')) return 'Lịch sử sửa chữa';
    if (s.includes('room_inspections')) return 'Biên bản kiểm kê';
    return 'Hóa đơn thu chi';
  };
  const renderSearchCards = (items) => items.map((r) => `
    <div class="search-card">
      <div class="search-card-main">
        <div class="flex-row" style="gap:8px;margin-bottom:6px;">
          <span class="chip ${r.source.includes('ticket') ? 'chip-orange' : r.source.includes('inspection') ? 'chip-green' : 'chip-blue'}">${esc(fmtSourceLabel(r.source))}</span>
          ${r.room_code ? `<span class="chip chip-gray">Phòng ${esc(r.room_code)}</span>` : ''}
        </div>
        <div class="search-card-title">${esc(r.summary)}</div>
        ${r.note ? `<div class="search-card-sub">${esc(r.note)}</div>` : ''}
      </div>
      <button type="button" class="btn btn-primary" data-inspect="${esc(r.entity_type)}:${esc(r.entity_id)}">${UI.icon('eye')}<span>Xem hồ sơ</span></button>
    </div>
  `).join('') || UI.empty('search', 'Không tìm thấy hồ sơ nào', 'Hãy thử từ khóa khác như tên phòng hoặc tên thiết bị.');

  container.innerHTML = `
    <div id="sectionDashOverview" style="display:flex;flex-direction:column;gap:20px;">
      <div class="card">
        <div class="card-title">Hôm nay cần làm (${todayTasks.length})</div>
        ${todayTasks.length ? `
        <div class="today-grid">
          ${todayTasks.map((it) => `
            <div class="today-card ${it.level}">
              <div>
                <div class="today-count">${esc(it.count)}</div>
                <div class="today-title mt-8">${esc(it.title)}</div>
                <div class="today-desc">${esc(it.desc)}</div>
              </div>
              <button type="button" class="btn ${it.level === 'urgent' ? 'btn-danger' : it.level === 'warn' ? 'btn-warn' : 'btn-primary'}" data-jump="${it.view}">${esc(it.btn)}</button>
            </div>
          `).join('')}
        </div>` : UI.empty('check', 'Không có việc cần xử lý lúc này!', 'Tất cả hồ sơ, hợp đồng và báo giá đều đã hoàn tất.')}
      </div>

      <div class="grid-4">
        <div class="stat-box primary clickable" data-jump="${isLandlord ? 'MHQuanTriHeThong' : 'MHLapHopDong'}">
          <div class="stat-label">Phòng đang thuê</div>
          <div class="stat-value">${rm.rented}/${rm.total} phòng</div>
          <div class="stat-sub">${rm.empty} trống · ${rm.holding} giữ chỗ · ${rm.preparing} đang dọn</div>
        </div>
        ${fin.restricted ? `
          <div class="stat-box">
            <div class="stat-label">Thu chi & Lợi nhuận</div>
            <div class="stat-value" style="font-size:22px;color:var(--muted);">Chỉ dành cho Chủ trọ</div>
            <div class="stat-sub">Phần số liệu lãi ròng được giữ riêng</div>
          </div>
          <div class="stat-box clickable" data-jump="MHDoiSoatThuNgan">
            <div class="stat-label">Hóa đơn chờ thu</div>
            <div class="stat-value">${fmtMoney(fin.pending_revenue)}</div>
            <div class="stat-sub">${fin.overdue_count} hóa đơn quá hạn</div>
          </div>
        ` : `
          <div class="stat-box success clickable" data-jump="MHDoiSoatThuNgan">
            <div class="stat-label">Đã thu tháng này</div>
            <div class="stat-value">${fmtMoney(fin.revenue)}</div>
            <div class="stat-sub">Còn chờ thu: ${fmtMoney(fin.pending_revenue)}</div>
          </div>
          <div class="stat-box danger clickable" data-jump="MHLuongNhanVien">
            <div class="stat-label">Chi phí (Sửa + Lương)</div>
            <div class="stat-value">${fmtMoney(fin.expense + (fin.salary_expense || 0))}</div>
            <div class="stat-sub">Lãi ròng: <b>${fmtMoney(fin.net_profit)}</b></div>
          </div>
        `}
        <div class="stat-box danger clickable" data-jump="MHThanhLyTraPhong">
          <div class="stat-label">Cần chú ý</div>
          <div class="stat-value">${summary.overdue_preparing_rooms.length} phòng quá hạn</div>
          <div class="stat-sub">${fin.overdue_count} hóa đơn quá hạn · ${summary.open_tickets} việc sửa đang mở</div>
        </div>
      </div>

      ${summary.overdue_preparing_rooms.length ? `
      <div class="card card-alert" id="dgvCanhBao48h">
        <div class="card-title">
          <span class="flex-row" style="gap:10px;">${UI.icon('alert')}<span>Cảnh báo: Phòng đang dọn quá 48 giờ</span></span>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${summary.overdue_preparing_rooms.map((r) => `
            <div class="search-card" style="border-color:#fca5a5;">
              <div class="search-card-main">
                <div class="search-card-title">Phòng ${esc(r.room_code)} – ${esc(r.room_name)}</div>
                <div class="search-card-sub" style="color:#991b1b;font-weight:700;">Đã chờ dọn ${r.preparing_hours} giờ (vượt mốc 48 giờ)</div>
              </div>
              <div class="flex-row">
                <button type="button" class="btn btn-outline" data-inspect="room:${r.id}">${UI.icon('eye')}<span>Xem hồ sơ</span></button>
                ${isLandlord ? `<button type="button" class="btn btn-danger" data-assign-clean="${r.id}" data-room-code="${esc(r.room_code)}">${UI.icon('users')}<span>Giao dọn ngay</span></button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>` : ''}

      <div class="chart-grid">
        <div class="card">
          <div class="card-title" style="font-size:21px;">Tình trạng phòng hiện tại</div>
          <div class="donut-wrap">
            ${donutSvg}
            <div class="donut-legend">
              ${segs.map((s) => `
                <div class="legend-item">
                  <span><span class="legend-dot" style="background:${s.color};"></span>${esc(s.label)}</span>
                  <b>${s.val} phòng</b>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-title" style="font-size:21px;">${fin.restricted ? 'Số lượng phòng theo trạng thái' : 'Tổng hợp thu chi & công nợ'}</div>
          <div class="bar-chart">
            ${barData.map((b) => `
              <div class="bar-row">
                <span class="bar-label">${esc(b.label)}</span>
                <div class="bar-track"><div class="bar-fill" style="width:${Math.max(b.val > 0 ? 6 : 0, Math.round((b.val / maxBar) * 100))}%;background:${b.color};"></div></div>
                <span class="bar-val">${esc(b.text)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>

    <div class="card" id="cardSearchUnified">
      <div class="card-title">Tìm kiếm hồ sơ phòng, hóa đơn & sửa chữa</div>
      <div class="flex-row" style="align-items:stretch;">
        <input id="txtTuKhoaTimKiemMongo" type="text" placeholder="Gõ tên phòng, thiết bị hoặc sự cố (ví dụ: P101, máy lạnh, R32)..." style="flex:1;min-width:260px;" />
        <select id="cbbLoaiDoiTuong" style="width:240px;">
          <option value="ALL">Tất cả hồ sơ</option>
          <option value="maintenance_ticket">Phiếu sửa chữa</option>
          <option value="contract">Biên bản kiểm kê</option>
          <option value="invoice">Hóa đơn thu chi</option>
        </select>
        <button id="btnTimKiemHopNhat" type="button" class="btn btn-primary">${UI.icon('search')}<span>Tìm kiếm</span></button>
      </div>
      <div id="dgvKetQuaTraCuuBody" class="search-list mt-16">${renderSearchCards(initialSearch.results)}</div>
    </div>

    <div class="card" id="cardAuditLog">
      <div class="card-title">Hoạt động gần đây</div>
      <div class="timeline-list">
        ${summary.recent_audits.slice(0, 10).map((a) => `
          <div class="timeline-item" style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
            <div>
              <div class="timeline-title">${esc(UI.actionLabel(a.action))}</div>
              <div class="timeline-meta">${esc(a.actor_name || 'Hệ thống')} (${esc(ROLE_LABELS[a.actor_role] || 'Nhân sự')}) · ${fmtDateTime(a.created_at)}</div>
              ${a.note ? `<div class="muted-sm mt-8">${esc(a.note)}</div>` : ''}
            </div>
            ${['invoice', 'maintenance_ticket', 'contract', 'room'].includes(a.pg_ref_type)
              ? `<button type="button" class="btn btn-outline" data-inspect="${esc(a.pg_ref_type)}:${esc(a.pg_ref_id)}">${UI.icon('eye')}<span>Xem</span></button>`
              : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;

  const bindInspectButtons = () => {
    container.querySelectorAll('[data-inspect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [type, id] = btn.dataset.inspect.split(':');
        App.openInspector(type, id);
      });
    });
  };
  bindInspectButtons();

  container.querySelectorAll('[data-jump]').forEach((el) => {
    el.addEventListener('click', () => App.navigate(el.dataset.jump));
  });
  container.querySelectorAll('[data-assign-clean]').forEach((btn) => {
    btn.addEventListener('click', () => {
      App.pendingTaskRoomId = btn.dataset.assignClean;
      App.pendingTaskTitle = `Hoàn tất dọn vệ sinh phòng ${btn.dataset.roomCode}`;
      App.navigate('MHCongViecVanHanh');
    });
  });

  const doSearch = async () => {
    const q = container.querySelector('#txtTuKhoaTimKiemMongo').value;
    const t = container.querySelector('#cbbLoaiDoiTuong').value;
    const res = await API.get(`/api/dashboard/search?q=${encodeURIComponent(q)}&entityType=${encodeURIComponent(t)}`);
    container.querySelector('#dgvKetQuaTraCuuBody').innerHTML = renderSearchCards(res.results);
    bindInspectButtons();
  };
  container.querySelector('#btnTimKiemHopNhat').addEventListener('click', doSearch);
  container.querySelector('#txtTuKhoaTimKiemMongo').addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); });
};

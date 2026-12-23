// Lập hợp đồng mới, xem hợp đồng của người thuê và gia hạn / trả phòng

window.Views = window.Views || {};

// Khu vực nhân viên tầng: dẫn khách xem phòng, dọn vệ sinh phòng & xem lương của mình (KHÔNG quản lý hợp đồng)
Views.MHXuLyYeuCauKhach = async function (container) {
  const data = await API.get('/api/staff/floor-requests');
  const flLabel = data.floor ? `Tầng ${data.floor}` : 'Tất cả tầng';
  const waitingView = data.bookings.filter((b) => b.status === 'CHO_DUYET');
  const otherBk = data.bookings.filter((b) => b.status !== 'CHO_DUYET');

  container.innerHTML = `
    <div class="card">
      <div class="card-title">1. Khách hẹn xem phòng – ${esc(flLabel)} (${waitingView.length} chờ dẫn xem)</div>
      <div class="search-list">
        ${waitingView.map((b) => `
          <div class="search-card">
            <div class="search-card-main">
              <div class="flex-row" style="gap:8px;margin-bottom:4px;">
                <span class="chip chip-gray">Phòng ${esc(b.room_code)}</span>
                ${badge(b.status)}
              </div>
              <div class="search-card-title">${esc(b.guest_name)} – ${esc(b.guest_phone)}</div>
              <div class="search-card-sub">Ngày hẹn xem: ${fmtDate(b.visit_date)}${b.note ? ` · ${esc(b.note)}` : ''}</div>
            </div>
            <div class="flex-row">
              <button type="button" class="btn btn-success" data-view-ok="${b.id}" data-room="${esc(b.room_code)}">${UI.icon('check')}<span>Khách đồng ý chốt phòng</span></button>
              <button type="button" class="btn btn-danger" data-view-no="${b.id}" data-name="${esc(b.guest_name)}">Khách không chốt</button>
            </div>
          </div>
        `).join('') || UI.empty('calendar', `Không có khách hẹn xem phòng ở ${flLabel}`, 'Khi có khách đặt xem phòng tầng bạn phụ trách, yêu cầu sẽ hiện tại đây.')}
        ${otherBk.length ? `
          <div style="border-top:1px solid var(--border);padding-top:10px;margin-top:6px;">
            <div class="muted-sm" style="font-weight:700;margin-bottom:6px;">Đang chờ khách điền hồ sơ / Chủ trọ đóng dấu (${otherBk.length})</div>
            ${otherBk.map((b) => `
              <div class="search-card" style="padding:10px 14px;margin-bottom:6px;">
                <div class="search-card-main"><b>Phòng ${esc(b.room_code)}</b> – ${esc(b.guest_name)} · ${badge(b.status)}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-title">2. Xác nhận dọn phòng sạch – ${esc(flLabel)} (${data.preparing_rooms.length})</div>
        ${data.preparing_rooms.length ? `
          <form id="frmStaffCleanReady" class="form-grid" style="grid-template-columns:1fr;" novalidate>
            <div class="form-row">
              <label for="cbbPhongDonStaff">Chọn phòng đã dọn xong</label>
              <select id="cbbPhongDonStaff" required>
                ${data.preparing_rooms.map((r) => `<option value="${r.id}">Phòng ${esc(r.room_code)} (Chờ ${r.preparing_hours || 0} giờ)</option>`).join('')}
              </select>
            </div>
            <div class="form-row">
              <label for="txtGhiChuDonStaff">Ghi chú vệ sinh</label>
              <textarea id="txtGhiChuDonStaff">Đã lau dọn sạch sẽ sàn, toilet, bếp và kiểm tra thiết bị.</textarea>
            </div>
            <div class="form-row">
              <label for="fileAnhDonStaff">Ảnh xác nhận phòng sạch (bắt buộc)</label>
              <input id="fileAnhDonStaff" type="file" accept="image/*" required />
            </div>
            <button type="submit" class="btn btn-success">${UI.icon('check')}<span>Xác nhận dọn xong → Phòng trống</span></button>
          </form>
        ` : UI.empty('check', 'Không có phòng nào cần dọn', `Tất cả phòng thuộc ${flLabel} đều sạch sẽ và sẵn sàng.`)}
      </div>

      <div class="card">
        <div class="card-title">3. Trạng thái 4 phòng – ${esc(flLabel)}</div>
        <div class="grid-2" style="gap:10px;">
          ${data.rooms.map((r) => `
            <div class="profile-kv" style="display:flex;flex-direction:column;gap:6px;">
              <div class="flex-row" style="justify-content:space-between;">
                <b>${esc(r.room_code)}</b>
                ${badge(r.status)}
              </div>
              <div class="muted-sm">${fmtMoney(r.base_rent)}/tháng · ${r.area_m2} m²</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Lịch sử nhận lương của tôi (${(data.my_salaries || []).length})</div>
      ${(data.my_salaries || []).length ? `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tháng</th><th>Lương cơ bản</th><th>Thưởng</th><th>Khấu trừ</th><th>Thực lĩnh</th><th>Hình thức</th><th>Ngày trả</th></tr></thead>
            <tbody>
              ${data.my_salaries.map((s) => `
                <tr>
                  <td><b>${esc(s.salary_month)}</b></td>
                  <td>${fmtMoney(s.base_salary)}</td>
                  <td>${fmtMoney(s.bonus)}</td>
                  <td>${fmtMoney(s.deduction)}</td>
                  <td><b style="color:var(--success);">${fmtMoney(s.net_salary)}</b></td>
                  <td>${s.payment_method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'}</td>
                  <td>${fmtDateTime(s.paid_at)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : UI.empty('money', 'Chưa có kỳ lương nào được thanh toán', 'Khi Chủ trọ thanh toán lương, biên nhận sẽ hiện tại đây.')}
    </div>
  `;

  const fileInp = container.querySelector('#fileAnhDonStaff');
  if (fileInp) UI.dropzone(fileInp, { label: 'Kéo ảnh phòng đã dọn sạch hoặc bấm chọn' });

  container.querySelectorAll('[data-view-ok]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await API.post(`/api/bookings/${btn.dataset.viewOk}/viewing-result`, {
          agreed: true,
          note: `Khách đã xem trực tiếp phòng ${btn.dataset.room} và đồng ý chốt thuê`,
        });
        UI.toast(res.message, 'ok');
        Views.MHXuLyYeuCauKhach(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-view-no]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await UI.confirm({
        title: 'Khách không chốt phòng?',
        message: `Đóng lịch hẹn của "${btn.dataset.name}" và mở lại phòng trống?`,
        okText: 'Đồng ý',
        danger: true,
      });
      if (!ok) return;
      try {
        const res = await API.post(`/api/bookings/${btn.dataset.viewNo}/viewing-result`, { agreed: false, note: 'Khách xem xong chưa chốt' });
        UI.toast(res.message, 'ok');
        Views.MHXuLyYeuCauKhach(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  const frmClean = container.querySelector('#frmStaffCleanReady');
  if (frmClean) {
    frmClean.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = fileInp.files[0];
      if (!f) return UI.toast('Vui lòng chọn ảnh phòng đã dọn sạch.', 'err');
      const fd = new FormData();
      fd.append('note', container.querySelector('#txtGhiChuDonStaff').value);
      fd.append('evidence', f);
      try {
        const res = await API.post(`/api/contracts/rooms/${container.querySelector('#cbbPhongDonStaff').value}/confirm-ready`, fd);
        UI.toast(res.message, 'ok');
        Views.MHXuLyYeuCauKhach(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  }
};

// Lập hợp đồng mới (CHỈ Chủ trọ quản lý hợp đồng & đóng dấu xác nhận)
Views.MHLapHopDong = async function (container) {
  const data = await API.get('/api/contracts/bookings');
  const pendingStamp = data.bookings.filter((b) => b.status === 'CHO_CHU_DONG_DAU');
  const pendingBookings = data.bookings.filter((b) => ['CHO_DUYET', 'KHACH_CHOT_PHONG'].includes(b.status));
  let curStep = 1;

  const defaultChecklist = [
    { checked: true, name: 'Máy lạnh', note: 'Hoạt động tốt' },
    { checked: true, name: 'Tủ lạnh', note: 'Hoạt động tốt' },
    { checked: true, name: 'Bình nóng lạnh & vòi sen', note: 'Không rò rỉ' },
    { checked: true, name: 'Thẻ từ & chìa khóa phòng', note: 'Đã giao đủ 2 bộ' },
  ];

  container.innerHTML = `
    <div class="card ${pendingStamp.length ? 'card-alert' : ''}">
      <div class="card-title">1. Hồ sơ chờ Chủ trọ đóng dấu xác nhận (${pendingStamp.length})</div>
      <div class="search-list">
        ${pendingStamp.map((b) => {
          const info = b.tenant_info_json || {};
          return `
            <div class="search-card">
              <div class="search-card-main">
                <div class="flex-row" style="gap:8px;margin-bottom:4px;">
                  <span class="chip chip-gray">Phòng ${esc(b.room_code)} (Tầng ${b.floor})</span>
                  ${badge(b.status)}
                </div>
                <div class="search-card-title">${esc(info.full_name || b.guest_name)} – CCCD: <span data-cccd-text="${b.id}">${esc(info.cccd || '—')}</span> ${info.cccd ? `<button type="button" class="btn btn-outline" style="min-height:26px;padding:2px 8px;font-size:12px;vertical-align:middle;" data-reveal-cccd="${b.id}">Xem đủ</button>` : ''} – SĐT: ${esc(info.phone || b.guest_phone)}</div>
                <div class="search-card-sub">
                  Địa chỉ: ${esc(info.permanent_address || '—')} · Thời hạn: <b>${fmtDate(info.start_date)} → ${fmtDate(info.end_date)}</b> · Giá thuê: <b>${fmtMoney(b.base_rent)}/tháng</b>
                </div>
              </div>
              <div class="flex-row">
                <input type="number" data-stamp-dep="${b.id}" value="${Number(b.base_rent)}" style="width:150px;" title="Tiền đặt cọc" />
                <button type="button" class="btn btn-success" data-stamp-ok="${b.id}">${UI.icon('check')}<span>Đóng dấu xác nhận</span></button>
                <button type="button" class="btn btn-danger" data-stamp-no="${b.id}">Từ chối</button>
              </div>
            </div>
          `;
        }).join('') || UI.empty('contract', 'Không có hồ sơ nào chờ đóng dấu', 'Khi khách xem phòng, chốt thuê và điền đủ thông tin, hồ sơ sẽ hiện tại đây để Chủ trọ đóng dấu.')}
      </div>
    </div>

    <div class="card">
      <div class="card-title">2. Lịch khách xem phòng đang xử lý (${pendingBookings.length})</div>
      <div class="search-list" id="dgvGiuCho">
        ${data.bookings.map((b) => `
          <div class="search-card" draggable="${b.status === 'CHO_DUYET'}" data-drag-booking="${b.id}">
            <div class="search-card-main">
              <div class="flex-row" style="gap:8px;margin-bottom:6px;">
                <span class="chip chip-gray">Phòng ${esc(b.room_code)}</span>
                ${badge(b.status)}
              </div>
              <div class="search-card-title">${esc(b.guest_name)} – ${esc(b.guest_phone)}</div>
              <div class="search-card-sub">Ngày hẹn xem: ${fmtDate(b.visit_date)}${b.assigned_staff_name ? ` · NV tầng: ${esc(b.assigned_staff_name)}` : ''}${b.note ? ` · ${esc(b.note)}` : ''}</div>
            </div>
            <div class="flex-row">
              ${b.status === 'CHO_DUYET'
                ? `<button type="button" class="btn btn-primary" data-fill="${b.id}">Lập nhanh hợp đồng</button>
                   <button type="button" class="btn btn-danger" data-reject="${b.id}" data-name="${esc(b.guest_name)}">Từ chối</button>`
                : `<span class="muted-sm">${esc(statusLabel(b.status))}</span>`}
            </div>
          </div>
        `).join('') || UI.empty('calendar', 'Chưa có yêu cầu giữ chỗ nào', 'Khi có khách đặt xem phòng online, thông tin sẽ hiện tại đây.')}
      </div>
    </div>

    <div class="card" id="contractFormDrop">
      <div class="card-title">Lập hợp đồng mới & Bàn giao phòng</div>
      <div class="stepper" role="tablist">
        <button type="button" class="step-item active" data-step-btn="1"><span class="step-num">1</span><span>Phòng & Khách thuê</span></button>
        <button type="button" class="step-item" data-step-btn="2"><span class="step-num">2</span><span>Thời hạn & Tiền cọc</span></button>
        <button type="button" class="step-item" data-step-btn="3"><span class="step-num">3</span><span>Đồ đạc & Ảnh bàn giao</span></button>
      </div>

      <form id="frmCheckIn" novalidate>
        <div class="wizard-panel active" data-step-panel="1">
          <div class="form-grid">
            <div class="form-row">
              <label for="cbbGiuCho">Lấy thông tin từ khách đã giữ chỗ</label>
              <select id="cbbGiuCho">
                <option value="">Khách đến thuê trực tiếp</option>
                ${pendingBookings.map((b) => `<option value="${b.id}" data-room="${b.room_id}" data-tenant="${b.tenant_id || ''}" data-name="${esc(b.guest_name)}" data-phone="${esc(b.guest_phone)}" data-email="${esc(b.guest_email || '')}">Phòng ${esc(b.room_code)} – ${esc(b.guest_name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-row">
              <label for="cbbTaiKhoanKhach">Liên kết tài khoản khách đã đăng ký (tùy chọn)</label>
              <select id="cbbTaiKhoanKhach">
                <option value="">Tự tạo tài khoản mới theo SĐT</option>
                ${(data.tenants || []).map((t) => `<option value="${t.id}" data-name="${esc(t.full_name)}" data-phone="${esc(t.phone || '')}" data-cccd-masked="${esc(t.cccd || '')}" data-has-cccd="${t.has_cccd ? '1' : '0'}">${esc(t.full_name)} (${esc(t.username)}${t.phone ? ' – ' + esc(t.phone) : ''})</option>`).join('')}
              </select>
            </div>
            <div class="form-row">
              <label for="cbbPhongCheckIn">Chọn phòng bàn giao</label>
              <select id="cbbPhongCheckIn" required>
                ${data.available_rooms.map((r) => `<option value="${r.id}">${esc(r.room_code)} – ${esc(r.room_name)} (${esc(statusLabel(r.status))})</option>`).join('')}
              </select>
            </div>
            <div class="form-row">
              <label for="txtHoTenKhach">Họ và tên người thuê</label>
              <input id="txtHoTenKhach" type="text" required placeholder="Ví dụ: Ngô Tuấn Kiệt" />
            </div>
            <div class="form-row">
              <label for="txtCCCD">Số căn cước công dân</label>
              <input id="txtCCCD" type="text" required placeholder="Ví dụ: 079200012345" />
            </div>
            <div class="form-row">
              <label for="txtSoDienThoai">Số điện thoại</label>
              <input id="txtSoDienThoai" type="text" required placeholder="Ví dụ: 0912345678" />
            </div>
          </div>
          <div class="flex-row mt-16" style="justify-content:flex-end;">
            <button type="button" class="btn btn-primary" data-go-step="2">Tiếp theo: Thời hạn & Tiền cọc</button>
          </div>
        </div>

        <div class="wizard-panel" data-step-panel="2">
          <div class="form-grid">
            <div class="form-row">
              <label for="dtpNgayBatDau">Ngày bắt đầu ở</label>
              <input id="dtpNgayBatDau" type="date" value="${new Date().toISOString().slice(0, 10)}" required />
            </div>
            <div class="form-row">
              <label for="dtpNgayKetThuc">Ngày kết thúc hợp đồng</label>
              <input id="dtpNgayKetThuc" type="date" value="${new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)}" required />
            </div>
            <div class="form-row full">
              <label for="txtTienCoc">Tiền đặt cọc (đồng)</label>
              <input id="txtTienCoc" type="number" required value="4400000" style="font-size:24px;font-weight:800;" />
              <div id="lblTienCocFmt" style="font-size:20px;font-weight:800;color:var(--primary-dark);">Số tiền: 4.400.000 đ</div>
            </div>
          </div>
          <div class="flex-row mt-16" style="justify-content:space-between;">
            <button type="button" class="btn btn-outline" data-go-step="1">Quay lại bước 1</button>
            <button type="button" class="btn btn-primary" data-go-step="3">Tiếp theo: Đồ đạc & Ảnh bàn giao</button>
          </div>
        </div>

        <div class="wizard-panel" data-step-panel="3">
          <div class="form-row">
            <label>Kiểm kê đồ đạc trong phòng</label>
            <div id="checklistBuilder" class="checklist-items"></div>
            <button type="button" id="btnAddChecklistItem" class="btn btn-outline mt-8" style="align-self:flex-start;">${UI.icon('plus')}<span>Thêm đồ đạc</span></button>
            <textarea id="txtChecklistNoiThat" style="display:none;"></textarea>
          </div>
          <div class="form-row mt-16">
            <label for="fileAnhBanGiao">Ảnh biên bản bàn giao phòng (bắt buộc)</label>
            <input id="fileAnhBanGiao" type="file" accept="image/*,application/pdf" required />
          </div>
          <div class="flex-row mt-16" style="justify-content:space-between;">
            <button type="button" class="btn btn-outline" data-go-step="2">Quay lại bước 2</button>
            <button id="btnLapHopDong" type="submit" class="btn btn-success">${UI.icon('check')}<span>Hoàn tất lập hợp đồng</span></button>
          </div>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-title">Hợp đồng hiện có (${data.contracts.length})</div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Phòng</th><th>Người thuê</th><th>Thời hạn</th><th>Tiền cọc</th><th>Trạng thái</th></tr></thead>
          <tbody>
            ${data.contracts.map((c) => `
              <tr>
                <td><b>Phòng ${esc(c.room_code)}</b></td>
                <td>${esc(c.tenant_name)}</td>
                <td>${fmtDate(c.start_date)} → ${fmtDate(c.end_date)}</td>
                <td><b>${fmtMoney(c.deposit_amount)}</b></td>
                <td>${badge(c.status)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const setStep = (s) => {
    curStep = s;
    container.querySelectorAll('[data-step-btn]').forEach((b) => {
      const n = Number(b.dataset.stepBtn);
      b.classList.toggle('active', n === curStep);
      b.classList.toggle('done', n < curStep);
    });
    container.querySelectorAll('[data-step-panel]').forEach((p) => {
      p.classList.toggle('active', Number(p.dataset.stepPanel) === curStep);
    });
  };
  const validateStep = (step) => {
    const focusEl = (el, msg) => {
      setStep(step);
      if (el) el.focus();
      UI.toast(msg, 'err');
      return false;
    };
    if (step === 1) {
      const roomSel = container.querySelector('#cbbPhongCheckIn');
      const nameInp = container.querySelector('#txtHoTenKhach');
      const cccdInp = container.querySelector('#txtCCCD');
      const phoneInp = container.querySelector('#txtSoDienThoai');
      if (!roomSel.value) return focusEl(roomSel, 'Vui lòng chọn phòng cần bàn giao.');
      if (!nameInp.value.trim()) return focusEl(nameInp, 'Vui lòng nhập họ và tên người thuê.');
      const selAcc = container.querySelector('#cbbTaiKhoanKhach');
      const selectedAccOpt = selAcc ? selAcc.selectedOptions[0] : null;
      const hasSavedCccd = selectedAccOpt && selectedAccOpt.value && selectedAccOpt.dataset.hasCccd === '1';
      if (!cccdInp.value.trim() && !hasSavedCccd) return focusEl(cccdInp, 'Vui lòng nhập số căn cước công dân của người thuê.');
      if (!phoneInp.value.trim()) return focusEl(phoneInp, 'Vui lòng nhập số điện thoại liên hệ.');
      return true;
    }
    if (step === 2) {
      const sInp = container.querySelector('#dtpNgayBatDau');
      const eInp = container.querySelector('#dtpNgayKetThuc');
      const dInp = container.querySelector('#txtTienCoc');
      if (!sInp.value) return focusEl(sInp, 'Vui lòng chọn ngày bắt đầu ở.');
      if (!eInp.value) return focusEl(eInp, 'Vui lòng chọn ngày kết thúc hợp đồng.');
      if (eInp.value <= sInp.value) return focusEl(eInp, 'Ngày kết thúc hợp đồng phải sau ngày bắt đầu ở.');
      if (dInp.value === '' || Number(dInp.value) < 0) return focusEl(dInp, 'Tiền đặt cọc không hợp lệ.');
      return true;
    }
    if (step === 3) {
      const fileInp = container.querySelector('#fileAnhBanGiao');
      const f = fileInp.files[0];
      if (!f) {
        setStep(3);
        const dz = fileInp.nextElementSibling;
        if (dz && dz.classList.contains('dropzone')) dz.classList.add('invalid');
        UI.toast('Bạn chưa chọn ảnh biên bản bàn giao phòng.', 'err');
        return false;
      }
      return true;
    }
    return true;
  };

  container.querySelectorAll('[data-step-btn]').forEach((b) => b.addEventListener('click', () => setStep(Number(b.dataset.stepBtn))));
  container.querySelectorAll('[data-go-step]').forEach((b) => b.addEventListener('click', () => {
    const targetStep = Number(b.dataset.goStep);
    if (targetStep > curStep && !validateStep(curStep)) return;
    setStep(targetStep);
  }));

  const syncChecklistText = () => {
    const txt = defaultChecklist
      .filter((it) => it.checked && it.name.trim())
      .map((it) => `${it.name.trim()} - ${it.note.trim() || 'Tốt'}`)
      .join('\n');
    container.querySelector('#txtChecklistNoiThat').value = txt;
  };
  const renderChecklist = () => {
    const wrap = container.querySelector('#checklistBuilder');
    wrap.innerHTML = defaultChecklist.map((it, idx) => `
      <div class="checklist-item-row">
        <input type="checkbox" ${it.checked ? 'checked' : ''} data-ck="${idx}" aria-label="Chọn ${esc(it.name)}" />
        <input type="text" value="${esc(it.name)}" data-cn="${idx}" placeholder="Tên đồ đạc" />
        <input type="text" value="${esc(it.note)}" data-ct="${idx}" placeholder="Tình trạng" />
        <button type="button" class="btn btn-outline" style="padding:0;" data-cdel="${idx}" aria-label="Xóa">${UI.icon('trash')}</button>
      </div>
    `).join('');
    wrap.querySelectorAll('[data-ck]').forEach((el) => el.addEventListener('change', () => { defaultChecklist[el.dataset.ck].checked = el.checked; syncChecklistText(); }));
    wrap.querySelectorAll('[data-cn]').forEach((el) => el.addEventListener('input', () => { defaultChecklist[el.dataset.cn].name = el.value; syncChecklistText(); }));
    wrap.querySelectorAll('[data-ct]').forEach((el) => el.addEventListener('input', () => { defaultChecklist[el.dataset.ct].note = el.value; syncChecklistText(); }));
    wrap.querySelectorAll('[data-cdel]').forEach((el) => el.addEventListener('click', () => { defaultChecklist.splice(Number(el.dataset.cdel), 1); renderChecklist(); }));
    syncChecklistText();
  };
  renderChecklist();
  container.querySelector('#btnAddChecklistItem').addEventListener('click', () => {
    defaultChecklist.push({ checked: true, name: '', note: 'Tốt' });
    renderChecklist();
  });

  UI.dropzone(container.querySelector('#fileAnhBanGiao'), { label: 'Kéo ảnh biên bản bàn giao hoặc bấm để chọn' });
  const selBooking = container.querySelector('#cbbGiuCho');
  const selTenantAcc = container.querySelector('#cbbTaiKhoanKhach');
  const inpDeposit = container.querySelector('#txtTienCoc');
  const lblDeposit = container.querySelector('#lblTienCocFmt');
  UI.moneyInput(inpDeposit, lblDeposit);

  if (selTenantAcc) {
    selTenantAcc.addEventListener('change', () => {
      const opt = selTenantAcc.selectedOptions[0];
      const cccdInp = container.querySelector('#txtCCCD');
      if (!opt || !opt.value) {
        if (cccdInp) cccdInp.placeholder = 'Ví dụ: 079200012345';
        return;
      }
      if (opt.dataset.name) container.querySelector('#txtHoTenKhach').value = opt.dataset.name;
      if (opt.dataset.phone) container.querySelector('#txtSoDienThoai').value = opt.dataset.phone;
      if (cccdInp) {
        cccdInp.value = '';
        cccdInp.placeholder = opt.dataset.hasCccd === '1'
          ? `Đã lưu (${opt.dataset.cccdMasked || '***'}) – để trống nếu giữ nguyên`
          : 'Ví dụ: 079200012345';
      }
    });
  }

  const fillFromBooking = (bookingId) => {
    selBooking.value = bookingId;
    const opt = selBooking.selectedOptions[0];
    if (opt && opt.value) {
      container.querySelector('#cbbPhongCheckIn').value = opt.dataset.room;
      container.querySelector('#txtHoTenKhach').value = opt.dataset.name;
      container.querySelector('#txtSoDienThoai').value = opt.dataset.phone;
      if (selTenantAcc && opt.dataset.tenant) selTenantAcc.value = opt.dataset.tenant;
      const bk = pendingBookings.find((b) => String(b.id) === String(opt.value));
      if (bk && bk.base_rent && inpDeposit) {
        inpDeposit.value = bk.base_rent;
        lblDeposit.textContent = `Số tiền: ${fmtMoney(bk.base_rent)}`;
      }
      UI.toast(`Đã điền sẵn thông tin khách ${opt.dataset.name}.`, 'ok');
      const cccdInp = container.querySelector('#txtCCCD');
      if (cccdInp && !cccdInp.value.trim()) cccdInp.focus();
    }
  };

  selBooking.addEventListener('change', () => fillFromBooking(selBooking.value));
  container.querySelectorAll('[data-fill]').forEach((btn) => {
    btn.addEventListener('click', () => { fillFromBooking(btn.dataset.fill); setStep(1); });
  });

  // Hỗ trợ kéo thẻ giữ chỗ thả vào khung lập hợp đồng
  let draggedBookingId = null;
  container.querySelectorAll('[data-drag-booking]').forEach((card) => {
    if (card.getAttribute('draggable') !== 'true') return;
    card.addEventListener('dragstart', (e) => {
      draggedBookingId = card.dataset.dragBooking;
      e.dataTransfer.setData('text/plain', draggedBookingId);
    });
  });
  const formDrop = container.querySelector('#contractFormDrop');
  formDrop.addEventListener('dragover', (e) => { if (draggedBookingId) { e.preventDefault(); formDrop.style.borderColor = 'var(--primary)'; } });
  formDrop.addEventListener('dragleave', () => { formDrop.style.borderColor = ''; });
  formDrop.addEventListener('drop', (e) => {
    formDrop.style.borderColor = '';
    if (draggedBookingId) { e.preventDefault(); fillFromBooking(draggedBookingId); setStep(1); }
  });

  container.querySelectorAll('[data-stamp-ok]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.stampOk;
      const dep = container.querySelector(`[data-stamp-dep="${id}"]`)?.value || 0;
      const ok = await UI.confirm({
        title: 'Đóng dấu xác nhận & Kích hoạt hợp đồng?',
        message: `Hợp đồng sẽ chính thức có hiệu lực với tiền đặt cọc ${fmtMoney(dep)}.`,
        okText: 'Đóng dấu ngay',
      });
      if (!ok) return;
      const fd = new FormData();
      fd.append('approved', 'true');
      fd.append('deposit_amount', dep);
      try {
        const res = await API.post(`/api/bookings/${id}/landlord-stamp`, fd);
        UI.toast(res.message, 'ok');
        Views.MHLapHopDong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-reveal-cccd]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.revealCccd;
      const span = container.querySelector(`[data-cccd-text="${id}"]`);
      if (!span) return;
      try {
        btn.disabled = true;
        const res = await API.get(`/api/contracts/bookings/${id}/cccd`);
        span.textContent = res.cccd || '—';
        btn.textContent = 'Đã hiện';
      } catch (err) {
        btn.disabled = false;
        UI.toast(UI.errorText(err), 'err');
      }
    });
  });

  container.querySelectorAll('[data-stamp-no]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.stampNo;
      const ok = await UI.confirm({
        title: 'Từ chối hồ sơ thuê phòng?',
        message: 'Phòng sẽ được mở lại trạng thái Trống.',
        okText: 'Từ chối',
        danger: true,
      });
      if (!ok) return;
      const fd = new FormData();
      fd.append('approved', 'false');
      try {
        const res = await API.post(`/api/bookings/${id}/landlord-stamp`, fd);
        UI.toast(res.message, 'ok');
        Views.MHLapHopDong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-reject]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await UI.confirm({
        title: 'Từ chối yêu cầu giữ chỗ?',
        message: `Hủy giữ chỗ của "${btn.dataset.name}" và mở lại phòng trống?`,
        okText: 'Đồng ý hủy',
        danger: true,
      });
      if (!ok) return;
      try {
        await API.post(`/api/contracts/bookings/${btn.dataset.reject}/reject`, { note: 'Khách không đến xem phòng' });
        UI.toast('Đã hủy giữ chỗ và mở lại phòng trống.', 'ok');
        Views.MHLapHopDong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelector('#frmCheckIn').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;
    const f = container.querySelector('#fileAnhBanGiao').files[0];
    const submitBtn = container.querySelector('#btnLapHopDong');
    const origHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang lưu hợp đồng...';
    }
    const fd = new FormData();
    fd.append('booking_id', selBooking.value);
    if (selTenantAcc && selTenantAcc.value) fd.append('tenant_id', selTenantAcc.value);
    fd.append('room_id', container.querySelector('#cbbPhongCheckIn').value);
    fd.append('tenant_name', container.querySelector('#txtHoTenKhach').value.trim());
    fd.append('tenant_cccd', container.querySelector('#txtCCCD').value.trim());
    fd.append('tenant_phone', container.querySelector('#txtSoDienThoai').value.trim());
    fd.append('deposit_amount', inpDeposit.value);
    fd.append('start_date', container.querySelector('#dtpNgayBatDau').value);
    fd.append('end_date', container.querySelector('#dtpNgayKetThuc').value);
    fd.append('checklist_json', container.querySelector('#txtChecklistNoiThat').value);
    fd.append('evidence', f);
    try {
      const res = await API.post('/api/contracts/checkin', fd);
      UI.toast(res.message || 'Đã lập hợp đồng thành công.', 'ok');
      Views.MHLapHopDong(container);
    } catch (err) {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origHtml;
      }
      UI.toast(UI.errorText(err), 'err');
    }
  });
};

// Người thuê xem hợp đồng & gửi yêu cầu gia hạn / trả phòng
Views.MHHopDongCuaToi = async function (container) {
  const contracts = await API.get('/api/contracts/my');
  const active = contracts.filter((c) => c.status !== 'TERMINATED');

  container.innerHTML = `
    <div class="card">
      <div class="card-title">Hợp đồng của tôi</div>
      <div style="display:flex;flex-direction:column;gap:16px;" id="dgvHopDongCuaToi">
        ${contracts.map((c) => `
          <div class="approval-card">
            <div class="flex-row" style="justify-content:space-between;align-items:flex-start;">
              <div>
                <div class="flex-row" style="gap:8px;margin-bottom:6px;">
                  <span class="chip chip-gray">Phòng ${esc(c.room_code)}</span>
                  ${badge(c.status)}
                </div>
                <div style="font-size:21px;font-weight:800;">${esc(c.room_name)}</div>
                <div class="muted-sm mt-8">Thời hạn: ${fmtDate(c.start_date)} → ${fmtDate(c.end_date)}</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:24px;font-weight:800;color:var(--primary-dark);">${fmtMoney(c.monthly_rent)} / tháng</div>
                <div class="muted-sm">Tiền cọc: <b>${fmtMoney(c.deposit_amount)}</b></div>
              </div>
            </div>
            ${c.checkin_url ? `<img class="thumb" src="${esc(c.checkin_url)}" alt="Ảnh bàn giao" data-lb="${esc(c.checkin_url)}" />` : ''}
          </div>
        `).join('') || UI.empty('contract', 'Bạn chưa có hợp đồng nào', 'Liên hệ chủ trọ nếu bạn đã nhận phòng.')}
      </div>
    </div>

    ${active.length ? `
    <div class="card">
      <div class="card-title">Gửi yêu cầu gia hạn hoặc báo trả phòng</div>
      <form id="frmTenantReq" class="form-grid">
        <div class="form-row">
          <label for="cbbHopDongYC">Chọn phòng</label>
          <select id="cbbHopDongYC">${active.map((c) => `<option value="${c.id}">Phòng ${esc(c.room_code)}</option>`).join('')}</select>
        </div>
        <div class="form-row">
          <label for="cbbLoaiYeuCau">Bạn muốn làm gì?</label>
          <select id="cbbLoaiYeuCau">
            <option value="GIA_HAN">Gia hạn thêm thời gian ở</option>
            <option value="TRA_PHONG">Báo trả phòng</option>
          </select>
        </div>
        <div class="form-row">
          <label for="dtpNgayMongMuon">Ngày mong muốn</label>
          <input id="dtpNgayMongMuon" type="date" value="2027-03-31" required />
        </div>
        <div class="form-row">
          <label for="txtLyDoYeuCau">Lời nhắn</label>
          <input id="txtLyDoYeuCau" type="text" placeholder="Ví dụ: Xin ở thêm 6 tháng" required />
        </div>
        <div class="form-row full">
          <button id="btnGuiYeuCauHopDong" type="submit" class="btn btn-primary">Gửi yêu cầu</button>
        </div>
      </form>
    </div>` : ''}
  `;

  container.querySelectorAll('[data-lb]').forEach((img) => {
    img.addEventListener('click', () => UI.openImageLightbox(img.dataset.lb, 'Ảnh bàn giao phòng'));
  });
  const frm = container.querySelector('#frmTenantReq');
  if (frm) {
    frm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await API.post(`/api/contracts/${container.querySelector('#cbbHopDongYC').value}/request-action`, {
          action_type: container.querySelector('#cbbLoaiYeuCau').value,
          requested_date: container.querySelector('#dtpNgayMongMuon').value,
          reason: container.querySelector('#txtLyDoYeuCau').value.trim(),
        });
        UI.toast(res.message || 'Đã gửi yêu cầu.', 'ok');
        Views.MHHopDongCuaToi(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  }
};

// Gia hạn hợp đồng, thanh lý trả phòng & xác nhận phòng sạch
Views.MHThanhLyTraPhong = async function (container) {
  const isLandlord = App.user?.role === 'landlord';
  const data = await API.get('/api/contracts/active-and-preparing');
  const extendRequests = data.active_contracts.filter((c) => c.status === 'EXTEND_REQUESTED');
  const pendingCheckouts = data.active_contracts.filter((c) => c.status === 'CHECKOUT_PENDING_APPROVAL');
  const checkoutCandidates = data.active_contracts.filter((c) => c.status !== 'CHECKOUT_PENDING_APPROVAL');

  container.innerHTML = `
    ${pendingCheckouts.length ? `
    <div class="card card-alert">
      <div class="card-title">Chờ Chủ trọ duyệt khấu trừ trả phòng (${pendingCheckouts.length})</div>
      <div class="search-list">
        ${pendingCheckouts.map((c) => `
          <div class="search-card">
            <div class="search-card-main">
              <div class="flex-row" style="gap:8px;margin-bottom:4px;">
                <span class="chip chip-gray">Phòng ${esc(c.room_code)}</span>
                ${badge(c.status)}
              </div>
              <div class="search-card-title">${esc(c.tenant_name)} – Hư hại: ${fmtMoney(c.damage_fee)} · Vệ sinh: ${fmtMoney(c.external_cleaning_fee)}</div>
              <div class="search-card-sub">
                Cọc: ${fmtMoney(c.deposit_amount)} · Nợ hóa đơn: ${fmtMoney(c.unpaid_debt)} · Hoàn lại: <b>${fmtMoney(c.deposit_refund)}</b>${Number(c.tenant_owe_more) > 0 ? ` · <span style="color:#b91c1c;font-weight:700;">Khách cần bù thêm: ${fmtMoney(c.tenant_owe_more)}</span>` : ''}
                ${c.checkout_requested_by_name ? ` · Đề xuất bởi: ${esc(c.checkout_requested_by_name)}` : ''}
              </div>
              ${c.checkout_note ? `<div class="muted-sm mt-8">Ghi chú: ${esc(c.checkout_note)}</div>` : ''}
            </div>
            ${isLandlord ? `
              <div class="flex-row">
                <button type="button" class="btn btn-success" data-co-ok="${c.id}">Duyệt thanh lý</button>
                <button type="button" class="btn btn-danger" data-co-no="${c.id}">Từ chối</button>
              </div>
            ` : `<span class="muted-sm">Đang chờ Chủ trọ duyệt</span>`}
          </div>
        `).join('')}
      </div>
    </div>` : ''}

    <div class="card">
      <div class="card-title">1. Khách xin gia hạn hợp đồng (${extendRequests.length})</div>
      <div class="search-list" id="dgvGiaHanChoDuyet">
        ${extendRequests.map((c) => `
          <div class="search-card">
            <div class="search-card-main">
              <div class="search-card-title">Phòng ${esc(c.room_code)} – ${esc(c.tenant_name)}</div>
              <div class="search-card-sub">Hết hạn cũ: ${fmtDate(c.end_date)} · Xin kéo dài tới: <b>${fmtDate(c.requested_date)}</b></div>
              ${c.request_reason ? `<div class="muted-sm mt-8">Lời nhắn: ${esc(c.request_reason)}</div>` : ''}
            </div>
            <div class="flex-row">
              <input type="date" data-ext-date="${c.id}" value="${fmtDateISO(c.requested_date)}" style="width:190px;" />
              <button type="button" class="btn btn-success" data-ext-ok="${c.id}">Đồng ý gia hạn</button>
              <button type="button" class="btn btn-danger" data-ext-no="${c.id}">Từ chối</button>
            </div>
          </div>
        `).join('') || UI.empty('calendar', 'Không có yêu cầu gia hạn nào chờ xử lý', 'Khi khách gửi yêu cầu gia hạn, bạn sẽ duyệt tại đây.')}
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-title">2. Thanh lý trả phòng & Hoàn cọc</div>
        <form id="frmCheckout" class="form-grid" style="grid-template-columns:1fr;" novalidate>
          <div class="form-row">
            <label for="cbbHopDongDangThue">Chọn phòng trả</label>
            <select id="cbbHopDongDangThue" required>
              ${checkoutCandidates.map((c) => `<option value="${c.id}" data-deposit="${Number(c.deposit_amount)}" data-debt="${Number(c.unpaid_debt_live || 0)}" data-unpaid-cnt="${Number(c.unpaid_count || 0)}" data-reconcile="${Number(c.pending_reconcile_count || 0)}">Phòng ${esc(c.room_code)} – ${esc(c.tenant_name)} (Cọc: ${fmtMoney(c.deposit_amount)}${Number(c.unpaid_debt_live) > 0 ? ', Nợ: ' + fmtMoney(c.unpaid_debt_live) : ''})</option>`).join('') || '<option value="">Không có hợp đồng sẵn sàng trả phòng</option>'}
            </select>
          </div>
          <div class="grid-2">
            <div class="form-row">
              <label for="txtPhiHuHai">Trừ tiền hư hại (đồng)</label>
              <input id="txtPhiHuHai" type="number" value="0" min="0" />
            </div>
            <div class="form-row">
              <label for="txtPhiVeSinhNgoai">Phí vệ sinh ngoài (đồng)</label>
              <input id="txtPhiVeSinhNgoai" type="number" value="0" min="0" />
            </div>
          </div>
          <div class="meter-calc-box" id="refundPreviewBox"></div>
          <div class="form-row">
            <label for="txtGhiChuKiemKe">Ghi chú kiểm kê</label>
            <textarea id="txtGhiChuKiemKe" placeholder="Ghi tình trạng phòng khi khách trả..."></textarea>
          </div>
          <div class="form-row">
            <label for="fileAnhCheckOut">Ảnh kiểm kê trả phòng (bắt buộc)</label>
            <input id="fileAnhCheckOut" type="file" accept="image/*,application/pdf" required />
          </div>
          <button id="btnThanhLyCheckOut" type="submit" class="btn btn-danger">${UI.icon('check')}<span>Thanh lý & Hoàn cọc</span></button>
        </form>
      </div>

      <div class="card">
        <div class="card-title">3. Xác nhận phòng đã dọn sạch</div>
        <form id="frmReady" class="form-grid" style="grid-template-columns:1fr;" novalidate>
          <div class="form-row">
            <label for="cbbPhongDangChuanBi">Chọn phòng đang dọn</label>
            <select id="cbbPhongDangChuanBi" required>
              ${data.preparing_rooms.map((r) => `<option value="${r.id}">Phòng ${esc(r.room_code)} – ${esc(r.room_name)} (Chờ ${r.preparing_hours || 0} giờ${Number(r.preparing_hours) > 48 ? ' – Quá 48 giờ' : ''})</option>`).join('') || '<option value="">Không có phòng nào đang dọn</option>'}
            </select>
          </div>
          <div class="form-row">
            <label for="txtGhiChuVeSinh">Ghi chú vệ sinh</label>
            <textarea id="txtGhiChuVeSinh">Đã lau dọn sạch sẽ sàn, nhà vệ sinh, bếp và điều hòa.</textarea>
          </div>
          <div class="form-row">
            <label for="fileAnhVeSinhDatChuan">Ảnh xác nhận phòng sạch (bắt buộc)</label>
            <input id="fileAnhVeSinhDatChuan" type="file" accept="image/*,application/pdf" required />
          </div>
          <button id="btnXacNhanPhongSanSang" type="submit" class="btn btn-success">${UI.icon('check')}<span>Mở lại phòng trống</span></button>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Danh sách phòng đang dọn (${data.preparing_rooms.length})</div>
      <div class="search-list" id="dgvHopDongVaPhong">
        ${data.preparing_rooms.map((r) => `
          <div class="search-card" style="${Number(r.preparing_hours) > 48 ? 'border-color:#ef4444;background:#fef2f2;' : ''}">
            <div class="search-card-main">
              <div class="search-card-title">Phòng ${esc(r.room_code)} – ${esc(r.room_name)}</div>
              <div class="search-card-sub">Đã chờ dọn: <b>${r.preparing_hours || 0} giờ</b></div>
            </div>
            ${Number(r.preparing_hours) > 48
              ? `<span class="chip chip-red">${UI.icon('alert')}<span>Quá 48 giờ</span></span>`
              : `<span class="chip chip-green">${UI.icon('check')}<span>Trong hạn</span></span>`}
          </div>
        `).join('') || UI.empty('check', 'Không có phòng nào đang chờ dọn', 'Tất cả phòng đã sẵn sàng.')}
      </div>
    </div>
  `;

  UI.dropzone(container.querySelector('#fileAnhCheckOut'), { label: 'Kéo ảnh kiểm kê trả phòng hoặc bấm để chọn' });
  UI.dropzone(container.querySelector('#fileAnhVeSinhDatChuan'), { label: 'Kéo ảnh phòng sạch sẽ hoặc bấm để chọn' });

  const selCt = container.querySelector('#cbbHopDongDangThue');
  const dmgInp = container.querySelector('#txtPhiHuHai');
  const clnInp = container.querySelector('#txtPhiVeSinhNgoai');
  const refBox = container.querySelector('#refundPreviewBox');
  const syncRefund = () => {
    const opt = selCt.selectedOptions[0];
    const dep = Number(opt?.dataset.deposit || 0);
    const debt = Number(opt?.dataset.debt || 0);
    const unpaidCnt = Number(opt?.dataset.unpaidCnt || 0);
    const reconcileCnt = Number(opt?.dataset.reconcile || 0);
    const dmg = Math.max(0, Number(dmgInp.value || 0));
    const cln = Math.max(0, Number(clnInp.value || 0));
    const totalDeduct = debt + dmg + cln;
    const refund = Math.max(0, dep - totalDeduct);
    const oweMore = Math.max(0, totalDeduct - dep);
    const needApproval = !isLandlord && (dmg + cln) > 500000;

    refBox.innerHTML = `
      <div class="flex-row" style="justify-content:space-between;">
        <span>Cọc ban đầu: <b>${fmtMoney(dep)}</b></span>
        <span>Nợ hóa đơn (${unpaidCnt}): <b style="color:${debt > 0 ? 'var(--danger)' : 'inherit'};">${fmtMoney(debt)}</b></span>
        <span>Khấu trừ: <b>${fmtMoney(dmg + cln)}</b></span>
      </div>
      <div style="border-top:1px solid var(--border);padding-top:8px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <span style="font-size:18px;font-weight:800;color:var(--success);">Hoàn lại: ${fmtMoney(refund)}</span>
        ${oweMore > 0 ? `<span style="font-size:16px;font-weight:800;color:var(--danger);">Khách cần bù thêm: ${fmtMoney(oweMore)}</span>` : ''}
      </div>
      ${reconcileCnt > 0 ? `<div style="color:#b91c1c;font-weight:700;font-size:13px;">⚠ Còn ${reconcileCnt} hóa đơn chờ đối soát biên lai — phải xử lý trước khi trả phòng.</div>` : ''}
      ${needApproval ? `<div style="color:#b45309;font-weight:700;font-size:13px;">ℹ Phí khấu trừ vượt 500.000 đ — sẽ chuyển sang Chủ trọ duyệt trước khi thanh lý.</div>` : ''}
    `;
  };
  [selCt, dmgInp, clnInp].forEach((el) => el.addEventListener('input', syncRefund));
  selCt.addEventListener('change', syncRefund);
  syncRefund();

  container.querySelectorAll('[data-co-ok]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await API.post(`/api/contracts/${btn.dataset.coOk}/checkout-approve`, { approved: true });
        UI.toast(res.message || 'Đã duyệt thanh lý.', 'ok');
        App.refreshNavBadges();
        Views.MHThanhLyTraPhong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-co-no]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await UI.confirm({ title: 'Từ chối mức khấu trừ?', message: 'Hợp đồng sẽ quay về trạng thái Đang hiệu lực.', okText: 'Từ chối', danger: true });
      if (!ok) return;
      try {
        const res = await API.post(`/api/contracts/${btn.dataset.coNo}/checkout-approve`, { approved: false, note: 'Đề nghị kiểm tra lại mức phí khấu trừ' });
        UI.toast(res.message || 'Đã từ chối đề xuất.', 'ok');
        App.refreshNavBadges();
        Views.MHThanhLyTraPhong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-ext-ok]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.extOk;
      const newEndDate = container.querySelector(`[data-ext-date="${id}"]`)?.value;
      try {
        const res = await API.post(`/api/contracts/${id}/extend`, {
          approved: true,
          new_end_date: newEndDate,
          note: 'Đồng ý gia hạn hợp đồng thuê phòng',
        });
        UI.toast(res.message || 'Đã đồng ý gia hạn.', 'ok');
        Views.MHThanhLyTraPhong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-ext-no]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.extNo;
      const ok = await UI.confirm({ title: 'Từ chối gia hạn?', message: 'Khách thuê sẽ nhận thông báo chưa thể gia hạn.', okText: 'Từ chối', danger: true });
      if (!ok) return;
      try {
        const res = await API.post(`/api/contracts/${id}/extend`, {
          approved: false,
          note: 'Chưa thể gia hạn theo ngày đề xuất',
        });
        UI.toast(res.message || 'Đã từ chối gia hạn.', 'ok');
        Views.MHThanhLyTraPhong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelector('#frmCheckout').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selCt.value) return UI.toast('Không có hợp đồng đang thuê nào.', 'err');
    const fileInp = container.querySelector('#fileAnhCheckOut');
    const f = fileInp.files[0];
    if (!f) {
      fileInp.nextElementSibling?.classList.add('invalid');
      return UI.toast('Bạn chưa chọn ảnh kiểm kê trả phòng.', 'err');
    }
    const opt = selCt.selectedOptions[0];
    const dep = Number(opt?.dataset.deposit || 0);
    const debt = Number(opt?.dataset.debt || 0);
    const dmg = Math.max(0, Number(dmgInp.value || 0));
    const cln = Math.max(0, Number(clnInp.value || 0));
    const totalDeduct = debt + dmg + cln;
    const refund = Math.max(0, dep - totalDeduct);
    const oweMore = Math.max(0, totalDeduct - dep);
    const ok = await UI.confirm({
      title: 'Xác nhận thanh lý trả phòng?',
      message: oweMore > 0
        ? `Tiền cọc không đủ cấn trừ. Hoàn cọc: 0 đ — Khách cần bù thêm: ${fmtMoney(oweMore)}.`
        : `Số tiền hoàn cọc cho khách sau khi cấn trừ nợ & phí là ${fmtMoney(refund)}.`,
      okText: 'Đồng ý thanh lý',
      danger: true,
    });
    if (!ok) return;
    const fd = new FormData();
    fd.append('damage_fee', dmgInp.value);
    fd.append('external_cleaning_fee', clnInp.value);
    fd.append('note', container.querySelector('#txtGhiChuKiemKe').value);
    fd.append('evidence', f);
    try {
      const res = await API.post(`/api/contracts/${selCt.value}/checkout`, fd);
      UI.toast(res.message || 'Đã thanh lý trả phòng.', 'ok');
      Views.MHThanhLyTraPhong(container);
    } catch (err) { UI.toast(UI.errorText(err), 'err'); }
  });

  container.querySelector('#frmReady').addEventListener('submit', async (e) => {
    e.preventDefault();
    const roomId = container.querySelector('#cbbPhongDangChuanBi').value;
    if (!roomId) return UI.toast('Không có phòng nào đang dọn.', 'err');
    const fileInp = container.querySelector('#fileAnhVeSinhDatChuan');
    const f = fileInp.files[0];
    if (!f) {
      fileInp.nextElementSibling?.classList.add('invalid');
      return UI.toast('Bạn chưa chọn ảnh phòng sạch sẽ.', 'err');
    }
    const fd = new FormData();
    fd.append('note', container.querySelector('#txtGhiChuVeSinh').value);
    fd.append('evidence', f);
    try {
      const res = await API.post(`/api/contracts/rooms/${roomId}/confirm-ready`, fd);
      UI.toast(res.message || 'Đã mở lại phòng trống.', 'ok');
      Views.MHThanhLyTraPhong(container);
    } catch (err) { UI.toast(UI.errorText(err), 'err'); }
  });
};

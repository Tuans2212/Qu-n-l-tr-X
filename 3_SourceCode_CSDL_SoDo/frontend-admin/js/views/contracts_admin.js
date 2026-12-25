// Website 2: Tiếp khách & chuyển HĐ (Quản lý), Ký HĐ / Hồ sơ đã ký & Hạn HĐ / Thanh lý (Chủ trọ)

window.Views = window.Views || {};

// Quản lý tầng: Tiếp khách đặt xem, chốt chuyển thẳng Chủ trọ ký, dọn phòng & lương
Views.MHXuLyYeuCauKhach = async function (container) {
  const data = await API.get('/api/staff/floor-requests');
  const flLabel = data.floor ? `Tầng ${data.floor}` : 'Tất cả tầng';
  const activeBookings = data.bookings.filter((b) => ['CHO_DUYET', 'KHACH_CHOT_PHONG'].includes(b.status));
  const waitingStamp = data.bookings.filter((b) => b.status === 'CHO_CHU_DONG_DAU');
  const todayISO = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const nextYearISO = new Date(Date.now() + 368 * 86400000).toISOString().slice(0, 10);

  const openTransferModal = (bk) => {
    const bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.innerHTML = `
      <div class="modal-panel modal-md" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">Chuyển hợp đồng phòng ${esc(bk.room_code)} sang Chủ trọ ký</h2>
            <div class="muted-sm">Khách hàng: <b>${esc(bk.guest_name)}</b> (${esc(bk.guest_phone)}) ${bk.tenant_has_cccd ? '· Đã có sẵn CCCD từ đăng ký' : ''}</div>
          </div>
          <button type="button" class="btn btn-outline" data-close-tr>Đóng</button>
        </div>
        <form id="frmTransfer" class="modal-body-scroll">
          ${bk.tenant_has_cccd ? `<div class="impact-note">Hệ thống sẽ tự động đính kèm <b>CCCD đã mã hóa</b> từ tài khoản khách đăng ký sang Chủ trọ đối chiếu.</div>` : `<div class="form-row"><label>Số CCCD bổ sung (9–12 số)</label><input name="cccd" required pattern="\\d{9,12}" placeholder="Nhập CCCD khách hàng" /></div>`}
          <div class="grid-2" style="gap:10px;">
            <div class="form-row"><label>Ngày bắt đầu thuê</label><input type="date" name="start_date" value="${todayISO}" required /></div>
            <div class="form-row"><label>Ngày kết thúc hợp đồng</label><input type="date" name="end_date" value="${nextYearISO}" required /></div>
          </div>
          <div class="form-row"><label>Tiền đặt cọc đề xuất (đồng)</label><input type="number" name="deposit_amount" value="${Number(bk.base_rent)}" min="0" required /></div>
          <div class="form-row"><label>Địa chỉ thường trú</label><input type="text" name="permanent_address" value="Đã đối chiếu CCCD khi xem phòng trực tiếp" required /></div>
          <div class="form-row"><label>Ghi chú gửi Chủ trọ</label><textarea name="note" placeholder="Ví dụ: Khách đã xem phòng, đồng ý giá và cọc...">${esc(bk.viewing_note || 'Khách đã xem trực tiếp và đồng ý chốt thuê phòng.')}</textarea></div>
          <div class="flex-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline" data-close-tr>Hủy</button>
            <button type="submit" class="btn btn-success">${UI.icon('check')}<span>Chuyển Chủ trọ ký</span></button>
          </div>
        </form>
      </div>
    `;
    const close = () => bd.remove();
    bd.querySelectorAll('[data-close-tr]').forEach((b) => b.addEventListener('click', close));
    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    bd.querySelector('#frmTransfer').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      try {
        const res = await API.post(`/api/bookings/${bk.id}/transfer-to-landlord`, payload);
        UI.toast(res.message, 'ok');
        close();
        Views.MHXuLyYeuCauKhach(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
    document.body.appendChild(bd);
  };

  container.innerHTML = `
    <div class="card">
      <div class="card-title">1. Tiếp khách &amp; Chuyển hợp đồng cho Chủ trọ ký – ${esc(flLabel)} (${activeBookings.length})</div>
      <div class="search-list">
        ${activeBookings.map((b) => `
          <div class="search-card">
            <div class="search-card-main">
              <div class="flex-row" style="gap:8px;margin-bottom:4px;">
                <span class="chip chip-gray">Phòng ${esc(b.room_code)}</span>
                ${badge(b.status)}
                ${b.tenant_has_cccd ? `<span class="chip chip-green">Đã có CCCD</span>` : `<span class="chip chip-red">Chưa có CCCD</span>`}
              </div>
              <div class="search-card-title">${esc(b.guest_name)} – ${esc(b.guest_phone)}</div>
              <div class="search-card-sub">Ngày hẹn xem: <b>${fmtDate(b.visit_date)}</b> · Giá thuê: <b>${fmtMoney(b.base_rent)}/tháng</b>${b.note ? ` · ${esc(b.note)}` : ''}</div>
            </div>
            <div class="flex-row">
              <button type="button" class="btn btn-success" data-transfer-bk="${b.id}">${UI.icon('check')}<span>Khách chốt → Chuyển Chủ trọ ký</span></button>
              ${b.status === 'CHO_DUYET' ? `
                <button type="button" class="btn btn-outline" data-view-ok="${b.id}" data-room="${esc(b.room_code)}">Để khách tự bổ sung</button>
                <button type="button" class="btn btn-danger" data-view-no="${b.id}" data-name="${esc(b.guest_name)}">Không chốt</button>
              ` : ''}
            </div>
          </div>
        `).join('') || UI.empty('calendar', `Không có khách chờ tiếp ở ${flLabel}`, 'Khi khách đăng ký và hẹn xem phòng tầng này, thông tin sẽ hiện tại đây.')}
        ${waitingStamp.length ? `
          <div style="border-top:1px solid var(--border);padding-top:10px;margin-top:6px;">
            <div class="muted-sm" style="font-weight:700;margin-bottom:6px;">Đã chuyển lên Chủ trọ chờ ký (${waitingStamp.length})</div>
            ${waitingStamp.map((b) => `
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
        <div class="card-title">3. Sơ đồ ${data.rooms.length} phòng – ${esc(flLabel)}</div>
        <div class="floor-grid-dense" style="gap:10px;">
          ${data.rooms.map((r) => `
            <div class="profile-kv" style="display:flex;flex-direction:column;gap:6px;">
              ${r.public_image_url ? `<img src="${esc(r.public_image_url)}" alt="${esc(r.room_code)}" style="width:100%;height:90px;object-fit:cover;border-radius:8px;" />` : ''}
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

  container.querySelectorAll('[data-transfer-bk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bk = data.bookings.find((x) => String(x.id) === btn.dataset.transferBk);
      if (bk) openTransferModal(bk);
    });
  });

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

// Chủ trọ: Ký & đóng dấu hợp đồng sau khi Quản lý chuyển lên (+ lập trực tiếp khi cần)
Views.MHLapHopDong = async function (container) {
  const data = await API.get('/api/contracts/bookings');
  const pendingStamp = data.bookings.filter((b) => b.status === 'CHO_CHU_DONG_DAU');
  const pendingBookings = data.bookings.filter((b) => ['CHO_DUYET', 'KHACH_CHOT_PHONG'].includes(b.status));

  container.innerHTML = `
    <div class="card ${pendingStamp.length ? 'card-alert' : ''}">
      <div class="card-title">1. Hồ sơ Quản lý chuyển lên chờ Chủ trọ ký &amp; đóng dấu (${pendingStamp.length})</div>
      <div class="search-list">
        ${pendingStamp.map((b) => {
          const info = b.tenant_info_json || {};
          const dep = Number(info.deposit_amount ?? b.base_rent);
          return `
            <div class="search-card">
              <div class="search-card-main">
                <div class="flex-row" style="gap:8px;margin-bottom:4px;">
                  <span class="chip chip-gray">Phòng ${esc(b.room_code)} (Tầng ${b.floor})</span>
                  ${badge(b.status)}
                  ${b.assigned_staff_name ? `<span class="chip chip-blue">QL: ${esc(b.assigned_staff_name)}</span>` : ''}
                </div>
                <div class="search-card-title">${esc(info.full_name || b.guest_name)} – CCCD: <span data-cccd-text="${b.id}">${esc(info.cccd || '—')}</span> ${info.cccd ? `<button type="button" class="btn btn-outline" style="min-height:26px;padding:2px 8px;font-size:12px;vertical-align:middle;" data-reveal-cccd="${b.id}">Xem đủ</button>` : ''} – SĐT: ${esc(info.phone || b.guest_phone)}</div>
                <div class="search-card-sub">
                  Địa chỉ: ${esc(info.permanent_address || '—')} · Thời hạn: <b>${fmtDate(info.start_date)} → ${fmtDate(info.end_date)}</b> · Giá thuê: <b>${fmtMoney(b.base_rent)}/tháng</b>
                </div>
                ${info.note ? `<div class="muted-sm mt-8">Ghi chú từ Quản lý: ${esc(info.note)}</div>` : ''}
              </div>
              <div class="flex-row">
                <input type="number" data-stamp-dep="${b.id}" value="${dep}" style="width:150px;" title="Tiền đặt cọc" />
                <button type="button" class="btn btn-success" data-stamp-ok="${b.id}">${UI.icon('check')}<span>Ký &amp; Đóng dấu</span></button>
                <button type="button" class="btn btn-danger" data-stamp-no="${b.id}">Từ chối</button>
              </div>
            </div>
          `;
        }).join('') || UI.empty('contract', 'Không có hồ sơ nào chờ Chủ trọ ký', 'Khi Quản lý tiếp khách chốt phòng và chuyển lên, hồ sơ sẽ hiện ở đây.')}
      </div>
    </div>

    <div class="card">
      <div class="card-title">2. Lịch khách hẹn xem đang do Quản lý tiếp đón (${pendingBookings.length})</div>
      <div class="search-list">
        ${pendingBookings.map((b) => `
          <div class="search-card">
            <div class="search-card-main">
              <div class="flex-row" style="gap:8px;margin-bottom:4px;">
                <span class="chip chip-gray">Phòng ${esc(b.room_code)} (Tầng ${b.floor})</span>
                ${badge(b.status)}
              </div>
              <div class="search-card-title">${esc(b.guest_name)} – ${esc(b.guest_phone)}</div>
              <div class="search-card-sub">Hẹn xem: ${fmtDate(b.visit_date)}${b.assigned_staff_name ? ` · Quản lý phụ trách: <b>${esc(b.assigned_staff_name)}</b>` : ''}</div>
            </div>
            <div class="flex-row">
              <button type="button" class="btn btn-danger" data-reject="${b.id}" data-name="${esc(b.guest_name)}">Từ chối</button>
            </div>
          </div>
        `).join('') || UI.empty('calendar', 'Hiện không có lịch hẹn nào đang chờ dẫn xem', '')}
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>3. Danh sách nhanh hợp đồng (${data.contracts.length})</span>
        <button type="button" id="btnGoSignedContracts" class="btn btn-primary">Mở quản lý Hồ sơ đã ký &amp; Hạn HĐ</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Mã HĐ</th><th>Phòng</th><th>Khách thuê</th><th>Thời hạn</th><th>Còn lại</th><th>Trạng thái</th></tr></thead>
          <tbody>
            ${data.contracts.slice(0, 8).map((c) => {
              const rem = fmtDaysRemaining(c.days_remaining, c.status);
              return `
                <tr>
                  <td><b>${esc(c.contract_code)}</b></td>
                  <td>Phòng ${esc(c.room_code)}</td>
                  <td>${esc(c.tenant_name)}</td>
                  <td>${fmtDate(c.start_date)} → ${fmtDate(c.end_date)}</td>
                  <td><span class="chip ${rem.cls}">${esc(rem.label)}</span></td>
                  <td>${badge(c.status)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#btnGoSignedContracts')?.addEventListener('click', () => App.navigate('MHHoSoHopDong'));

  container.querySelectorAll('[data-stamp-ok]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.stampOk;
      const dep = container.querySelector(`[data-stamp-dep="${id}"]`)?.value || 0;
      const ok = await UI.confirm({
        title: 'Ký & Đóng dấu xác nhận hợp đồng?',
        message: `Hợp đồng sẽ chính thức có hiệu lực với tiền đặt cọc ${fmtMoney(dep)}.`,
        okText: 'Ký & Đóng dấu ngay',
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
        const res = await API.post(`/api/bookings/${btn.dataset.stampNo}/landlord-stamp`, fd);
        UI.toast(res.message, 'ok');
        Views.MHLapHopDong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-reject]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await UI.confirm({
        title: 'Từ chối lịch hẹn xem phòng?',
        message: `Hủy lịch của "${btn.dataset.name}" và mở lại phòng trống?`,
        okText: 'Đồng ý hủy',
        danger: true,
      });
      if (!ok) return;
      try {
        await API.post(`/api/contracts/bookings/${btn.dataset.reject}/reject`, { note: 'Chủ trọ từ chối giữ chỗ' });
        UI.toast('Đã hủy giữ chỗ và mở lại phòng trống.', 'ok');
        Views.MHLapHopDong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });
};

// Chủ trọ: Quản lý hồ sơ đã ký & xem còn bao lâu hết hạn
Views.MHHoSoHopDong = async function (container) {
  const data = await API.get('/api/contracts/signed');
  let filter = 'ALL';
  let search = '';

  const render = () => {
    const q = search.trim().toLowerCase();
    const list = data.contracts.filter((c) => {
      if (filter === 'ACTIVE' && c.status === 'TERMINATED') return false;
      if (filter === 'EXP30' && c.expiry_status !== 'EXPIRING_30' && c.expiry_status !== 'EXPIRED') return false;
      if (filter === 'EXP60' && !['EXPIRING_30', 'EXPIRING_60', 'EXPIRED'].includes(c.expiry_status)) return false;
      if (filter === 'TERMINATED' && c.status !== 'TERMINATED') return false;
      if (q) {
        const hay = `${c.contract_code} ${c.room_code} ${c.tenant_name} ${c.tenant_phone || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const s = data.summary;
    container.innerHTML = `
      <div class="grid-4">
        <div class="stat-box primary clickable" data-cf-filter="ACTIVE">
          <div class="stat-label">Đang hiệu lực</div>
          <div class="stat-value">${s.active} hợp đồng</div>
          <div class="stat-sub">Tổng đã ký: ${s.total} hồ sơ</div>
        </div>
        <div class="stat-box danger clickable" data-cf-filter="EXP30">
          <div class="stat-label">Sắp hết hạn (≤ 30 ngày)</div>
          <div class="stat-value">${s.expiring_30 + s.expired} hợp đồng</div>
          <div class="stat-sub">Cần liên hệ gia hạn hoặc tìm khách</div>
        </div>
        <div class="stat-box clickable" data-cf-filter="EXP60">
          <div class="stat-label">Sắp hết hạn (≤ 60 ngày)</div>
          <div class="stat-value">${s.expiring_30 + s.expiring_60 + s.expired} hợp đồng</div>
          <div class="stat-sub">Cần theo dõi sớm</div>
        </div>
        <div class="stat-box clickable" data-cf-filter="TERMINATED">
          <div class="stat-label">Đã thanh lý</div>
          <div class="stat-value">${s.terminated} hợp đồng</div>
          <div class="stat-sub">Lưu trữ kiểm toán đầy đủ</div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">
          <span>Danh sách hồ sơ hợp đồng đã ký (${list.length})</span>
          <input id="txtSearchContract" type="text" placeholder="Tìm mã HĐ, phòng, tên khách..." value="${esc(search)}" style="width:280px;" />
        </div>
        <div class="filter-chips" style="margin-bottom:14px;">
          ${[
            ['ALL', `Tất cả (${s.total})`],
            ['ACTIVE', `Đang hiệu lực (${s.active})`],
            ['EXP30', `Hết hạn ≤30 ngày (${s.expiring_30 + s.expired})`],
            ['EXP60', `Hết hạn ≤60 ngày (${s.expiring_30 + s.expiring_60 + s.expired})`],
            ['TERMINATED', `Đã thanh lý (${s.terminated})`],
          ].map(([k, lbl]) => `<button type="button" class="filter-chip ${filter === k ? 'active' : ''}" data-cf-filter="${k}">${esc(lbl)}</button>`).join('')}
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã HĐ / Phòng</th>
                <th>Khách thuê &amp; CCCD</th>
                <th>Ngày ký → Hết hạn</th>
                <th>Còn bao lâu hết hạn</th>
                <th>Giá thuê / Cọc</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((c) => {
                const rem = fmtDaysRemaining(c.days_remaining, c.status);
                return `
                  <tr>
                    <td>
                      <b>${esc(c.contract_code)}</b>
                      <div class="muted-sm">Phòng ${esc(c.room_code)} · Tầng ${c.floor || '—'}</div>
                    </td>
                    <td>
                      <b>${esc(c.tenant_name)}</b>
                      <div class="muted-sm">${esc(c.tenant_phone || '—')}</div>
                      <div class="muted-sm">CCCD: <span data-ct-cccd="${c.id}">${esc(c.tenant_cccd || '—')}</span> ${c.tenant_cccd ? `<button type="button" class="btn btn-outline" style="min-height:22px;padding:1px 6px;font-size:11px;" data-reveal-ct="${c.id}">Xem đủ</button>` : ''}</div>
                    </td>
                    <td>
                      <div>${fmtDate(c.start_date)} → <b>${fmtDate(c.end_date)}</b></div>
                      <div class="muted-sm">QL phụ trách: ${esc(c.staff_name || '—')}</div>
                    </td>
                    <td><span class="chip ${rem.cls}">${esc(rem.label)}</span></td>
                    <td>
                      <b>${fmtMoney(c.monthly_rent)}</b>
                      <div class="muted-sm">Cọc: ${fmtMoney(c.deposit_amount)}</div>
                    </td>
                    <td>${badge(c.status)}</td>
                    <td>
                      <button type="button" class="btn btn-outline" style="min-height:34px;padding:4px 10px;font-size:13px;" data-inspect-ct="${c.id}">${UI.icon('eye')}<span>Xem hồ sơ</span></button>
                    </td>
                  </tr>
                `;
              }).join('') || `<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted);">Không tìm thấy hợp đồng nào phù hợp.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-cf-filter]').forEach((el) => {
      el.addEventListener('click', () => { filter = el.dataset.cfFilter; render(); });
    });
    const sInp = container.querySelector('#txtSearchContract');
    sInp.addEventListener('input', () => {
      search = sInp.value;
      const pos = sInp.selectionStart;
      render();
      const again = container.querySelector('#txtSearchContract');
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    });
    container.querySelectorAll('[data-inspect-ct]').forEach((b) => {
      b.addEventListener('click', () => App.openInspector('contract', b.dataset.inspectCt));
    });
    container.querySelectorAll('[data-reveal-ct]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.revealCt;
        const span = container.querySelector(`[data-ct-cccd="${id}"]`);
        try {
          btn.disabled = true;
          const res = await API.get(`/api/contracts/${id}/cccd`);
          if (span) span.textContent = res.cccd;
          btn.textContent = 'Đã hiện';
        } catch (err) {
          btn.disabled = false;
          UI.toast(UI.errorText(err), 'err');
        }
      });
    });
  };

  render();
};

// Chủ trọ: Gia hạn hợp đồng & Thanh lý trả phòng
Views.MHThanhLyTraPhong = async function (container) {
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
              </div>
            </div>
            <div class="flex-row">
              <button type="button" class="btn btn-success" data-co-ok="${c.id}">Duyệt thanh lý</button>
              <button type="button" class="btn btn-danger" data-co-no="${c.id}">Từ chối</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>` : ''}

    <div class="card">
      <div class="card-title">1. Khách xin gia hạn hợp đồng (${extendRequests.length})</div>
      <div class="search-list">
        ${extendRequests.map((c) => `
          <div class="search-card">
            <div class="search-card-main">
              <div class="search-card-title">Phòng ${esc(c.room_code)} – ${esc(c.tenant_name)}</div>
              <div class="search-card-sub">Hết hạn cũ: ${fmtDate(c.end_date)} · Xin kéo dài tới: <b>${fmtDate(c.requested_date)}</b></div>
              ${c.request_reason ? `<div class="muted-sm mt-8">Lời nhắn: ${esc(c.request_reason)}</div>` : ''}
            </div>
            <div class="flex-row">
              <input type="date" data-ext-date="${c.id}" value="${fmtDateISO(c.requested_date)}" style="width:180px;" />
              <button type="button" class="btn btn-success" data-ext-ok="${c.id}">Đồng ý gia hạn</button>
              <button type="button" class="btn btn-danger" data-ext-no="${c.id}">Từ chối</button>
            </div>
          </div>
        `).join('') || UI.empty('calendar', 'Không có yêu cầu gia hạn nào chờ duyệt', '')}
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-title">2. Thanh lý trả phòng &amp; Hoàn cọc</div>
        <form id="frmCheckout" class="form-grid" style="grid-template-columns:1fr;" novalidate>
          <div class="form-row">
            <label for="cbbHopDongDangThue">Chọn phòng trả</label>
            <select id="cbbHopDongDangThue" required>
              ${checkoutCandidates.map((c) => `<option value="${c.id}" data-deposit="${Number(c.deposit_amount)}" data-debt="${Number(c.unpaid_debt_live || 0)}" data-unpaid-cnt="${Number(c.unpaid_count || 0)}" data-reconcile="${Number(c.pending_reconcile_count || 0)}">Phòng ${esc(c.room_code)} – ${esc(c.tenant_name)} (Cọc: ${fmtMoney(c.deposit_amount)}${Number(c.unpaid_debt_live) > 0 ? ', Nợ: ' + fmtMoney(c.unpaid_debt_live) : ''})</option>`).join('') || '<option value="">Không có hợp đồng sẵn sàng trả phòng</option>'}
            </select>
          </div>
          <div class="grid-2">
            <div class="form-row"><label for="txtPhiHuHai">Trừ tiền hư hại (đồng)</label><input id="txtPhiHuHai" type="number" value="0" min="0" /></div>
            <div class="form-row"><label for="txtPhiVeSinhNgoai">Phí vệ sinh ngoài (đồng)</label><input id="txtPhiVeSinhNgoai" type="number" value="0" min="0" /></div>
          </div>
          <div class="meter-calc-box" id="refundPreviewBox"></div>
          <div class="form-row"><label for="txtGhiChuKiemKe">Ghi chú kiểm kê</label><textarea id="txtGhiChuKiemKe" placeholder="Ghi tình trạng phòng khi khách trả..."></textarea></div>
          <div class="form-row"><label for="fileAnhCheckOut">Ảnh kiểm kê trả phòng (bắt buộc)</label><input id="fileAnhCheckOut" type="file" accept="image/*,application/pdf" required /></div>
          <button id="btnThanhLyCheckOut" type="submit" class="btn btn-danger">${UI.icon('check')}<span>Thanh lý &amp; Hoàn cọc</span></button>
        </form>
      </div>

      <div class="card">
        <div class="card-title">3. Xác nhận phòng đã dọn sạch (${data.preparing_rooms.length})</div>
        <form id="frmReady" class="form-grid" style="grid-template-columns:1fr;" novalidate>
          <div class="form-row">
            <label for="cbbPhongDangChuanBi">Chọn phòng đang dọn</label>
            <select id="cbbPhongDangChuanBi" required>
              ${data.preparing_rooms.map((r) => `<option value="${r.id}">Phòng ${esc(r.room_code)} – ${esc(r.room_name)} (Chờ ${r.preparing_hours || 0} giờ)</option>`).join('') || '<option value="">Không có phòng nào đang dọn</option>'}
            </select>
          </div>
          <div class="form-row"><label for="txtGhiChuVeSinh">Ghi chú vệ sinh</label><textarea id="txtGhiChuVeSinh">Đã lau dọn sạch sẽ sàn, nhà vệ sinh, bếp và điều hòa.</textarea></div>
          <div class="form-row"><label for="fileAnhVeSinhDatChuan">Ảnh xác nhận phòng sạch (bắt buộc)</label><input id="fileAnhVeSinhDatChuan" type="file" accept="image/*,application/pdf" required /></div>
          <button id="btnXacNhanPhongSanSang" type="submit" class="btn btn-success">${UI.icon('check')}<span>Mở lại phòng trống</span></button>
        </form>
      </div>
    </div>
  `;

  UI.dropzone(container.querySelector('#fileAnhCheckOut'), { label: 'Kéo ảnh kiểm kê trả phòng hoặc bấm chọn' });
  UI.dropzone(container.querySelector('#fileAnhVeSinhDatChuan'), { label: 'Kéo ảnh phòng đã dọn sạch hoặc bấm chọn' });

  const selCt = container.querySelector('#cbbHopDongDangThue');
  const inpDmg = container.querySelector('#txtPhiHuHai');
  const inpCln = container.querySelector('#txtPhiVeSinhNgoai');
  const box = container.querySelector('#refundPreviewBox');
  const updatePreview = () => {
    const opt = selCt?.selectedOptions?.[0];
    if (!opt || !opt.value) { box.innerHTML = 'Không có phòng để tính hoàn cọc.'; return; }
    const dep = Number(opt.dataset.deposit || 0);
    const debt = Number(opt.dataset.debt || 0);
    const dmg = Number(inpDmg.value || 0);
    const cln = Number(inpCln.value || 0);
    const ded = debt + dmg + cln;
    const refund = Math.max(0, dep - ded);
    const owe = Math.max(0, ded - dep);
    box.innerHTML = `
      <div>Cọc: <b>${fmtMoney(dep)}</b> · Nợ HĐ: <b>${fmtMoney(debt)}</b> · Khấu trừ: <b>${fmtMoney(dmg + cln)}</b></div>
      <div style="margin-top:6px;font-size:18px;font-weight:800;color:${owe > 0 ? '#b91c1c' : '#047857'};">
        ${owe > 0 ? `Khách cần bù thêm: ${fmtMoney(owe)}` : `Hoàn lại cho khách: ${fmtMoney(refund)}`}
      </div>
    `;
  };
  [selCt, inpDmg, inpCln].forEach((el) => el?.addEventListener('input', updatePreview));
  updatePreview();

  container.querySelectorAll('[data-co-ok]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        const res = await API.post(`/api/contracts/${b.dataset.coOk}/checkout-approve`, { approved: true });
        UI.toast(res.message, 'ok');
        Views.MHThanhLyTraPhong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });
  container.querySelectorAll('[data-co-no]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        const res = await API.post(`/api/contracts/${b.dataset.coNo}/checkout-approve`, { approved: false });
        UI.toast(res.message, 'ok');
        Views.MHThanhLyTraPhong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });
  container.querySelectorAll('[data-ext-ok]').forEach((b) => {
    b.addEventListener('click', async () => {
      const dt = container.querySelector(`[data-ext-date="${b.dataset.extOk}"]`).value;
      try {
        const res = await API.post(`/api/contracts/${b.dataset.extOk}/extend`, { approved: true, new_end_date: dt });
        UI.toast(res.message, 'ok');
        Views.MHThanhLyTraPhong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });
  container.querySelectorAll('[data-ext-no]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        const res = await API.post(`/api/contracts/${b.dataset.extNo}/extend`, { approved: false });
        UI.toast(res.message, 'ok');
        Views.MHThanhLyTraPhong(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelector('#frmCheckout').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = container.querySelector('#fileAnhCheckOut').files[0];
    if (!f) return UI.toast('Vui lòng đính kèm ảnh kiểm kê trả phòng.', 'err');
    const fd = new FormData();
    fd.append('damage_fee', inpDmg.value || 0);
    fd.append('external_cleaning_fee', inpCln.value || 0);
    fd.append('note', container.querySelector('#txtGhiChuKiemKe').value);
    fd.append('evidence', f);
    try {
      const res = await API.post(`/api/contracts/${selCt.value}/checkout`, fd);
      UI.toast(res.message, 'ok');
      Views.MHThanhLyTraPhong(container);
    } catch (err) { UI.toast(UI.errorText(err), 'err'); }
  });

  container.querySelector('#frmReady').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = container.querySelector('#fileAnhVeSinhDatChuan').files[0];
    if (!f) return UI.toast('Vui lòng đính kèm ảnh phòng sạch.', 'err');
    const fd = new FormData();
    fd.append('note', container.querySelector('#txtGhiChuVeSinh').value);
    fd.append('evidence', f);
    try {
      const res = await API.post(`/api/contracts/rooms/${container.querySelector('#cbbPhongDangChuanBi').value}/confirm-ready`, fd);
      UI.toast(res.message, 'ok');
      Views.MHThanhLyTraPhong(container);
    } catch (err) { UI.toast(UI.errorText(err), 'err'); }
  });
};

// Website 2: Sổ Thu – Chi vận hành, Ghi điện nước & Thu tiền phòng

window.Views = window.Views || {};

// Sổ Thu – Chi vận hành (Quản lý lập phiếu & theo dõi tầng mình; Chủ trọ xem toàn bộ)
Views.MHQuanLyThuChi = async function (container) {
  const isLandlord = App.user?.role === 'landlord';
  let month = new Date().toISOString().slice(0, 7);
  let entryType = 'ALL';
  let floorFilter = '';

  const load = async () => {
    const qs = new URLSearchParams();
    if (month) qs.set('month', month);
    if (entryType !== 'ALL') qs.set('entry_type', entryType);
    if (isLandlord && floorFilter) qs.set('floor', floorFilter);
    const data = await API.get(`/api/cashflow?${qs.toString()}`);
    const s = data.summary;

    container.innerHTML = `
      <div class="grid-4">
        <div class="stat-box success">
          <div class="stat-label">Thu vận hành (Sổ)</div>
          <div class="stat-value">${fmtMoney(s.total_thu)}</div>
          <div class="stat-sub">${s.count_thu} phiếu Thu</div>
        </div>
        <div class="stat-box danger">
          <div class="stat-label">Chi vận hành (Sổ)</div>
          <div class="stat-value">${fmtMoney(s.total_chi)}</div>
          <div class="stat-sub">${s.count_chi} phiếu Chi</div>
        </div>
        <div class="stat-box primary">
          <div class="stat-label">Chênh lệch Thu – Chi</div>
          <div class="stat-value">${fmtMoney(s.balance)}</div>
          <div class="stat-sub">${month ? `Tháng ${esc(month)}` : 'Toàn bộ'}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Tiền phòng đã thu (HĐ)</div>
          <div class="stat-value">${fmtMoney(s.invoice_revenue)}</div>
          <div class="stat-sub">Tổng thu gộp: <b>${fmtMoney(s.combined_income)}</b></div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Lập phiếu Thu / Chi vận hành mới ${data.floor ? `(Tầng ${data.floor})` : ''}</div>
        <form id="frmCashflow" class="form-grid" novalidate>
          <div class="form-row">
            <label for="cfType">Loại phiếu *</label>
            <select id="cfType">
              <option value="THU">Phiếu THU (tiền vào)</option>
              <option value="CHI">Phiếu CHI (tiền ra)</option>
            </select>
          </div>
          <div class="form-row">
            <label for="cfCategory">Danh mục *</label>
            <select id="cfCategory">
              <option value="Phí giữ xe phát sinh">Phí giữ xe phát sinh</option>
              <option value="Thu tiền cọc giữ phòng">Thu tiền cọc giữ phòng</option>
              <option value="Phí dịch vụ khác">Phí dịch vụ khác</option>
              <option value="Thu khác">Thu khác</option>
              <option value="Vật tư vệ sinh">Vật tư vệ sinh</option>
              <option value="Điện nước chung">Điện nước chung</option>
              <option value="Internet tòa nhà">Internet tòa nhà</option>
              <option value="Bảo dưỡng chung">Bảo dưỡng chung</option>
              <option value="Chi khác">Chi khác</option>
            </select>
          </div>
          <div class="form-row">
            <label for="cfTitle">Nội dung phiếu *</label>
            <input id="cfTitle" type="text" placeholder="Ví dụ: Mua bóng đèn hành lang tầng 1" required />
          </div>
          <div class="form-row">
            <label for="cfAmount">Số tiền (đồng) *</label>
            <input id="cfAmount" type="number" min="1000" step="1000" placeholder="Ví dụ: 250000" required />
            <div id="cfAmountFmt" class="muted-sm"></div>
          </div>
          <div class="form-row">
            <label for="cfMethod">Hình thức</label>
            <select id="cfMethod">
              <option value="CASH">Tiền mặt</option>
              <option value="ONLINE">Chuyển khoản Online</option>
            </select>
          </div>
          <div class="form-row">
            <label for="cfDate">Ngày chứng từ *</label>
            <input id="cfDate" type="date" value="${new Date().toISOString().slice(0, 10)}" required />
          </div>
          <div class="form-row">
            <label for="cfRoom">Phòng liên quan (tùy chọn)</label>
            <select id="cfRoom">
              <option value="">Chung toàn tầng / tòa nhà</option>
              ${(data.rooms || []).map((r) => `<option value="${r.id}">${esc(r.room_code)} – Tầng ${r.floor}</option>`).join('')}
            </select>
          </div>
          <div class="form-row">
            <label for="cfNote">Ghi chú</label>
            <input id="cfNote" type="text" placeholder="Thông tin người nộp/nhận tiền..." />
          </div>
          <div class="form-row full">
            <label for="cfEvidence">Ảnh hóa đơn / chứng từ (tùy chọn)</label>
            <input id="cfEvidence" type="file" accept="image/*,application/pdf" />
          </div>
          <div class="form-row full">
            <button type="submit" class="btn btn-success">${UI.icon('check')}<span>Lưu phiếu Thu / Chi</span></button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-title">
          <span>Lịch sử Sổ Thu – Chi (${data.entries.length})</span>
          <div class="flex-row">
            <input id="cfFilterMonth" type="month" value="${esc(month)}" style="width:160px;" />
            <select id="cfFilterType" style="width:140px;">
              <option value="ALL" ${entryType === 'ALL' ? 'selected' : ''}>Tất cả</option>
              <option value="THU" ${entryType === 'THU' ? 'selected' : ''}>Chỉ Thu</option>
              <option value="CHI" ${entryType === 'CHI' ? 'selected' : ''}>Chỉ Chi</option>
            </select>
            ${isLandlord ? `
              <select id="cfFilterFloor" style="width:140px;">
                <option value="">Mọi tầng</option>
                ${[1, 2, 3, 4].map((fl) => `<option value="${fl}" ${String(floorFilter) === String(fl) ? 'selected' : ''}>Tầng ${fl}</option>`).join('')}
              </select>
            ` : ''}
            <button type="button" id="cfClearMonth" class="btn btn-outline" style="min-height:36px;">Xem mọi tháng</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã phiếu</th><th>Loại</th><th>Nội dung &amp; Danh mục</th><th>Phòng / Tầng</th><th>Ngày</th><th>Hình thức</th><th>Số tiền</th><th>Người lập</th><th>Chứng từ</th></tr></thead>
            <tbody>
              ${data.entries.map((e) => `
                <tr>
                  <td><b>${esc(e.entry_code)}</b></td>
                  <td><span class="chip ${e.entry_type === 'THU' ? 'chip-green' : 'chip-red'}">${e.entry_type === 'THU' ? 'THU' : 'CHI'}</span></td>
                  <td>
                    <b>${esc(e.title)}</b>
                    <div class="muted-sm">${esc(e.category)}${e.note ? ` · ${esc(e.note)}` : ''}</div>
                  </td>
                  <td>${e.room_code ? `Phòng ${esc(e.room_code)}` : (e.floor ? `Tầng ${e.floor}` : 'Toàn nhà')}</td>
                  <td>${fmtDate(e.entry_date)}</td>
                  <td>${e.payment_method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'}</td>
                  <td class="${e.entry_type === 'THU' ? 'cf-type-thu' : 'cf-type-chi'}">${e.entry_type === 'THU' ? '+' : '−'}${fmtMoney(e.amount)}</td>
                  <td>${esc(e.created_by_name)}</td>
                  <td>${e.evidence_url ? `<button type="button" class="btn btn-outline" style="min-height:30px;padding:2px 8px;font-size:12px;" data-lb="${esc(e.evidence_url)}" data-cap="${esc(e.entry_code)}">Xem ảnh</button>` : '—'}</td>
                </tr>
              `).join('') || `<tr><td colspan="9" style="text-align:center;padding:22px;color:var(--muted);">Chưa có phiếu Thu/Chi nào trong khoảng lọc này.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    UI.dropzone(container.querySelector('#cfEvidence'), { label: 'Kéo ảnh hóa đơn/chứng từ hoặc bấm chọn (tùy chọn)' });
    UI.moneyInput(container.querySelector('#cfAmount'), container.querySelector('#cfAmountFmt'));

    container.querySelectorAll('[data-lb]').forEach((b) => {
      b.addEventListener('click', () => UI.openImageLightbox(b.dataset.lb, b.dataset.cap));
    });
    container.querySelector('#cfFilterMonth').addEventListener('change', (e) => { month = e.target.value; load(); });
    container.querySelector('#cfFilterType').addEventListener('change', (e) => { entryType = e.target.value; load(); });
    container.querySelector('#cfFilterFloor')?.addEventListener('change', (e) => { floorFilter = e.target.value; load(); });
    container.querySelector('#cfClearMonth').addEventListener('click', () => { month = ''; load(); });

    container.querySelector('#frmCashflow').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = container.querySelector('#cfTitle').value.trim();
      const amount = Number(container.querySelector('#cfAmount').value || 0);
      if (title.length < 3) return UI.toast('Vui lòng nhập nội dung phiếu.', 'err');
      if (amount <= 0) return UI.toast('Số tiền phải lớn hơn 0.', 'err');
      const fd = new FormData();
      fd.append('entry_type', container.querySelector('#cfType').value);
      fd.append('category', container.querySelector('#cfCategory').value);
      fd.append('title', title);
      fd.append('amount', amount);
      fd.append('payment_method', container.querySelector('#cfMethod').value);
      fd.append('entry_date', container.querySelector('#cfDate').value);
      fd.append('room_id', container.querySelector('#cfRoom').value);
      fd.append('note', container.querySelector('#cfNote').value.trim());
      const f = container.querySelector('#cfEvidence').files[0];
      if (f) fd.append('evidence', f);
      try {
        const res = await API.post('/api/cashflow', fd);
        UI.toast(res.message, 'ok');
        await load();
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  };
  await load();
};

// Ghi điện nước & Tạo hóa đơn tháng (Quản lý)
Views.MHChotDienNuoc = async function (container) {
  const data = await API.get('/api/billing/rooms-for-reading');
  const elecPrice = Number((data.prices || []).find((p) => String(p.service_code).includes('DIEN'))?.unit_price || 3800);
  const waterPrice = Number((data.prices || []).find((p) => String(p.service_code).includes('NUOC'))?.unit_price || 18000);
  let selectedRoomId = data.rooms[0]?.room_id || '';

  container.innerHTML = `
    <div class="card">
      <div class="card-title">1. Chọn phòng cần ghi số điện nước ${data.floor ? `(Tầng ${data.floor})` : ''}</div>
      <div class="meter-room-grid">
        ${data.rooms.map((r) => `
          <button type="button" class="meter-room-pick ${String(r.room_id) === String(selectedRoomId) ? 'active' : ''}" data-pick-meter="${r.room_id}">
            <div style="font-size:21px;font-weight:800;">Phòng ${esc(r.room_code)}</div>
            <div class="muted-sm">${esc(r.tenant_name)}</div>
            <div class="muted-sm">Kỳ trước: Điện <b>${r.last_electric}</b> · Nước <b>${r.last_water}</b></div>
            ${r.pending_maintenance_fee > 0 ? `<span class="chip chip-yellow">Cộng sửa chữa: ${fmtMoney(r.pending_maintenance_fee)}</span>` : ''}
          </button>
        `).join('') || UI.empty('home', 'Chưa có phòng nào đang thuê ở tầng này', '')}
      </div>

      <form id="frmReading" class="form-grid" novalidate>
        <div class="form-row full" style="display:none;">
          <select id="cbbPhongDangThue">
            ${data.rooms.map((r) => `<option value="${r.room_id}" data-e="${r.last_electric}" data-w="${r.last_water}" data-bt="${r.pending_maintenance_fee || 0}">${esc(r.room_code)}</option>`).join('')}
          </select>
        </div>
        <div class="form-row"><label for="txtKyHoaDon">Kỳ hóa đơn (năm-tháng)</label><input id="txtKyHoaDon" type="text" value="2027-01" pattern="^[0-9]{4}-[0-9]{2}$" required /></div>
        <div class="form-row" style="justify-content:flex-end;"><div class="muted-sm">Đơn giá: Điện <b>${fmtMoney(elecPrice)}/kWh</b> · Nước <b>${fmtMoney(waterPrice)}/m³</b></div></div>
        <div class="form-row"><label for="txtChiSoDienCu">Số điện cũ</label><input id="txtChiSoDienCu" type="number" required style="background:#f8fafc;color:var(--muted);" /></div>
        <div class="form-row"><label for="txtChiSoDienMoi">Số điện mới</label><input id="txtChiSoDienMoi" type="number" required style="font-size:22px;font-weight:800;" /></div>
        <div class="form-row"><label for="txtChiSoNuocCu">Số nước cũ</label><input id="txtChiSoNuocCu" type="number" required style="background:#f8fafc;color:var(--muted);" /></div>
        <div class="form-row"><label for="txtChiSoNuocMoi">Số nước mới</label><input id="txtChiSoNuocMoi" type="number" required style="font-size:22px;font-weight:800;" /></div>
        <div class="form-row full"><div id="meterCalcBox" class="meter-calc-box"></div></div>
        <div class="form-row full"><label for="fileAnhDongHo">Ảnh chụp đồng hồ điện/nước (bắt buộc)</label><input id="fileAnhDongHo" type="file" accept="image/*,application/pdf" required /></div>
        <div class="form-row full"><button id="btnChotVaPhatHanh" type="submit" class="btn btn-primary">${UI.icon('check')}<span>Chốt số &amp; Tạo hóa đơn</span></button></div>
      </form>
    </div>

    <div class="card">
      <div class="card-title">Lịch sử ghi số gần đây</div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Kỳ</th><th>Phòng</th><th>Điện (cũ → mới)</th><th>Nước (cũ → mới)</th><th>Người ghi</th><th>Ảnh đồng hồ</th></tr></thead>
          <tbody>
            ${data.readings.map((ur) => `
              <tr>
                <td><b>${esc(ur.billing_month)}</b></td>
                <td><b>Phòng ${esc(ur.room_code)}</b></td>
                <td>${ur.old_electric} → <b>${ur.new_electric}</b> (+${ur.new_electric - ur.old_electric} số)</td>
                <td>${ur.old_water} → <b>${ur.new_water}</b> (+${ur.new_water - ur.old_water} khối)</td>
                <td>${esc(ur.recorded_by_name)}</td>
                <td><span class="chip chip-green">${UI.icon('check')}<span>Đã lưu ảnh</span></span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  UI.dropzone(container.querySelector('#fileAnhDongHo'), { label: 'Kéo ảnh đồng hồ điện nước hoặc bấm chọn' });
  const sel = container.querySelector('#cbbPhongDangThue');
  const calcBox = container.querySelector('#meterCalcBox');
  const eOldInp = container.querySelector('#txtChiSoDienCu');
  const eNewInp = container.querySelector('#txtChiSoDienMoi');
  const wOldInp = container.querySelector('#txtChiSoNuocCu');
  const wNewInp = container.querySelector('#txtChiSoNuocMoi');
  const recalc = () => {
    const opt = sel.selectedOptions[0];
    const btFee = Number(opt?.dataset.bt || 0);
    const dE = Number(eNewInp.value || 0) - Number(eOldInp.value || 0);
    const dW = Number(wNewInp.value || 0) - Number(wOldInp.value || 0);
    if (dE < 0 || dW < 0) {
      calcBox.innerHTML = `<div style="color:#b91c1c;font-weight:800;">Số mới không được nhỏ hơn số cũ.</div>`;
      return;
    }
    const eCost = dE * elecPrice;
    const wCost = dW * waterPrice;
    calcBox.innerHTML = `
      <div class="flex-row" style="justify-content:space-between;">
        <div>Điện: <b>${dE} số</b> = <b>${fmtMoney(eCost)}</b></div>
        <div>Nước: <b>${dW} khối</b> = <b>${fmtMoney(wCost)}</b></div>
        ${btFee > 0 ? `<div>Phí sửa chữa: <b>${fmtMoney(btFee)}</b></div>` : ''}
      </div>
      <div style="border-top:1px solid var(--border);padding-top:10px;display:flex;justify-content:space-between;">
        <span>Tổng điện nước (+ sửa chữa):</span>
        <span class="meter-calc-total">${fmtMoney(eCost + wCost + btFee)}</span>
      </div>
    `;
  };
  const syncOld = () => {
    const opt = sel.selectedOptions[0];
    if (!opt) return;
    eOldInp.value = opt.dataset.e; eNewInp.value = Number(opt.dataset.e) + 85;
    wOldInp.value = opt.dataset.w; wNewInp.value = Number(opt.dataset.w) + 6;
    recalc();
  };
  container.querySelectorAll('[data-pick-meter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedRoomId = btn.dataset.pickMeter;
      sel.value = selectedRoomId;
      container.querySelectorAll('[data-pick-meter]').forEach((x) => x.classList.toggle('active', x === btn));
      syncOld();
    });
  });
  [eOldInp, eNewInp, wOldInp, wNewInp].forEach((inp) => inp.addEventListener('input', recalc));
  syncOld();

  container.querySelector('#frmReading').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!sel.value) return UI.toast('Vui lòng chọn phòng.', 'err');
    const file = container.querySelector('#fileAnhDongHo').files[0];
    if (!file) return UI.toast('Vui lòng đính kèm ảnh đồng hồ.', 'err');
    const fd = new FormData();
    fd.append('room_id', sel.value);
    fd.append('billing_month', container.querySelector('#txtKyHoaDon').value.trim());
    fd.append('old_electric', eOldInp.value); fd.append('new_electric', eNewInp.value);
    fd.append('old_water', wOldInp.value); fd.append('new_water', wNewInp.value);
    fd.append('meter_photo', file);
    try {
      const res = await API.post('/api/billing/readings-and-invoice', fd);
      UI.toast(res.message, 'ok');
      Views.MHChotDienNuoc(container);
    } catch (err) { UI.toast(UI.errorText(err), 'err'); }
  });
};

// Thu tiền phòng & Đối soát biên lai (Quản lý)
Views.MHDoiSoatThuNgan = async function (container) {
  let statusFilter = 'ALL';
  const load = async () => {
    const invoices = await API.get(`/api/billing/invoices?status=${statusFilter}`);
    const colUnpaid = invoices.filter((i) => ['CHO_THANH_TOAN', 'QUA_HAN'].includes(i.status));
    const colReview = invoices.filter((i) => i.status === 'CHO_DOI_SOAT');
    const colPaid = invoices.filter((i) => ['DA_THANH_TOAN', 'DA_HUY'].includes(i.status));

    const renderCard = (inv) => {
      const pendingPay = (inv.payments || []).find((p) => p.status === 'CHO_DOI_SOAT');
      const latestPay = (inv.payments || [])[0];
      const isOverdue = inv.status === 'QUA_HAN';
      return `
        <div class="task-card ${isOverdue ? 'overdue' : ''} not-draggable">
          <div class="flex-row" style="justify-content:space-between;">
            <span class="task-meta-room">Phòng ${esc(inv.room_code)}</span>
            ${badge(inv.status)}
          </div>
          <div class="task-title">${fmtMoney(inv.total_amount)}</div>
          <div class="muted-sm">Khách: <b>${esc(inv.tenant_name)}</b> · Kỳ ${esc(inv.billing_month)}</div>
          <div class="muted-sm ${isOverdue ? 'task-meta-due overdue' : ''}">Hạn đóng: ${fmtDate(inv.due_date)}${inv.remind_count > 0 ? ` · Đã nhắc ${inv.remind_count} lần` : ''}</div>
          ${latestPay?.receipt_url ? `<img src="${esc(latestPay.receipt_url)}" alt="Ảnh biên lai" style="width:100%;height:120px;object-fit:cover;border-radius:10px;cursor:pointer;" data-lb="${esc(latestPay.receipt_url)}" data-cap="Biên lai phòng ${esc(inv.room_code)}" />` : ''}
          ${['CHO_THANH_TOAN', 'QUA_HAN'].includes(inv.status) ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <button type="button" class="btn btn-success" data-direct-pay="${inv.id}" data-method="CASH">Thu tiền mặt</button>
              <button type="button" class="btn btn-primary" data-direct-pay="${inv.id}" data-method="ONLINE">Đã nhận CK</button>
            </div>
            <button type="button" class="btn btn-warn btn-block" data-remind-inv="${inv.id}">Nhắc đóng tiền</button>
          ` : ''}
          ${pendingPay ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <button type="button" class="btn btn-success" data-ok-pay="${pendingPay.id}">Đã nhận đủ</button>
              <button type="button" class="btn btn-danger" data-no-pay="${pendingPay.id}">Chưa đủ / Từ chối</button>
            </div>
          ` : ''}
          ${inv.status === 'DA_HUY' && inv.void_reason ? `<div class="muted-sm" style="color:var(--danger);margin-top:4px;">Lý do hủy: <b>${esc(inv.void_reason)}</b></div>` : ''}
          ${App.user?.role === 'landlord' && ['CHO_THANH_TOAN', 'QUA_HAN', 'CHO_DOI_SOAT'].includes(inv.status) ? `
            <button type="button" class="btn btn-danger btn-block" data-void-inv="${inv.id}" data-void-code="${esc(inv.invoice_code)}" data-void-room="${esc(inv.room_code)}">Hủy hóa đơn lập sai</button>
          ` : ''}
        </div>
      `;
    };

    container.innerHTML = `
      <div class="card" style="padding:14px 16px;">
        <div class="flex-row" style="justify-content:space-between;gap:12px;">
          <input id="txtGhiChuDoiSoat" type="text" placeholder="Ghi chú kiểm tra biên lai..." style="flex:1;min-width:200px;" />
          <select id="cbbTrangThaiHoaDon" style="width:210px;">
            <option value="ALL" ${statusFilter === 'ALL' ? 'selected' : ''}>Tất cả hóa đơn</option>
            <option value="CHO_DOI_SOAT" ${statusFilter === 'CHO_DOI_SOAT' ? 'selected' : ''}>Chờ kiểm tra biên lai</option>
            <option value="CHO_THANH_TOAN" ${statusFilter === 'CHO_THANH_TOAN' ? 'selected' : ''}>Chờ đóng tiền</option>
            <option value="QUA_HAN" ${statusFilter === 'QUA_HAN' ? 'selected' : ''}>Quá hạn</option>
            <option value="DA_THANH_TOAN" ${statusFilter === 'DA_THANH_TOAN' ? 'selected' : ''}>Đã thu tiền</option>
          </select>
          <button id="btnCapNhatQuaHan" type="button" class="btn btn-warn">${UI.icon('search')}<span>Cập nhật quá hạn</span></button>
        </div>
      </div>

      <div class="kanban-board-3">
        <div class="kanban-col">
          <div class="kanban-col-header"><span>Chờ đóng tiền &amp; Quá hạn</span><span class="kanban-count">${colUnpaid.length}</span></div>
          ${colUnpaid.map(renderCard).join('') || `<div class="muted-sm" style="padding:18px;text-align:center;">Không có hóa đơn chờ đóng</div>`}
        </div>
        <div class="kanban-col">
          <div class="kanban-col-header"><span>Đã nộp biên lai</span><span class="kanban-count">${colReview.length}</span></div>
          ${colReview.map(renderCard).join('') || `<div class="muted-sm" style="padding:18px;text-align:center;">Không có biên lai chờ kiểm tra</div>`}
        </div>
        <div class="kanban-col">
          <div class="kanban-col-header"><span>Đã thu / Đã hủy</span><span class="kanban-count">${colPaid.length}</span></div>
          ${colPaid.map(renderCard).join('') || `<div class="muted-sm" style="padding:18px;text-align:center;">Chưa có hóa đơn đã thu</div>`}
        </div>
      </div>
      <div id="modalVoidInvoice" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.52);z-index:1200;align-items:center;justify-content:center;padding:16px;">
        <div class="card modal-panel" style="width:100%;max-width:480px;margin:0;box-shadow:0 20px 50px rgba(15,23,42,0.28);">
          <div class="card-title" style="color:var(--danger);">Hủy hóa đơn lập sai</div>
          <p class="muted-sm" id="voidInvoiceMeta" style="margin:6px 0 12px;"></p>
          <div class="form-row full">
            <label for="txtLyDoHuyHoaDon">Lý do hủy hóa đơn (lưu nhật ký kiểm toán) *</label>
            <textarea id="txtLyDoHuyHoaDon" rows="3" placeholder="Ví dụ: Ghi nhầm chỉ số điện tháng 12, cần hủy để lập lại hóa đơn mới."></textarea>
          </div>
          <div class="flex-row" style="justify-content:flex-end;gap:8px;margin-top:14px;">
            <button type="button" class="btn btn-outline" id="btnCloseVoidModal">Đóng</button>
            <button type="button" class="btn btn-danger" id="btnConfirmVoidInvoice">Xác nhận hủy hóa đơn</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#cbbTrangThaiHoaDon').addEventListener('change', (e) => { statusFilter = e.target.value; load(); });
    container.querySelector('#btnCapNhatQuaHan').addEventListener('click', async () => {
      const res = await API.post('/api/billing/invoices/mark-overdue', {});
      UI.toast(res.message, 'ok');
      load();
    });
    container.querySelectorAll('[data-lb]').forEach((img) => {
      img.addEventListener('click', () => UI.openImageLightbox(img.dataset.lb, img.dataset.cap));
    });
    container.querySelectorAll('[data-direct-pay]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const note = container.querySelector('#txtGhiChuDoiSoat')?.value || '';
          const res = await API.post(`/api/billing/invoices/${btn.dataset.directPay}/confirm-direct`, { payment_method: btn.dataset.method, paid_enough: true, note });
          UI.toast(res.message, 'ok');
          await load();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    });
    container.querySelectorAll('[data-remind-inv]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const note = container.querySelector('#txtGhiChuDoiSoat')?.value || '';
          const res = await API.post(`/api/billing/invoices/${btn.dataset.remindInv}/remind`, { message: note });
          UI.toast(res.message, 'ok');
          await load();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    });
    container.querySelectorAll('[data-ok-pay]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const note = container.querySelector('#txtGhiChuDoiSoat')?.value || 'Đã khớp sao kê';
          const res = await API.post(`/api/billing/payments/${btn.dataset.okPay}/reconcile`, { approved: true, note });
          UI.toast(res.message, 'ok');
          await load();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    });
    container.querySelectorAll('[data-no-pay]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const note = container.querySelector('#txtGhiChuDoiSoat')?.value || 'Biên lai chưa hợp lệ';
          const res = await API.post(`/api/billing/payments/${btn.dataset.noPay}/reconcile`, { approved: false, note });
          UI.toast(res.message, 'ok');
          await load();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    });

    const voidModal = container.querySelector('#modalVoidInvoice');
    const voidMeta = container.querySelector('#voidInvoiceMeta');
    const voidReasonInp = container.querySelector('#txtLyDoHuyHoaDon');
    let voidTargetId = null;
    const closeVoidModal = () => {
      voidTargetId = null;
      if (voidModal) voidModal.style.display = 'none';
      if (voidReasonInp) voidReasonInp.value = '';
    };
    container.querySelectorAll('[data-void-inv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        voidTargetId = btn.dataset.voidInv;
        if (voidMeta) {
          voidMeta.innerHTML = `Hóa đơn <b>${esc(btn.dataset.voidCode)}</b> (Phòng <b>${esc(btn.dataset.voidRoom)}</b>) sẽ chuyển sang trạng thái <b>Đã hủy</b> và giữ nguyên trong cơ sở dữ liệu phục vụ kiểm toán.`;
        }
        if (voidReasonInp) voidReasonInp.value = '';
        if (voidModal) voidModal.style.display = 'flex';
      });
    });
    container.querySelector('#btnCloseVoidModal')?.addEventListener('click', closeVoidModal);
    container.querySelector('#btnConfirmVoidInvoice')?.addEventListener('click', async () => {
      if (!voidTargetId) return;
      const reason = (voidReasonInp?.value || '').trim();
      if (reason.length < 5) {
        return UI.toast('Vui lòng nhập lý do hủy tối thiểu 5 ký tự.', 'err');
      }
      try {
        const res = await API.post(`/api/billing/invoices/${voidTargetId}/void`, { reason });
        UI.toast(res.message, 'ok');
        closeVoidModal();
        await load();
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  };
  await load();
};

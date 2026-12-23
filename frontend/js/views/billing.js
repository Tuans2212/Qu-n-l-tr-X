// Ghi điện nước, hóa đơn của người thuê và đối soát thu tiền

window.Views = window.Views || {};

// Ghi điện nước & Tạo hóa đơn tháng
Views.MHChotDienNuoc = async function (container) {
  const data = await API.get('/api/billing/rooms-for-reading');
  const elecPrice = Number((data.prices || []).find((p) => String(p.service_code).includes('DIEN'))?.unit_price || 3800);
  const waterPrice = Number((data.prices || []).find((p) => String(p.service_code).includes('NUOC'))?.unit_price || 18000);
  let selectedRoomId = data.rooms[0]?.room_id || '';

  container.innerHTML = `
    <div class="card">
      <div class="card-title">1. Chọn phòng cần ghi số điện nước</div>
      <div class="meter-room-grid">
        ${data.rooms.map((r) => `
          <button type="button" class="meter-room-pick ${String(r.room_id) === String(selectedRoomId) ? 'active' : ''}" data-pick-meter="${r.room_id}">
            <div style="font-size:21px;font-weight:800;">Phòng ${esc(r.room_code)}</div>
            <div class="muted-sm">${esc(r.tenant_name)}</div>
            <div class="muted-sm">Kỳ trước: Điện <b>${r.last_electric}</b> · Nước <b>${r.last_water}</b></div>
            ${r.pending_maintenance_fee > 0 ? `<span class="chip chip-yellow">Cộng sửa chữa: ${fmtMoney(r.pending_maintenance_fee)}</span>` : ''}
          </button>
        `).join('')}
      </div>

      <form id="frmReading" class="form-grid" novalidate>
        <div class="form-row full" style="display:none;">
          <label for="cbbPhongDangThue">Phòng đang thuê</label>
          <select id="cbbPhongDangThue">
            ${data.rooms.map((r) => `<option value="${r.room_id}" data-e="${r.last_electric}" data-w="${r.last_water}" data-bt="${r.pending_maintenance_fee || 0}">${esc(r.room_code)} – ${esc(r.tenant_name)}</option>`).join('')}
          </select>
        </div>

        <div class="form-row">
          <label for="txtKyHoaDon">Kỳ hóa đơn (năm-tháng)</label>
          <input id="txtKyHoaDon" type="text" value="2027-01" pattern="^[0-9]{4}-[0-9]{2}$" required />
        </div>
        <div class="form-row" style="justify-content:flex-end;">
          <div class="muted-sm">Đơn giá áp dụng: Điện <b>${fmtMoney(elecPrice)}/kWh</b> · Nước <b>${fmtMoney(waterPrice)}/m³</b></div>
        </div>

        <div class="form-row">
          <label for="txtChiSoDienCu">Số điện cũ</label>
          <input id="txtChiSoDienCu" type="number" required style="background:#f8fafc;color:var(--muted);" />
        </div>
        <div class="form-row">
          <label for="txtChiSoDienMoi">Số điện mới</label>
          <input id="txtChiSoDienMoi" type="number" required style="font-size:24px;font-weight:800;" />
        </div>

        <div class="form-row">
          <label for="txtChiSoNuocCu">Số nước cũ</label>
          <input id="txtChiSoNuocCu" type="number" required style="background:#f8fafc;color:var(--muted);" />
        </div>
        <div class="form-row">
          <label for="txtChiSoNuocMoi">Số nước mới</label>
          <input id="txtChiSoNuocMoi" type="number" required style="font-size:24px;font-weight:800;" />
        </div>

        <div class="form-row full">
          <div id="meterCalcBox" class="meter-calc-box"></div>
        </div>

        <div class="form-row full">
          <label for="fileAnhDongHo">Ảnh chụp đồng hồ điện/nước (bắt buộc)</label>
          <input id="fileAnhDongHo" type="file" accept="image/*,application/pdf" required />
        </div>

        <div class="form-row full">
          <button id="btnChotVaPhatHanh" type="submit" class="btn btn-primary">${UI.icon('check')}<span>Chốt số & Tạo hóa đơn</span></button>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-title">Lịch sử ghi số gần đây</div>
      <div class="table-wrap">
        <table id="dgvChiSoVaHoaDon">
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

  UI.dropzone(container.querySelector('#fileAnhDongHo'), {
    label: 'Bấm để chọn ảnh đồng hồ hoặc kéo ảnh thả vào đây',
    hint: 'Bắt buộc có ảnh đồng hồ để khách yên tâm đối chiếu',
  });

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
      calcBox.innerHTML = `<div style="color:#b91c1c;font-weight:800;font-size:19px;">Lưu ý: Số mới không được nhỏ hơn số cũ. Hãy kiểm tra lại.</div>`;
      return;
    }
    const eCost = dE * elecPrice;
    const wCost = dW * waterPrice;
    const warnHigh = dE > 300 || dW > 30
      ? `<div style="color:#b45309;font-weight:700;">Cảnh báo: Mức dùng tháng này cao bất thường, bạn nên kiểm tra lại mặt đồng hồ.</div>`
      : '';
    calcBox.innerHTML = `
      <div class="flex-row" style="justify-content:space-between;">
        <div>Điện đã dùng: <b>${dE} số</b> = <b>${fmtMoney(eCost)}</b></div>
        <div>Nước đã dùng: <b>${dW} khối</b> = <b>${fmtMoney(wCost)}</b></div>
        ${btFee > 0 ? `<div>Phí sửa chữa: <b>${fmtMoney(btFee)}</b></div>` : ''}
      </div>
      ${warnHigh}
      <div style="border-top:1px solid var(--border);padding-top:10px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-weight:700;">Tổng tiền điện nước (+ sửa chữa nếu có):</span>
        <span class="meter-calc-total">${fmtMoney(eCost + wCost + btFee)}</span>
      </div>
    `;
  };

  const syncOld = () => {
    const opt = sel.selectedOptions[0];
    if (!opt) return;
    eOldInp.value = opt.dataset.e;
    eNewInp.value = Number(opt.dataset.e) + 85;
    wOldInp.value = opt.dataset.w;
    wNewInp.value = Number(opt.dataset.w) + 6;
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
  sel.addEventListener('change', syncOld);
  syncOld();

  container.querySelector('#frmReading').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!sel.value) return UI.toast('Vui lòng chọn phòng cần ghi điện nước.', 'err');
    const monthVal = container.querySelector('#txtKyHoaDon').value.trim();
    if (!/^[0-9]{4}-[0-9]{2}$/.test(monthVal)) {
      return UI.toast('Kỳ hóa đơn phải theo dạng năm-tháng (ví dụ: 2027-01).', 'err');
    }
    if (Number(eNewInp.value) < Number(eOldInp.value) || Number(wNewInp.value) < Number(wOldInp.value)) {
      return UI.toast('Chỉ số mới không được nhỏ hơn chỉ số cũ.', 'err');
    }
    const fileInp = container.querySelector('#fileAnhDongHo');
    const file = fileInp.files[0];
    if (!file) {
      fileInp.nextElementSibling?.classList.add('invalid');
      return UI.toast('Bạn chưa chọn ảnh đồng hồ điện nước.', 'err');
    }
    const fd = new FormData();
    fd.append('room_id', sel.value);
    fd.append('billing_month', container.querySelector('#txtKyHoaDon').value);
    fd.append('old_electric', eOldInp.value);
    fd.append('new_electric', eNewInp.value);
    fd.append('old_water', wOldInp.value);
    fd.append('new_water', wNewInp.value);
    fd.append('meter_photo', file);
    try {
      const res = await API.post('/api/billing/readings-and-invoice', fd);
      UI.toast(res.message || 'Đã chốt số và tạo hóa đơn.', 'ok');
      Views.MHChotDienNuoc(container);
    } catch (err) { UI.toast(UI.errorText(err), 'err'); }
  });
};

// Người thuê xem hóa đơn & gửi ảnh biên lai chuyển khoản
Views.MHHoaDonCuaToi = async function (container) {
  const invoices = await API.get('/api/billing/my-invoices');
  const payable = invoices.filter((i) => ['CHO_THANH_TOAN', 'QUA_HAN'].includes(i.status));

  container.innerHTML = `
    <div class="card">
      <div class="card-title">Hóa đơn tiền phòng của tôi (${invoices.length})</div>
      <div style="display:flex;flex-direction:column;gap:16px;" id="dgvHoaDonCuaToi">
        ${invoices.map((inv) => `
          <div class="approval-card">
            <div class="flex-row" style="justify-content:space-between;align-items:flex-start;">
              <div>
                <div class="flex-row" style="gap:8px;margin-bottom:6px;">
                  <span class="chip chip-gray">Kỳ ${esc(inv.billing_month)}</span>
                  ${badge(inv.status)}
                </div>
                <div style="font-size:21px;font-weight:800;">Hóa đơn tháng ${esc(inv.billing_month)} – Hạn đóng: ${fmtDate(inv.due_date)}</div>
              </div>
              <div style="font-size:28px;font-weight:800;color:var(--primary-dark);">${fmtMoney(inv.total_amount)}</div>
            </div>
            <div class="flex-row" style="align-items:flex-start;justify-content:space-between;">
              <div style="flex:1;min-width:240px;">
                ${(inv.items || []).map((it) => `<div class="muted-sm" style="margin-bottom:4px;">• ${esc(it.description)}: <b>${fmtMoney(it.amount)}</b></div>`).join('')}
                ${inv.status === 'DA_HUY' && inv.void_reason ? `<div class="muted-sm mt-8" style="color:var(--danger);">Lý do hủy: <b>${esc(inv.void_reason)}</b></div>` : ''}
              </div>
              ${inv.meter_photo_url ? `<img class="thumb" src="${esc(inv.meter_photo_url)}" alt="Ảnh đồng hồ" data-lb="${esc(inv.meter_photo_url)}" />` : ''}
            </div>
            ${['CHO_THANH_TOAN', 'QUA_HAN'].includes(inv.status) ? (() => {
              const syntax = `PTX ${inv.invoice_code}`;
              const qrUrl = `https://img.vietqr.io/image/970422-0901000001-compact2.png?amount=${encodeURIComponent(inv.total_amount)}&addInfo=${encodeURIComponent(syntax)}&accountName=${encodeURIComponent('PHONG TRO X')}`;
              return `
                <div class="vietqr-box">
                  <img class="vietqr-img" src="${esc(qrUrl)}" alt="Mã VietQR thanh toán ${esc(inv.invoice_code)}" data-hide-on-error="1" />
                  <div style="flex:1;min-width:200px;display:flex;flex-direction:column;gap:6px;">
                    <div style="font-weight:800;">Thông tin chuyển khoản VietQR</div>
                    <div class="muted-sm">Ngân hàng: <b>MB Bank</b> · STK: <b>0901000001</b> · Chủ TK: <b>PHONG TRO X</b></div>
                    <div class="muted-sm">Số tiền: <b style="color:var(--primary-dark);">${fmtMoney(inv.total_amount)}</b></div>
                    <div class="flex-row" style="gap:8px;margin-top:4px;">
                      <span class="chip chip-blue">Cú pháp: <b>${esc(syntax)}</b></span>
                      <button type="button" class="btn btn-outline" style="min-height:34px;padding:4px 10px;font-size:13px;" data-copy-syntax="${esc(syntax)}">${UI.icon('copy')}<span>Chép cú pháp</span></button>
                    </div>
                  </div>
                </div>
              `;
            })() : ''}
          </div>
        `).join('') || UI.empty('money', 'Bạn chưa có hóa đơn nào', 'Hóa đơn hàng tháng sẽ xuất hiện tại đây.')}
      </div>
    </div>

    ${payable.length ? `
    <div class="card">
      <div class="card-title">Thanh toán hóa đơn (Online hoặc Tiền mặt)</div>
      <form id="frmPaymentProof" class="form-grid" novalidate>
        <div class="form-row">
          <label for="cbbHoaDonNop">Chọn hóa đơn cần đóng</label>
          <select id="cbbHoaDonNop">
            ${payable.map((i) => `<option value="${i.id}" data-amt="${i.total_amount}">Kỳ ${esc(i.billing_month)} – ${fmtMoney(i.total_amount)}</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <label for="cbbHinhThucTT">Hình thức thanh toán</label>
          <select id="cbbHinhThucTT">
            <option value="ONLINE">Chuyển khoản Online (VietQR)</option>
            <option value="CASH">Đóng tiền mặt trực tiếp cho nhân viên</option>
          </select>
        </div>
        <div class="form-row">
          <label for="txtSoTienChuyen">Số tiền thanh toán (đồng)</label>
          <input id="txtSoTienChuyen" type="number" required value="${payable[0].total_amount}" />
        </div>
        <div class="form-row" id="wrapMaGD">
          <label for="txtMaGiaoDich">Mã chuyển khoản (trong biên lai ngân hàng)</label>
          <input id="txtMaGiaoDich" type="text" placeholder="Ví dụ: FT2412201234" />
        </div>
        <div class="form-row full" id="wrapAnhBL">
          <label for="fileAnhBienLai">Ảnh biên lai chuyển khoản (bắt buộc khi trả Online)</label>
          <input id="fileAnhBienLai" type="file" accept="image/*,application/pdf" />
        </div>
        <div class="form-row full">
          <button id="btnNopMinhChung" type="submit" class="btn btn-success">${UI.icon('check')}<span>Gửi xác nhận thanh toán</span></button>
        </div>
      </form>
    </div>` : ''}
  `;

  UI.dropzone(container.querySelector('#fileAnhBienLai'), { label: 'Kéo ảnh biên lai hoặc bấm để chọn ảnh' });
  container.querySelectorAll('[data-lb]').forEach((img) => {
    img.addEventListener('click', () => UI.openImageLightbox(img.dataset.lb, 'Ảnh đồng hồ điện nước'));
  });
  container.querySelectorAll('img[data-hide-on-error]').forEach((img) => {
    img.addEventListener('error', () => { img.style.display = 'none'; });
  });
  container.querySelectorAll('[data-copy-syntax]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await navigator.clipboard?.writeText(btn.dataset.copySyntax).catch(() => {});
      UI.toast(`Đã chép cú pháp: ${btn.dataset.copySyntax}`, 'ok');
    });
  });

  const sel = container.querySelector('#cbbHoaDonNop');
  const selMethod = container.querySelector('#cbbHinhThucTT');
  if (selMethod) {
    const syncMethod = () => {
      const isCash = selMethod.value === 'CASH';
      container.querySelector('#wrapMaGD').style.display = isCash ? 'none' : '';
      container.querySelector('#wrapAnhBL').style.display = isCash ? 'none' : '';
    };
    selMethod.addEventListener('change', syncMethod);
    syncMethod();
  }
  if (sel) {
    sel.addEventListener('change', () => {
      container.querySelector('#txtSoTienChuyen').value = sel.selectedOptions[0].dataset.amt;
    });
    container.querySelector('#frmPaymentProof').addEventListener('submit', async (e) => {
      e.preventDefault();
      const method = selMethod ? selMethod.value : 'ONLINE';
      const txRef = container.querySelector('#txtMaGiaoDich').value.trim();
      const amt = Number(container.querySelector('#txtSoTienChuyen').value || 0);
      if (amt <= 0) return UI.toast('Số tiền phải lớn hơn 0.', 'err');
      const fileInp = container.querySelector('#fileAnhBienLai');
      const f = fileInp.files[0];
      if (method === 'ONLINE') {
        if (!txRef) return UI.toast('Vui lòng nhập mã chuyển khoản trong biên lai.', 'err');
        if (!f) {
          fileInp.nextElementSibling?.classList.add('invalid');
          return UI.toast('Bạn chưa chọn ảnh biên lai.', 'err');
        }
      }
      const fd = new FormData();
      fd.append('payment_method', method);
      fd.append('transaction_ref', txRef);
      fd.append('amount', container.querySelector('#txtSoTienChuyen').value);
      if (f) fd.append('receipt', f);
      try {
        const res = await API.post(`/api/billing/invoices/${sel.value}/payment-proof`, fd);
        UI.toast(res.message || 'Đã gửi xác nhận thanh toán.', 'ok');
        Views.MHHoaDonCuaToi(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  }
};

// Thu tiền & Kiểm tra biên lai: bảng 3 cột kéo–thả
Views.MHDoiSoatThuNgan = async function (container) {
  const isLandlord = App.user?.role === 'landlord';
  let statusFilter = 'ALL';
  const load = async () => {
    const invoices = await API.get(`/api/billing/invoices?status=${statusFilter}`);
    const colUnpaid = invoices.filter((i) => ['CHO_THANH_TOAN', 'QUA_HAN'].includes(i.status));
    const colReview = invoices.filter((i) => i.status === 'CHO_DOI_SOAT');
    const colPaid = invoices.filter((i) => ['DA_THANH_TOAN', 'DA_HUY'].includes(i.status));

    const confirmReconcile = async (inv, pay) => {
      const ok = await UI.confirm({
        title: `Xác nhận đã nhận tiền phòng ${inv.room_code}?`,
        html: `
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${pay.receipt_url ? `<img src="${esc(pay.receipt_url)}" alt="Biên lai" style="width:100%;max-height:280px;object-fit:contain;background:#f8fafc;border-radius:10px;border:1px solid var(--border);" />` : ''}
            <div style="font-size:24px;font-weight:800;color:var(--primary-dark);text-align:center;">${fmtMoney(inv.total_amount)}</div>
            <div class="muted-sm" style="text-align:center;">Khách: <b>${esc(inv.tenant_name)}</b> · Mã chuyển khoản: <b>${esc(pay.transaction_ref || '—')}</b></div>
          </div>
        `,
        okText: 'Đã nhận đủ tiền',
      });
      if (!ok) return;
      try {
        const note = container.querySelector('#txtGhiChuDoiSoat')?.value || 'Đã khớp sao kê ngân hàng';
        const res = await API.post(`/api/billing/payments/${pay.id}/reconcile`, { approved: true, note });
        UI.toast(res.message || 'Đã xác nhận thu tiền.', 'ok');
        await load();
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    };

    const rejectReconcile = async (inv, pay) => {
      const ok = await UI.confirm({
        title: `Từ chối biên lai phòng ${inv.room_code}?`,
        message: 'Khách thuê sẽ cần gửi lại ảnh biên lai rõ hơn.',
        okText: 'Từ chối biên lai',
        danger: true,
      });
      if (!ok) return;
      try {
        const note = container.querySelector('#txtGhiChuDoiSoat')?.value || 'Ảnh biên lai chưa rõ số tiền';
        const res = await API.post(`/api/billing/payments/${pay.id}/reconcile`, { approved: false, note });
        UI.toast(res.message || 'Đã từ chối biên lai.', 'ok');
        await load();
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    };

    const renderCard = (inv, draggable = false) => {
      const pendingPay = (inv.payments || []).find((p) => p.status === 'CHO_DOI_SOAT');
      const latestPay = (inv.payments || [])[0];
      const isOverdue = inv.status === 'QUA_HAN';
      return `
        <div class="task-card ${isOverdue ? 'overdue' : ''} ${draggable ? '' : 'not-draggable'}" draggable="${draggable}" data-drag-inv="${inv.id}">
          <div class="flex-row" style="justify-content:space-between;">
            <span class="task-meta-room">Phòng ${esc(inv.room_code)}</span>
            ${badge(inv.status)}
          </div>
          <div class="task-title">${fmtMoney(inv.total_amount)}</div>
          <div class="muted-sm">Khách: <b>${esc(inv.tenant_name)}</b> · Kỳ ${esc(inv.billing_month)}</div>
          <div class="muted-sm ${isOverdue ? 'task-meta-due overdue' : ''}">Hạn đóng: ${fmtDate(inv.due_date)}${inv.remind_count > 0 ? ` · Đã nhắc ${inv.remind_count} lần` : ''}</div>
          ${latestPay ? `<span class="chip ${latestPay.payment_method === 'CASH' ? 'chip-orange' : 'chip-blue'}">${latestPay.payment_method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản Online'}</span>` : ''}
          ${latestPay && latestPay.receipt_url ? `
            <img src="${esc(latestPay.receipt_url)}" alt="Ảnh biên lai" style="width:100%;height:120px;object-fit:cover;border-radius:10px;cursor:pointer;" data-lb="${esc(latestPay.receipt_url)}" data-cap="Biên lai phòng ${esc(inv.room_code)}" />
          ` : ''}
          ${inv.status === 'DA_HUY' && inv.void_reason ? `<div class="muted-sm" style="color:var(--danger);">Lý do hủy: ${esc(inv.void_reason)}</div>` : ''}
          ${['CHO_THANH_TOAN', 'QUA_HAN'].includes(inv.status) ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <button type="button" class="btn btn-success" data-direct-pay="${inv.id}" data-method="CASH" data-enough="1">Thu tiền mặt</button>
              <button type="button" class="btn btn-primary" data-direct-pay="${inv.id}" data-method="ONLINE" data-enough="1">Đã nhận CK</button>
            </div>
            <button type="button" class="btn btn-warn btn-block" data-remind-inv="${inv.id}">Nhắc đóng tiền</button>
          ` : ''}
          ${pendingPay ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <button type="button" class="btn btn-success" data-ok-inv="${inv.id}">Đã nhận đủ</button>
              <button type="button" class="btn btn-danger" data-no-inv="${inv.id}">Chưa đủ / Từ chối</button>
            </div>
          ` : ''}
          ${isLandlord && !['DA_THANH_TOAN', 'DA_HUY'].includes(inv.status) ? `
            <button type="button" class="btn btn-outline btn-block" style="color:var(--danger);border-color:#fca5a5;" data-void-inv="${inv.id}" data-void-code="${esc(inv.invoice_code)}">
              ${UI.icon('x')}<span>Hủy hóa đơn</span>
            </button>
          ` : ''}
        </div>
      `;
    };

    container.innerHTML = `
      <div class="card" style="padding:14px 16px;">
        <div class="flex-row" style="justify-content:space-between;gap:12px;">
          <div class="flex-row" style="flex:1;min-width:0;">
            <input id="txtGhiChuDoiSoat" type="text" placeholder="Ghi chú kiểm tra biên lai..." style="flex:1;min-width:200px;" />
            <select id="cbbTrangThaiHoaDon" style="width:210px;">
              <option value="ALL" ${statusFilter === 'ALL' ? 'selected' : ''}>Hiện tất cả hóa đơn</option>
              <option value="CHO_DOI_SOAT" ${statusFilter === 'CHO_DOI_SOAT' ? 'selected' : ''}>Chờ kiểm tra biên lai</option>
              <option value="CHO_THANH_TOAN" ${statusFilter === 'CHO_THANH_TOAN' ? 'selected' : ''}>Chờ đóng tiền</option>
              <option value="QUA_HAN" ${statusFilter === 'QUA_HAN' ? 'selected' : ''}>Quá hạn</option>
              <option value="DA_THANH_TOAN" ${statusFilter === 'DA_THANH_TOAN' ? 'selected' : ''}>Đã thu tiền</option>
              <option value="DA_HUY" ${statusFilter === 'DA_HUY' ? 'selected' : ''}>Đã hủy (VOID)</option>
            </select>
          </div>
          <button id="btnCapNhatQuaHan" type="button" class="btn btn-warn">${UI.icon('search')}<span>Cập nhật quá hạn</span></button>
        </div>
      </div>

      <div class="kanban-board-3" id="dgvHoaDonChoDoiSoat">
        <div class="kanban-col">
          <div class="kanban-col-header">
            <span>Chờ đóng tiền & Quá hạn</span>
            <span class="kanban-count">${colUnpaid.length}</span>
          </div>
          ${colUnpaid.map((inv) => renderCard(inv, false)).join('') || `<div class="muted-sm" style="padding:18px;text-align:center;">Không có hóa đơn chờ đóng</div>`}
        </div>

        <div class="kanban-col">
          <div class="kanban-col-header">
            <span>Đã nộp biên lai</span>
            <span class="kanban-count">${colReview.length}</span>
          </div>
          ${colReview.map((inv) => renderCard(inv, true)).join('') || `<div class="muted-sm" style="padding:18px;text-align:center;">Không có biên lai chờ kiểm tra</div>`}
        </div>

        <div class="kanban-col" data-drop-paid="1">
          <div class="kanban-col-header">
            <span>Đã thu tiền</span>
            <span class="kanban-count">${colPaid.length}</span>
          </div>
          ${colPaid.map((inv) => renderCard(inv, false)).join('') || `<div class="muted-sm" style="padding:18px;text-align:center;">Kéo biên lai thả vào đây để xác nhận đã thu</div>`}
        </div>
      </div>
    `;

    container.querySelector('#cbbTrangThaiHoaDon').addEventListener('change', (e) => { statusFilter = e.target.value; load(); });
    container.querySelector('#btnCapNhatQuaHan').addEventListener('click', async () => {
      const res = await API.post('/api/billing/invoices/mark-overdue', {});
      UI.toast(res.message || 'Đã kiểm tra hóa đơn quá hạn.', 'ok');
      load();
    });
    container.querySelectorAll('[data-lb]').forEach((img) => {
      img.addEventListener('click', () => UI.openImageLightbox(img.dataset.lb, img.dataset.cap));
    });
    container.querySelectorAll('[data-direct-pay]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const invId = btn.dataset.directPay;
        const method = btn.dataset.method;
        const note = container.querySelector('#txtGhiChuDoiSoat')?.value || '';
        const ok = await UI.confirm({
          title: method === 'CASH' ? 'Xác nhận đã thu đủ tiền mặt?' : 'Xác nhận đã nhận đủ chuyển khoản?',
          message: 'Hóa đơn sẽ chuyển ngay sang trạng thái Đã thu tiền.',
          okText: 'Đã thu đủ',
        });
        if (!ok) return;
        try {
          const res = await API.post(`/api/billing/invoices/${invId}/confirm-direct`, { payment_method: method, paid_enough: true, note });
          UI.toast(res.message, 'ok');
          await load();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    });
    container.querySelectorAll('[data-remind-inv]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const note = container.querySelector('#txtGhiChuDoiSoat')?.value || '';
        try {
          const res = await API.post(`/api/billing/invoices/${btn.dataset.remindInv}/remind`, { message: note });
          UI.toast(res.message, 'ok');
          await load();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    });

    container.querySelectorAll('[data-ok-inv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inv = invoices.find((i) => String(i.id) === btn.dataset.okInv);
        const pay = (inv?.payments || []).find((p) => p.status === 'CHO_DOI_SOAT');
        if (inv && pay) confirmReconcile(inv, pay);
      });
    });
    container.querySelectorAll('[data-no-inv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inv = invoices.find((i) => String(i.id) === btn.dataset.noInv);
        const pay = (inv?.payments || []).find((p) => p.status === 'CHO_DOI_SOAT');
        if (inv && pay) rejectReconcile(inv, pay);
      });
    });
    container.querySelectorAll('[data-void-inv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const invId = btn.dataset.voidInv;
        const invCode = btn.dataset.voidCode;
        const bd = document.createElement('div');
        bd.className = 'modal-backdrop';
        bd.innerHTML = `
          <div class="modal-panel modal-md" role="dialog" aria-modal="true">
            <div class="modal-header">
              <h2 class="modal-title">Hủy hóa đơn ${esc(invCode)}</h2>
              <button type="button" class="btn btn-outline" data-close-v>Đóng</button>
            </div>
            <form id="frmVoidInv" class="modal-body-scroll">
              <div class="muted-sm">Hóa đơn sẽ chuyển sang trạng thái <b>Đã hủy</b> và giữ nguyên bản ghi kiểm toán (không xóa khỏi CSDL).</div>
              <div class="form-row">
                <label for="txtVoidReason">Lý do hủy hóa đơn (bắt buộc)</label>
                <textarea id="txtVoidReason" minlength="5" placeholder="Ví dụ: Ghi nhầm chỉ số điện, lập hóa đơn thay thế..." required></textarea>
              </div>
              <div class="flex-row" style="justify-content:flex-end;">
                <button type="button" class="btn btn-outline" data-close-v>Quay lại</button>
                <button type="submit" class="btn btn-danger">Xác nhận hủy hóa đơn</button>
              </div>
            </form>
          </div>
        `;
        const close = () => bd.remove();
        bd.querySelectorAll('[data-close-v]').forEach((x) => x.addEventListener('click', close));
        bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
        bd.querySelector('#frmVoidInv').addEventListener('submit', async (e) => {
          e.preventDefault();
          const reason = bd.querySelector('#txtVoidReason').value.trim();
          try {
            const res = await API.post(`/api/billing/invoices/${invId}/void`, { reason });
            UI.toast(res.message || 'Đã hủy hóa đơn.', 'ok');
            close();
            App.refreshNavBadges();
            await load();
          } catch (err) { UI.toast(UI.errorText(err), 'err'); }
        });
        document.body.appendChild(bd);
        bd.querySelector('#txtVoidReason').focus();
      });
    });

    let draggedInvId = null;
    container.querySelectorAll('[data-drag-inv]').forEach((card) => {
      if (card.getAttribute('draggable') !== 'true') return;
      card.addEventListener('dragstart', (e) => {
        draggedInvId = card.dataset.dragInv;
        card.classList.add('dragging');
        e.dataTransfer.setData('text/plain', draggedInvId);
      });
      card.addEventListener('dragend', () => { card.classList.remove('dragging'); draggedInvId = null; });
    });
    const paidCol = container.querySelector('[data-drop-paid]');
    if (paidCol) {
      paidCol.addEventListener('dragover', (e) => { if (draggedInvId) { e.preventDefault(); paidCol.classList.add('drag-over'); } });
      paidCol.addEventListener('dragleave', () => paidCol.classList.remove('drag-over'));
      paidCol.addEventListener('drop', (e) => {
        paidCol.classList.remove('drag-over');
        if (!draggedInvId) return;
        e.preventDefault();
        const inv = invoices.find((i) => String(i.id) === draggedInvId);
        const pay = (inv?.payments || []).find((p) => p.status === 'CHO_DOI_SOAT');
        if (inv && pay) confirmReconcile(inv, pay);
      });
    }
  };
  await load();
};

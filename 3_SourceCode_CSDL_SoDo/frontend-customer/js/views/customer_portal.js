// Website 1: Khu vực Khách thuê (Hợp đồng, Hóa đơn VietQR/Tiền mặt, Báo sửa chữa)

window.Views = window.Views || {};

Views.MHHopDongCuaToi = async function (container) {
  const contracts = await API.get('/api/contracts/my');
  const active = contracts.filter((c) => c.status !== 'TERMINATED');

  container.innerHTML = `
    <div class="card">
      <div class="card-title">Hợp đồng thuê phòng của tôi (${contracts.length})</div>
      <div style="display:flex;flex-direction:column;gap:16px;" id="dgvHopDongCuaToi">
        ${contracts.map((c) => {
          const rem = fmtDaysRemaining(c.days_remaining, c.status);
          return `
            <div class="approval-card">
              <div class="flex-row" style="justify-content:space-between;align-items:flex-start;">
                <div>
                  <div class="flex-row" style="gap:8px;margin-bottom:6px;">
                    <span class="chip chip-gray">Phòng ${esc(c.room_code)} (Tầng ${c.floor || '—'})</span>
                    ${badge(c.status)}
                    <span class="chip ${rem.cls}">${esc(rem.label)}</span>
                  </div>
                  <div style="font-size:21px;font-weight:800;">${esc(c.room_name)}</div>
                  <div class="muted-sm mt-8">Thời hạn: ${fmtDate(c.start_date)} → ${fmtDate(c.end_date)} · Mã HĐ: <b>${esc(c.contract_code)}</b></div>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:24px;font-weight:800;color:var(--primary-dark);">${fmtMoney(c.monthly_rent)} / tháng</div>
                  <div class="muted-sm">Tiền cọc: <b>${fmtMoney(c.deposit_amount)}</b></div>
                </div>
              </div>
              ${c.checkin_url ? `<img class="thumb" src="${esc(c.checkin_url)}" alt="Ảnh bàn giao" data-lb="${esc(c.checkin_url)}" />` : ''}
            </div>
          `;
        }).join('') || UI.empty('contract', 'Bạn chưa có hợp đồng nào', 'Sau khi xem phòng và Chủ trọ ký duyệt, hợp đồng sẽ hiển thị tại đây.')}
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
          <input id="dtpNgayMongMuon" type="date" value="${new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10)}" required />
        </div>
        <div class="form-row">
          <label for="txtLyDoYeuCau">Lời nhắn</label>
          <input id="txtLyDoYeuCau" type="text" placeholder="Ví dụ: Xin gia hạn thêm 6 tháng" required />
        </div>
        <div class="form-row full">
          <button id="btnGuiYeuCauHopDong" type="submit" class="btn btn-primary">Gửi yêu cầu cho Chủ trọ</button>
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
            <option value="CASH">Đóng tiền mặt trực tiếp cho Quản lý</option>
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

Views.MHBaoTriKhachThue = async function (container) {
  const tickets = await API.get('/api/maintenance/my-tickets');
  container.innerHTML = `
    <div class="card">
      <div class="card-title">Báo sự cố cần sửa chữa</div>
      <form id="frmNewTicket" class="form-grid">
        <div class="form-row">
          <label for="txtTieuDeSuCo">Thiết bị hoặc vấn đề</label>
          <input id="txtTieuDeSuCo" type="text" placeholder="Ví dụ: Vòi sen bị rò nước" required />
        </div>
        <div class="form-row">
          <label for="cbbMucDoUuTien">Mức độ gấp</label>
          <select id="cbbMucDoUuTien">
            <option value="THAP">Thấp (không vội)</option>
            <option value="TRUNG_BINH" selected>Trung bình</option>
            <option value="CAO">Cao (cần sửa sớm)</option>
            <option value="KHAN_CAP">Gấp (ảnh hưởng sinh hoạt)</option>
          </select>
        </div>
        <div class="form-row full">
          <label for="txtMoTaSuCo">Mô tả cụ thể</label>
          <textarea id="txtMoTaSuCo" placeholder="Ghi rõ vị trí và tình trạng hỏng hóc..." required></textarea>
        </div>
        <div class="form-row full">
          <label for="fileAnhSuCo">Ảnh chụp hiện trạng (nếu có)</label>
          <input id="fileAnhSuCo" type="file" accept="image/*" />
        </div>
        <div class="form-row full">
          <button id="btnGuiPhieuBaoTri" type="submit" class="btn btn-primary">${UI.icon('plus')}<span>Gửi báo sự cố</span></button>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-title">Phiếu sửa chữa của phòng tôi (${tickets.length})</div>
      <div class="search-list" id="dgvPhieuBaoTriCuaToi">
        ${tickets.map((t) => `
          <div class="approval-card">
            <div class="flex-row" style="justify-content:space-between;align-items:flex-start;">
              <div>
                <div class="flex-row" style="gap:8px;margin-bottom:6px;">
                  <span class="chip chip-gray">Phòng ${esc(t.room_code)}</span>
                  ${badge(t.priority)}
                  ${badge(t.status)}
                </div>
                <div style="font-size:21px;font-weight:800;">${esc(t.title)}</div>
                <div class="muted-sm mt-8">${esc(t.description)}</div>
              </div>
              ${t.approved_cost > 0 ? `<div style="text-align:right;"><div class="muted-sm">${t.cost_bearer === 'tenant' ? 'Người thuê chịu' : 'Chủ trọ chịu'}</div><div style="font-size:24px;font-weight:800;color:var(--primary-dark);">${fmtMoney(t.approved_cost)}</div></div>` : ''}
            </div>
            <div class="flex-row">
              ${t.issue_photo_url ? `<img class="thumb" src="${esc(t.issue_photo_url)}" alt="Ảnh sự cố" data-lb="${esc(t.issue_photo_url)}" data-cap="Ảnh sự cố" />` : ''}
              ${t.completion_photo_url ? `<img class="thumb" src="${esc(t.completion_photo_url)}" alt="Ảnh sau sửa chữa" data-lb="${esc(t.completion_photo_url)}" data-cap="Ảnh sau sửa chữa" />` : ''}
              ${t.status === 'CHO_KHACH_XAC_NHAN'
                ? `<button type="button" class="btn btn-success" data-confirm="${t.id}">${UI.icon('check')}<span>Xác nhận đã sửa xong</span></button>`
                : ''}
            </div>
          </div>
        `).join('') || UI.empty('wrench', 'Phòng bạn chưa có phiếu sửa chữa nào', 'Khi có thiết bị hư hỏng, hãy gửi báo ở biểu mẫu bên trên.')}
      </div>
    </div>
  `;

  UI.dropzone(container.querySelector('#fileAnhSuCo'), { label: 'Kéo ảnh hiện trường hoặc bấm để chọn ảnh' });
  container.querySelectorAll('[data-lb]').forEach((img) => {
    img.addEventListener('click', () => UI.openImageLightbox(img.dataset.lb, img.dataset.cap));
  });

  container.querySelector('#frmNewTicket').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('title', container.querySelector('#txtTieuDeSuCo').value.trim());
    fd.append('priority', container.querySelector('#cbbMucDoUuTien').value);
    fd.append('description', container.querySelector('#txtMoTaSuCo').value.trim());
    const f = container.querySelector('#fileAnhSuCo').files[0];
    if (f) fd.append('issue_photo', f);
    try {
      const res = await API.post('/api/maintenance/tickets', fd);
      UI.toast(res.message || 'Đã gửi báo sự cố.', 'ok');
      Views.MHBaoTriKhachThue(container);
    } catch (err) { UI.toast(UI.errorText(err), 'err'); }
  });

  container.querySelectorAll('[data-confirm]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await UI.confirm({
        title: 'Xác nhận nghiệm thu sửa chữa?',
        message: 'Thiết bị đã hoạt động bình thường trở lại?',
        okText: 'Đúng, đã sửa xong',
      });
      if (!ok) return;
      try {
        const res = await API.post(`/api/maintenance/tickets/${btn.dataset.confirm}/confirm`, { note: 'Thiết bị hoạt động tốt sau sửa chữa' });
        UI.toast(res.message || 'Đã xác nhận hoàn tất.', 'ok');
        Views.MHBaoTriKhachThue(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });
};

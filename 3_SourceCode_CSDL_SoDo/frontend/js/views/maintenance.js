// Báo sự cố, điều phối thợ sửa chữa, xử lý kỹ thuật và duyệt chi phí

window.Views = window.Views || {};

// Người thuê gửi báo sự cố & xác nhận đã sửa xong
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

// Điều phối thợ sửa chữa: Kanban + kéo phiếu thả vào thẻ Kỹ thuật viên
Views.MHDieuPhoiBaoTri = async function (container) {
  let st = 'ALL';
  const load = async () => {
    const data = await API.get(`/api/maintenance/tickets?status=${st}`);
    const statuses = [
      ['ALL', 'Tất cả'],
      ['MOI_TAO', 'Mới báo'],
      ['DA_PHAN_CONG', 'Đã giao thợ'],
      ['CHO_DUYET_CHI_PHI', 'Chờ duyệt giá'],
      ['DANG_XU_LY', 'Đang sửa'],
      ['CHO_NHAN_VIEN_DUYET', 'Chờ NV duyệt'],
      ['HOAN_THANH', 'Xong'],
    ];

    const groups = st === 'ALL'
      ? [
          { key: 'MOI_TAO', title: 'Mới báo' },
          { key: 'DA_PHAN_CONG', title: 'Đã giao thợ' },
          { key: 'IN_PROGRESS', title: 'Đang sửa / Chờ giá', match: ['CHO_DUYET_CHI_PHI', 'DANG_XU_LY'] },
          { key: 'STAFF_REVIEW', title: 'Chờ NV duyệt / Xong', match: ['CHO_NHAN_VIEN_DUYET', 'CHO_KHACH_XAC_NHAN', 'HOAN_THANH'] },
        ]
      : [{ key: st, title: UI.statusText(st) }];

    const assignTicket = async (ticketId, techId, techName) => {
      const note = container.querySelector('#txtGhiChuDieuPhoi')?.value || 'Phân công kiểm tra xử lý sự cố';
      try {
        const res = await API.post(`/api/maintenance/tickets/${ticketId}/assign`, {
          technician_id: Number(techId),
          note,
        });
        UI.toast(res.message || `Đã giao thợ ${techName || ''}.`, 'ok');
        await load();
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    };

    container.innerHTML = `
      <div class="card" style="padding:18px 20px;">
        <div class="flex-row" style="justify-content:space-between;gap:14px;">
          <div class="filter-chips">
            ${statuses.map(([k, label]) => `
              <button type="button" class="filter-chip ${st === k ? 'active' : ''}" data-st-chip="${k}">${esc(label)}</button>
            `).join('')}
          </div>
          <select id="cbbTrangThaiBaoTri" style="display:none;">
            ${statuses.map(([k, label]) => `<option value="${k}" ${st === k ? 'selected' : ''}>${esc(label)}</option>`).join('')}
          </select>
        </div>
        <div class="form-row mt-12">
          <label for="txtGhiChuDieuPhoi">Lời nhắn cho thợ (áp dụng khi giao việc)</label>
          <input id="txtGhiChuDieuPhoi" type="text" placeholder="Ví dụ: Liên hệ khách trước khi lên phòng" />
        </div>
      </div>

      <div class="dispatch-layout">
        <div class="kanban-board" id="dgvPhieuBaoTri" style="grid-template-columns:repeat(${Math.min(4, groups.length)}, minmax(0, 1fr));">
          ${groups.map((grp) => {
            const list = data.tickets.filter((t) => grp.match ? grp.match.includes(t.status) : t.status === grp.key);
            return `
              <div class="kanban-col">
                <div class="kanban-col-header">
                  <span>${esc(grp.title)}</span>
                  <span class="kanban-count">${list.length}</span>
                </div>
                ${list.map((t) => {
                  const canAssign = ['MOI_TAO', 'DA_PHAN_CONG'].includes(t.status);
                  return `
                    <div class="task-card ${canAssign ? '' : 'not-draggable'}" draggable="${canAssign}" data-drag-ticket="${t.id}">
                      ${t.issue_photo_url ? `<img src="${esc(t.issue_photo_url)}" alt="${esc(t.title)}" style="width:100%;height:125px;object-fit:cover;border-radius:10px;cursor:pointer;" data-lb="${esc(t.issue_photo_url)}" data-cap="${esc(t.title)}" />` : ''}
                      <div class="flex-row" style="gap:6px;">
                        <span class="task-meta-room">Phòng ${esc(t.room_code)}</span>
                        ${badge(t.priority)}
                      </div>
                      <div class="task-title">${esc(t.title)}</div>
                      <div class="task-desc">${esc(t.description)}</div>
                      <div class="muted-sm">Thợ: <b>${esc(t.technician_name || 'Chưa giao thợ')}</b></div>
                      <div class="flex-row">${badge(t.status)}</div>
                      ${t.completion_photo_url ? `<img src="${esc(t.completion_photo_url)}" alt="Ảnh sau sửa" style="width:100%;height:110px;object-fit:cover;border-radius:10px;cursor:pointer;" data-lb="${esc(t.completion_photo_url)}" data-cap="Ảnh sau sửa chữa" />` : ''}
                      ${canAssign ? `
                        <button type="button" class="btn btn-primary btn-block" data-pick-tech="${t.id}">${UI.icon('users')}<span>Chọn thợ</span></button>
                      ` : ''}
                      ${t.status === 'CHO_NHAN_VIEN_DUYET' ? `
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                          <button type="button" class="btn btn-success" data-staff-app="${t.id}" data-ok="1">Duyệt xong</button>
                          <button type="button" class="btn btn-danger" data-staff-app="${t.id}" data-ok="0">Sửa lại</button>
                        </div>
                      ` : ''}
                    </div>
                  `;
                }).join('') || `<div class="muted-sm" style="padding:18px 8px;text-align:center;">Không có phiếu nào</div>`}
              </div>
            `;
          }).join('')}
        </div>

        <aside class="tech-sidebar">
          <div style="font-size:21px;font-weight:800;">Kỹ thuật viên</div>
          <div class="muted-sm">Kéo phiếu ở cột <b>Mới báo</b> hoặc <b>Đã giao thợ</b> thả vào tên thợ bên dưới để giao việc.</div>
          ${data.technicians.map((tech) => {
            const cnt = data.tickets.filter((t) => String(t.technician_id) === String(tech.id) && t.status !== 'HOAN_THANH').length;
            return `
              <div class="tech-drop-card" data-drop-tech="${tech.id}" data-tech-name="${esc(tech.full_name)}">
                ${UI.avatar(tech.full_name, tech.id, true)}
                <div style="min-width:0;">
                  <div style="font-size:18px;font-weight:800;">${esc(tech.full_name)}</div>
                  <div class="muted-sm">Đang giữ: <b>${cnt}</b> phiếu mở</div>
                </div>
              </div>
            `;
          }).join('')}
        </aside>
      </div>
    `;

    container.querySelectorAll('[data-st-chip]').forEach((b) => {
      b.addEventListener('click', () => { st = b.dataset.stChip; load(); });
    });
    container.querySelector('#cbbTrangThaiBaoTri').addEventListener('change', (e) => { st = e.target.value; load(); });
    container.querySelectorAll('[data-lb]').forEach((img) => {
      img.addEventListener('click', (e) => { e.stopPropagation(); UI.openImageLightbox(img.dataset.lb, img.dataset.cap); });
    });

    let draggedTicketId = null;
    container.querySelectorAll('[data-drag-ticket]').forEach((card) => {
      if (card.getAttribute('draggable') !== 'true') return;
      card.addEventListener('dragstart', (e) => {
        draggedTicketId = card.dataset.dragTicket;
        card.classList.add('dragging');
        e.dataTransfer.setData('text/plain', draggedTicketId);
      });
      card.addEventListener('dragend', () => { card.classList.remove('dragging'); draggedTicketId = null; });
    });

    container.querySelectorAll('[data-drop-tech]').forEach((box) => {
      box.addEventListener('dragover', (e) => { if (draggedTicketId) { e.preventDefault(); box.classList.add('drag-over'); } });
      box.addEventListener('dragleave', () => box.classList.remove('drag-over'));
      box.addEventListener('drop', async (e) => {
        box.classList.remove('drag-over');
        if (!draggedTicketId) return;
        e.preventDefault();
        await assignTicket(draggedTicketId, box.dataset.dropTech, box.dataset.techName);
      });
    });

    container.querySelectorAll('[data-staff-app]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const approved = btn.dataset.ok === '1';
        const note = container.querySelector('#txtGhiChuDieuPhoi')?.value || (approved ? 'Đã kiểm tra sửa chữa đạt chuẩn' : 'Chưa đạt, đề nghị kiểm tra sửa lại');
        try {
          const res = await API.post(`/api/maintenance/tickets/${btn.dataset.staffApp}/staff-approve`, { approved, note });
          UI.toast(res.message, 'ok');
          await load();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    });

    container.querySelectorAll('[data-pick-tech]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ticketId = btn.dataset.pickTech;
        const drawer = UI.openDrawer({
          title: 'Chọn kỹ thuật viên',
          subtitle: 'Bấm vào tên thợ để giao phiếu ngay',
          bodyHtml: data.technicians.map((tech) => `
            <button type="button" class="btn btn-outline btn-block" style="justify-content:flex-start;min-height:64px;" data-assign-now="${tech.id}" data-tech-name="${esc(tech.full_name)}">
              ${UI.avatar(tech.full_name, tech.id)}
              <span>${esc(tech.full_name)}</span>
            </button>
          `).join(''),
        });
        drawer.el.querySelectorAll('[data-assign-now]').forEach((b) => {
          b.addEventListener('click', async () => {
            drawer.close();
            await assignTicket(ticketId, b.dataset.assignNow, b.dataset.techName);
          });
        });
      });
    });
  };
  await load();
};

// Kỹ thuật viên: xử lý phiếu được giao, báo giá vật tư & gửi ảnh hoàn thành
Views.MHXuLyKyThuat = async function (container) {
  const tickets = await API.get('/api/maintenance/assigned');
  const materials = [{ name: 'Tụ đề máy lạnh 35uF', qty: 1, unit_price: 180000 }];

  const renderMats = () => {
    const body = container.querySelector('#dgvVatTuDongBody');
    if (!body) return;
    body.innerHTML = materials.map((m, idx) => `
      <tr>
        <td><input data-mi="${idx}" data-f="name" value="${esc(m.name)}" /></td>
        <td style="width:110px;"><input data-mi="${idx}" data-f="qty" type="number" min="1" value="${m.qty}" /></td>
        <td style="width:170px;"><input data-mi="${idx}" data-f="unit_price" type="number" min="0" value="${m.unit_price}" /></td>
        <td style="white-space:nowrap;"><b>${fmtMoney(m.qty * m.unit_price)}</b></td>
        <td style="width:110px;"><button type="button" class="btn btn-danger" data-delm="${idx}">Xóa</button></td>
      </tr>
    `).join('');
    body.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = Number(inp.dataset.mi);
        const f = inp.dataset.f;
        materials[i][f] = f === 'name' ? inp.value : Number(inp.value || 0);
        const sum = materials.reduce((s, x) => s + x.qty * x.unit_price, 0);
        const el = container.querySelector('#lblTongBaoGia');
        if (el) el.textContent = fmtMoney(sum);
      });
    });
    body.querySelectorAll('[data-delm]').forEach((b) => {
      b.addEventListener('click', () => { materials.splice(Number(b.dataset.delm), 1); renderMats(); });
    });
    const el = container.querySelector('#lblTongBaoGia');
    if (el) el.textContent = fmtMoney(materials.reduce((s, x) => s + x.qty * x.unit_price, 0));
  };

  container.innerHTML = `
    <div class="card">
      <div class="card-title">Phiếu sửa chữa được giao cho tôi (${tickets.length})</div>
      <div class="search-list" id="dgvPhieuDuocGan">
        ${tickets.map((t) => `
          <div class="search-card">
            ${t.issue_photo_url ? `<img class="thumb" src="${esc(t.issue_photo_url)}" alt="Ảnh sự cố" data-lb="${esc(t.issue_photo_url)}" />` : ''}
            <div class="search-card-main">
              <div class="flex-row" style="gap:8px;margin-bottom:6px;">
                <span class="chip chip-gray">Phòng ${esc(t.room_code)}</span>
                ${badge(t.status)}
              </div>
              <div class="search-card-title">${esc(t.title)}</div>
              <div class="search-card-sub">${esc(t.description)}</div>
            </div>
            ${t.estimated_cost > 0 ? `<div style="text-align:right;"><b>${fmtMoney(t.estimated_cost)}</b><div class="muted-sm">${t.cost_bearer === 'tenant' ? 'Đề xuất: Người thuê chịu' : 'Đề xuất: Chủ trọ chịu'}</div></div>` : ''}
          </div>
        `).join('') || UI.empty('wrench', 'Chưa có phiếu nào được giao', 'Khi nhân viên điều phối giao việc, phiếu sẽ hiện tại đây.')}
      </div>
    </div>

    ${tickets.length ? `
    <div class="card">
      <div class="card-title">Khảo sát & Gửi báo giá vật tư</div>
      <div class="form-grid">
        <div class="form-row">
          <label for="cbbPhieuKTV">Chọn phiếu sửa chữa</label>
          <select id="cbbPhieuKTV">${tickets.map((t) => `<option value="${t.id}">Phòng ${esc(t.room_code)} – ${esc(t.title)} (${esc(statusLabel(t.status))})</option>`).join('')}</select>
        </div>
        <div class="form-row">
          <label for="cbbBenChiuPhiDeXuat">Đề xuất bên chịu phí</label>
          <select id="cbbBenChiuPhiDeXuat">
            <option value="landlord">Chủ trọ (hao mòn tự nhiên)</option>
            <option value="tenant">Người thuê trọ (lỗi sử dụng)</option>
          </select>
        </div>
        <div class="form-row full">
          <label for="txtMoTaKhaoSat">Ghi chú kiểm tra</label>
          <textarea id="txtMoTaKhaoSat" placeholder="Ghi rõ nguyên nhân hỏng hóc và cách sửa..."></textarea>
        </div>
      </div>
      <div class="mt-12 table-wrap">
        <table id="dgvVatTuDong">
          <thead><tr><th>Tên vật tư</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th><th></th></tr></thead>
          <tbody id="dgvVatTuDongBody"></tbody>
        </table>
      </div>
      <div class="flex-row mt-12" style="justify-content:space-between;">
        <button id="btnThemDongVatTu" type="button" class="btn btn-outline">${UI.icon('plus')}<span>Thêm vật tư</span></button>
        <div style="font-size:22px;font-weight:800;">Tổng cộng: <span id="lblTongBaoGia" style="color:var(--primary-dark);">0 đ</span></div>
      </div>
      <div class="flex-row mt-16">
        <button id="btnBatDauXuLy" type="button" class="btn btn-warn">Bắt đầu sửa (không tốn vật tư)</button>
        <button id="btnGuiBaoGia" type="button" class="btn btn-primary">Gửi báo giá chờ Chủ trọ duyệt</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Báo hoàn thành & Tải ảnh nghiệm thu</div>
      <div class="form-row">
        <label for="fileAnhNghiemThu">Ảnh chụp sau khi sửa xong (bắt buộc)</label>
        <input id="fileAnhNghiemThu" type="file" accept="image/*" />
      </div>
      <button id="btnHoanThanhSuaChua" type="button" class="btn btn-success mt-16">${UI.icon('check')}<span>Hoàn thành sửa chữa</span></button>
      <p class="muted-sm mt-12">Sau khi gửi ảnh, người thuê phòng sẽ kiểm tra và bấm xác nhận hoàn tất.</p>
    </div>` : ''}
  `;
  renderMats();

  container.querySelectorAll('[data-lb]').forEach((img) => {
    img.addEventListener('click', () => UI.openImageLightbox(img.dataset.lb, 'Ảnh sự cố'));
  });
  UI.dropzone(container.querySelector('#fileAnhNghiemThu'), { label: 'Kéo ảnh sau khi sửa xong hoặc bấm để chọn' });

  const btnAdd = container.querySelector('#btnThemDongVatTu');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => {
      materials.push({ name: 'Phụ kiện lắp đặt', qty: 1, unit_price: 50000 });
      renderMats();
    });
    container.querySelector('#btnBatDauXuLy').addEventListener('click', async () => {
      try {
        const res = await API.post(`/api/maintenance/tickets/${container.querySelector('#cbbPhieuKTV').value}/start`, {
          note: container.querySelector('#txtMoTaKhaoSat').value,
        });
        UI.toast(res.message || 'Đã bắt đầu xử lý.', 'ok');
        Views.MHXuLyKyThuat(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
    container.querySelector('#btnGuiBaoGia').addEventListener('click', async () => {
      try {
        const res = await API.post(`/api/maintenance/tickets/${container.querySelector('#cbbPhieuKTV').value}/quote`, {
          note: container.querySelector('#txtMoTaKhaoSat').value,
          materials,
          cost_bearer: container.querySelector('#cbbBenChiuPhiDeXuat').value,
        });
        UI.toast(res.message || 'Đã gửi báo giá cho Chủ trọ.', 'ok');
        Views.MHXuLyKyThuat(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
    container.querySelector('#btnHoanThanhSuaChua').addEventListener('click', async () => {
      const f = container.querySelector('#fileAnhNghiemThu').files[0];
      if (!f) return UI.toast('Bạn chưa chọn ảnh sau khi sửa xong.', 'err');
      const fd = new FormData();
      fd.append('note', container.querySelector('#txtMoTaKhaoSat').value);
      fd.append('completion_photo', f);
      try {
        const res = await API.post(`/api/maintenance/tickets/${container.querySelector('#cbbPhieuKTV').value}/complete`, fd);
        UI.toast(res.message || 'Đã báo hoàn thành sửa chữa.', 'ok');
        Views.MHXuLyKyThuat(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  }
};

// Chủ trọ duyệt chi phí sửa chữa (thẻ báo giá lớn, chọn bên chịu phí trực tiếp)
Views.MHDuyetChiPhiBaoTri = async function (container) {
  const tickets = await API.get('/api/maintenance/pending-approval');
  container.innerHTML = `
    <div class="card">
      <div class="form-row">
        <label for="txtGhiChuPheDuyet">Ghi chú phê duyệt (áp dụng khi bấm duyệt bên dưới)</label>
        <input id="txtGhiChuPheDuyet" type="text" placeholder="Ví dụ: Đồng ý thay vật tư chính hãng" />
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:20px;" id="dgvPhieuChoDuyet">
      ${tickets.map((t) => {
        const quoteEv = (t.timelines || []).slice().reverse().find((ev) => (ev.materials || []).length);
        const isPending = t.status === 'CHO_DUYET_CHI_PHI';
        return `
          <div class="approval-card ${isPending ? 'pending' : ''}">
            <div class="flex-row" style="justify-content:space-between;align-items:flex-start;">
              <div class="flex-row" style="align-items:flex-start;gap:16px;">
                ${t.issue_photo_url ? `<img src="${esc(t.issue_photo_url)}" alt="Ảnh sự cố" style="width:130px;height:100px;object-fit:cover;border-radius:12px;cursor:pointer;" data-lb="${esc(t.issue_photo_url)}" data-cap="${esc(t.title)}" />` : ''}
                <div>
                  <div class="flex-row" style="gap:8px;margin-bottom:6px;">
                    <span class="chip chip-gray">Phòng ${esc(t.room_code)}</span>
                    ${badge(t.status)}
                    <span class="chip ${t.cost_bearer === 'tenant' ? 'chip-yellow' : 'chip-blue'}">${t.cost_bearer === 'tenant' ? 'Đề xuất: Khách chịu' : 'Đề xuất: Chủ trọ chịu'}</span>
                  </div>
                  <div style="font-size:23px;font-weight:800;">${esc(t.title)}</div>
                  <div class="muted-sm mt-8">${esc(t.description || '')}</div>
                </div>
              </div>
              <div style="text-align:right;">
                <div class="muted-sm">Tổng tiền dự kiến</div>
                <div class="approval-total">${fmtMoney(t.estimated_cost)}</div>
              </div>
            </div>

            ${quoteEv ? `
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Tên vật tư</th><th>Số lượng</th><th>Đơn giá</th><th style="text-align:right;">Thành tiền</th></tr></thead>
                  <tbody>
                    ${quoteEv.materials.map((m) => `
                      <tr>
                        <td><b>${esc(m.name)}</b></td>
                        <td>${m.qty}</td>
                        <td>${fmtMoney(m.unit_price)}</td>
                        <td style="text-align:right;"><b>${fmtMoney(m.subtotal || m.qty * m.unit_price)}</b></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : ''}

            ${isPending ? `
              <div class="impact-note">
                Nếu chọn <b>Khách chịu phí</b>, số tiền <b>${fmtMoney(t.estimated_cost)}</b> sẽ tự động cộng vào hóa đơn tháng sau của phòng ${esc(t.room_code)}.
              </div>
              <div class="flex-row">
                <button type="button" class="btn btn-primary" data-app="${t.id}" data-bearer="landlord">${UI.icon('check')}<span>Đồng ý – Chủ trọ trả</span></button>
                <button type="button" class="btn btn-warn" data-app="${t.id}" data-bearer="tenant">${UI.icon('users')}<span>Đồng ý – Khách chịu phí</span></button>
                <button type="button" class="btn btn-danger" data-rej="${t.id}" data-title="${esc(t.title)}">${UI.icon('x')}<span>Từ chối báo giá</span></button>
              </div>
            ` : `<div class="muted-sm">Phiếu này đã được xử lý (${esc(t.cost_bearer === 'tenant' ? 'Người thuê chịu phí' : 'Chủ trọ chịu phí')}).</div>`}
          </div>
        `;
      }).join('') || UI.empty('money', 'Hiện không có báo giá nào chờ duyệt', 'Khi thợ gửi báo giá mới, thông tin sẽ hiện tại đây.')}
    </div>
  `;

  container.querySelectorAll('[data-lb]').forEach((img) => {
    img.addEventListener('click', () => UI.openImageLightbox(img.dataset.lb, img.dataset.cap));
  });

  container.querySelectorAll('[data-app]').forEach((b) => {
    b.addEventListener('click', async () => {
      const bearer = b.dataset.bearer;
      const ok = await UI.confirm({
        title: 'Xác nhận duyệt chi phí',
        message: bearer === 'tenant'
          ? 'Đồng ý báo giá này và cộng vào hóa đơn tháng sau của người thuê?'
          : 'Đồng ý báo giá này và ghi vào chi phí của Chủ trọ?',
        okText: 'Đồng ý duyệt',
      });
      if (!ok) return;
      try {
        const res = await API.post(`/api/maintenance/tickets/${b.dataset.app}/approve`, {
          approved: true,
          cost_bearer: bearer,
          note: container.querySelector('#txtGhiChuPheDuyet').value || 'Đồng ý báo giá vật tư',
        });
        UI.toast(res.message || 'Đã duyệt báo giá.', 'ok');
        Views.MHDuyetChiPhiBaoTri(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-rej]').forEach((b) => {
    b.addEventListener('click', async () => {
      const ok = await UI.confirm({
        title: 'Từ chối báo giá?',
        message: `Yêu cầu thợ khảo sát và báo giá lại cho "${b.dataset.title}"?`,
        okText: 'Từ chối',
        danger: true,
      });
      if (!ok) return;
      try {
        const res = await API.post(`/api/maintenance/tickets/${b.dataset.rej}/approve`, {
          approved: false,
          cost_bearer: 'landlord',
          note: container.querySelector('#txtGhiChuPheDuyet').value || 'Yêu cầu khảo sát lại giá vật tư',
        });
        UI.toast(res.message || 'Đã từ chối báo giá.', 'ok');
        Views.MHDuyetChiPhiBaoTri(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });
};

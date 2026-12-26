// Website 2: Thống kê tiền bạc (Chủ trọ), Tài khoản & Cấp quyền nhân viên, Sơ đồ 40 phòng & Bảng giá, Lương, Giao việc

window.Views = window.Views || {};

const PERMISSION_LABELS = {
  staff: [
    ['manage_bookings', 'Tiếp khách & chuyển HĐ'],
    ['manage_billing', 'Ghi điện nước & thu tiền phòng'],
    ['manage_cashflow', 'Quản lý sổ Thu – Chi'],
    ['manage_maintenance', 'Sắp xếp & duyệt Kỹ thuật viên'],
    ['manage_cleaning', 'Xác nhận dọn vệ sinh phòng'],
  ],
  technician: [
    ['submit_quote', 'Lập & gửi báo giá vật tư'],
    ['complete_ticket', 'Báo hoàn thành sửa chữa'],
  ],
};

function addDaysISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// Chủ trọ: Thống kê & Quản lý tiền bạc + cảnh báo hợp đồng sắp hết hạn
Views.MHDashboardVaTraCuu = async function (container) {
  const [summary, initialSearch, todoData] = await Promise.all([
    API.get('/api/dashboard/summary'),
    API.get('/api/dashboard/search?q=&entityType=ALL'),
    API.get('/api/todo/today').catch(() => ({ total_count: 0, items: [] })),
  ]);

  const rm = summary.room_metrics;
  const fin = summary.financials;
  const cm = summary.contract_metrics || { active_contracts: 0, expiring_30_count: 0, expiring_60_count: 0 };
  const todayTasks = todoData.items || [];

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
        return `<circle cx="80" cy="80" r="${rCirc}" fill="none" stroke="${s.color}" stroke-width="22" stroke-dasharray="${dash} ${circum - dash}" stroke-dashoffset="${-curOff}" transform="rotate(-90 80 80)" />`;
      }).join('')}
      <text x="80" y="76" text-anchor="middle" font-size="26" font-weight="800" fill="#111827">${rm.occupancy_rate}%</text>
      <text x="80" y="98" text-anchor="middle" font-size="14" font-weight="600" fill="#475569">Đã thuê</text>
    </svg>
  `;

  const barData = [
    { label: 'Thu tiền phòng (HĐ)', val: fin.invoice_revenue || 0, text: fmtMoney(fin.invoice_revenue || 0), color: '#059669' },
    { label: 'Thu vận hành (Sổ)', val: fin.cashflow_income || 0, text: fmtMoney(fin.cashflow_income || 0), color: '#0d9488' },
    { label: 'Chờ thu (HĐ)', val: fin.pending_revenue || 0, text: fmtMoney(fin.pending_revenue || 0), color: '#0e6b7c' },
    { label: 'Chi vận hành (Sổ)', val: fin.cashflow_expense || 0, text: fmtMoney(fin.cashflow_expense || 0), color: '#d97706' },
    { label: 'Chi sửa chữa', val: fin.maintenance_expense || 0, text: fmtMoney(fin.maintenance_expense || 0), color: '#ea580c' },
    { label: 'Chi trả lương', val: fin.salary_expense || 0, text: fmtMoney(fin.salary_expense || 0), color: '#dc2626' },
  ];
  const maxBar = Math.max(1, ...barData.map((b) => b.val));

  const series = fin.monthly_series || [];
  const maxSeries = Math.max(1, ...series.flatMap((m) => [m.income, m.expense]));

  const renderSearchCards = (items) => items.map((r) => `
    <div class="search-card">
      <div class="search-card-main">
        <div class="flex-row" style="gap:8px;margin-bottom:4px;">
          <span class="chip chip-blue">${esc(r.entity_type)}</span>
          ${r.room_code ? `<span class="chip chip-gray">Phòng ${esc(r.room_code)}</span>` : ''}
        </div>
        <div class="search-card-title">${esc(r.summary)}</div>
        ${r.note ? `<div class="search-card-sub">${esc(r.note)}</div>` : ''}
      </div>
      <button type="button" class="btn btn-primary" data-inspect="${esc(r.entity_type)}:${esc(r.entity_id)}">${UI.icon('eye')}<span>Xem hồ sơ</span></button>
    </div>
  `).join('') || UI.empty('search', 'Không tìm thấy hồ sơ nào', '');

  container.innerHTML = `
    <div class="grid-4">
      <div class="stat-box success clickable" data-jump="MHQuanLyThuChi">
        <div class="stat-label">Tổng thu thực tế</div>
        <div class="stat-value">${fmtMoney(fin.revenue)}</div>
        <div class="stat-sub">HĐ: ${fmtMoney(fin.invoice_revenue)} · Sổ: ${fmtMoney(fin.cashflow_income)}</div>
      </div>
      <div class="stat-box danger clickable" data-jump="MHQuanLyThuChi">
        <div class="stat-label">Tổng chi (Sổ + Sửa + Lương)</div>
        <div class="stat-value">${fmtMoney(fin.total_expense)}</div>
        <div class="stat-sub">Lãi ròng: <b style="color:${fin.net_profit >= 0 ? '#047857' : '#b91c1c'};">${fmtMoney(fin.net_profit)}</b></div>
      </div>
      <div class="stat-box primary clickable" data-jump="MHQuanTriHeThong">
        <div class="stat-label">Lấp đầy 4 tầng</div>
        <div class="stat-value">${rm.rented}/${rm.total} phòng</div>
        <div class="stat-sub">${rm.empty} trống · ${rm.holding} giữ chỗ · ${rm.preparing} dọn</div>
      </div>
      <div class="stat-box ${cm.expiring_30_count > 0 ? 'danger' : ''} clickable" data-jump="MHHoSoHopDong">
        <div class="stat-label">Hợp đồng sắp hết hạn</div>
        <div class="stat-value">${cm.expiring_30_count} sắp hết (≤30d)</div>
        <div class="stat-sub">${cm.active_contracts} đang hiệu lực · ${cm.expiring_60_count} trong 31–60d</div>
      </div>
    </div>

    ${todayTasks.length ? `
    <div class="card">
      <div class="card-title">Việc Chủ trọ cần xử lý ngay (${todayTasks.length})</div>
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
      </div>
    </div>` : ''}

    <div class="chart-grid">
      <div class="card">
        <div class="card-title" style="font-size:20px;">Cơ cấu Thu – Chi chi tiết</div>
        <div class="bar-chart">
          ${barData.map((b) => `
            <div class="bar-row">
              <span class="bar-label">${esc(b.label)}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${Math.max(b.val > 0 ? 5 : 0, Math.round((b.val / maxBar) * 100))}%;background:${b.color};"></div></div>
              <span class="bar-val">${esc(b.text)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-title" style="font-size:20px;">Tình trạng ${rm.total} phòng hiện tại</div>
        <div class="donut-wrap">
          ${donutSvg}
          <div class="donut-legend">
            ${segs.map((s) => `
              <div class="legend-item"><span><span class="legend-dot" style="background:${s.color};"></span>${esc(s.label)}</span><b>${s.val} phòng</b></div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>

    ${series.length ? `
    <div class="card">
      <div class="card-title" style="font-size:20px;">
        <span>Biến động Thu – Chi 6 tháng gần nhất</span>
        <div class="flex-row" style="font-size:13px;gap:14px;">
          <span><span class="legend-dot" style="background:#059669;"></span>Thu</span>
          <span><span class="legend-dot" style="background:#dc2626;"></span>Chi</span>
        </div>
      </div>
      <div class="monthly-chart">
        ${series.map((m) => `
          <div class="monthly-col">
            <div class="monthly-bars">
              <div class="m-bar income" style="height:${Math.max(m.income > 0 ? 8 : 2, Math.round((m.income / maxSeries) * 124))}px;" title="Thu: ${fmtMoney(m.income)}"></div>
              <div class="m-bar expense" style="height:${Math.max(m.expense > 0 ? 8 : 2, Math.round((m.expense / maxSeries) * 124))}px;" title="Chi: ${fmtMoney(m.expense)}"></div>
            </div>
            <div class="m-label">${esc(m.month.slice(5))}/${esc(m.month.slice(2, 4))}</div>
          </div>
        `).join('')}
      </div>
    </div>` : ''}

    <div class="card">
      <div class="card-title">Tìm kiếm nhanh hồ sơ phòng, hóa đơn &amp; sửa chữa</div>
      <div class="flex-row" style="align-items:stretch;">
        <input id="txtTuKhoaTimKiemMongo" type="text" placeholder="Gõ P101, máy lạnh, R32..." style="flex:1;min-width:240px;" />
        <select id="cbbLoaiDoiTuong" style="width:210px;">
          <option value="ALL">Tất cả hồ sơ</option>
          <option value="maintenance_ticket">Phiếu sửa chữa</option>
          <option value="contract">Biên bản kiểm kê</option>
          <option value="invoice">Hóa đơn thu chi</option>
        </select>
        <button id="btnTimKiemHopNhat" type="button" class="btn btn-primary">${UI.icon('search')}<span>Tìm kiếm</span></button>
      </div>
      <div id="dgvKetQuaTraCuuBody" class="search-list mt-16">${renderSearchCards(initialSearch.results)}</div>
    </div>

    <div class="card">
      <div class="card-title">Hoạt động hệ thống gần đây</div>
      <div class="timeline-list">
        ${summary.recent_audits.slice(0, 10).map((a) => `
          <div class="timeline-item" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <div class="timeline-title">${esc(UI.actionLabel(a.action))}</div>
              <div class="timeline-meta">${esc(a.actor_name || 'Hệ thống')} (${esc(ROLE_LABELS[a.actor_role] || 'Nội bộ')}) · ${fmtDateTime(a.created_at)}</div>
              ${a.note ? `<div class="muted-sm mt-8">${esc(a.note)}</div>` : ''}
            </div>
            ${['invoice', 'maintenance_ticket', 'contract', 'room'].includes(a.pg_ref_type) ? `<button type="button" class="btn btn-outline" data-inspect="${esc(a.pg_ref_type)}:${esc(a.pg_ref_id)}">${UI.icon('eye')}<span>Xem</span></button>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;

  const bindInspect = () => {
    container.querySelectorAll('[data-inspect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [type, id] = btn.dataset.inspect.split(':');
        App.openInspector(type, id);
      });
    });
  };
  bindInspect();
  container.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', () => App.navigate(el.dataset.jump)));
  const doSearch = async () => {
    const q = container.querySelector('#txtTuKhoaTimKiemMongo').value;
    const t = container.querySelector('#cbbLoaiDoiTuong').value;
    const res = await API.get(`/api/dashboard/search?q=${encodeURIComponent(q)}&entityType=${encodeURIComponent(t)}`);
    container.querySelector('#dgvKetQuaTraCuuBody').innerHTML = renderSearchCards(res.results);
    bindInspect();
  };
  container.querySelector('#btnTimKiemHopNhat').addEventListener('click', doSearch);
  container.querySelector('#txtTuKhoaTimKiemMongo').addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); });
};

// Chủ trọ: Quản lý tài khoản & Cấp quyền chi tiết cho Quản lý / Kỹ thuật viên
Views.MHQuanLyTaiKhoan = async function (container) {
  const users = await API.get('/api/admin/users');
  const roleOrder = [
    ['landlord', 'Chủ trọ (Admin)'],
    ['staff', 'Quản lý (Tầng 1–4)'],
    ['technician', 'Kỹ thuật viên'],
    ['tenant', 'Khách hàng (Website 1)'],
  ];

  container.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>Quản lý tài khoản &amp; Cấp quyền nhân viên (${users.length})</span>
        <button type="button" id="btnOpenAddUser" class="btn btn-primary">${UI.icon('plus')}<span>Tạo tài khoản mới</span></button>
      </div>
      <div class="muted-sm" style="margin-bottom:14px;">
        Vai trò cơ sở được <b>khóa cứng</b> tại CSDL để bảo toàn nhật ký. Chủ trọ có thể bật/tắt <b>quyền nghiệp vụ chi tiết</b> cho từng Quản lý và Kỹ thuật viên ngay bên dưới (áp dụng tức thời tại Backend).
      </div>
      <div class="role-buckets" style="grid-template-columns:1fr 1fr;align-items:start;">
        ${roleOrder.map(([roleKey, roleName]) => {
          const group = users.filter((u) => u.role === roleKey);
          const permDefs = PERMISSION_LABELS[roleKey] || [];
          return `
            <div class="role-bucket">
              <div class="role-bucket-title">
                <span>${esc(roleName)}</span>
                <span class="kanban-count">${group.length}</span>
              </div>
              ${group.map((u) => `
                <div class="user-drag-card" style="flex-direction:column;align-items:stretch;gap:8px;${u.is_active ? '' : 'opacity:0.68;background:#f8fafc;'}">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <div class="user-drag-card-main">
                      ${UI.avatar(u.full_name, u.id)}
                      <div style="min-width:0;">
                        <div class="user-drag-name">${esc(u.full_name)}</div>
                        <div class="muted-sm">@${esc(u.username)} · ${esc(u.phone || 'Chưa có SĐT')} ${u.has_cccd ? `· CCCD: ${esc(u.cccd)}` : ''}</div>
                      </div>
                    </div>
                    <span class="chip ${u.is_active ? 'chip-green' : 'chip-red'}">${u.is_active ? 'Hoạt động' : 'Đã khóa'}</span>
                  </div>

                  ${u.role === 'staff' ? `
                    <div class="flex-row" style="justify-content:space-between;gap:6px;border-top:1px solid var(--border);padding-top:8px;">
                      <span class="muted-sm">Phân công tầng:</span>
                      <div class="flex-row" style="gap:6px;">
                        <select data-floor-sel="${u.id}" style="width:110px;min-height:32px;padding:2px 8px;font-size:13px;">
                          <option value="">Chưa gán</option>
                          ${[1,2,3,4].map((fl) => `<option value="${fl}" ${Number(u.managed_floor) === fl ? 'selected' : ''}>Tầng ${fl}</option>`).join('')}
                        </select>
                        <button type="button" class="btn btn-primary" style="min-height:32px;padding:4px 10px;font-size:12px;" data-save-floor="${u.id}">Lưu tầng</button>
                      </div>
                    </div>
                  ` : ''}

                  ${permDefs.length ? `
                    <div style="border-top:1px solid var(--border);padding-top:8px;">
                      <div class="flex-row" style="justify-content:space-between;margin-bottom:6px;">
                        <span class="muted-sm" style="font-weight:700;">Cấp quyền chi tiết:</span>
                        <button type="button" class="btn btn-success" style="min-height:28px;padding:2px 10px;font-size:12px;" data-save-perms="${u.id}">Lưu quyền</button>
                      </div>
                      <div class="perm-grid" data-perm-box="${u.id}">
                        ${permDefs.map(([pk, pl]) => `
                          <label class="perm-check">
                            <input type="checkbox" data-perm-key="${pk}" ${u.permissions?.[pk] !== false ? 'checked' : ''} />
                            <span>${esc(pl)}</span>
                          </label>
                        `).join('')}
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

  container.querySelectorAll('[data-save-perms]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.savePerms;
      const box = container.querySelector(`[data-perm-box="${id}"]`);
      const permissions = {};
      box.querySelectorAll('[data-perm-key]').forEach((chk) => {
        permissions[chk.dataset.permKey] = chk.checked;
      });
      try {
        const res = await API.patch(`/api/admin/users/${id}/permissions`, { permissions });
        UI.toast(res.message, 'ok');
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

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
      const ok = await UI.confirm({ title: `Xóa tài khoản khách "${btn.dataset.uname}"?`, message: 'Chỉ xóa được khách không có hợp đồng hiệu lực.', okText: 'Xóa', danger: true });
      if (!ok) return;
      try {
        const res = await API.delete(`/api/admin/users/${btn.dataset.delTenant}`);
        UI.toast(res.message, 'ok'); Views.MHQuanLyTaiKhoan(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-toggle-u]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextActive = btn.dataset.next === '1';
      try {
        const res = await API.patch(`/api/admin/users/${btn.dataset.toggleU}/toggle-active`, { is_active: nextActive });
        UI.toast(res.message, 'ok'); Views.MHQuanLyTaiKhoan(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });

  container.querySelectorAll('[data-reset-pw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bd = document.createElement('div');
      bd.className = 'modal-backdrop';
      bd.innerHTML = `<div class="modal-panel modal-md"><div class="modal-header"><h2 class="modal-title">Đặt lại mật khẩu: ${esc(btn.dataset.uname)}</h2><button type="button" class="btn btn-outline" data-close-rp>Đóng</button></div><form id="frmRp" class="modal-body-scroll"><div class="form-row"><label>Mật khẩu mới (tối thiểu 8 ký tự)</label><input id="inpRp" type="password" minlength="8" required /></div><div class="flex-row" style="justify-content:flex-end;"><button type="submit" class="btn btn-success">Lưu</button></div></form></div>`;
      const close = () => bd.remove();
      bd.querySelector('[data-close-rp]').addEventListener('click', close);
      bd.querySelector('#frmRp').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await API.post(`/api/admin/users/${btn.dataset.resetPw}/reset-password`, { new_password: bd.querySelector('#inpRp').value.trim() });
          UI.toast(res.message, 'ok'); close();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
      document.body.appendChild(bd);
    });
  });

  container.querySelector('#btnOpenAddUser').addEventListener('click', () => {
    let selectedRole = 'staff';
    const bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.innerHTML = `
      <div class="modal-panel modal-md" role="dialog" aria-modal="true">
        <div class="modal-header"><h2 class="modal-title">Tạo tài khoản nhân sự mới</h2><button type="button" class="btn btn-outline" data-close-u>Đóng</button></div>
        <form id="frmAddUser" class="modal-body-scroll" novalidate>
          <div class="form-row"><label>Vai trò</label><div class="quick-picks">
            <button type="button" class="quick-pick-btn active" data-new-role="staff">Quản lý</button>
            <button type="button" class="quick-pick-btn" data-new-role="technician">Kỹ thuật viên</button>
          </div></div>
          <div class="form-row"><label>Họ và tên *</label><input id="txtNewFullName" required /></div>
          <div class="form-row"><label>Tên đăng nhập *</label><input id="txtNewUsername" required /></div>
          <div class="form-row"><label>Số điện thoại</label><input id="txtNewPhone" /></div>
          <div class="form-row" id="wrapNewFloor"><label>Phân công tầng (Quản lý)</label><select id="cbbNewFloor"><option value="1">Tầng 1</option><option value="2">Tầng 2</option><option value="3">Tầng 3</option><option value="4">Tầng 4</option></select></div>
          <div class="form-row"><label>Mật khẩu ban đầu (tối thiểu 8 ký tự) *</label><input id="txtNewPassword" type="password" required /></div>
          <div class="flex-row" style="justify-content:flex-end;"><button type="submit" class="btn btn-success">Tạo tài khoản</button></div>
        </form>
      </div>
    `;
    const close = () => bd.remove();
    bd.querySelector('[data-close-u]').addEventListener('click', close);
    bd.querySelectorAll('[data-new-role]').forEach((b) => b.addEventListener('click', () => {
      selectedRole = b.dataset.newRole;
      bd.querySelectorAll('[data-new-role]').forEach((x) => x.classList.toggle('active', x === b));
      bd.querySelector('#wrapNewFloor').style.display = selectedRole === 'staff' ? '' : 'none';
    }));
    bd.querySelector('#frmAddUser').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await API.post('/api/admin/users', {
          full_name: bd.querySelector('#txtNewFullName').value.trim(),
          username: bd.querySelector('#txtNewUsername').value.trim(),
          phone: bd.querySelector('#txtNewPhone').value.trim(),
          password: bd.querySelector('#txtNewPassword').value.trim(),
          role: selectedRole,
          managed_floor: selectedRole === 'staff' ? Number(bd.querySelector('#cbbNewFloor').value) : null,
        });
        UI.toast(res.message, 'ok'); close(); Views.MHQuanLyTaiKhoan(container);
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
    document.body.appendChild(bd);
  });
};

// Chủ trọ: Sơ đồ phòng trọ (40 phòng: 10 phòng mỗi tầng) & Bảng giá dịch vụ
Views.MHQuanTriHeThong = async function (container) {
  const [rooms, prices] = await Promise.all([API.get('/api/admin/rooms'), API.get('/api/admin/service-prices')]);
  const floors = [...new Set(rooms.map((r) => Number(r.floor) || 1))].sort((a, b) => a - b);
  const countBy = (st) => rooms.filter((r) => r.status === st).length;

  container.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>Sơ đồ phòng trọ theo tầng (${rooms.length} phòng)</span>
        <button type="button" id="btnToggleAddRoom" class="btn btn-primary">${UI.icon('plus')}<span>Thêm phòng mới</span></button>
      </div>
      <div class="flex-row" style="margin-bottom:16px;">
        <span class="chip chip-blue">Đang thuê: ${countBy('DANG_THUE')}</span>
        <span class="chip chip-green">Phòng trống: ${countBy('TRONG')}</span>
        <span class="chip chip-yellow">Đang giữ chỗ: ${countBy('DANG_GIU_CHO')}</span>
        <span class="chip chip-orange">Đang dọn: ${countBy('DANG_CHUAN_BI')}</span>
      </div>

      ${floors.map((fl) => {
        const flRooms = rooms.filter((r) => Number(r.floor) === fl);
        return `
          <div class="floor-section">
            <div class="floor-title">Tầng ${fl} (${flRooms.length} phòng)</div>
            <div class="floor-grid-dense">
              ${flRooms.map((r) => `
                <div class="room-tile" data-room-id="${r.id}" tabindex="0" role="button">
                  ${r.public_image_url ? `<img class="room-tile-img" src="${esc(r.public_image_url)}" alt="${esc(r.room_name)}" loading="lazy" />` : ''}
                  <div class="room-tile-body">
                    <div class="flex-row" style="justify-content:space-between;gap:6px;">
                      <span class="room-tile-name">${esc(r.room_code)}</span>
                      ${badge(r.status)}
                    </div>
                    <div class="room-tile-price">${fmtMoney(r.base_rent)} <span class="muted-sm">/ tháng</span></div>
                    <div class="muted-sm">${r.area_m2} m² ${r.image_source_url ? (r.image_source_url.includes('nhatot.com') ? '· nhatot.com' : '· phongtro123.com') : ''}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }).join('')}

      <div id="addRoomWrap" class="card mt-16" style="display:none;background:var(--surface-alt);box-shadow:none;">
        <div class="card-title" style="font-size:20px;">Thêm phòng mới</div>
        <form id="frmAddRoom" class="form-grid">
          <div class="form-row"><label>Mã phòng *</label><input id="txtMaPhong" placeholder="P111" required /></div>
          <div class="form-row"><label>Tên phòng *</label><input id="txtTenPhong" placeholder="Phòng 111 – Tầng 1" required /></div>
          <div class="form-row"><label>Giá thuê (đồng/tháng) *</label><input id="txtGiaThue" type="number" min="100000" step="100000" required /></div>
          <div class="form-row"><label>Diện tích (m²) *</label><input id="txtDienTich" type="number" min="5" required /></div>
          <div class="form-row"><label>Tầng *</label><input id="txtTangPhong" type="number" min="1" max="4" value="1" required /></div>
          <div class="form-row"><label>Ghi chú</label><input id="txtMoTaPhong" /></div>
          <div class="form-row full"><label>Ảnh đại diện</label><input id="fileAnhPhongCongKhai" type="file" accept="image/*" /></div>
          <div class="form-row full"><button type="submit" class="btn btn-primary">Lưu phòng mới</button></div>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Bảng giá dịch vụ</div>
      <div class="price-cards" style="grid-template-columns:repeat(auto-fill, minmax(260px, 1fr));">
        ${prices.map((p) => `
          <div class="price-card">
            <div class="price-card-top"><div class="price-card-name"><span>${esc(p.service_name)}</span></div><span class="chip chip-gray">/${esc(p.unit)}</span></div>
            <div class="flex-row" style="gap:8px;margin-top:8px;">
              <input data-price-id="${p.id}" data-name="${esc(p.service_name)}" type="number" min="0" value="${Number(p.unit_price)}" style="flex:1;" />
              <button type="button" class="btn btn-success" data-save-price="${p.id}">Lưu giá</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  UI.dropzone(container.querySelector('#fileAnhPhongCongKhai'), { label: 'Kéo ảnh phòng hoặc bấm chọn' });
  container.querySelector('#btnToggleAddRoom').addEventListener('click', () => {
    const w = container.querySelector('#addRoomWrap');
    w.style.display = w.style.display === 'none' ? 'block' : 'none';
  });
  container.querySelector('#frmAddRoom').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('room_code', container.querySelector('#txtMaPhong').value.trim());
    fd.append('room_name', container.querySelector('#txtTenPhong').value.trim());
    fd.append('base_rent', container.querySelector('#txtGiaThue').value);
    fd.append('area_m2', container.querySelector('#txtDienTich').value);
    fd.append('floor', container.querySelector('#txtTangPhong').value);
    fd.append('description', container.querySelector('#txtMoTaPhong').value);
    const f = container.querySelector('#fileAnhPhongCongKhai').files[0];
    if (f) fd.append('image', f);
    try {
      const res = await API.post('/api/admin/rooms', fd);
      UI.toast(res.message, 'ok'); Views.MHQuanTriHeThong(container);
    } catch (err) { UI.toast(UI.errorText(err), 'err'); }
  });
  container.querySelectorAll('.room-tile').forEach((tile) => {
    tile.addEventListener('click', () => App.openInspector('room', tile.dataset.roomId));
  });
  container.querySelectorAll('[data-save-price]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const inp = container.querySelector(`[data-price-id="${btn.dataset.savePrice}"]`);
      try {
        const res = await API.put(`/api/admin/service-prices/${btn.dataset.savePrice}`, { unit_price: Number(inp.value || 0) });
        UI.toast(res.message, 'ok');
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
  });
};

// Cần làm hôm nay (Quản lý & KTV)
Views.MHCanLamHomNay = async function (container) {
  const data = await API.get('/api/todo/today');
  container.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>Cần làm hôm nay (${data.total_count})</span>
        <span class="chip ${data.total_count > 0 ? 'chip-orange' : 'chip-green'}">${data.total_count > 0 ? `${data.total_count} việc chờ xử lý` : 'Đã hoàn thành tất cả'}</span>
      </div>
      ${data.items.length ? `
        <div class="today-grid">
          ${data.items.map((it) => `
            <div class="today-card ${it.level}">
              <div><div class="today-count">${esc(it.count)}</div><div class="today-title mt-8">${esc(it.title)}</div><div class="today-desc">${esc(it.desc)}</div></div>
              <button type="button" class="btn ${it.level === 'urgent' ? 'btn-danger' : it.level === 'warn' ? 'btn-warn' : 'btn-primary'}" data-todo-jump="${it.view}">${esc(it.btn)}</button>
            </div>
          `).join('')}
        </div>
      ` : UI.empty('check', 'Không có công việc nào cần làm!', '')}
    </div>
  `;
  container.querySelectorAll('[data-todo-jump]').forEach((btn) => btn.addEventListener('click', () => App.navigate(btn.dataset.todoJump)));
};

// Lương nhân viên (Chủ trọ)
Views.MHLuongNhanVien = async function (container) {
  let month = new Date().toISOString().slice(0, 7);
  const load = async () => {
    const data = await API.get(`/api/admin/salaries?month=${encodeURIComponent(month)}`);
    const totalPaid = data.salaries.filter((s) => s.status === 'DA_TRA').reduce((sum, s) => sum + Number(s.net_salary || 0), 0);
    container.innerHTML = `
      <div class="card">
        <div class="card-title">
          <span>Bảng lương Quản lý tháng ${esc(data.month)}</span>
          <div class="flex-row">
            <input id="inpSalaryMonth" type="month" value="${esc(data.month)}" style="width:170px;" />
            <span class="chip chip-green">Đã chi trả: ${fmtMoney(totalPaid)}</span>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${data.salaries.map((s) => {
            const base = Number(s.base_salary ?? s.default_base_salary ?? 7500000);
            const bonus = Number(s.bonus || 0);
            const ded = Number(s.deduction || 0);
            const net = s.status === 'DA_TRA' ? Number(s.net_salary) : Math.max(0, base + bonus - ded);
            return `
              <div class="search-card" style="flex-direction:column;align-items:stretch;gap:10px;padding:12px 14px;">
                <div class="flex-row" style="justify-content:space-between;">
                  <div class="flex-row" style="gap:10px;">${UI.avatar(s.full_name, s.staff_id)}<div><b>${esc(s.full_name)}</b> <span class="chip chip-blue" style="font-size:12px;">${s.managed_floor ? `Tầng ${s.managed_floor}` : 'Chưa gán'}</span></div></div>
                  <div class="flex-row"><span>Thực lĩnh: <b style="color:var(--primary-dark);" data-sal-net="${s.staff_id}">${fmtMoney(net)}</b></span>${s.status === 'DA_TRA' ? `<span class="chip chip-green">Đã trả</span>` : `<span class="chip chip-yellow">Chưa trả</span>`}</div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr 140px auto;gap:10px;align-items:end;border-top:1px solid var(--border);padding-top:10px;">
                  <div class="form-row"><label style="font-size:12px;">Lương cơ bản</label><input type="number" data-sal-base="${s.staff_id}" value="${base}" min="0" /></div>
                  <div class="form-row"><label style="font-size:12px;">Thưởng</label><input type="number" data-sal-bonus="${s.staff_id}" value="${bonus}" min="0" /></div>
                  <div class="form-row"><label style="font-size:12px;">Khấu trừ</label><input type="number" data-sal-ded="${s.staff_id}" value="${ded}" min="0" /></div>
                  <div class="form-row"><label style="font-size:12px;">Hình thức</label><select data-sal-method="${s.staff_id}"><option value="ONLINE" ${s.payment_method !== 'CASH' ? 'selected' : ''}>Chuyển khoản</option><option value="CASH" ${s.payment_method === 'CASH' ? 'selected' : ''}>Tiền mặt</option></select></div>
                  <button type="button" class="btn ${s.status === 'DA_TRA' ? 'btn-outline' : 'btn-success'}" data-pay-sal="${s.staff_id}" data-name="${esc(s.full_name)}">${s.status === 'DA_TRA' ? 'Cập nhật' : 'Thanh toán'}</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
    container.querySelector('#inpSalaryMonth').addEventListener('change', (e) => { month = e.target.value; load(); });
    container.querySelectorAll('[data-pay-sal]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.paySal);
        try {
          const res = await API.post('/api/admin/salaries/pay', {
            staff_id: id,
            salary_month: month,
            base_salary: Number(container.querySelector(`[data-sal-base="${id}"]`).value || 0),
            bonus: Number(container.querySelector(`[data-sal-bonus="${id}"]`).value || 0),
            deduction: Number(container.querySelector(`[data-sal-ded="${id}"]`).value || 0),
            payment_method: container.querySelector(`[data-sal-method="${id}"]`).value,
          });
          UI.toast(res.message, 'ok'); await load();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    });
  };
  await load();
};

// Giao việc cho Quản lý (Chủ trọ giao, Quản lý cập nhật)
Views.MHCongViecVanHanh = async function (container) {
  const isLandlord = App.user?.role === 'landlord';
  const load = async () => {
    const data = await API.get('/api/admin/tasks');
    const COLS = [
      ['CHUA_LAM', 'Chưa làm'],
      ['DANG_LAM', 'Đang làm'],
      ['YEU_CAU_LAM_LAI', 'Cần làm lại'],
      ['HOAN_THANH', 'Hoàn thành'],
    ];
    container.innerHTML = `
      ${isLandlord ? `
      <div class="card">
        <div class="card-title">Giao công việc mới cho Quản lý</div>
        <form id="frmNewTask" class="form-grid">
          <div class="form-row"><label>Việc cần làm *</label><input name="title" placeholder="Ví dụ: Kiểm tra PCCC tầng 2" required /></div>
          <div class="form-row"><label>Giao cho Quản lý *</label><select name="assigned_to" required>${data.staff_list.map((s) => `<option value="${s.id}">${esc(s.full_name)} (Tầng ${s.managed_floor || '—'})</option>`).join('')}</select></div>
          <div class="form-row"><label>Phòng liên quan</label><select name="room_id"><option value="">Chung toàn nhà</option>${data.rooms.map((r) => `<option value="${r.id}">${esc(r.room_code)}</option>`).join('')}</select></div>
          <div class="form-row"><label>Hạn hoàn thành *</label><input type="date" name="due_date" value="${addDaysISO(2)}" required /></div>
          <div class="form-row full"><label>Ghi chú</label><input name="description" placeholder="Mô tả chi tiết yêu cầu..." /></div>
          <div class="form-row full"><button type="submit" class="btn btn-success">${UI.icon('plus')}<span>Giao việc ngay</span></button></div>
        </form>
      </div>` : ''}

      <div class="kanban-board">
        ${COLS.map(([key, title]) => {
          const items = data.tasks.filter((t) => t.status === key);
          return `
            <div class="kanban-col">
              <div class="kanban-col-header"><span>${esc(title)}</span><span class="kanban-count">${items.length}</span></div>
              ${items.map((t) => `
                <div class="task-card not-draggable">
                  <div class="task-title">${esc(t.title)}</div>
                  <div class="task-desc">${esc(t.description || '')}</div>
                  <div class="muted-sm">${t.room_code ? `Phòng ${esc(t.room_code)}` : 'Chung toàn nhà'} · Hạn ${fmtDate(t.due_date)}</div>
                  <div class="muted-sm">Phụ trách: <b>${esc(t.assigned_to_name)}</b></div>
                  <select data-task-st="${t.id}" style="min-height:34px;font-size:13px;">
                    ${COLS.map(([ck, cl]) => `<option value="${ck}" ${t.status === ck ? 'selected' : ''}>${esc(cl)}</option>`).join('')}
                  </select>
                </div>
              `).join('') || `<div class="muted-sm" style="padding:12px;text-align:center;">Trống</div>`}
            </div>
          `;
        }).join('')}
      </div>
    `;

    container.querySelector('#frmNewTask')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      try {
        const res = await API.post('/api/admin/tasks', payload);
        UI.toast(res.message, 'ok'); await load();
      } catch (err) { UI.toast(UI.errorText(err), 'err'); }
    });
    container.querySelectorAll('[data-task-st]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const fd = new FormData(); fd.append('status', sel.value);
        try {
          await API.patch(`/api/admin/tasks/${sel.dataset.taskSt}/status`, fd);
          UI.toast('Đã cập nhật trạng thái công việc.', 'ok'); await load();
        } catch (err) { UI.toast(UI.errorText(err), 'err'); }
      });
    });
  };
  await load();
};

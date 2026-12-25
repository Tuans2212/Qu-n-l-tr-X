const API = {
  tokenKey() {
    return window.PTX_TOKEN_KEY || 'ptx_token';
  },
  getToken() {
    return localStorage.getItem(API.tokenKey()) || '';
  },
  setToken(token) {
    if (token) localStorage.setItem(API.tokenKey(), token);
    else localStorage.removeItem(API.tokenKey());
  },
  async request(path, options = {}) {
    const headers = Object.assign({}, options.headers || {});
    const token = API.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const method = (options.method || 'GET').toUpperCase();
    const res = await fetch(path, { ...options, headers, cache: 'no-store' });
    let data = {};
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      data = await res.json();
    } else {
      data = { message: await res.text() };
    }
    if (!res.ok) {
      const err = new Error(data.message || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    if (method !== 'GET' && !path.startsWith('/api/auth/') && window.App && App.refreshNavBadges) {
      setTimeout(() => App.refreshNavBadges(), 50);
    }
    return data;
  },
  get(path) { return API.request(path); },
  post(path, body) {
    return API.request(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) });
  },
  put(path, body) {
    return API.request(path, { method: 'PUT', body: body instanceof FormData ? body : JSON.stringify(body) });
  },
  patch(path, body) {
    return API.request(path, { method: 'PATCH', body: body instanceof FormData ? body : JSON.stringify(body) });
  },
  delete(path) {
    return API.request(path, { method: 'DELETE' });
  },
};

function fmtMoney(v) {
  return Number(v || 0).toLocaleString('vi-VN') + ' đ';
}
function fmtDateISO(v) {
  if (!v) return '';
  return String(v).slice(0, 10);
}
function fmtDate(v) {
  if (!v) return '—';
  const iso = String(v).slice(0, 10);
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
function fmtDateFull(v = new Date()) {
  const d = v instanceof Date ? v : new Date(v);
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${days[d.getDay()]}, ${dd}/${mm}/${d.getFullYear()}`;
}
function fmtDateTime(v) {
  if (!v) return '—';
  return new Date(v).toLocaleString('vi-VN', {
    hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric',
  });
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
function toast(msg, type = 'ok', opts = {}) {
  if (window.UI && window.UI.toast) {
    return window.UI.toast(type === 'err' ? window.UI.errorText(msg) : msg, type, opts);
  }
  const area = document.getElementById('toastArea');
  if (!area) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  area.appendChild(el);
  setTimeout(() => el.remove(), 5000);
}
function statusLabel(code) {
  if (window.UI && window.UI.statusText) return window.UI.statusText(code);
  return code || '—';
}
function badge(code) {
  if (window.UI && window.UI.statusChip) return window.UI.statusChip(code);
  return `<span class="chip chip-gray">${esc(code || '—')}</span>`;
}

function fmtDaysRemaining(days, status) {
  if (status === 'TERMINATED') return { label: 'Đã thanh lý', cls: 'chip-gray' };
  const n = Number(days);
  if (Number.isNaN(n)) return { label: 'Chưa rõ', cls: 'chip-gray' };
  if (n < 0) return { label: `Quá hạn ${Math.abs(n)} ngày`, cls: 'chip-red' };
  if (n === 0) return { label: 'Hết hạn hôm nay', cls: 'chip-red' };
  if (n <= 30) return { label: `Còn ${n} ngày (Sắp hết hạn)`, cls: 'chip-red' };
  if (n <= 60) return { label: `Còn ${n} ngày`, cls: 'chip-orange' };
  return { label: `Còn ${n} ngày (~${Math.max(1, Math.round(n / 30))} tháng)`, cls: 'chip-green' };
}

const ROLE_LABELS = {
  guest: 'Khách xem phòng',
  tenant_public: 'Khách xem phòng',
  tenant: 'Khách hàng',
  staff: 'Quản lý',
  technician: 'Kỹ thuật viên',
  landlord: 'Chủ trọ (Admin)',
};

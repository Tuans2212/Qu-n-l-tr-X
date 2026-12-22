import fs from 'fs';
import { execSync } from 'child_process';
import { chromium } from 'playwright-core';

const BASE = 'http://localhost:8080';
const OUT_TERM = '/Users/zitdumb/Downloads/OneDrive_1_10-18-2026/QuanLyPhongTroX_PTTKHDT_2026/report_assets/screenshots/test_results.png';
const OUT_JSON = '/Users/zitdumb/Downloads/OneDrive_1_10-18-2026/QuanLyPhongTroX_PTTKHDT_2026/tests/test_results.json';
const SEED_METER = '/Users/zitdumb/Downloads/OneDrive_1_10-18-2026/QuanLyPhongTroX_PTTKHDT_2026/backend/seed_assets/meter_p101_2026_12.png';
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const results = [];
const termLines = [
  '$ cd QuanLyPhongTroX_PTTKHDT_2026/tests && node test_system.mjs',
  'Running automated test suite against application server...',
  '',
];

function record(id, category, name, expected, actual, passed) {
  results.push({ id, category, name, expected, actual, passed });
  const line = `${passed ? '[PASS]' : '[FAIL]'} ${id} | ${category.padEnd(18)} | ${name} => ${actual}`;
  termLines.push(line);
  console.log(line);
}

async function login(username, password = '123456') {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Login ${username} failed: ${res.status} ${JSON.stringify(data)}`);
  return data;
}

function listMinioPrivate(prefix = '') {
  return execSync(
    `docker exec phongtrox-minio sh -c "ls -R /data/private-evidence/${prefix} 2>/dev/null || true"`,
    { encoding: 'utf8' }
  );
}

async function main() {
  const health = await (await fetch(`${BASE}/api/health`)).json();
  record('T01', 'Ha tang 3 kho', 'Healthcheck PostgreSQL + MongoDB + MinIO', 'ok', `pg=${health.postgres} mongo=${health.mongodb} minio=${health.minio}`, !!(health.postgres && health.mongodb && health.minio));

  const r401 = await fetch(`${BASE}/api/dashboard/summary`);
  record('T02', 'Bao mat 401', 'Chan truy cap Dashboard khi chua dang nhap', 'HTTP 401', `HTTP ${r401.status}`, r401.status === 401);

  const landlord = await login('landlord');
  const staff = await login('staff');
  const tech1 = await login('tech1');
  const tech2 = await login('tech2');
  const t101 = await login('tenant101');
  const t102 = await login('tenant102');

  const rStaffAdmin = await fetch(`${BASE}/api/admin/service-prices`, { headers: { Authorization: `Bearer ${staff.token}` } });
  record('T03', 'RBAC 403', 'Staff bi cam xem/sua bang gia goc (UC13)', 'HTTP 403', `HTTP ${rStaffAdmin.status}`, rStaffAdmin.status === 403);

  const rStaffApprove = await fetch(`${BASE}/api/maintenance/pending-approval`, { headers: { Authorization: `Bearer ${staff.token}` } });
  record('T04', 'RBAC 403', 'Staff bi cam tu duyet chi phi bao tri (UC12)', 'HTTP 403', `HTTP ${rStaffApprove.status}`, rStaffApprove.status === 403);

  const rStaffDel = await fetch(`${BASE}/api/billing/invoices/1`, { method: 'DELETE', headers: { Authorization: `Bearer ${staff.token}` } });
  record('T05', 'Bat bien TC', 'Cam xoa hoa don qua API DELETE', 'HTTP 403', `HTTP ${rStaffDel.status}`, rStaffDel.status === 403);

  const t102Invs = await (await fetch(`${BASE}/api/billing/my-invoices`, { headers: { Authorization: `Bearer ${t102.token}` } })).json();
  const inv102 = t102Invs[0];
  const rCrossInv = await fetch(`${BASE}/api/billing/invoices/${inv102.id}`, { headers: { Authorization: `Bearer ${t101.token}` } });
  record('T06', 'Ownership 403', 'Nguoi thue P101 truy cap hoa don P102', 'HTTP 403', `HTTP ${rCrossInv.status}`, rCrossInv.status === 403);

  const rCrossPhoto = await fetch(`${BASE}/api/media/presign?key=${encodeURIComponent(inv102.meter_photo_key)}`, { headers: { Authorization: `Bearer ${t101.token}` } });
  record('T07', 'Ownership 403', 'Nguoi thue P101 xin Presigned URL anh P102', 'HTTP 403', `HTTP ${rCrossPhoto.status}`, rCrossPhoto.status === 403);

  const t102Contracts = await (await fetch(`${BASE}/api/contracts/my`, { headers: { Authorization: `Bearer ${t102.token}` } })).json();
  const rCrossContract = await fetch(`${BASE}/api/contracts/${t102Contracts[0].id}`, { headers: { Authorization: `Bearer ${t101.token}` } });
  record('T08', 'Ownership 403', 'Nguoi thue P101 xem hop dong P102', 'HTTP 403', `HTTP ${rCrossContract.status}`, rCrossContract.status === 403);

  const tech1Tickets = await (await fetch(`${BASE}/api/maintenance/assigned`, { headers: { Authorization: `Bearer ${tech1.token}` } })).json();
  const rCrossTech = await fetch(`${BASE}/api/maintenance/tickets/${tech1Tickets[0].id}/start`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tech2.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ note: 'cross-tech attempt' }),
  });
  record('T09', 'Ownership 403', 'Tech2 thao tac phieu duoc gan cho Tech1', 'HTTP 403', `HTTP ${rCrossTech.status}`, rCrossTech.status === 403);

  const rawPrivateRes = await fetch(`http://localhost:9000/${inv102.meter_photo_key}`);
  record('T10', 'MinIO Security', 'Chan truy cap truc tiep bucket private-evidence', 'HTTP 403', `HTTP ${rawPrivateRes.status}`, rawPrivateRes.status === 403);

  const ownPresign = await (await fetch(`${BASE}/api/media/presign?key=${encodeURIComponent(inv102.meter_photo_key)}`, { headers: { Authorization: `Bearer ${t102.token}` } })).json();
  const presignFetch = await fetch(ownPresign.presigned_url);
  record('T11', 'MinIO Security', 'Tai anh rieng tu qua Presigned URL 10p (dung chu)', 'HTTP 200', `HTTP ${presignFetch.status}`, presignFetch.status === 200);

  const beforeFiles = listMinioPrivate('readings/2099-01');
  const fdBad = new FormData();
  fdBad.append('room_id', '1');
  fdBad.append('billing_month', '2099-01');
  fdBad.append('old_electric', '500');
  fdBad.append('new_electric', '400');
  fdBad.append('old_water', '30');
  fdBad.append('new_water', '35');
  fdBad.append('meter_photo', new Blob([fs.readFileSync(SEED_METER)], { type: 'image/png' }), 'rollback_test.png');
  const rBad = await fetch(`${BASE}/api/billing/readings-and-invoice`, { method: 'POST', headers: { Authorization: `Bearer ${staff.token}` }, body: fdBad });
  const afterFiles = listMinioPrivate('readings/2099-01');
  const noOrphan = !afterFiles.includes('.png') && beforeFiles === afterFiles;
  record('T12', 'Rollback MinIO', 'Xoa anh MinIO khi PG vi pham CHECK (new < old)', 'HTTP 400 & 0 file rac', `HTTP ${rBad.status}, orphan=${!noOrphan}`, rBad.status === 400 && noOrphan);

  let triggerBlocked = false;
  try {
    execSync(`docker exec phongtrox-postgres psql -U phongtrox_admin -d phongtrox -c "DELETE FROM invoices WHERE id = 1;"`, { stdio: 'pipe' });
  } catch (err) {
    triggerBlocked = (err.stderr?.toString() || err.message).includes('KHONG_DUOC_XOA_LICH_SU_TAI_CHINH');
  }
  record('T13', 'Trigger SQL', 'PG Trigger chan DELETE truc tiep tren invoices', 'Blocked', triggerBlocked ? 'KHONG_DUOC_XOA_LICH_SU_TAI_CHINH' : 'NOT BLOCKED', triggerBlocked);

  const llDash = await (await fetch(`${BASE}/api/dashboard/summary`, { headers: { Authorization: `Bearer ${landlord.token}` } })).json();
  const stDash = await (await fetch(`${BASE}/api/dashboard/summary`, { headers: { Authorization: `Bearer ${staff.token}` } })).json();
  const hasP203 = llDash.overdue_preparing_rooms.some((r) => r.room_code === 'P203');
  record('T14', 'Canh bao 48h', 'Canh bao P203 > 48h & an loi nhuan voi Staff', 'true/true', `P203=${hasP203} staff.restricted=${stDash.financials?.restricted}`, hasP203 && stDash.financials?.restricted === true);

  const searchRes = await (await fetch(`${BASE}/api/dashboard/search?q=R32&entityType=ALL`, { headers: { Authorization: `Bearer ${landlord.token}` } })).json();
  const inspRes = await (await fetch(`${BASE}/api/dashboard/inspector/invoice/1`, { headers: { Authorization: `Bearer ${landlord.token}` } })).json();
  record('T15', 'Polyglot 3 kho', 'MongoDB Text Search "R32" & Unified Inspector', 'hits>0 & 3 kho', `hits=${searchRes.results.length} audit=${inspRes.mongodb.audit_logs.length} media=${inspRes.minio.length}`, searchRes.results.length > 0 && inspRes.postgresql && inspRes.mongodb.audit_logs.length > 0 && inspRes.minio.length > 0);

  const users = await (await fetch(`${BASE}/api/admin/users`, { headers: { Authorization: `Bearer ${landlord.token}` } })).json();
  const allowed = new Set(['landlord', 'staff', 'technician', 'tenant']);
  const validRoles = users.every((u) => allowed.has(u.role));
  record('T16', 'Phan quyen CSDL', 'Xac nhan CSDL chi gom dung 4 vai tro hop le', '4 roles', `unique=${[...new Set(users.map((u) => u.role))].sort().join(',')}`, validRoles);

  // UC05 workflow verification
  const rUC05 = await fetch(`${BASE}/api/contracts/active-and-preparing`, { headers: { Authorization: `Bearer ${staff.token}` } });
  const uc05Data = await rUC05.json();
  const hasP203P204 = Array.isArray(uc05Data.preparing_rooms) && uc05Data.preparing_rooms.some((r) => r.room_code === 'P203') && uc05Data.preparing_rooms.some((r) => r.room_code === 'P204');
  record('T17', 'Nghiep vu UC05', 'UC05 API Check-out & Xac nhan phong san sang', 'HTTP 200 & P203,P204', `HTTP ${rUC05.status} active=${uc05Data.active_contracts?.length} prep=${uc05Data.preparing_rooms?.length}`, rUC05.status === 200 && uc05Data.active_contracts?.length >= 3 && hasP203P204);

  const rUC05Deny = await fetch(`${BASE}/api/contracts/active-and-preparing`, { headers: { Authorization: `Bearer ${t101.token}` } });
  record('T18', 'UC05 RBAC 403', 'Nguoi thue P101 goi API thanh ly/xac nhan san sang', 'HTTP 403', `HTTP ${rUC05Deny.status}`, rUC05Deny.status === 403);

  // UC14 drag-and-drop task reassign verification
  const tasksBefore = await (await fetch(`${BASE}/api/admin/tasks`, { headers: { Authorization: `Bearer ${landlord.token}` } })).json();
  const staff2 = tasksBefore.staff_list.find((s) => s.username === 'staff2');
  const origStaff = tasksBefore.staff_list.find((s) => s.username === 'staff');
  const rReassignOk = staff2 ? await fetch(`${BASE}/api/admin/tasks/2/assign`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${landlord.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ assigned_to: staff2.id }),
  }) : { status: 0 };
  if (origStaff && rReassignOk.status === 200) {
    await fetch(`${BASE}/api/admin/tasks/2/assign`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${landlord.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ assigned_to: origStaff.id }),
    });
  }
  record('T19', 'UC14 Keo-tha', 'Chu tro giao lai cong viec cho nhan vien khac (PATCH assign)', 'HTTP 200', `HTTP ${rReassignOk.status} staffCount=${tasksBefore.staff_list.length} taskCount=${tasksBefore.tasks.length}`, rReassignOk.status === 200 && tasksBefore.staff_list.length >= 3 && tasksBefore.tasks.length >= 8);

  const rReassignDeny = await fetch(`${BASE}/api/admin/tasks/2/assign`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${staff.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ assigned_to: staff2 ? staff2.id : 2 }),
  });
  record('T20', 'UC14 RBAC 403', 'Staff bi cam tu chuyen viec sang nhan vien khac', 'HTTP 403', `HTTP ${rReassignDeny.status}`, rReassignDeny.status === 403);

  const rLockLandlord = await fetch(`${BASE}/api/admin/users/1`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${landlord.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'staff' }),
  });
  const rLockStaff = await fetch(`${BASE}/api/admin/users/2`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${landlord.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'landlord' }),
  });
  const rNoNewLandlord = await fetch(`${BASE}/api/admin/users`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${landlord.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'fake_ll', full_name: 'Fake', role: 'landlord' }),
  });
  record('T21', 'Khoa cung role', 'Chan doi vai tro tai khoan & chan tao them Chu tro', '403/403/403', `${rLockLandlord.status}/${rLockStaff.status}/${rNoNewLandlord.status}`, rLockLandlord.status === 403 && rLockStaff.status === 403 && rNoNewLandlord.status === 403);

  const passedCount = results.filter((r) => r.passed).length;
  termLines.push('');
  termLines.push('---------------------------------------------------------------------------------------------');
  termLines.push(`RESULT: ${passedCount}/${results.length} PASSED (${Math.round((passedCount / results.length) * 100)}%) | FAILED: ${results.length - passedCount} | EXIT CODE: ${passedCount === results.length ? 0 : 1}`);
  termLines.push(`Executed at: ${new Date().toISOString()}`);

  fs.writeFileSync(OUT_JSON, JSON.stringify({ timestamp: new Date().toISOString(), total: results.length, passed: passedCount, failed: results.length - passedCount, results }, null, 2));

  // Render authentic macOS-style terminal screenshot of real stdout log
  const escapedLines = termLines.map((ln) => {
    const safe = ln.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (safe.startsWith('[PASS]')) return `<span class="ok">[PASS]</span>${safe.slice(6)}`;
    if (safe.startsWith('[FAIL]')) return `<span class="fail">[FAIL]</span>${safe.slice(6)}`;
    if (safe.startsWith('RESULT:')) return `<span class="res">${safe}</span>`;
    if (safe.startsWith('$ ')) return `<span class="cmd">${safe}</span>`;
    return safe;
  }).join('\n');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body { margin:0; padding:18px; background:#0b1220; }
    .term { background:#0f172a; border:1px solid #334155; border-radius:10px; overflow:hidden; font-family:'SFMono-Regular',Menlo,Monaco,Consolas,monospace; }
    .bar { background:#1e293b; padding:9px 14px; display:flex; align-items:center; gap:8px; color:#cbd5e1; font-size:12px; }
    .dot { width:11px; height:11px; border-radius:50%; }
    pre { margin:0; padding:18px 20px; color:#e2e8f0; font-size:15px; line-height:1.55; white-space:pre-wrap; }
    .ok { color:#34d399; font-weight:700; }
    .fail { color:#f87171; font-weight:700; }
    .res { color:#38bdf8; font-weight:700; }
    .cmd { color:#facc15; font-weight:700; }
  </style></head><body><div class="term">
    <div class="bar"><span class="dot" style="background:#ef4444"></span><span class="dot" style="background:#f59e0b"></span><span class="dot" style="background:#22c55e"></span><span style="margin-left:10px;">zsh — QuanLyPhongTroX_PTTKHDT_2026/tests — node test_system.mjs</span></div>
    <pre>${escapedLines}</pre>
  </div></body></html>`;

  const browser = await chromium.launch({ executablePath: CHROME_PATH, args: ['--no-sandbox', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1140, height: 740 }, deviceScaleFactor: 2 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: OUT_TERM, fullPage: true });
  await browser.close();

  console.log(`\nSaved terminal log screenshot: ${OUT_TERM}`);
  if (passedCount !== results.length) process.exit(1);
}

main().catch((err) => { console.error(err); process.exit(1); });

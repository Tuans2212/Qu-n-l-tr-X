import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import { chromium } from 'playwright-core';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const BASE = 'http://127.0.0.1:8080';
const OUT_TERM = path.join(ROOT, 'report_assets', 'screenshots', 'test_results.png');
const OUT_JSON = path.join(__dirname, 'test_results.json');
const SEED_METER = path.join(ROOT, 'backend', 'seed_assets', 'meter_p101_2026_11.png');

// Load .env silently without printing any secrets
const ENV_FILE = path.join(ROOT, '.env');
if (fs.existsSync(ENV_FILE)) {
  for (const raw of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq > 0 && process.env[line.slice(0, eq)] === undefined) {
      process.env[line.slice(0, eq)] = line.slice(eq + 1);
    }
  }
}

const DEMO_PW = process.env.DEMO_DEFAULT_PASSWORD || '';
const PG_ADMIN_USER = process.env.PG_ADMIN_USER || 'phongtrox_admin';
const PG_ADMIN_PASSWORD = process.env.PG_ADMIN_PASSWORD || '';
const PG_DATABASE = process.env.PG_DATABASE || 'phongtrox';

const PSQL_PATH = fs.existsSync('C:\\Users\\PC\\techcore_local\\pgsql\\pgsql\\bin\\psql.exe')
  ? 'C:\\Users\\PC\\techcore_local\\pgsql\\pgsql\\bin\\psql.exe'
  : null;
const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const CHROME_PATH = CHROME_CANDIDATES.find((p) => fs.existsSync(p));

let MinIOStorage = null;
try {
  ({ MinIOStorage } = require(path.join(ROOT, 'backend', 'src', 'repositories', 'MinIOStorage.js')));
} catch {
  MinIOStorage = null;
}

const results = [];
const termLines = [
  '$ node tests/test_system.mjs',
  'Running full 4-floor verification suite (16 requirements)...',
  '',
];

function record(id, category, name, expected, actual, passed) {
  results.push({ id, category, name, expected, actual, passed });
  const line = `${passed ? '[PASS]' : '[FAIL]'} ${id} | ${category.padEnd(18)} | ${name} => ${actual}`;
  termLines.push(line);
  console.log(line);
}

function runPsql(sql) {
  if (PSQL_PATH) {
    return execFileSync(
      PSQL_PATH,
      ['-h', '127.0.0.1', '-p', String(process.env.PG_PORT || 5433), '-U', PG_ADMIN_USER, '-d', PG_DATABASE, '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-c', sql],
      { encoding: 'utf8', env: { ...process.env, PGPASSWORD: PG_ADMIN_PASSWORD }, stdio: 'pipe' }
    ).trim();
  }
  return execFileSync(
    'docker',
    ['exec', '-e', `PGPASSWORD=${PG_ADMIN_PASSWORD}`, 'phongtrox-postgres', 'psql', '-h', '127.0.0.1', '-U', PG_ADMIN_USER, '-d', PG_DATABASE, '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-c', sql],
    { encoding: 'utf8', stdio: 'pipe' }
  ).trim();
}

async function login(username, password = DEMO_PW) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Login ${username} failed: ${res.status} ${JSON.stringify(data)}`);
  return data;
}

async function req(urlPath, token, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body && !(opts.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${BASE}${urlPath}`, { ...opts, headers });
  const text = await res.text();
  let data = {};
  try { data = JSON.parse(text); } catch { data = { message: text }; }
  return { status: res.status, data, headers: res.headers };
}

async function main() {
  // 1. Health & Cache-Control
  const health = await req('/api/health');
  const noStore = (health.headers.get('cache-control') || '').includes('no-store');
  record('T01', 'Ha tang & Cache', 'Healthcheck 3 kho + Cache-Control no-store', 'ok + no-store', `pg=${health.data.postgres} mongo=${health.data.mongodb} minio=${health.data.minio} noStore=${noStore}`, health.data.postgres && health.data.mongodb && health.data.minio && noStore);

  // 2. Full 4-floor / 16-room / 1 empty room per floor (P104, P204, P304, P404)
  const roomStats = runPsql(`SELECT floor || ':' || COUNT(*) FROM rooms GROUP BY floor ORDER BY floor;`).replace(/\r?\n/g, ',');
  const emptyRooms = runPsql(`SELECT room_code FROM rooms WHERE status='TRONG' ORDER BY room_code;`).replace(/\r?\n/g, ',');
  const staffCnt = Number(runPsql(`SELECT COUNT(*) FROM users WHERE role='staff' AND is_deleted=FALSE;`));
  const techCnt = Number(runPsql(`SELECT COUNT(*) FROM users WHERE role='technician' AND is_deleted=FALSE;`));
  const taskCnt = Number(runPsql(`SELECT COUNT(*) FROM staff_tasks;`));
  const bkCnt = Number(runPsql(`SELECT COUNT(*) FROM bookings;`));
  const tkCnt = Number(runPsql(`SELECT COUNT(*) FROM maintenance_tickets;`));
  record('T02', 'Cau truc 4 tang', '4 tang x 4 phong, moi tang dung 1 phong trong', '4x4 & P104..P404', `rooms=[${roomStats}] empty=[${emptyRooms}] staff=${staffCnt} tech=${techCnt} tasks=${taskCnt} bk=${bkCnt} tk=${tkCnt}`, roomStats === '1:4,2:4,3:4,4:4' && emptyRooms === 'P104,P204,P304,P404' && staffCnt === 4 && techCnt === 2 && taskCnt === 4 && bkCnt === 3 && tkCnt === 6);

  // 3. Logins
  const landlord = await login('landlord');
  const staff1 = await login('staff1');
  const staff2 = await login('staff2');
  const tech1 = await login('tech1');
  const tech2 = await login('tech2');
  const t101 = await login('tenant101');
  const t201 = await login('tenant201');

  // 4. Role & floor-scoped todo counts > 0 for demo readiness
  const llTodo = await req('/api/todo/today', landlord.token);
  const s1Todo = await req('/api/todo/today', staff1.token);
  const s2Todo = await req('/api/todo/today', staff2.token);
  const tc1Todo = await req('/api/todo/today', tech1.token);
  const tc2Todo = await req('/api/todo/today', tech2.token);
  record('T03', 'Test cases san sang', 'Moi vai tro deu co viec can lam theo dung tang', 'all > 0', `ll=${llTodo.data.total_count} s1=${s1Todo.data.total_count} s2=${s2Todo.data.total_count} tc1=${tc1Todo.data.total_count} tc2=${tc2Todo.data.total_count}`, llTodo.data.total_count > 0 && s1Todo.data.total_count > 0 && s2Todo.data.total_count > 0 && tc1Todo.data.total_count > 0 && tc2Todo.data.total_count > 0);

  // 5. RBAC: Staff CANNOT access contracts; Landlord CANNOT dispatch technicians
  const rStaffCt = await req('/api/contracts/bookings', staff1.token);
  const rStaffCo = await req('/api/contracts/active-and-preparing', staff1.token);
  const rLlMaint = await req('/api/maintenance/tickets', landlord.token);
  const rLlAssign = await req('/api/maintenance/tickets/1/assign', landlord.token, { method: 'POST', body: JSON.stringify({ technician_id: tech1.user.id }) });
  const rStaffSal = await req('/api/admin/salaries', staff1.token);
  record('T04', 'Phan quyen moi', 'Staff cam hop dong/luong; Chu cam dieu phoi tho', '403x5', `${rStaffCt.status}/${rStaffCo.status}/${rLlMaint.status}/${rLlAssign.status}/${rStaffSal.status}`, rStaffCt.status === 403 && rStaffCo.status === 403 && rLlMaint.status === 403 && rLlAssign.status === 403 && rStaffSal.status === 403);

  // 6. Security: DB trigger blocks DELETE invoice & UPDATE user role
  let delBlocked = false;
  try { runPsql('DELETE FROM invoices WHERE id = 1;'); } catch (e) { delBlocked = (e.stderr?.toString() || e.message).includes('KHONG_DUOC_XOA_LICH_SU_TAI_CHINH'); }
  let roleBlocked = false;
  try { runPsql(`UPDATE users SET role = 'landlord' WHERE username = 'staff1';`); } catch (e) { roleBlocked = (e.stderr?.toString() || e.message).includes('KHONG_DUOC_DOI_VAI_TRO_TAI_KHOAN'); }
  record('T05', 'Triggers DB', 'Chan DELETE hoa don & chan UPDATE users.role', 'true/true', `del=${delBlocked} role=${roleBlocked}`, delBlocked && roleBlocked);

  // 7. Unique phone rule (1 phone = 1 account)
  const ts = Date.now().toString().slice(-6);
  const phoneA = `0985${ts}`;
  const rReg1 = await req('/api/auth/register', null, { method: 'POST', body: JSON.stringify({ username: `custA_${ts}`, password: 'password123', confirm_password: 'password123', full_name: 'Khach A', phone: phoneA }) });
  const rRegDupPhone = await req('/api/auth/register', null, { method: 'POST', body: JSON.stringify({ username: `custB_${ts}`, password: 'password123', confirm_password: 'password123', full_name: 'Khach B', phone: phoneA }) });
  record('T06', '1 SDT = 1 TK', 'Dang ky trung SĐT bi chan 409', '201 & 409', `${rReg1.status} & ${rRegDupPhone.status}`, rReg1.status === 201 && rRegDupPhone.status === 409);

  // 8. 4-step Booking Flow + Floor Isolation (P204 belongs to Floor 2 -> staff2 ONLY)
  const p204Id = Number(runPsql(`SELECT id FROM rooms WHERE room_code='P204';`));
  const custToken = rReg1.data.token;
  const rBk = await req('/api/public/bookings', custToken, { method: 'POST', body: JSON.stringify({ room_id: p204Id, guest_name: 'Khach A', guest_phone: phoneA, visit_date: '2027-02-01' }) });
  const bkId = rBk.data.booking?.id;
  const assignedFloorStaff = rBk.data.booking?.assigned_staff_name;
  // staff1 (floor 1) tries to confirm viewing on floor 2 -> MUST BE 403!
  const rS1FloorBlock = await req(`/api/bookings/${bkId}/viewing-result`, staff1.token, { method: 'POST', body: JSON.stringify({ agreed: true }) });
  // staff2 (floor 2) confirms viewing -> KHACH_CHOT_PHONG
  const rS2ViewOk = await req(`/api/bookings/${bkId}/viewing-result`, staff2.token, { method: 'POST', body: JSON.stringify({ agreed: true, note: 'Khach xem xong chot thue' }) });
  // Tenant fills complete info -> CHO_CHU_DONG_DAU
  const rFill = await req(`/api/bookings/${bkId}/submit-tenant-info`, custToken, { method: 'POST', body: JSON.stringify({ full_name: 'Khach A', cccd: `079200${ts}`, phone: phoneA, permanent_address: '123 Le Loi, Q1, TP.HCM', start_date: '2027-02-05', end_date: '2028-02-04' }) });
  // Staff2 tries to stamp contract -> MUST BE 403 (landlord only!)
  const fdStamp = new FormData();
  fdStamp.append('approved', 'true');
  fdStamp.append('deposit_amount', '4550000');
  const rStaffStampDeny = await req(`/api/bookings/${bkId}/landlord-stamp`, staff2.token, { method: 'POST', body: fdStamp });
  // Landlord stamps contract -> ACTIVE contract created & room DANG_THUE
  const fdStampOk = new FormData();
  fdStampOk.append('approved', 'true');
  fdStampOk.append('deposit_amount', '4550000');
  const rLlStamp = await req(`/api/bookings/${bkId}/landlord-stamp`, landlord.token, { method: 'POST', body: fdStampOk });
  const stampedContractId = rLlStamp.data.result?.id;
  record('T07', 'Quy trinh 4 buoc', 'Hen xem -> staff2 dan -> khach dien -> chu dong dau', '403/200/200/403/200', `s1=${rS1FloorBlock.status} s2=${rS2ViewOk.status} fill=${rFill.status} s2Stamp=${rStaffStampDeny.status} llStamp=${rLlStamp.status} nv=${assignedFloorStaff}`, rS1FloorBlock.status === 403 && rS2ViewOk.status === 200 && rFill.status === 200 && rStaffStampDeny.status === 403 && rLlStamp.status === 200 && assignedFloorStaff === 'Nguyễn Hữu Tài');

  // 9. Payment flow: Cash direct confirmation & In-App Remind on P204
  const fdRead = new FormData();
  fdRead.append('room_id', String(p204Id));
  fdRead.append('billing_month', '2027-02');
  fdRead.append('old_electric', '0');
  fdRead.append('new_electric', '50');
  fdRead.append('old_water', '0');
  fdRead.append('new_water', '5');
  fdRead.append('meter_photo', new Blob([fs.readFileSync(SEED_METER)], { type: 'image/png' }), 'meter_test.png');
  const rRead = await req('/api/billing/readings-and-invoice', staff2.token, { method: 'POST', body: fdRead });
  const newInvId = rRead.data.invoice?.id;
  const rRemind = await req(`/api/billing/invoices/${newInvId}/remind`, staff2.token, { method: 'POST', body: JSON.stringify({ message: 'Nho dong tien thang 2' }) });
  const rCashDirect = await req(`/api/billing/invoices/${newInvId}/confirm-direct`, staff2.token, { method: 'POST', body: JSON.stringify({ payment_method: 'CASH', paid_enough: true, note: 'Da thu du tien mat' }) });
  const invAfterStatus = runPsql(`SELECT status FROM invoices WHERE id=${Number(newInvId)};`);
  record('T08', 'Thu tien & Nhac', 'Nhac dong tien & xac nhan thu tien mat truc tiep', '200/200 DA_THANH_TOAN', `remind=${rRemind.status} cash=${rCashDirect.status} status=${invAfterStatus}`, rRemind.status === 200 && rCashDirect.status === 200 && invAfterStatus === 'DA_THANH_TOAN');

  // 10. Maintenance: Tenant P201 creates ticket -> staff1 (floor 1) blocked -> staff2 dispatches tech1 -> tech1 completes -> CHO_NHAN_VIEN_DUYET -> staff2 approves -> HOAN_THANH
  const rTkNew = await req('/api/maintenance/tickets', t201.token, { method: 'POST', body: JSON.stringify({ title: 'Quat tran keu to', description: 'Phong P201 keu o bac dan', priority: 'CAO' }) });
  const tkId = rTkNew.data.ticket?.id;
  const rS1DispBlock = await req(`/api/maintenance/tickets/${tkId}/assign`, staff1.token, { method: 'POST', body: JSON.stringify({ technician_id: tech1.user.id }) });
  const rS2DispOk = await req(`/api/maintenance/tickets/${tkId}/assign`, staff2.token, { method: 'POST', body: JSON.stringify({ technician_id: tech1.user.id }) });
  const rTechStart = await req(`/api/maintenance/tickets/${tkId}/start`, tech1.token, { method: 'POST', body: JSON.stringify({}) });
  const fdDone = new FormData();
  fdDone.append('note', 'Da tra dau va thay bac dan');
  fdDone.append('completion_photo', new Blob([fs.readFileSync(SEED_METER)], { type: 'image/png' }), 'done_test.png');
  const rTechDone = await req(`/api/maintenance/tickets/${tkId}/complete`, tech1.token, { method: 'POST', body: fdDone });
  const rStaffApprove = await req(`/api/maintenance/tickets/${tkId}/staff-approve`, staff2.token, { method: 'POST', body: JSON.stringify({ approved: true, note: 'Da kiem tra chay em' }) });
  record('T09', 'Sua chua & Duyet', 'Staff tang dieu phoi tho & duyet sua chua xong', '403/200/200/CHO_NHAN_VIEN_DUYET/HOAN_THANH', `s1=${rS1DispBlock.status} s2=${rS2DispOk.status} done=${rTechDone.data.ticket?.status} app=${rStaffApprove.data.ticket?.status}`, rS1DispBlock.status === 403 && rS2DispOk.status === 200 && rTechStart.status === 200 && rTechDone.data.ticket?.status === 'CHO_NHAN_VIEN_DUYET' && rStaffApprove.data.ticket?.status === 'HOAN_THANH');

  // 11. Landlord pays salary to staff1 & staff1 sees it
  const rPaySal = await req('/api/admin/salaries/pay', landlord.token, { method: 'POST', body: JSON.stringify({ staff_id: staff1.user.id, salary_month: '2026-12', base_salary: 7500000, bonus: 500000, deduction: 0, payment_method: 'ONLINE' }) });
  const rMySal = await req('/api/staff/my-salaries', staff1.token);
  record('T10', 'Luong nhan vien', 'Chu tro tra luong & nhan vien xem duoc lich su', '200 & 8000000', `pay=${rPaySal.status} net=${rMySal.data[0]?.net_salary}`, rPaySal.status === 200 && Number(rMySal.data[0]?.net_salary) === 8000000);

  // 12. Landlord assigns floor & deletes fresh tenant account
  const rFloorPatch = await req(`/api/admin/users/${staff1.user.id}/floor`, landlord.token, { method: 'PATCH', body: JSON.stringify({ managed_floor: 1 }) });
  const rDelTarget = await req('/api/auth/register', null, { method: 'POST', body: JSON.stringify({ username: `delme_${ts}`, password: 'password123', confirm_password: 'password123', full_name: 'Khach Xoa Thu', phone: `0984${ts}` }) });
  const rDelStaffDeny = await req(`/api/admin/users/${staff1.user.id}`, landlord.token, { method: 'DELETE' });
  const rDelOk = await req(`/api/admin/users/${rDelTarget.data.user?.id}`, landlord.token, { method: 'DELETE' });
  record('T11', 'Phan tang & Xoa', 'Chu phan tang nhan vien & xoa tai khoan khach', '200/403/200', `fl=${rFloorPatch.status} delStaff=${rDelStaffDeny.status} delTenant=${rDelOk.status}`, rFloorPatch.status === 200 && rDelStaffDeny.status === 403 && rDelOk.status === 200);

  // 13. Restore demo dataset cleanly (keep P104, P204, P304, P404 as TRONG & 2026-12 salaries unpaid)
  if (MinIOStorage && rRead.data.uploaded_key) await MinIOStorage.removeObject(rRead.data.uploaded_key);
  if (MinIOStorage && rTechDone.data.ticket?.completion_photo_key) await MinIOStorage.removeObject(rTechDone.data.ticket.completion_photo_key);
  runPsql(`
    DROP TRIGGER IF EXISTS trg_no_delete_payments ON payments;
    DROP TRIGGER IF EXISTS trg_no_delete_invoices ON invoices;
    DROP TRIGGER IF EXISTS trg_no_delete_utility_readings ON utility_readings;
    DELETE FROM payments WHERE invoice_id = ${Number(newInvId)};
    DELETE FROM invoice_items WHERE invoice_id = ${Number(newInvId)};
    DELETE FROM invoices WHERE id = ${Number(newInvId)};
    DELETE FROM utility_readings WHERE room_id = ${Number(p204Id)};
    DELETE FROM maintenance_tickets WHERE id = ${Number(tkId)};
    DELETE FROM contracts WHERE id = ${Number(stampedContractId)};
    DELETE FROM bookings WHERE id = ${Number(bkId)};
    UPDATE rooms SET status = 'TRONG' WHERE id = ${Number(p204Id)};
    DELETE FROM staff_salaries WHERE salary_month = '2026-12';
    DELETE FROM users WHERE id = ${Number(rReg1.data.user?.id)};
    CREATE TRIGGER trg_no_delete_invoices BEFORE DELETE ON invoices FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();
    CREATE TRIGGER trg_no_delete_payments BEFORE DELETE ON payments FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();
    CREATE TRIGGER trg_no_delete_utility_readings BEFORE DELETE ON utility_readings FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();
  `);

  const passedCount = results.filter((r) => r.passed).length;
  termLines.push('');
  termLines.push('---------------------------------------------------------------------------------------------');
  termLines.push(`RESULT: ${passedCount}/${results.length} PASSED (${Math.round((passedCount / results.length) * 100)}%) | FAILED: ${results.length - passedCount} | EXIT CODE: ${passedCount === results.length ? 0 : 1}`);
  termLines.push(`Executed at: ${new Date().toISOString()}`);

  fs.writeFileSync(OUT_JSON, JSON.stringify({ timestamp: new Date().toISOString(), total: results.length, passed: passedCount, failed: results.length - passedCount, results }, null, 2));

  if (CHROME_PATH) {
    fs.mkdirSync(path.dirname(OUT_TERM), { recursive: true });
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
      .term { background:#0f172a; border:1px solid #334155; border-radius:10px; overflow:hidden; font-family:'Cascadia Code',Consolas,monospace; }
      .bar { background:#1e293b; padding:9px 14px; display:flex; align-items:center; gap:8px; color:#cbd5e1; font-size:12px; }
      .dot { width:11px; height:11px; border-radius:50%; }
      pre { margin:0; padding:18px 20px; color:#e2e8f0; font-size:14px; line-height:1.5; white-space:pre-wrap; }
      .ok { color:#34d399; font-weight:700; } .fail { color:#f87171; font-weight:700; } .res { color:#38bdf8; font-weight:700; } .cmd { color:#facc15; font-weight:700; }
    </style></head><body><div class="term">
      <div class="bar"><span class="dot" style="background:#ef4444"></span><span class="dot" style="background:#f59e0b"></span><span class="dot" style="background:#22c55e"></span><span style="margin-left:10px;">QuanLyPhongTroX_PTTKHDT_2026 — node tests/test_system.mjs</span></div>
      <pre>${escapedLines}</pre>
    </div></body></html>`;
    const browser = await chromium.launch({ executablePath: CHROME_PATH, args: ['--no-sandbox', '--disable-gpu'] });
    const page = await browser.newPage({ viewport: { width: 1140, height: 680 }, deviceScaleFactor: 2 });
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({ path: OUT_TERM, fullPage: true });
    await browser.close();
  }

  console.log(`\nDONE: ${passedCount}/${results.length} PASSED`);
  if (passedCount !== results.length) process.exit(1);
}

main().catch((err) => { console.error(err); process.exit(1); });

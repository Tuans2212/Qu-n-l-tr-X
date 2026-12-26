import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';
import { chromium } from 'playwright-core';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const WEB1 = 'http://127.0.0.1:8080'; // Khách hàng (guest & tenant)
const WEB2 = 'http://127.0.0.1:8081'; // Nội bộ (landlord, staff, technician)
const OUT_TERM = path.join(ROOT, 'report_assets', 'screenshots', 'test_results.png');
const OUT_TERM_CLASSIC = path.join(ROOT, 'report_assets', 'screenshots_classic', 'test_results.png');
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

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const CHROME_PATH = CHROME_CANDIDATES.find((p) => fs.existsSync(p));

const results = [];
const termLines = [
  '$ node tests/test_system.mjs',
  'Running full 2-portal / 4-floor x 10-room (40 rooms) verification suite...',
  '',
];

function record(id, category, name, expected, actual, passed) {
  results.push({ id, category, name, expected, actual, passed });
  const line = `${passed ? '[PASS]' : '[FAIL]'} ${id} | ${category.padEnd(18)} | ${name} => ${actual}`;
  termLines.push(line);
  console.log(line);
}

function runPsql(sql) {
  return execFileSync(
    'docker',
    ['exec', '-e', `PGPASSWORD=${PG_ADMIN_PASSWORD}`, 'phongtrox-postgres', 'psql', '-h', '127.0.0.1', '-U', PG_ADMIN_USER, '-d', PG_DATABASE, '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-c', sql],
    { encoding: 'utf8', stdio: 'pipe' }
  ).trim();
}

async function loginPortal(baseUrl, portal, username, password = DEMO_PW) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, portal }),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function req(baseUrl, urlPath, token, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body && !(opts.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${urlPath}`, { ...opts, headers });
  const text = await res.text();
  let data = {};
  try { data = JSON.parse(text); } catch { data = { message: text }; }
  return { status: res.status, data, headers: res.headers };
}

async function main() {
  // T01: Healthcheck on both portals (:8080 & :8081) + 3 stores + Cache-Control: no-store
  const h1 = await req(WEB1, '/api/health');
  const h2 = await req(WEB2, '/api/health');
  const noStore = (h1.headers.get('cache-control') || '').includes('no-store');
  const hOk = h1.status === 200 && h2.status === 200 && h1.data.postgres && h1.data.mongodb && h1.data.minio && noStore;
  record(
    'T01',
    'Ha tang 2 cong',
    'Healthcheck Web1 (:8080), Web2 (:8081), 3 kho & no-store',
    'ok + no-store',
    `w1=${h1.status} w2=${h2.status} pg=${h1.data.postgres} mongo=${h1.data.mongodb} minio=${h1.data.minio} noStore=${noStore}`,
    hOk
  );

  // T02: 4 floors x 10 rooms = 40 rooms (P101..P410) + Nhà Tốt real photos
  const roomStats = runPsql(`SELECT floor || ':' || COUNT(*) FROM rooms GROUP BY floor ORDER BY floor;`).replace(/\r?\n/g, ',');
  const totalRooms = Number(runPsql(`SELECT COUNT(*) FROM rooms;`));
  const emptyCnt = Number(runPsql(`SELECT COUNT(*) FROM rooms WHERE status='TRONG';`));
  const nhatotCnt = Number(runPsql(`SELECT COUNT(*) FROM rooms WHERE image_source_url LIKE '%nhatot.com%';`));
  const pubRoomsRes = await req(WEB1, '/api/public/rooms?status=ALL');
  const sampleImgOk = pubRoomsRes.status === 200 && pubRoomsRes.data.length === 40
    ? (await fetch(`${WEB1}${pubRoomsRes.data[39].public_image_url}`)).status === 200
    : false;
  record(
    'T02',
    'Quy mo 4x10 phong',
    '4 tang x 10 phong (40 phong P101-P410) & anh nhatot.com',
    '40 rooms, 40 nhatot, 22 TRONG',
    `total=${totalRooms} [${roomStats}] empty=${emptyCnt} nhatot=${nhatotCnt} p410Img=${sampleImgOk}`,
    totalRooms === 40 && roomStats === '1:10,2:10,3:10,4:10' && emptyCnt === 22 && nhatotCnt === 40 && sampleImgOk
  );

  // T03: Cross-portal isolation (:8080 vs :8081)
  const llOnWeb1 = await loginPortal(WEB1, 'customer', 'landlord');
  const tenantOnWeb2 = await loginPortal(WEB2, 'admin', 'tenant101');
  const llLogin = await loginPortal(WEB2, 'admin', 'landlord');
  const s1Login = await loginPortal(WEB2, 'admin', 'staff1');
  const s2Login = await loginPortal(WEB2, 'admin', 'staff2');
  const tc1Login = await loginPortal(WEB2, 'admin', 'tech1');
  const tc2Login = await loginPortal(WEB2, 'admin', 'tech2');
  const t101Login = await loginPortal(WEB1, 'customer', 'tenant101');
  const t201Login = await loginPortal(WEB1, 'customer', 'tenant201');
  const crossBlocked = llOnWeb1.status === 403 && llOnWeb1.data.error === 'WRONG_PORTAL'
    && tenantOnWeb2.status === 403 && tenantOnWeb2.data.error === 'WRONG_PORTAL'
    && llLogin.status === 200 && t101Login.status === 200;
  record(
    'T03',
    'Tach 2 Website',
    'Chan cheo cong WRONG_PORTAL (403) giua :8080 va :8081',
    '403/403 & 200/200',
    `ll@8080=${llOnWeb1.status} tenant@8081=${tenantOnWeb2.status} ll@8081=${llLogin.status} tenant@8080=${t101Login.status}`,
    crossBlocked
  );

  const landlord = llLogin.data;
  const staff1 = s1Login.data;
  const staff2 = s2Login.data;
  const tech1 = tc1Login.data;
  const tech2 = tc2Login.data;
  const t201 = t201Login.data;

  // T04: Role & floor-scoped todo readiness
  const llTodo = await req(WEB2, '/api/todo/today', landlord.token);
  const s1Todo = await req(WEB2, '/api/todo/today', staff1.token);
  const s2Todo = await req(WEB2, '/api/todo/today', staff2.token);
  const tc1Todo = await req(WEB2, '/api/todo/today', tech1.token);
  const tc2Todo = await req(WEB2, '/api/todo/today', tech2.token);
  record(
    'T04',
    'Test case san sang',
    'Moi vai tro co viec can lam theo dung tang phu trach',
    'all > 0',
    `ll=${llTodo.data.total_count} s1=${s1Todo.data.total_count} s2=${s2Todo.data.total_count} tc1=${tc1Todo.data.total_count} tc2=${tc2Todo.data.total_count}`,
    llTodo.data.total_count > 0 && s1Todo.data.total_count > 0 && s2Todo.data.total_count > 0 && tc1Todo.data.total_count > 0 && tc2Todo.data.total_count > 0
  );

  // T05: RBAC boundaries (staff cannot view contracts/salaries; landlord cannot dispatch technicians)
  const rStaffCt = await req(WEB2, '/api/contracts/bookings', staff1.token);
  const rStaffCo = await req(WEB2, '/api/contracts/active-and-preparing', staff1.token);
  const rLlMaint = await req(WEB2, '/api/maintenance/tickets', landlord.token);
  const rLlAssign = await req(WEB2, '/api/maintenance/tickets/1/assign', landlord.token, { method: 'POST', body: JSON.stringify({ technician_id: tech1.user.id }) });
  const rStaffSal = await req(WEB2, '/api/admin/salaries', staff1.token);
  record(
    'T05',
    'Phan quyen RBAC',
    'Staff cam hop dong/luong; Chu cam dieu phoi KTV',
    '403x5',
    `${rStaffCt.status}/${rStaffCo.status}/${rLlMaint.status}/${rLlAssign.status}/${rStaffSal.status}`,
    rStaffCt.status === 403 && rStaffCo.status === 403 && rLlMaint.status === 403 && rLlAssign.status === 403 && rStaffSal.status === 403
  );

  // T06: DB Triggers block DELETE on 4 financial tables & UPDATE users.role
  const checkDel = (tbl) => {
    try {
      runPsql(`DELETE FROM ${tbl} WHERE id = 1;`);
      return false;
    } catch (e) {
      return (e.stderr?.toString() || e.message).includes('KHONG_DUOC_XOA_LICH_SU_TAI_CHINH');
    }
  };
  const dInv = checkDel('invoices');
  const dPay = checkDel('payments');
  const dUr = checkDel('utility_readings');
  const dCf = checkDel('cashflow_entries');
  let roleBlocked = false;
  try { runPsql(`UPDATE users SET role = 'landlord' WHERE username = 'staff1';`); } catch (e) { roleBlocked = (e.stderr?.toString() || e.message).includes('KHONG_DUOC_DOI_VAI_TRO_TAI_KHOAN'); }
  record(
    'T06',
    'Triggers DB (4+1)',
    'Chan DELETE 4 bang tai chinh & chan UPDATE users.role',
    '5x true',
    `inv=${dInv} pay=${dPay} ur=${dUr} cf=${dCf} role=${roleBlocked}`,
    dInv && dPay && dUr && dCf && roleBlocked
  );

  // T07: Register requires CCCD + 1 phone = 1 account on Web 1
  const ts = Date.now().toString().slice(-6);
  const phoneA = `0985${ts}`;
  const rNoCccd = await req(WEB1, '/api/auth/register', null, {
    method: 'POST',
    body: JSON.stringify({ username: `nocccd_${ts}`, password: 'Password123', confirm_password: 'Password123', full_name: 'Khach Thieu CCCD', phone: phoneA }),
  });
  const rReg1 = await req(WEB1, '/api/auth/register', null, {
    method: 'POST',
    body: JSON.stringify({ username: `custA_${ts}`, password: 'Password123', confirm_password: 'Password123', full_name: 'Khach A', phone: phoneA, cccd: `079200${ts}` }),
  });
  const rRegDupPhone = await req(WEB1, '/api/auth/register', null, {
    method: 'POST',
    body: JSON.stringify({ username: `custB_${ts}`, password: 'Password123', confirm_password: 'Password123', full_name: 'Khach B', phone: phoneA, cccd: `079201${ts}` }),
  });
  record(
    'T07',
    'Dang ky CCCD & SDT',
    'Bat buoc CCCD (400), dang ky thanh cong (201), trung SDT (409)',
    '400/201/409',
    `noCCCD=${rNoCccd.status} ok=${rReg1.status} dup=${rRegDupPhone.status}`,
    rNoCccd.status === 400 && rReg1.status === 201 && rRegDupPhone.status === 409
  );

  // T08: 4-step Booking Flow + Floor Isolation on new Floor 2 room P208
  const p208Id = Number(runPsql(`SELECT id FROM rooms WHERE room_code='P208';`));
  const custToken = rReg1.data.token;
  const rBk = await req(WEB1, '/api/public/bookings', custToken, {
    method: 'POST',
    body: JSON.stringify({ room_id: p208Id, guest_name: 'Khach A', guest_phone: phoneA, visit_date: '2027-02-01' }),
  });
  const bkId = rBk.data.booking?.id;
  const rS1FloorBlock = await req(WEB2, `/api/bookings/${bkId}/viewing-result`, staff1.token, { method: 'POST', body: JSON.stringify({ agreed: true }) });
  const rS2ViewOk = await req(WEB2, `/api/bookings/${bkId}/viewing-result`, staff2.token, { method: 'POST', body: JSON.stringify({ agreed: true, note: 'Khach xem xong chot thue P208' }) });
  const rFill = await req(WEB1, `/api/bookings/${bkId}/submit-tenant-info`, custToken, {
    method: 'POST',
    body: JSON.stringify({ full_name: 'Khach A', cccd: `079200${ts}`, phone: phoneA, permanent_address: '123 Le Loi, Q1, TP.HCM', start_date: '2027-02-05', end_date: '2028-02-04' }),
  });
  const fdStamp = new FormData();
  fdStamp.append('approved', 'true');
  fdStamp.append('deposit_amount', '4850000');
  const rStaffStampDeny = await req(WEB2, `/api/bookings/${bkId}/landlord-stamp`, staff2.token, { method: 'POST', body: fdStamp });
  const fdStampOk = new FormData();
  fdStampOk.append('approved', 'true');
  fdStampOk.append('deposit_amount', '4850000');
  const rLlStamp = await req(WEB2, `/api/bookings/${bkId}/landlord-stamp`, landlord.token, { method: 'POST', body: fdStampOk });
  const stampedContractId = rLlStamp.data.result?.id;
  record(
    'T08',
    'Dat phong P208',
    'Hen xem -> staff1 bi chan -> staff2 chot -> chu dong dau HD',
    '403/200/200/403/200',
    `s1=${rS1FloorBlock.status} s2=${rS2ViewOk.status} fill=${rFill.status} s2Stamp=${rStaffStampDeny.status} llStamp=${rLlStamp.status}`,
    rS1FloorBlock.status === 403 && rS2ViewOk.status === 200 && rFill.status === 200 && rStaffStampDeny.status === 403 && rLlStamp.status === 200
  );

  // T09: Billing + remind + cash direct confirm + soft void invoice
  const fdRead = new FormData();
  fdRead.append('room_id', String(p208Id));
  fdRead.append('billing_month', '2027-02');
  fdRead.append('old_electric', '0');
  fdRead.append('new_electric', '50');
  fdRead.append('old_water', '0');
  fdRead.append('new_water', '5');
  fdRead.append('meter_photo', new Blob([fs.readFileSync(SEED_METER)], { type: 'image/png' }), 'meter_test.png');
  const rRead = await req(WEB2, '/api/billing/readings-and-invoice', staff2.token, { method: 'POST', body: fdRead });
  const newInvId = rRead.data.invoice?.id;
  const rRemind = await req(WEB2, `/api/billing/invoices/${newInvId}/remind`, staff2.token, { method: 'POST', body: JSON.stringify({ message: 'Nho dong tien thang 2' }) });
  const rCashDirect = await req(WEB2, `/api/billing/invoices/${newInvId}/confirm-direct`, staff2.token, { method: 'POST', body: JSON.stringify({ payment_method: 'CASH', paid_enough: true, note: 'Da thu du tien mat' }) });
  const invAfterStatus = runPsql(`SELECT status FROM invoices WHERE id=${Number(newInvId)};`);
  const rDelInvApi = await req(WEB2, `/api/billing/invoices/${newInvId}`, landlord.token, { method: 'DELETE' });
  record(
    'T09',
    'Hoa don & Thu tien',
    'Phat hanh -> nhac no -> thu tien mat -> chan DELETE API',
    '200/200/DA_THANH_TOAN/403',
    `read=${rRead.status} rem=${rRemind.status} cash=${rCashDirect.status} st=${invAfterStatus} delApi=${rDelInvApi.status}`,
    rRead.status === 201 || rRead.status === 200
      ? (rRemind.status === 200 && rCashDirect.status === 200 && invAfterStatus === 'DA_THANH_TOAN' && (rDelInvApi.status === 403 || rDelInvApi.status === 405))
      : false
  );

  // T10: Maintenance 6-step workflow with floor isolation
  const rTkNew = await req(WEB1, '/api/maintenance/tickets', t201.token, { method: 'POST', body: JSON.stringify({ title: 'Quat tran keu to', description: 'Phong P201 keu o bac dan', priority: 'CAO' }) });
  const tkId = rTkNew.data.ticket?.id;
  const rS1DispBlock = await req(WEB2, `/api/maintenance/tickets/${tkId}/assign`, staff1.token, { method: 'POST', body: JSON.stringify({ technician_id: tech1.user.id }) });
  const rS2DispOk = await req(WEB2, `/api/maintenance/tickets/${tkId}/assign`, staff2.token, { method: 'POST', body: JSON.stringify({ technician_id: tech1.user.id }) });
  const rTechStart = await req(WEB2, `/api/maintenance/tickets/${tkId}/start`, tech1.token, { method: 'POST', body: JSON.stringify({}) });
  const fdDone = new FormData();
  fdDone.append('note', 'Da tra dau va thay bac dan');
  fdDone.append('completion_photo', new Blob([fs.readFileSync(SEED_METER)], { type: 'image/png' }), 'done_test.png');
  const rTechDone = await req(WEB2, `/api/maintenance/tickets/${tkId}/complete`, tech1.token, { method: 'POST', body: fdDone });
  const rStaffApprove = await req(WEB2, `/api/maintenance/tickets/${tkId}/staff-approve`, staff2.token, { method: 'POST', body: JSON.stringify({ approved: true, note: 'Da kiem tra chay em' }) });
  record(
    'T10',
    'Bao tri & Duyet',
    'Dieu phoi dung tang -> KTV sua -> Quan ly duyet xong',
    '403/200/200/CHO_NHAN_VIEN_DUYET/HOAN_THANH',
    `s1=${rS1DispBlock.status} s2=${rS2DispOk.status} done=${rTechDone.data.ticket?.status} app=${rStaffApprove.data.ticket?.status}`,
    rS1DispBlock.status === 403 && rS2DispOk.status === 200 && rTechStart.status === 200 && rTechDone.data.ticket?.status === 'CHO_NHAN_VIEN_DUYET' && rStaffApprove.data.ticket?.status === 'HOAN_THANH'
  );

  // T11: Salary + Cashflow immutable entry + JSONB permissions
  const rPaySal = await req(WEB2, '/api/admin/salaries/pay', landlord.token, { method: 'POST', body: JSON.stringify({ staff_id: staff1.user.id, salary_month: '2026-12', base_salary: 7500000, bonus: 500000, deduction: 0, payment_method: 'ONLINE' }) });
  const rMySal = await req(WEB2, '/api/staff/my-salaries', staff1.token);
  const rCfAdd = await req(WEB2, '/api/cashflow', landlord.token, {
    method: 'POST',
    body: JSON.stringify({ entry_type: 'CHI', category: 'Test demo', title: `Chi thu nghiem ${ts}`, amount: 50000, payment_method: 'CASH' }),
  });
  const cfId = rCfAdd.data.entry?.id;
  const rCfDel = await req(WEB2, `/api/cashflow/${cfId}`, landlord.token, { method: 'DELETE' });
  record(
    'T11',
    'Luong & Thu-Chi',
    'Tra luong (8tr), ghi so Thu-Chi & chan DELETE Thu-Chi',
    '200/8000000/201/403',
    `pay=${rPaySal.status} net=${rMySal.data[0]?.net_salary} cf=${rCfAdd.status} delCf=${rCfDel.status}`,
    rPaySal.status === 200 && Number(rMySal.data[0]?.net_salary) === 8000000 && (rCfAdd.status === 200 || rCfAdd.status === 201) && (rCfDel.status === 403 || rCfDel.status === 405)
  );

  // T12: Landlord assigns floor, toggles JSONB permission & deletes fresh tenant account
  const rFloorPatch = await req(WEB2, `/api/admin/users/${staff1.user.id}/floor`, landlord.token, { method: 'PATCH', body: JSON.stringify({ managed_floor: 1 }) });
  const rPermToggle = await req(WEB2, `/api/admin/users/${staff1.user.id}/permissions`, landlord.token, { method: 'PATCH', body: JSON.stringify({ manage_cashflow: true }) });
  const rDelTarget = await req(WEB1, '/api/auth/register', null, {
    method: 'POST',
    body: JSON.stringify({ username: `delme_${ts}`, password: 'Password123', confirm_password: 'Password123', full_name: 'Khach Xoa Thu', phone: `0984${ts}`, cccd: `079209${ts}` }),
  });
  const rDelStaffDeny = await req(WEB2, `/api/admin/users/${staff1.user.id}`, landlord.token, { method: 'DELETE' });
  const rDelOk = await req(WEB2, `/api/admin/users/${rDelTarget.data.user?.id}`, landlord.token, { method: 'DELETE' });
  record(
    'T12',
    'Phan quyen & Xoa',
    'Phan tang, cap quyen JSONB & xoa TK khach (chan xoa NV)',
    '200/200/403/200',
    `fl=${rFloorPatch.status} perm=${rPermToggle.status} delStaff=${rDelStaffDeny.status} delTenant=${rDelOk.status}`,
    rFloorPatch.status === 200 && rPermToggle.status === 200 && rDelStaffDeny.status === 403 && rDelOk.status === 200
  );

  // Restore clean demo dataset (keep all 40 rooms in seed state!)
  runPsql(`
    DROP TRIGGER IF EXISTS trg_no_delete_payments ON payments;
    DROP TRIGGER IF EXISTS trg_no_delete_invoices ON invoices;
    DROP TRIGGER IF EXISTS trg_no_delete_utility_readings ON utility_readings;
    DROP TRIGGER IF EXISTS trg_no_delete_cashflow_entries ON cashflow_entries;
    DELETE FROM cashflow_entries WHERE id = ${Number(cfId || -1)};
    DELETE FROM payments WHERE invoice_id = ${Number(newInvId || -1)};
    DELETE FROM invoice_items WHERE invoice_id = ${Number(newInvId || -1)};
    DELETE FROM invoices WHERE id = ${Number(newInvId || -1)};
    DELETE FROM utility_readings WHERE room_id = ${Number(p208Id)};
    DELETE FROM maintenance_tickets WHERE id = ${Number(tkId || -1)};
    DELETE FROM contracts WHERE id = ${Number(stampedContractId || -1)};
    DELETE FROM bookings WHERE id = ${Number(bkId || -1)};
    UPDATE rooms SET status = 'TRONG' WHERE id = ${Number(p208Id)};
    DELETE FROM staff_salaries WHERE salary_month = '2026-12';
    DELETE FROM users WHERE id IN (${Number(rReg1.data.user?.id || -1)}, ${Number(rDelTarget.data.user?.id || -1)});
    CREATE TRIGGER trg_no_delete_invoices BEFORE DELETE ON invoices FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();
    CREATE TRIGGER trg_no_delete_payments BEFORE DELETE ON payments FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();
    CREATE TRIGGER trg_no_delete_utility_readings BEFORE DELETE ON utility_readings FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();
    CREATE TRIGGER trg_no_delete_cashflow_entries BEFORE DELETE ON cashflow_entries FOR EACH ROW EXECUTE FUNCTION prevent_delete_financial_records();
  `);

  const passedCount = results.filter((r) => r.passed).length;
  termLines.push('');
  termLines.push('-------------------------------------------------------------------------------------------------');
  termLines.push(`RESULT: ${passedCount}/${results.length} PASSED (${Math.round((passedCount / results.length) * 100)}%) | FAILED: ${results.length - passedCount} | EXIT CODE: ${passedCount === results.length ? 0 : 1}`);
  termLines.push(`Executed at: ${new Date().toISOString()}`);

  fs.writeFileSync(OUT_JSON, JSON.stringify({ timestamp: new Date().toISOString(), total: results.length, passed: passedCount, failed: results.length - passedCount, results }, null, 2));

  if (CHROME_PATH) {
    fs.mkdirSync(path.dirname(OUT_TERM), { recursive: true });
    fs.mkdirSync(path.dirname(OUT_TERM_CLASSIC), { recursive: true });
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
      .term { background:#0f172a; border:1px solid #334155; border-radius:10px; overflow:hidden; font-family:'Menlo','Cascadia Code',Consolas,monospace; }
      .bar { background:#1e293b; padding:9px 14px; display:flex; align-items:center; gap:8px; color:#cbd5e1; font-size:12px; }
      .dot { width:11px; height:11px; border-radius:50%; }
      pre { margin:0; padding:18px 20px; color:#e2e8f0; font-size:13.2px; line-height:1.5; white-space:pre-wrap; }
      .ok { color:#34d399; font-weight:700; } .fail { color:#f87171; font-weight:700; } .res { color:#38bdf8; font-weight:700; } .cmd { color:#facc15; font-weight:700; }
    </style></head><body><div class="term">
      <div class="bar"><span class="dot" style="background:#ef4444"></span><span class="dot" style="background:#f59e0b"></span><span class="dot" style="background:#22c55e"></span><span style="margin-left:10px;">QuanLyPhongTroX_PTTKHDT_2026 — node tests/test_system.mjs (2 Web · 40 phòng)</span></div>
      <pre>${escapedLines}</pre>
    </div></body></html>`;
    const browser = await chromium.launch({ executablePath: CHROME_PATH, args: ['--no-sandbox', '--disable-gpu'] });
    const page = await browser.newPage({ viewport: { width: 1220, height: 680 }, deviceScaleFactor: 2 });
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({ path: OUT_TERM, fullPage: true });
    await browser.close();
    fs.copyFileSync(OUT_TERM, OUT_TERM_CLASSIC);
  }

  console.log(`\nDONE: ${passedCount}/${results.length} PASSED`);
  if (passedCount !== results.length) process.exit(1);
}

main().catch((err) => { console.error(err); process.exit(1); });

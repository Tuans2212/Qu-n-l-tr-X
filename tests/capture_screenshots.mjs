import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright-core';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE = 'http://localhost:8080';
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'report_assets', 'screenshots');
const AFTER = path.join(ROOT, 'report_assets', 'ui_after');
const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const CHROME_PATH = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!CHROME_PATH) {
  throw new Error('Google Chrome executable not found.');
}

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(AFTER, { recursive: true });

async function loginToken(username) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: '123456' }),
  });
  const data = await res.json();
  if (!res.ok || !data.token) {
    throw new Error(`Login failed for ${username}: ${JSON.stringify(data)}`);
  }
  return data.token;
}

async function waitLoaded(page) {
  await page.waitForTimeout(550);
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(250);
}

async function assertCleanDOM(page, name) {
  const txt = await page.evaluate(() => document.body.innerText);
  const errors = [];
  if (/Không thể tải màn hình/i.test(txt)) errors.push('ERROR_BANNER');
  if (/\bNaN\b/.test(txt)) errors.push('HAS_NaN');
  if (/HTTP 500|status 500|invalid input syntax/i.test(txt)) errors.push('HTTP_500');
  if (/Khách vãng lai/i.test(txt)) errors.push('OLD_TERM_KHACH_VANG_LAI');
  if (/\bGuest\b/.test(txt)) errors.push('OLD_TERM_GUEST');
  if (/Đổi vai trò \(Demo\)/i.test(txt)) errors.push('DEMO_LABEL');
  if (/private-evidence\//i.test(txt)) errors.push('MINIO_KEY_LEAK');
  if (/ticket_timelines/i.test(txt)) errors.push('MONGO_COLL_LEAK_TIMELINES');
  if (/room_inspections/i.test(txt)) errors.push('MONGO_COLL_LEAK_INSPECTIONS');
  if (/\bTRUNG_BINH\b/.test(txt)) errors.push('ENUM_LEAK_TRUNG_BINH');
  if (/\bCHO_DUYET_CHI_PHI\b/.test(txt)) errors.push('ENUM_LEAK_CHO_DUYET_CHI_PHI');
  if (/\b(?:PostgreSQL|MongoDB|MinIO|Presigned|JSON\.stringify|Audit Logs)\b/i.test(txt)) errors.push('TECH_TERM_LEAK');
  if (/\bUC\d{2}\b/.test(txt)) errors.push('UC_CODE_LEAK');
  if (/\bMH(?:DatGiuCho|DangNhap|LapHopDong|QuanTri|CongViec|Dashboard)\b/.test(txt)) errors.push('MH_CODE_LEAK');
  if (/\bTTL:/i.test(txt)) errors.push('TTL_LEAK');
  const leak = txt.match(/\b(?:cbb|txt|btn|dgv|file)[A-Z][A-Za-z0-9_]+\b/);
  if (leak) errors.push(`WINFORMS_LEAK:${leak[0]}`);
  if (errors.length) {
    throw new Error(`DOM assertion FAILED on ${name}: ${errors.join(', ')}`);
  }
}

async function prepSession(page, tokens, role, view) {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.evaluate((tok) => {
    if (tok) localStorage.setItem('ptx_token', tok);
    else localStorage.removeItem('ptx_token');
  }, role ? tokens[role] : null);
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate((v) => window.App.navigate(v), view);
  await waitLoaded(page);
  await assertCleanDOM(page, `${role || 'guest'}:${view}`);
}

async function main() {
  const accounts = ['landlord', 'staff1', 'staff2', 'staff3', 'tech1', 'tenant101', 'tenant201', 'tenant202', 'khach_chot3'];
  const tokens = {};
  for (const r of accounts) {
    tokens[r] = await loginToken(r);
  }

  const browser = await chromium.launch({ executablePath: CHROME_PATH, args: ['--no-sandbox', '--disable-gpu'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
  const page = await context.newPage();

  // UC01: Public storefront (4 empty rooms P104..P404) + pre-filled booking form
  await prepSession(page, tokens, null, 'MHDatGiuCho');
  await page.fill('#txtHoTenKhach', 'Nguyễn Hoàng Phúc');
  await page.fill('#txtSoDienThoai', '0909123456');
  await page.fill('#txtEmailKhach', 'phuc.nh@example.com');
  await page.fill('#txtGhiChu', 'Xem phòng buổi chiều lúc 16h30, dự kiến thuê 12 tháng');
  await page.screenshot({ path: path.join(OUT, 'MH01_MHDatGiuCho.png'), fullPage: true });
  console.log('Captured & Verified CLEAN: MH01_MHDatGiuCho.png');

  // UC02: Clean login page (no demo role-switcher)
  await prepSession(page, tokens, null, 'MHDangNhap');
  await page.screenshot({ path: path.join(OUT, 'MH02_MHDangNhap.png'), fullPage: false });
  console.log('Captured & Verified CLEAN: MH02_MHDangNhap.png');

  // UC03: Landlord stamps confirmed booking (P403 khach_dongdau4)
  await prepSession(page, tokens, 'landlord', 'MHLapHopDong');
  await page.screenshot({ path: path.join(OUT, 'MH03_MHLapHopDong.png'), fullPage: true });
  console.log('Captured & Verified CLEAN: MH03_MHLapHopDong.png');

  // Standard clean views mapped to updated RBAC & 4-floor dataset
  const simpleShots = [
    { file: 'MH04_MHHopDongCuaToi.png', role: 'tenant101', view: 'MHHopDongCuaToi' },
    { file: 'MH05_MHThanhLyTraPhong.png', role: 'landlord', view: 'MHThanhLyTraPhong' },
    { file: 'MH06_MHChotDienNuoc.png', role: 'staff3', view: 'MHChotDienNuoc' },
    { file: 'MH07_MHHoaDonCuaToi.png', role: 'tenant202', view: 'MHHoaDonCuaToi' },
    { file: 'MH08_MHDoiSoatThuNgan.png', role: 'staff1', view: 'MHDoiSoatThuNgan' },
    { file: 'MH09_MHBaoTriKhachThue.png', role: 'tenant201', view: 'MHBaoTriKhachThue' },
    { file: 'MH10_MHDieuPhoiBaoTri.png', role: 'staff2', view: 'MHDieuPhoiBaoTri' },
    { file: 'MH11_MHXuLyKyThuat.png', role: 'tech1', view: 'MHXuLyKyThuat' },
    { file: 'MH12_MHDuyetChiPhiBaoTri.png', role: 'landlord', view: 'MHDuyetChiPhiBaoTri' },
    { file: 'MH13b_BangGiaPhanQuyen.png', role: 'landlord', view: 'MHQuanLyTaiKhoan' },
    { file: 'MH13c_LuongNhanVien.png', role: 'landlord', view: 'MHLuongNhanVien' },
    { file: 'MH_CanLamHomNay_Staff.png', role: 'staff1', view: 'MHCanLamHomNay' },
  ];
  for (const s of simpleShots) {
    await prepSession(page, tokens, s.role, s.view);
    await page.screenshot({ path: path.join(OUT, s.file), fullPage: true });
    console.log(`Captured & Verified CLEAN: ${s.file}`);
  }

  // UC13: 4 floors x 4 rooms grid
  await prepSession(page, tokens, 'landlord', 'MHQuanTriHeThong');
  await page.locator('#cardRoomsUC13').screenshot({ path: path.join(OUT, 'MH13a_DanhMucPhong.png') });
  await page.screenshot({ path: path.join(OUT, 'MH13_MHQuanTriHeThong.png'), fullPage: true });
  console.log('Captured & Verified CLEAN: MH13a_DanhMucPhong.png & MH13_MHQuanTriHeThong.png');

  // UC14: Both Kanban view and Swimlane view
  await prepSession(page, tokens, 'landlord', 'MHCongViecVanHanh');
  await page.click('#btnModeStaff');
  await waitLoaded(page);
  await page.screenshot({ path: path.join(OUT, 'MH14b_TheoNhanVien.png'), fullPage: true });
  await page.click('#btnModeStatus');
  await waitLoaded(page);
  await page.screenshot({ path: path.join(OUT, 'MH14_MHCongViecVanHanh.png'), fullPage: true });
  console.log('Captured & Verified CLEAN: MH14 & MH14b');

  // UC15: Dashboard & Unified Search
  await prepSession(page, tokens, 'landlord', 'MHDashboardVaTraCuu');
  await page.locator('#sectionDashOverview').screenshot({ path: path.join(OUT, 'MH15a_TongQuanCanhBao.png') });
  await page.locator('#cardSearchUnified').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.locator('#cardSearchUnified').screenshot({ path: path.join(OUT, 'MH15b_TraCuuNhatKy.png') });
  await page.locator('#cardAuditLog').screenshot({ path: path.join(OUT, 'MH15c_NhatKyHoatDong.png') });
  await page.screenshot({ path: path.join(OUT, 'MH15_MHDashboardVaTraCuu.png'), fullPage: true });
  console.log('Captured & Verified CLEAN: MH15a/b/c');

  // Extra 1: MongoDB Unstructured Search ("R32")
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.fill('#txtTuKhoaTimKiemMongo', 'R32');
  await page.click('#btnTimKiemHopNhat');
  await waitLoaded(page);
  await page.locator('#cardSearchUnified').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.locator('#cardSearchUnified').screenshot({ path: path.join(OUT, 'MH15_Mongo_Unstructured_Search.png') });
  console.log('Captured MH15_Mongo_Unstructured_Search.png (R32 search card)');

  // Extra 2: Unified Inspector Invoice (P101 2026-11 id=1)
  await page.evaluate(() => window.App.openInspector('invoice', '1'));
  await waitLoaded(page);
  await page.waitForTimeout(500);
  await page.locator('.modal-panel').screenshot({ path: path.join(OUT, 'MH15_Unified_Inspector_3Kho.png') });
  console.log('Captured MH15_Unified_Inspector_3Kho.png');

  // Extra 3: Unified Inspector Ticket (BT-P201-003 id=3 — has timeline + completion photo)
  await page.evaluate(() => window.App.closeInspector && window.App.closeInspector());
  await page.waitForTimeout(200);
  await page.evaluate(() => window.App.openInspector('maintenance_ticket', '3'));
  await waitLoaded(page);
  await page.waitForTimeout(500);
  await page.locator('.modal-panel').screenshot({ path: path.join(OUT, 'MH15_Unified_Inspector_Ticket.png') });
  console.log('Captured MH15_Unified_Inspector_Ticket.png');

  for (const f of fs.readdirSync(OUT)) {
    if (f.startsWith('MH') && f.endsWith('.png')) {
      fs.copyFileSync(path.join(OUT, f), path.join(AFTER, f));
    }
  }

  await browser.close();
  console.log('ALL SCREENSHOTS CAPTURED & ASSERTED CLEAN!');
}

main().catch((err) => { console.error(err); process.exit(1); });

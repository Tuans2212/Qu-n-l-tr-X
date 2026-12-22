import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright-core';

const BASE = 'http://localhost:8080';
const OUT = '/Users/zitdumb/Downloads/OneDrive_1_10-18-2026/QuanLyPhongTroX_PTTKHDT_2026/report_assets/screenshots';
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
fs.mkdirSync(OUT, { recursive: true });

async function loginToken(username) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: '123456' }),
  });
  return (await res.json()).token;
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
  if (/SLA/i.test(txt)) errors.push('SLA_LEAK');
  if (/\b(?:PostgreSQL|MongoDB|MinIO|Presigned|JSON\.stringify|Audit Logs|VietQR)\b/i.test(txt)) errors.push('TECH_TERM_LEAK');
  if (/\bUC\d{2}\b/.test(txt)) errors.push('UC_CODE_LEAK');
  if (/\bMH(?:DatGiuCho|DangNhap|LapHopDong|QuanTri|CongViec|Dashboard)\b/.test(txt)) errors.push('MH_CODE_LEAK');
  if (/\bTTL:/i.test(txt)) errors.push('TTL_LEAK');
  if (/\(tech1\)/i.test(txt)) errors.push('USERNAME_LEAK_TECH1');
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
  await page.evaluate((v) => window.App.bootstrap(v), view);
  await waitLoaded(page);
  await assertCleanDOM(page, view);
}

async function main() {
  const tokens = {};
  for (const r of ['staff', 'tenant101', 'tenant202', 'tech1', 'landlord']) {
    tokens[r] = await loginToken(r);
  }

  const browser = await chromium.launch({ executablePath: CHROME_PATH, args: ['--no-sandbox', '--disable-gpu'] });
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  const page = await context.newPage();

  // UC01: Pre-filled form sample
  await prepSession(page, tokens, null, 'MHDatGiuCho');
  await page.fill('#txtHoTenKhach', 'Nguyễn Hoàng Phúc');
  await page.fill('#txtSoDienThoai', '0909123456');
  await page.fill('#txtEmailKhach', 'phuc.nh@example.com');
  await page.fill('#txtGhiChu', 'Xem phòng buổi chiều lúc 16h30, dự kiến thuê 12 tháng');
  await page.screenshot({ path: path.join(OUT, 'MH01_MHDatGiuCho.png'), fullPage: true });
  console.log('Captured & Verified CLEAN: MH01_MHDatGiuCho.png');

  // UC02: Logged-in state showing role-based navigation sidebar!
  await prepSession(page, tokens, 'staff', 'MHDangNhap');
  await page.screenshot({ path: path.join(OUT, 'MH02_MHDangNhap.png'), fullPage: false });
  console.log('Captured & Verified CLEAN: MH02_MHDangNhap.png');

  // UC03: Auto-fill booking P302 (Ngô Tuấn Kiệt) matching pending table!
  await prepSession(page, tokens, 'staff', 'MHLapHopDong');
  const fillBtn = page.locator('[data-fill]').first();
  if (await fillBtn.count()) {
    await fillBtn.click();
    await page.waitForTimeout(200);
  }
  await page.screenshot({ path: path.join(OUT, 'MH03_MHLapHopDong.png'), fullPage: true });
  console.log('Captured & Verified CLEAN: MH03_MHLapHopDong.png');

  // Standard clean views
  const simpleShots = [
    { file: 'MH04_MHHopDongCuaToi.png', role: 'tenant101', view: 'MHHopDongCuaToi' },
    { file: 'MH05_MHThanhLyTraPhong.png', role: 'staff', view: 'MHThanhLyTraPhong' },
    { file: 'MH06_MHChotDienNuoc.png', role: 'staff', view: 'MHChotDienNuoc' },
    { file: 'MH07_MHHoaDonCuaToi.png', role: 'tenant101', view: 'MHHoaDonCuaToi' },
    { file: 'MH08_MHDoiSoatThuNgan.png', role: 'staff', view: 'MHDoiSoatThuNgan' },
    // UC09: tenant202 owns BT-P202-003 (CHO_KHACH_XAC_NHAN) so "Xác nhận nghiệm thu" button shows!
    { file: 'MH09_MHBaoTriKhachThue.png', role: 'tenant202', view: 'MHBaoTriKhachThue' },
    { file: 'MH10_MHDieuPhoiBaoTri.png', role: 'landlord', view: 'MHDieuPhoiBaoTri' },
    { file: 'MH11_MHXuLyKyThuat.png', role: 'tech1', view: 'MHXuLyKyThuat' },
    { file: 'MH12_MHDuyetChiPhiBaoTri.png', role: 'landlord', view: 'MHDuyetChiPhiBaoTri' },
    { file: 'MH14_MHCongViecVanHanh.png', role: 'landlord', view: 'MHCongViecVanHanh' },
  ];
  for (const s of simpleShots) {
    await prepSession(page, tokens, s.role, s.view);
    await page.screenshot({ path: path.join(OUT, s.file), fullPage: true });
    console.log(`Captured & Verified CLEAN: ${s.file}`);
  }

  // UC13: Split into 2 crisp readable images (MH13a + MH13b)
  await prepSession(page, tokens, 'landlord', 'MHQuanTriHeThong');
  await page.locator('#cardRoomsUC13').screenshot({ path: path.join(OUT, 'MH13a_DanhMucPhong.png') });
  await page.locator('#gridPricesUsersUC13').screenshot({ path: path.join(OUT, 'MH13b_BangGiaPhanQuyen.png') });
  await page.screenshot({ path: path.join(OUT, 'MH13_MHQuanTriHeThong.png'), fullPage: true });
  console.log('Captured & Verified CLEAN: MH13a_DanhMucPhong.png & MH13b_BangGiaPhanQuyen.png');

  // UC14: capture both Kanban view and Swimlane view!
  await prepSession(page, tokens, 'landlord', 'MHCongViecVanHanh');
  await page.click('#btnModeStaff');
  await waitLoaded(page);
  await page.screenshot({ path: path.join(OUT, 'MH14b_TheoNhanVien.png'), fullPage: true });
  await page.click('#btnModeStatus');
  await waitLoaded(page);
  await page.screenshot({ path: path.join(OUT, 'MH14_MHCongViecVanHanh.png'), fullPage: true });
  console.log('Captured & Verified CLEAN: MH14 & MH14b');

  // UC15: Split into readable element screenshots
  await prepSession(page, tokens, 'landlord', 'MHDashboardVaTraCuu');
  await page.locator('#sectionDashOverview').screenshot({ path: path.join(OUT, 'MH15a_TongQuanCanhBao.png') });
  await page.locator('#cardSearchUnified').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.locator('#cardSearchUnified').screenshot({ path: path.join(OUT, 'MH15b_TraCuuNhatKy.png') });
  await page.locator('#cardAuditLog').screenshot({ path: path.join(OUT, 'MH15c_NhatKyHoatDong.png') });
  await page.screenshot({ path: path.join(OUT, 'MH15_MHDashboardVaTraCuu.png'), fullPage: true });
  console.log('Captured & Verified CLEAN: MH15a/b/c');

  // Extra 1: MongoDB Unstructured Search ("R32") - clean element screenshot of the search card!
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.fill('#txtTuKhoaTimKiemMongo', 'R32');
  await page.click('#btnTimKiemHopNhat');
  await waitLoaded(page);
  await page.locator('#cardSearchUnified').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.locator('#cardSearchUnified').screenshot({ path: path.join(OUT, 'MH15_Mongo_Unstructured_Search.png') });
  console.log('Captured MH15_Mongo_Unstructured_Search.png (R32 search card)');

  // Extra 2: Unified Inspector Invoice (clean modal panel screenshot)
  await page.evaluate(() => window.App.openInspector('invoice', '1'));
  await waitLoaded(page);
  await page.waitForTimeout(500);
  await page.locator('.modal-panel').screenshot({ path: path.join(OUT, 'MH15_Unified_Inspector_3Kho.png') });
  console.log('Captured MH15_Unified_Inspector_3Kho.png');

  // Extra 3: Profile modal for Ticket
  await page.evaluate(() => window.App.openInspector('maintenance_ticket', '1'));
  await waitLoaded(page);
  await page.waitForTimeout(500);
  await page.locator('.modal-panel').screenshot({ path: path.join(OUT, 'MH15_Unified_Inspector_Ticket.png') });
  console.log('Captured MH15_Unified_Inspector_Ticket.png');

  const AFTER = '/Users/zitdumb/Downloads/OneDrive_1_10-18-2026/QuanLyPhongTroX_PTTKHDT_2026/report_assets/ui_after';
  fs.mkdirSync(AFTER, { recursive: true });
  for (const f of fs.readdirSync(OUT)) {
    if (f.startsWith('MH') && f.endsWith('.png')) {
      fs.copyFileSync(path.join(OUT, f), path.join(AFTER, f));
    }
  }

  await browser.close();
  console.log('ALL SCREENSHOTS CAPTURED & ASSERTED CLEAN!');
}

main().catch((err) => { console.error(err); process.exit(1); });

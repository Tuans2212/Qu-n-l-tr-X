import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright-core';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT, '.env');
const OUT = path.join(ROOT, 'report_assets', 'screenshots');
const WEB1 = process.env.PTX_WEB1_URL || 'http://127.0.0.1:18080';
const WEB2 = process.env.PTX_WEB2_URL || 'http://127.0.0.1:18081';

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const CHROME_PATH = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!CHROME_PATH) throw new Error('Google Chrome executable not found.');

function readEnvPassword() {
  if (process.env.DEMO_DEFAULT_PASSWORD) return process.env.DEMO_DEFAULT_PASSWORD;
  const txt = fs.readFileSync(ENV_PATH, 'utf8');
  for (const line of txt.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('DEMO_DEFAULT_PASSWORD=')) {
      return trimmed.slice('DEMO_DEFAULT_PASSWORD='.length).trim().replace(/^['"]|['"]$/g, '');
    }
  }
  throw new Error('DEMO_DEFAULT_PASSWORD not found in .env');
}

const DEMO_PW = readEnvPassword();
fs.mkdirSync(OUT, { recursive: true });

async function apiLogin(baseUrl, username) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: DEMO_PW }),
  });
  const data = await res.json();
  if (!res.ok || !data.token) {
    throw new Error(`Login failed (${username} on ${baseUrl}): ${res.status}`);
  }
  return data.token;
}

async function waitClean(page) {
  await page.waitForTimeout(450);
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(250);
  // Wait for all visible images to finish loading
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('img')];
    await Promise.all(
      imgs.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((r) => {
          img.addEventListener('load', r, { once: true });
          img.addEventListener('error', r, { once: true });
          setTimeout(r, 4000);
        });
      })
    );
  });
  // Remove any toast notifications so banners never overlap the UI
  await page.evaluate(() => {
    document.querySelectorAll('.toast, .toast-container, #toastContainer, #toastHost').forEach((el) => el.remove());
  });
  await page.waitForTimeout(100);
}

async function assertCleanDOM(page, label) {
  const txt = await page.evaluate(() => document.body.innerText);
  const bad = [];
  if (/Không thể tải màn hình|Chưa mở được trang này/i.test(txt)) bad.push('LOAD_ERROR');
  if (/\bNaN\b/.test(txt)) bad.push('HAS_NaN');
  if (/HTTP 500|status 500|invalid input syntax/i.test(txt)) bad.push('HTTP_500');
  if (/\bUC\d{2}\b/.test(txt)) bad.push('UC_CODE_LEAK');
  if (/\bMH(?:DatGiuCho|DangNhap|DangKy|LapHopDong|QuanTri|CongViec|Dashboard|DoiSoat|ChotDien|XuLy)\b/.test(txt)) bad.push('MH_CODE_LEAK');
  if (bad.length) throw new Error(`DOM check failed on ${label}: ${bad.join(', ')}`);
}

async function openSession(page, baseUrl, tokenKey, token, view) {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ([k, t]) => {
      localStorage.clear();
      if (t) localStorage.setItem(k, t);
    },
    [tokenKey, token]
  );
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    document.querySelectorAll('.toast, .toast-container, #toastContainer, #toastHost').forEach((el) => el.remove());
  });
  if (view) {
    await page.evaluate((v) => window.App.navigate(v), view);
  }
  await waitClean(page);
  await assertCleanDOM(page, `${baseUrl}:${view || 'default'}`);
}

async function shot(page, file, opts = {}) {
  const p = path.join(OUT, file);
  await page.screenshot({ path: p, fullPage: opts.fullPage ?? false });
  const sz = fs.statSync(p).size;
  console.log(`OK ${file} (${Math.round(sz / 1024)} KB)`);
}

async function main() {
  // Advance ticket BT-P201-003 (id=3) via staff2 ONLY inside isolated ptx_cap_tmp DB so SC09 shows real acceptance button
  const tokStaff2 = await apiLogin(WEB2, 'staff2');
  const ticketsRes = await fetch(`${WEB2}/api/maintenance/tickets`, {
    headers: { Authorization: `Bearer ${tokStaff2}` },
  });
  const ticketsList = await ticketsRes.json();
  const tk3 = Array.isArray(ticketsList) ? ticketsList.find((t) => t.ticket_code === 'BT-P201-003') : null;
  if (tk3 && tk3.status === 'CHO_NHAN_VIEN_DUYET') {
    const appRes = await fetch(`${WEB2}/api/maintenance/tickets/${tk3.id}/staff-approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokStaff2}` },
      body: JSON.stringify({ approved: true, note: 'Đã kiểm tra ảnh hoàn thành đạt yêu cầu.' }),
    });
    console.log('Advanced BT-P201-003 to CHO_KHACH_XAC_NHAN:', appRes.status);
  }

  const cTokens = {
    khach_xem1: await apiLogin(WEB1, 'khach_xem1'),
    khach_chot3: await apiLogin(WEB1, 'khach_chot3'),
    tenant101: await apiLogin(WEB1, 'tenant101'),
    tenant201: await apiLogin(WEB1, 'tenant201'),
    tenant202: await apiLogin(WEB1, 'tenant202'),
  };
  const aTokens = {
    landlord: await apiLogin(WEB2, 'landlord'),
    staff1: await apiLogin(WEB2, 'staff1'),
    staff2: tokStaff2,
    staff3: await apiLogin(WEB2, 'staff3'),
    tech1: await apiLogin(WEB2, 'tech1'),
  };

  const browser = await chromium.launch({ executablePath: CHROME_PATH, args: ['--no-sandbox', '--disable-gpu'] });
  const context = await browser.newContext({ viewport: { width: 1366, height: 840 }, deviceScaleFactor: 1.5 });
  const page = await context.newPage();

  // ================= WEBSITE 1 (:18080) — SC01..SC09 =================
  // SC01 (UC01): Danh sách 26 phòng công khai
  await openSession(page, WEB1, 'ptx_customer_token', null, 'MHDatGiuCho');
  await shot(page, 'SC01_Web1_DanhSach26Phong.png', { fullPage: false });

  // SC02 (UC02): Đăng ký tài khoản kèm CCCD
  await openSession(page, WEB1, 'ptx_customer_token', null, 'MHDangKy');
  await shot(page, 'SC02_Web1_DangKyCCCD.png', { fullPage: false });

  // SC03 (UC03): Đăng nhập Khách hàng
  await openSession(page, WEB1, 'ptx_customer_token', null, 'MHDangNhap');
  await shot(page, 'SC03_Web1_DangNhapKhachHang.png', { fullPage: false });

  // SC04 (UC04): Đặt lịch hẹn xem & Hủy giữ chỗ (khach_xem1)
  await openSession(page, WEB1, 'ptx_customer_token', cTokens.khach_xem1, 'MHDatGiuCho');
  await shot(page, 'SC04_Web1_DatLichXemVaGiuCho.png', { fullPage: false });

  // SC05 (UC05): Bổ sung thông tin hồ sơ thuê sau khi chốt phòng (khach_chot3)
  await openSession(page, WEB1, 'ptx_customer_token', cTokens.khach_chot3, 'MHDatGiuCho');
  await page.locator('[data-fill-info-form]').first().scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(200);
  await shot(page, 'SC05_Web1_NopHoSoThuePhong.png', { fullPage: false });

  // SC06 (UC06): Hợp đồng của tôi & gửi yêu cầu gia hạn/trả phòng
  await openSession(page, WEB1, 'ptx_customer_token', cTokens.tenant101, 'MHHopDongCuaToi');
  await shot(page, 'SC06_Web1_HopDongCuaToi.png', { fullPage: false });

  // SC07 (UC07): Xem hóa đơn, ảnh đồng hồ & thanh toán VietQR
  await openSession(page, WEB1, 'ptx_customer_token', cTokens.tenant202, 'MHHoaDonCuaToi');
  await shot(page, 'SC07_Web1_HoaDonVaThanhToanVietQR.png', { fullPage: true });

  // SC08 (UC08): Báo hỏng thiết bị kèm ảnh hiện trường
  await openSession(page, WEB1, 'ptx_customer_token', cTokens.tenant201, 'MHBaoTriKhachThue');
  await shot(page, 'SC08_Web1_BaoHongSuCo.png', { fullPage: false });

  // SC09 (UC09): Xác nhận nghiệm thu bảo trì (scroll to ticket card with button)
  await page.locator('#dgvPhieuBaoTriCuaToi').scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(200);
  await shot(page, 'SC09_Web1_NghiemThuBaoTri.png', { fullPage: false });

  // ================= WEBSITE 2 (:18081) — SC10..SC29 =================
  // SC10 (UC10): Đăng nhập Cổng Nội bộ
  await openSession(page, WEB2, 'ptx_admin_token', null, 'MHDangNhap');
  await shot(page, 'SC10_Web2_DangNhapNoiBo.png', { fullPage: false });

  // SC11 (UC11): Tiếp khách, dẫn xem & chuyển hồ sơ HĐ sang Chủ trọ (staff1)
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.staff1, 'MHXuLyYeuCauKhach');
  await shot(page, 'SC11_Web2_TiepKhachChuyenHD.png', { fullPage: false });

  // SC15 (UC15): Dọn vệ sinh & mở lại phòng trống (staff2 — P203 đang dọn)
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.staff2, 'MHXuLyYeuCauKhach');
  await page.locator('#frmStaffCleanReady').scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(200);
  await shot(page, 'SC15_Web2_DonPhongSanSang.png', { fullPage: false });

  // SC12 (UC12): Chủ trọ kiểm tra CCCD & Ký đóng dấu HĐ
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.landlord, 'MHLapHopDong');
  await shot(page, 'SC12_Web2_KyDongDauHopDong.png', { fullPage: true });

  // SC13 (UC13): Hồ sơ hợp đồng đã ký & theo dõi hạn còn lại
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.landlord, 'MHHoSoHopDong');
  await shot(page, 'SC13_Web2_HoSoHopDongDaKy.png', { fullPage: false });

  // SC14 (UC14): Duyệt gia hạn & Thanh lý Check-out khấu trừ cọc
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.landlord, 'MHThanhLyTraPhong');
  await shot(page, 'SC14_Web2_GiaHanThanhLyCheckOut.png', { fullPage: true });

  // SC16 (UC16): Chốt chỉ số điện nước & phát hành hóa đơn (staff3)
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.staff3, 'MHChotDienNuoc');
  await shot(page, 'SC16_Web2_ChotDienNuocHoaDon.png', { fullPage: true });

  // SC17 (UC17): Đối soát thu tiền, nhắc nợ & quét quá hạn (staff1)
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.staff1, 'MHDoiSoatThuNgan');
  await shot(page, 'SC17_Web2_DoiSoatThuTienNhacNo.png', { fullPage: false });

  // SC18 (UC18): Chủ trọ hủy hóa đơn lập sai (modal nhập lý do)
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.landlord, 'MHDoiSoatThuNgan');
  await page.evaluate(() => {
    document.querySelectorAll('.toast, .toast-container, #toastContainer, #toastHost').forEach((el) => el.remove());
  });
  const voidBtn = page.locator('[data-void-inv]').first();
  await voidBtn.click();
  await page.waitForTimeout(200);
  await page.fill('#txtLyDoHuyHoaDon', 'Nhập nhầm chỉ số điện tháng 12, hủy để phát hành lại hóa đơn đúng.');
  await shot(page, 'SC18_Web2_HuyHoaDonLapSai.png', { fullPage: false });
  await page.click('#btnCloseVoidModal');

  // SC19 (UC19): Sổ Thu–Chi vận hành bất biến (staff1)
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.staff1, 'MHQuanLyThuChi');
  await shot(page, 'SC19_Web2_SoThuChiVanHanh.png', { fullPage: false });

  // SC20 (UC20): Tiếp nhận, điều phối KTV & duyệt sửa chữa (staff1)
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.staff1, 'MHDieuPhoiBaoTri');
  await shot(page, 'SC20_Web2_DieuPhoiKTVDuyetSua.png', { fullPage: false });

  // SC21 (UC21): Kỹ thuật viên khảo sát, báo giá & hoàn thành sửa chữa
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.tech1, 'MHXuLyKyThuat');
  await shot(page, 'SC21_Web2_XuLyKyThuatBaoGia.png', { fullPage: true });

  // SC22 (UC22): Chủ trọ phê duyệt chi phí & bên chịu phí
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.landlord, 'MHDuyetChiPhiBaoTri');
  await shot(page, 'SC22_Web2_DuyetChiPhiBaoTri.png', { fullPage: false });

  // SC23 (UC23): Quản lý sơ đồ 26 phòng (4 tầng)
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.landlord, 'MHQuanTriHeThong');
  await shot(page, 'SC23_Web2_QuanLy26Phong.png', { fullPage: false });

  // SC24 (UC24): Bảng giá dịch vụ 5 hạng mục
  await page.locator('.price-cards').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.locator('.price-cards').locator('..').screenshot({ path: path.join(OUT, 'SC24_Web2_BangGiaDichVu.png') });
  console.log('OK SC24_Web2_BangGiaDichVu.png');

  // SC25 (UC25): Tài khoản & Cấp quyền chi tiết nhân viên (JSONB)
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.landlord, 'MHQuanLyTaiKhoan');
  await shot(page, 'SC25_Web2_TaiKhoanCapQuyen.png', { fullPage: false });

  // SC26 (UC26): Tính & thanh toán lương nhân viên
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.landlord, 'MHLuongNhanVien');
  await shot(page, 'SC26_Web2_LuongNhanVien.png', { fullPage: false });

  // SC27 (UC27): Giao việc vận hành Kanban 4 cột
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.landlord, 'MHCongViecVanHanh');
  await shot(page, 'SC27_Web2_GiaoViecKanban.png', { fullPage: false });

  // SC28 (UC28): Cần làm hôm nay (staff1)
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.staff1, 'MHCanLamHomNay');
  await shot(page, 'SC28_Web2_CanLamHomNay.png', { fullPage: false });

  // SC29 (UC29): Dashboard tài chính, lãi ròng & tra cứu hợp nhất 3 kho
  await openSession(page, WEB2, 'ptx_admin_token', aTokens.landlord, 'MHDashboardVaTraCuu');
  await shot(page, 'SC29_Web2_DashboardLaiRongTraCuu3Kho.png', { fullPage: false });

  // Also refresh 3 Chapter 4 practical experiment screenshots cleanly
  const searchInp = page.locator('#txtTuKhoaTimKiemMongo');
  if (await searchInp.count()) {
    await searchInp.scrollIntoViewIfNeeded();
    await searchInp.fill('R32');
    await page.click('#btnTimKiemHopNhat');
    await waitClean(page);
    await searchInp.locator('xpath=ancestor::div[contains(@class,"card")][1]').screenshot({
      path: path.join(OUT, 'MH15_Mongo_Unstructured_Search.png'),
    });
    console.log('OK MH15_Mongo_Unstructured_Search.png');
  }

  await page.evaluate(() => window.App.openInspector && window.App.openInspector('invoice', '1'));
  await waitClean(page);
  if (await page.locator('.modal-panel').count()) {
    await page.locator('.modal-panel').first().screenshot({ path: path.join(OUT, 'MH15_Unified_Inspector_3Kho.png') });
    console.log('OK MH15_Unified_Inspector_3Kho.png');
  }
  await page.evaluate(() => window.App.closeInspector && window.App.closeInspector());
  await page.waitForTimeout(200);
  await page.evaluate(() => window.App.openInspector && window.App.openInspector('maintenance_ticket', '3'));
  await waitClean(page);
  if (await page.locator('.modal-panel').count()) {
    await page.locator('.modal-panel').first().screenshot({ path: path.join(OUT, 'MH15_Unified_Inspector_Ticket.png') });
    console.log('OK MH15_Unified_Inspector_Ticket.png');
  }

  await browser.close();
  console.log('DONE: Captured 29 SC screenshots + Chapter 4 refreshes!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

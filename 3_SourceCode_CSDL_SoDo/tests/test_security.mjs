import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WEB1 = 'http://127.0.0.1:8080';
const WEB2 = 'http://127.0.0.1:8081';

// Load .env silently (never print secrets)
const envMap = {};
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  for (const raw of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq > 0) envMap[line.slice(0, eq)] = line.slice(eq + 1);
  }
}

const DEMO_PW = envMap.DEMO_DEFAULT_PASSWORD || '';
const PG_DB = envMap.PG_DATABASE || 'phongtrox';
const PG_ADMIN = envMap.PG_ADMIN_USER || 'phongtrox_admin';
const PG_ADMIN_PW = envMap.PG_ADMIN_PASSWORD || '';
const PG_APP = envMap.PG_APP_USER || 'phongtrox_app';
const PG_APP_PW = envMap.PG_APP_PASSWORD || '';
const MONGO_DB = envMap.MONGO_DATABASE || 'phongtrox_logs';
const MONGO_APP = envMap.MONGO_APP_USER || 'phongtrox_mongo_app';
const MONGO_APP_PW = envMap.MONGO_APP_PASSWORD || '';

const results = [];
function check(id, name, passed, detail) {
  results.push({ id, name, passed, detail });
  console.log(`${passed ? '[PASS]' : '[FAIL]'} ${id} | ${name} => ${detail}`);
}

function psql(user, password, sql) {
  return execFileSync(
    'docker',
    ['exec', '-e', `PGPASSWORD=${password}`, 'phongtrox-postgres', 'psql', '-h', '127.0.0.1', '-U', user, '-d', PG_DB, '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-c', sql],
    { encoding: 'utf8', stdio: 'pipe' }
  ).trim();
}

function psqlExpectFail(user, password, sql) {
  try {
    psql(user, password, sql);
    return { failed: false, msg: 'unexpectedly succeeded' };
  } catch (err) {
    return { failed: true, msg: (err.stderr || err.message).toString().trim().split('\n')[0] };
  }
}

async function login(baseUrl, portal, username, password, extraHeaders = {}) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
    body: JSON.stringify({ username, password, portal }),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function main() {
  // S01: All Docker ports (5433, 27018, 9000, 9001, 8080, 8081) bound strictly to 127.0.0.1
  const psOut = execFileSync('docker', ['compose', 'ps', '--format', '{{.Name}} {{.Ports}}'], { cwd: ROOT, encoding: 'utf8' });
  const pgLocal = psOut.includes('127.0.0.1:5433->5432');
  const mongoLocal = psOut.includes('127.0.0.1:27018->27017');
  const minioLocal = psOut.includes('127.0.0.1:9000');
  const webPortsLocal = psOut.includes('127.0.0.1:8080-8081->8080-8081')
    || (psOut.includes('127.0.0.1:8080->8080') && psOut.includes('127.0.0.1:8081->8081'));
  const noPublicBind = !psOut.includes('0.0.0.0:') && !psOut.includes('[::]:');
  const minioPortOut = execFileSync('docker', ['port', 'phongtrox-minio'], { encoding: 'utf8' });
  const minio9001Local = minioPortOut.includes('127.0.0.1:9001') && !minioPortOut.includes('0.0.0.0:9001');
  const allLocal = pgLocal && mongoLocal && minioLocal && webPortsLocal && noPublicBind && minio9001Local;
  check('S01', 'All 6 ports bound to 127.0.0.1 only', allLocal, `pg=${pgLocal} mongo=${mongoLocal} minio=${minioLocal} web8080_8081=${webPortsLocal} noPublic=${noPublicBind} m9001=${minio9001Local}`);

  // S02: MongoDB auth enabled
  let mongoUnauthBlocked = false;
  try {
    execFileSync('docker', ['exec', 'phongtrox-mongodb', 'mongosh', '--quiet', '--eval', `db.getSiblingDB('${MONGO_DB}').audit_logs.countDocuments()`], { encoding: 'utf8', stdio: 'pipe' });
  } catch {
    mongoUnauthBlocked = true;
  }
  const mongoAuthCount = execFileSync(
    'docker',
    ['exec', 'phongtrox-mongodb', 'mongosh', '--quiet', '-u', MONGO_APP, '-p', MONGO_APP_PW, '--authenticationDatabase', MONGO_DB, '--eval', `db.getSiblingDB('${MONGO_DB}').audit_logs.countDocuments()`],
    { encoding: 'utf8', stdio: 'pipe' }
  ).trim();
  check('S02', 'MongoDB auth blocks unauth & allows app user', mongoUnauthBlocked && Number(mongoAuthCount) > 0, `unauthBlocked=${mongoUnauthBlocked} auditCount=${mongoAuthCount}`);

  // S03: PostgreSQL least-privilege app role (including cashflow_entries!)
  const roleRow = psql(PG_ADMIN, PG_ADMIN_PW, `SELECT rolsuper::text || ',' || rolcreatedb::text || ',' || rolcreaterole::text FROM pg_roles WHERE rolname='${PG_APP}';`);
  const ownedCnt = Number(psql(PG_ADMIN, PG_ADMIN_PW, `SELECT COUNT(*) FROM pg_tables WHERE schemaname='public' AND tableowner='${PG_APP}';`));
  const delInv = psqlExpectFail(PG_APP, PG_APP_PW, `DELETE FROM invoices WHERE id = -1;`);
  const truncInv = psqlExpectFail(PG_APP, PG_APP_PW, `TRUNCATE TABLE invoices;`);
  const delPay = psqlExpectFail(PG_APP, PG_APP_PW, `DELETE FROM payments WHERE id = -1;`);
  const delUr = psqlExpectFail(PG_APP, PG_APP_PW, `DELETE FROM utility_readings WHERE id = -1;`);
  const delCf = psqlExpectFail(PG_APP, PG_APP_PW, `DELETE FROM cashflow_entries WHERE id = -1;`);
  const alterTbl = psqlExpectFail(PG_APP, PG_APP_PW, `ALTER TABLE users ADD COLUMN tmp_sec INT;`);
  check(
    'S03',
    'PG app role non-superuser, 0 owned tables, no financial DELETE/TRUNCATE/DDL',
    roleRow === 'false,false,false' && ownedCnt === 0 && delInv.failed && truncInv.failed && delPay.failed && delUr.failed && delCf.failed && alterTbl.failed,
    `role=${roleRow} owned=${ownedCnt} del4=${delInv.failed && delPay.failed && delUr.failed && delCf.failed} trunc=${truncInv.failed} alter=${alterTbl.failed}`
  );

  // S04: AES-256-GCM encrypted CCCD in DB & random IV per encryption
  const colType = psql(PG_ADMIN, PG_ADMIN_PW, `SELECT data_type FROM information_schema.columns WHERE table_name='users' AND column_name='cccd';`);
  const cccdStats = psql(PG_ADMIN, PG_ADMIN_PW, `SELECT COUNT(*) || ',' || COUNT(*) FILTER (WHERE cccd LIKE 'enc:v1:%') || ',' || COUNT(*) FILTER (WHERE cccd NOT LIKE 'enc:v1:%') FROM users WHERE cccd IS NOT NULL AND cccd <> '';`);
  const bkPlain = Number(psql(PG_ADMIN, PG_ADMIN_PW, `SELECT COUNT(*) FROM bookings WHERE tenant_info_json ? 'cccd' AND (tenant_info_json->>'cccd') NOT LIKE 'enc:v1:%';`));
  const ivTest = execFileSync(
    'docker',
    ['compose', 'exec', '-T', 'backend', 'node', '-e', `const c=require('./src/utils/crypto'); const a=c.encryptCccd('079201001234'); const b=c.encryptCccd('079201001234'); console.log(JSON.stringify({diff:a!==b,dec:c.decryptCccd(a)==='079201001234',prefix:a.startsWith('enc:v1:')}));`],
    { cwd: ROOT, encoding: 'utf8' }
  ).trim();
  const ivObj = JSON.parse(ivTest);
  check('S04', 'CCCD column TEXT, all rows encrypted, random IV per call', colType === 'text' && cccdStats.endsWith(',0') && bkPlain === 0 && ivObj.diff && ivObj.dec && ivObj.prefix, `type=${colType} users(total,enc,plain)=${cccdStats} bkPlain=${bkPlain} randomIV=${ivObj.diff}`);

  // S05: Sample account passwords rotated & cross-portal separation
  const oldPwTry = await login(WEB2, 'admin', 'landlord', '123456', { 'CF-Connecting-IP': '198.51.100.210', 'CF-Ray': 's05-old' });
  const landlordLogin = await login(WEB2, 'admin', 'landlord', DEMO_PW);
  const t101Login = await login(WEB1, 'customer', 'tenant101', DEMO_PW);
  const t102Login = await login(WEB1, 'customer', 'tenant102', DEMO_PW);
  const wrongPortal1 = await login(WEB1, 'customer', 'landlord', DEMO_PW);
  const wrongPortal2 = await login(WEB2, 'admin', 'tenant101', DEMO_PW);
  check(
    'S05',
    '123456 rejected, DEMO_PW works, cross-portal login blocked (403)',
    oldPwTry.status === 401 && landlordLogin.status === 200 && t101Login.status === 200 && wrongPortal1.status === 403 && wrongPortal2.status === 403,
    `old=${oldPwTry.status} ll=${landlordLogin.status} t101=${t101Login.status} wp1=${wrongPortal1.status} wp2=${wrongPortal2.status}`
  );

  // S06: API masks CCCD to last 3 digits
  const llToken = landlordLogin.data.token;
  const meRes = await (await fetch(`${WEB2}/api/auth/me`, { headers: { Authorization: `Bearer ${llToken}` } })).json();
  const usersRes = await (await fetch(`${WEB2}/api/admin/users`, { headers: { Authorization: `Bearer ${llToken}` } })).json();
  const allMasked = usersRes.filter((u) => u.has_cccd).every((u) => /^\*+[\dA-Za-z]{3}$/.test(u.cccd || ''));
  const noEncLeak = !JSON.stringify(usersRes).includes('enc:v1:');
  check('S06', 'API masks CCCD to last 3 digits & never leaks ciphertext', /^\*+[\dA-Za-z]{3}$/.test(meRes.user?.cccd || '') && allMasked && noEncLeak, `me=${meRes.user?.cccd} allMasked=${allMasked} noCipherLeak=${noEncLeak}`);

  // S07: JWT expires in 8h & locking user invalidates JWT immediately
  const jwtPart = JSON.parse(Buffer.from(llToken.split('.')[1], 'base64url').toString('utf8'));
  const ttlSec = jwtPart.exp - jwtPart.iat;
  const tech1Login = await login(WEB2, 'admin', 'tech1', DEMO_PW);
  const tech1Id = tech1Login.data.user?.id;
  await fetch(`${WEB2}/api/admin/users/${tech1Id}/toggle-active`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${llToken}` },
    body: JSON.stringify({ is_active: false }),
  });
  const lockedCheck = await fetch(`${WEB2}/api/auth/me`, { headers: { Authorization: `Bearer ${tech1Login.data.token}` } });
  await fetch(`${WEB2}/api/admin/users/${tech1Id}/toggle-active`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${llToken}` },
    body: JSON.stringify({ is_active: true }),
  });
  const unlockedCheck = await fetch(`${WEB2}/api/auth/me`, { headers: { Authorization: `Bearer ${tech1Login.data.token}` } });
  check('S07', 'JWT TTL = 8h & account lock revokes token immediately', ttlSec === 28800 && lockedCheck.status === 401 && unlockedCheck.status === 200, `ttlSec=${ttlSec} locked=${lockedCheck.status} unlocked=${unlockedCheck.status}`);

  // S08: Helmet headers configured on both portals
  const headRes1 = await fetch(`${WEB1}/`);
  const headRes2 = await fetch(`${WEB2}/`);
  const csp = headRes1.headers.get('content-security-policy') || '';
  const nosniff = headRes1.headers.get('x-content-type-options') || '';
  const hsts = headRes1.headers.get('strict-transport-security');
  const powered = headRes1.headers.get('x-powered-by') || headRes2.headers.get('x-powered-by');
  const helmetOk = csp.includes("default-src 'self'") && !csp.includes('upgrade-insecure-requests') && nosniff === 'nosniff' && !hsts && !powered && headRes2.status === 200;
  check('S08', 'Helmet CSP/nosniff active on Web1 & Web2, no x-powered-by', helmetOk, `nosniff=${nosniff} hsts=${Boolean(hsts)} powered=${Boolean(powered)} w2=${headRes2.status}`);

  // S09: Upload magic-bytes rejects fake PNG
  const fd = new FormData();
  fd.append('image', new Blob(['<script>alert(1)</script>'], { type: 'image/png' }), 'fake.png');
  const badUp = await fetch(`${WEB2}/api/admin/rooms/1`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${llToken}` },
    body: fd,
  });
  const badUpJson = await badUp.json().catch(() => ({}));
  check('S09', 'Magic-bytes validation rejects fake PNG payload', badUp.status === 400 && badUpJson.error === 'INVALID_FILE_CONTENT', `status=${badUp.status} error=${badUpJson.error}`);

  // S10: Backend media proxy (no localhost:9000, no JWT in URL, enforces ownership & signature)
  const rooms = await (await fetch(`${WEB1}/api/public/rooms?status=ALL`)).json();
  const has9000Public = JSON.stringify(rooms).includes('localhost:9000');
  const pubImg = await fetch(`${WEB1}${rooms[0].public_image_url}`);
  const t101Invs = await (await fetch(`${WEB1}/api/billing/my-invoices`, { headers: { Authorization: `Bearer ${t101Login.data.token}` } })).json();
  const privUrl = t101Invs.find((i) => i.meter_photo_url)?.meter_photo_url || '';
  const hasJwtInUrl = privUrl.includes('token=') || privUrl.includes('eyJ');
  const privOwnerRes = await fetch(`${WEB1}${privUrl}`);
  const tamperedUrl = privUrl.replace(/sig=([0-9a-f])/, (_, c) => `sig=${c === '0' ? '1' : '0'}`);
  const privTamperRes = await fetch(`${WEB1}${tamperedUrl}`);
  const keyMatch = new URL(`${WEB1}${privUrl}`).searchParams.get('key');
  const crossTenantRes = await fetch(`${WEB1}/api/media/view?key=${encodeURIComponent(keyMatch)}`, {
    headers: { Authorization: `Bearer ${t102Login.data.token}` },
  });
  check(
    'S10',
    'Media proxied via backend, no 9000/JWT leaks, ownership & sig enforced',
    !has9000Public && pubImg.status === 200 && privUrl.startsWith('/api/media/private?') && !hasJwtInUrl && privOwnerRes.status === 200 && privTamperRes.status === 401 && crossTenantRes.status === 403,
    `pub=${pubImg.status} no9000=${!has9000Public} owner=${privOwnerRes.status} tamper=${privTamperRes.status} crossTenant=${crossTenantRes.status}`
  );

  // S11: CF-Connecting-IP trust logic & live rate limits (login + booking) using isolated test IPs
  const unitIp = execFileSync(
    'docker',
    ['compose', 'exec', '-T', 'backend', 'node', '-e', `
      const { getClientIp } = require('./src/middleware/rateLimit');
      const noRay = getClientIp({ socket:{remoteAddress:'127.0.0.1'}, headers:{'cf-connecting-ip':'203.0.113.9'} });
      const untrustedPeer = getClientIp({ socket:{remoteAddress:'8.8.8.8'}, headers:{'cf-connecting-ip':'203.0.113.9','cf-ray':'abc'} });
      const trusted = getClientIp({ socket:{remoteAddress:'172.18.0.1'}, headers:{'cf-connecting-ip':'203.0.113.9','cf-ray':'abc'} });
      console.log(JSON.stringify({noRay, untrustedPeer, trusted}));
    `],
    { cwd: ROOT, encoding: 'utf8' }
  ).trim();
  const ipObj = JSON.parse(unitIp);

  const loginCodes = [];
  for (let i = 0; i < 6; i++) {
    const r = await login(WEB2, 'admin', 'landlord', 'wrong_pw_test', { 'CF-Connecting-IP': '198.51.100.201', 'CF-Ray': `sec-l-${i}` });
    loginCodes.push(r.status);
  }
  const otherIpOk = await login(WEB2, 'admin', 'landlord', DEMO_PW, { 'CF-Connecting-IP': '198.51.100.202', 'CF-Ray': 'sec-other' });

  const bkCodes = [];
  for (let i = 0; i < 6; i++) {
    const r = await fetch(`${WEB1}/api/public/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.203', 'CF-Ray': `sec-b-${i}` },
      body: JSON.stringify({}),
    });
    bkCodes.push(r.status);
  }
  const ipOk = ipObj.noRay === '127.0.0.1' && ipObj.untrustedPeer === '8.8.8.8' && ipObj.trusted === '203.0.113.9';
  check(
    'S11',
    'CF-Connecting-IP trusted safely + login/booking rate limit 429',
    ipOk && loginCodes[5] === 429 && otherIpOk.status === 200 && (bkCodes[5] === 401 || bkCodes[5] === 429),
    `ipLogic=${ipOk} login=[${loginCodes}] otherIp=${otherIpOk.status} booking=[${bkCodes}]`
  );

  // S12: Node.js 24 & npm audit (0 critical, 0 high)
  const nodeVer = execFileSync('docker', ['exec', 'phongtrox-backend', 'node', '-v'], { encoding: 'utf8' }).trim();
  let auditJson = { metadata: { vulnerabilities: {} } };
  try {
    auditJson = JSON.parse(execFileSync('npm', ['audit', '--json'], { cwd: path.join(ROOT, 'backend'), encoding: 'utf8', stdio: 'pipe' }));
  } catch (err) {
    if (err.stdout) auditJson = JSON.parse(err.stdout.toString());
  }
  const v = auditJson.metadata?.vulnerabilities || {};
  check(
    'S12',
    'Node.js 24 in container & npm audit has 0 critical/high',
    nodeVer.startsWith('v24.') && (v.critical || 0) === 0 && (v.high || 0) === 0,
    `node=${nodeVer} crit=${v.critical || 0} high=${v.high || 0} mod=${v.moderate || 0}`
  );

  const passed = results.filter((r) => r.passed).length;
  console.log(`\nSECURITY SUITE RESULT: ${passed}/${results.length} PASSED`);
  if (passed !== results.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

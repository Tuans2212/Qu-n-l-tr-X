const crypto = require('crypto');
const env = require('../config/env');

const ENC_PREFIX = 'enc:v1:';
const IV_LENGTH = 12; // 96-bit recommended nonce for GCM
const KEY_HEX_REGEX = /^[0-9a-fA-F]{64}$/;

let cachedKey = null;
function getKeyBuffer() {
  if (cachedKey) return cachedKey;
  const raw = String(env.CCCD_ENCRYPTION_KEY || '').trim();
  if (!KEY_HEX_REGEX.test(raw)) {
    throw new Error('CCCD_ENCRYPTION_KEY phải là chuỗi hex 64 ký tự (32 bytes cho AES-256-GCM).');
  }
  cachedKey = Buffer.from(raw, 'hex');
  return cachedKey;
}

function isEncryptedCccd(val) {
  return typeof val === 'string' && val.startsWith(ENC_PREFIX);
}

function encryptCccd(plain) {
  if (plain === null || plain === undefined) return null;
  const s = String(plain).trim();
  if (!s) return null;
  if (isEncryptedCccd(s)) return s;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKeyBuffer(), iv);
  const ciphertext = Buffer.concat([cipher.update(s, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString('base64')}:${authTag.toString('base64')}:${ciphertext.toString('base64')}`;
}

function decryptCccd(stored) {
  if (stored === null || stored === undefined) return null;
  const s = String(stored).trim();
  if (!s) return null;
  if (!isEncryptedCccd(s)) return s; // legacy fallback
  const body = s.slice(ENC_PREFIX.length);
  const parts = body.split(':');
  if (parts.length !== 3) {
    throw new Error('Dữ liệu CCCD mã hóa không đúng định dạng.');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(dataB64, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', getKeyBuffer(), iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

function maskCccd(rawOrEncrypted) {
  if (rawOrEncrypted === null || rawOrEncrypted === undefined) return null;
  let plain = '';
  try {
    plain = String(decryptCccd(rawOrEncrypted) || '').trim();
  } catch {
    return '***';
  }
  if (!plain) return null;
  if (plain.length <= 3) return '*'.repeat(plain.length);
  return '*'.repeat(plain.length - 3) + plain.slice(-3);
}

const SENSITIVE_KEY_RE = /(pass(word)?|token|secret|cccd|auth(orization)?|signature|\bsig\b|encryption_key|private_key)/i;

function sanitizeStringForLog(str) {
  let out = String(str);
  // Strip Bearer tokens
  out = out.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]');
  // Strip JWT-like triples
  out = out.replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[JWT_REDACTED]');
  // Strip sensitive query params if present in a string
  out = out.replace(/([?&](?:token|sig|signature|password|cccd|secret)=)[^&\s]+/gi, '$1[REDACTED]');
  return out;
}

function sanitizeForLog(input, depth = 0) {
  if (depth > 6) return '[MAX_DEPTH]';
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') return sanitizeStringForLog(input);
  if (typeof input !== 'object') return input;
  if (input instanceof Date) return input;
  if (Array.isArray(input)) return input.map((item) => sanitizeForLog(item, depth + 1));

  const out = {};
  for (const [k, v] of Object.entries(input)) {
    if (SENSITIVE_KEY_RE.test(k)) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = sanitizeForLog(v, depth + 1);
    }
  }
  return out;
}

function presentUser(row) {
  if (!row) return null;
  const { password_hash, ...rest } = row;
  const hasCccd = Boolean(row.cccd && String(row.cccd).trim());
  return {
    ...rest,
    permissions: rest.permissions && typeof rest.permissions === 'object' ? rest.permissions : {},
    cccd: hasCccd ? maskCccd(row.cccd) : null,
    has_cccd: hasCccd,
  };
}

function presentBooking(row) {
  if (!row) return null;
  if (!row.tenant_info_json || typeof row.tenant_info_json !== 'object') return row;
  const info = { ...row.tenant_info_json };
  if (info.cccd) {
    info.has_cccd = true;
    info.cccd = maskCccd(info.cccd);
  } else {
    info.has_cccd = false;
  }
  return { ...row, tenant_info_json: info };
}

function presentContract(row) {
  if (!row) return null;
  const out = { ...row };
  if ('tenant_cccd' in out) {
    const has = Boolean(out.tenant_cccd && String(out.tenant_cccd).trim());
    out.tenant_has_cccd = has;
    out.tenant_cccd = has ? maskCccd(out.tenant_cccd) : null;
  }
  if ('cccd' in out) {
    const has = Boolean(out.cccd && String(out.cccd).trim());
    out.has_cccd = has;
    out.cccd = has ? maskCccd(out.cccd) : null;
  }
  return out;
}

module.exports = {
  ENC_PREFIX,
  isEncryptedCccd,
  encryptCccd,
  decryptCccd,
  maskCccd,
  sanitizeForLog,
  sanitizeStringForLog,
  presentUser,
  presentBooking,
  presentContract,
};

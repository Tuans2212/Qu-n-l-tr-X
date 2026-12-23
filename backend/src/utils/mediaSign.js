const crypto = require('crypto');
const env = require('../config/env');

function hmacSign(message) {
  return crypto
    .createHmac('sha256', env.MEDIA_TOKEN_SECRET)
    .update(message)
    .digest('hex');
}

function signPrivateMediaUrl(fullObjectKey, userId, expirySeconds = env.PRESIGN_EXPIRES_SECONDS) {
  if (!fullObjectKey || !userId) return null;
  const exp = Math.floor(Date.now() / 1000) + Math.max(30, Number(expirySeconds) || 600);
  const sig = hmacSign(`${fullObjectKey}|${userId}|${exp}`);
  return `/api/media/private?key=${encodeURIComponent(fullObjectKey)}&uid=${encodeURIComponent(String(userId))}&exp=${exp}&sig=${sig}`;
}

function verifyPrivateMediaSignature({ key, uid, exp, sig }) {
  if (!key || !uid || !exp || !sig) return false;
  const expNum = Number(exp);
  if (!Number.isInteger(expNum) || expNum <= Math.floor(Date.now() / 1000)) return false;
  const uidNum = Number(uid);
  if (!Number.isInteger(uidNum) || uidNum <= 0) return false;
  const expected = hmacSign(`${key}|${uidNum}|${expNum}`);
  const sigBuf = Buffer.from(String(sig), 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

module.exports = { signPrivateMediaUrl, verifyPrivateMediaSignature };

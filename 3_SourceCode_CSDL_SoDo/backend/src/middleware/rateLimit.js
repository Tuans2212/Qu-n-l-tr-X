const net = require('net');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

function normalizeIp(raw) {
  const s = String(raw || '').trim();
  if (s.startsWith('::ffff:')) return s.slice(7);
  return s;
}

function isTrustedProxyPeer(rawIp) {
  const ip = normalizeIp(rawIp);
  if (!ip) return false;
  if (ip === '127.0.0.1' || ip === '::1') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.')) return true;
  // Docker bridge range: 172.16.0.0 - 172.31.255.255
  const m = /^172\.(\d{1,3})\./.exec(ip);
  if (m) {
    const second = Number(m[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

/**
 * Chỉ tin header CF-Connecting-IP khi:
 * 1) TRUST_CLOUDFLARED_PROXY=true
 * 2) Kết nối TCP đến từ proxy nội bộ (loopback hoặc Docker bridge gateway)
 * 3) Có header CF-Ray do Cloudflare gắn vào
 * 4) Giá trị CF-Connecting-IP là địa chỉ IP hợp lệ
 */
function getClientIp(req) {
  const remote = normalizeIp(req.socket?.remoteAddress || req.ip || 'unknown');
  if (env.TRUST_CLOUDFLARED_PROXY && isTrustedProxyPeer(remote) && req.headers['cf-ray']) {
    const cfIp = normalizeIp(req.headers['cf-connecting-ip']);
    if (cfIp && net.isIP(cfIp) !== 0) {
      return cfIp;
    }
  }
  return remote;
}

function makeLimiter({ windowMs, max, message, skipSuccessfulRequests = false }) {
  return rateLimit({
    windowMs,
    max,
    skipSuccessfulRequests,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => getClientIp(req),
    validate: { keyGeneratorIpFallback: false },
    handler: (req, res) => {
      res.status(429).json({
        error: 'TOO_MANY_REQUESTS',
        message,
      });
    },
  });
}

const loginFailedLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  message: 'Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.',
});

const loginBurstLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: 'Quá nhiều yêu cầu đăng nhập từ thiết bị của bạn. Vui lòng chờ ít phút.',
});

const registerLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Quá nhiều yêu cầu đăng ký tài khoản. Vui lòng thử lại sau ít phút.',
});

const bookingLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Bạn đã gửi quá nhiều yêu cầu đặt lịch xem phòng. Vui lòng thử lại sau ít phút.',
});

module.exports = {
  getClientIp,
  isTrustedProxyPeer,
  loginFailedLimiter,
  loginBurstLimiter,
  registerLimiter,
  bookingLimiter,
};

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { pgPool } = require('../config/databases');
const { presentUser } = require('../utils/crypto');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
      full_name: user.full_name,
    },
    env.JWT_SECRET,
    { expiresIn: '12h' }
  );
}

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : (req.query.token || null);

    if (!token) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Vui lòng đăng nhập để sử dụng chức năng này.',
      });
    }

    const payload = jwt.verify(token, env.JWT_SECRET);
    const { rows } = await pgPool.query(
      'SELECT id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, is_active FROM users WHERE id = $1 AND is_deleted = FALSE',
      [payload.sub]
    );
    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Phiên đăng nhập không hợp lệ hoặc tài khoản đã bị khóa.',
      });
    }
    req.user = presentUser(rows[0]);
    return next();
  } catch (err) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Token hết hạn hoặc không hợp lệ.',
    });
  }
}

function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Chưa xác thực người dùng.',
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: `Vai trò "${req.user.role}" không có quyền thực hiện thao tác này.`,
      });
    }
    return next();
  };
}

module.exports = { signToken, requireAuth, requireRole };

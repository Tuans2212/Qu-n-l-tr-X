const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { pgPool } = require('../config/databases');
const { presentUser } = require('../utils/crypto');

const DEFAULT_ROLE_PERMISSIONS = {
  staff: {
    manage_bookings: true,
    manage_billing: true,
    manage_cashflow: true,
    manage_maintenance: true,
    manage_cleaning: true,
  },
  technician: {
    submit_quote: true,
    complete_ticket: true,
  },
};

function resolvePermissions(role, rawPerms) {
  if (role === 'landlord') {
    return {
      manage_bookings: true,
      manage_billing: true,
      manage_cashflow: true,
      manage_maintenance: true,
      manage_cleaning: true,
      submit_quote: true,
      complete_ticket: true,
      is_admin: true,
    };
  }
  const defaults = DEFAULT_ROLE_PERMISSIONS[role];
  if (!defaults) return {};
  const stored = rawPerms && typeof rawPerms === 'object' && !Array.isArray(rawPerms) ? rawPerms : {};
  const out = {};
  for (const [k, defVal] of Object.entries(defaults)) {
    out[k] = typeof stored[k] === 'boolean' ? stored[k] : defVal;
  }
  return out;
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
      full_name: user.full_name,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN || '8h' }
  );
}

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Vui lòng đăng nhập để sử dụng chức năng này.',
      });
    }

    const payload = jwt.verify(token, env.JWT_SECRET);
    const { rows } = await pgPool.query(
      'SELECT id, username, full_name, phone, email, cccd, role, managed_floor, base_salary, permissions, is_active FROM users WHERE id = $1 AND is_deleted = FALSE',
      [payload.sub]
    );
    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Phiên đăng nhập không hợp lệ hoặc tài khoản đã bị khóa.',
      });
    }
    const presented = presentUser(rows[0]);
    presented.permissions = resolvePermissions(rows[0].role, rows[0].permissions);
    req.user = presented;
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

function requirePermission(permKey) {
  const labels = {
    manage_bookings: 'Tiếp khách & chuyển hợp đồng',
    manage_billing: 'Ghi điện nước & thu tiền phòng',
    manage_cashflow: 'Quản lý sổ Thu – Chi',
    manage_maintenance: 'Sắp xếp & duyệt Kỹ thuật viên',
    manage_cleaning: 'Xác nhận dọn vệ sinh phòng',
    submit_quote: 'Lập & gửi báo giá vật tư',
    complete_ticket: 'Báo hoàn thành sửa chữa',
  };
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Chưa xác thực người dùng.' });
    }
    if (req.user.role === 'landlord') return next();
    const perms = req.user.permissions || resolvePermissions(req.user.role, null);
    if (perms[permKey] === true) return next();
    return res.status(403).json({
      error: 'FORBIDDEN_PERMISSION',
      message: `Tài khoản của bạn chưa được Chủ trọ cấp quyền "${labels[permKey] || permKey}".`,
    });
  };
}

module.exports = {
  DEFAULT_ROLE_PERMISSIONS,
  resolvePermissions,
  signToken,
  requireAuth,
  requireRole,
  requirePermission,
};

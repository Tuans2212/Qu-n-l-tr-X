const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { pgPool } = require('../config/databases');

async function main() {
  const newPassword = String(env.DEMO_DEFAULT_PASSWORD || '').trim();
  if (newPassword.length < 8) {
    throw new Error('DEMO_DEFAULT_PASSWORD trong .env phải có tối thiểu 8 ký tự.');
  }
  const hash = await bcrypt.hash(newPassword, 10);
  const res = await pgPool.query(
    `UPDATE users SET password_hash = $1 WHERE is_deleted = FALSE RETURNING id`,
    [hash]
  );
  console.log(`[Rotate] Updated password_hash for ${res.rowCount} user(s) from DEMO_DEFAULT_PASSWORD (value not logged).`);
}

main()
  .then(() => pgPool.end())
  .catch((err) => {
    console.error('[Rotate Fatal]', err.message);
    process.exit(1);
  });

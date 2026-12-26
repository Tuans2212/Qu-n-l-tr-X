// Auto-creates least-privilege MongoDB app user on fresh Docker volume init.
const dbName = process.env.MONGO_DATABASE || 'phongtrox_logs';
const appUser = process.env.MONGO_APP_USER;
const appPwd = process.env.MONGO_APP_PASSWORD;

if (!appUser || !appPwd) {
  throw new Error('[mongo-init] Missing MONGO_APP_USER or MONGO_APP_PASSWORD environment variables');
}

const targetDb = db.getSiblingDB(dbName);
if (!targetDb.getUser(appUser)) {
  targetDb.createUser({
    user: appUser,
    pwd: appPwd,
    roles: [{ role: 'readWrite', db: dbName }],
  });
  print(`[mongo-init] Created app user "${appUser}" on database "${dbName}".`);
} else {
  print(`[mongo-init] App user "${appUser}" already exists on database "${dbName}".`);
}

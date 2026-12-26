const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { pgPool, connectMongo, ensureMinioBuckets } = require('./config/databases');
const apiRouter = require('./routes/api');
const { seedIfNeeded } = require('./seed/seedData');
const { InvoiceDB } = require('./repositories/PgRepositories');
const { BookingService } = require('./services/DomainServices');
const { sanitizeStringForLog } = require('./utils/crypto');

const ALLOWED_LOCAL_ORIGINS = new Set([
  `http://localhost:${env.PORT}`,
  `http://127.0.0.1:${env.PORT}`,
  `http://localhost:${env.ADMIN_PORT}`,
  `http://127.0.0.1:${env.ADMIN_PORT}`,
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'http://localhost:8081',
  'http://127.0.0.1:8081',
]);

function createPortalApp({ portalName, frontendDir, sharedDir }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://img.vietqr.io', 'https://cdn.chotot.com', 'https://pt123.cdn.static123.com'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: null,
      },
    },
    hsts: false,
    crossOriginOpenerPolicy: false,
    originAgentCluster: false,
  }));

  app.use(cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (ALLOWED_LOCAL_ORIGINS.has(origin) || /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/i.test(origin)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
  }));
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/portal-info', (req, res) => {
    res.json({
      portal: portalName,
      customer_url: `http://127.0.0.1:${env.PORT}`,
      admin_url: `http://127.0.0.1:${env.ADMIN_PORT}`,
    });
  });

  app.use('/api', apiRouter);

  // Serve shared static assets + portal-specific frontend
  app.use('/shared', express.static(sharedDir));
  app.use(express.static(frontendDir));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'API endpoint không tồn tại.' });
    }
    return res.sendFile(path.join(frontendDir, 'index.html'));
  });

  // Central error handler
  app.use((err, req, res, next) => {
    console.error(`[Error:${portalName}]`, req.method, req.path, sanitizeStringForLog(err.message));
    const status = err.status || 500;
    res.status(status).json({
      error: err.code || 'INTERNAL_ERROR',
      message: err.message || 'Lỗi máy chủ nội bộ.',
    });
  });

  return app;
}

const sharedDir = path.join(__dirname, '../../frontend-shared');
const customerDir = path.join(__dirname, '../../frontend-customer');
const adminDir = path.join(__dirname, '../../frontend-admin');

const customerApp = createPortalApp({
  portalName: 'customer',
  frontendDir: customerDir,
  sharedDir,
});

const adminApp = createPortalApp({
  portalName: 'admin',
  frontendDir: adminDir,
  sharedDir,
});

async function waitForDeps(maxRetries = 20) {
  for (let i = 1; i <= maxRetries; i++) {
    try {
      await pgPool.query('SELECT 1');
      await connectMongo();
      await ensureMinioBuckets();
      console.log('[Boot] Connected to PostgreSQL, MongoDB, and MinIO.');
      return;
    } catch (err) {
      console.log(`[Boot] Waiting for dependencies (${i}/${maxRetries}): ${err.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error('Could not connect to backing services.');
}

async function runPeriodicMaintenance() {
  try {
    const overdue = await InvoiceDB.markOverdue();
    if (overdue.length) console.log(`[Scheduler] Marked ${overdue.length} invoice(s) as QUA_HAN.`);
  } catch (err) {
    console.error('[Scheduler] markOverdue error:', err.message);
  }
  try {
    const expired = await BookingService.expireStaleBookings();
    if (expired.length) console.log(`[Scheduler] Auto-expired ${expired.length} stale booking(s).`);
  } catch (err) {
    console.error('[Scheduler] expireStaleBookings error:', err.message);
  }
}

async function start() {
  await waitForDeps();
  await seedIfNeeded();
  await runPeriodicMaintenance();
  setInterval(runPeriodicMaintenance, 15 * 60 * 1000).unref();

  customerApp.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[Server] Website 1 (Khach hang dat phong) listening at http://127.0.0.1:${env.PORT}`);
  });
  adminApp.listen(env.ADMIN_PORT, '0.0.0.0', () => {
    console.log(`[Server] Website 2 (Chu tro / Quan ly / KTV) listening at http://127.0.0.1:${env.ADMIN_PORT}`);
  });
}

start().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});

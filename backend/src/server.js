const path = require('path');
const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const { pgPool, connectMongo, ensureMinioBuckets } = require('./config/databases');
const apiRouter = require('./routes/api');
const { seedIfNeeded } = require('./seed/seedData');

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api', apiRouter);

// Serve static HTML5/CSS3/JS frontend
const frontendDir = path.join(__dirname, '../../frontend');
app.use(express.static(frontendDir));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'API endpoint không tồn tại.' });
  }
  return res.sendFile(path.join(frontendDir, 'index.html'));
});

// Central error handler
app.use((err, req, res, next) => {
  console.error('[Error]', req.method, req.url, err.message);
  const status = err.status || 500;
  res.status(status).json({
    error: err.code || 'INTERNAL_ERROR',
    message: err.message || 'Lỗi máy chủ nội bộ.',
  });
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

async function start() {
  await waitForDeps();
  await seedIfNeeded();
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[Server] Quan Ly Phong Tro X listening at http://localhost:${env.PORT}`);
  });
}

start().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});

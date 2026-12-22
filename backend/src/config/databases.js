const { Pool } = require('pg');
const { MongoClient } = require('mongodb');
const Minio = require('minio');
const env = require('./env');

// PostgreSQL pool
const pgPool = new Pool({
  host: env.PG_HOST,
  port: env.PG_PORT,
  database: env.PG_DATABASE,
  user: env.PG_USER,
  password: env.PG_PASSWORD,
  max: 20,
});

// MongoDB client
let mongoClient = null;
let mongoDb = null;

async function connectMongo() {
  if (mongoDb) return mongoDb;
  mongoClient = new MongoClient(env.MONGO_URI);
  await mongoClient.connect();
  mongoDb = mongoClient.db();

  // Initialize indexes
  await mongoDb.collection('audit_logs').createIndex({ pg_ref_type: 1, pg_ref_id: 1, created_at: -1 });
  await mongoDb.collection('audit_logs').createIndex({ created_at: -1 });
  await mongoDb.collection('room_inspections').createIndex({ room_id: 1, contract_id: 1, created_at: -1 });
  await mongoDb.collection('notifications').createIndex({ user_id: 1, created_at: -1 });
  // Text index for unstructured search on ticket_timelines (UC15)
  await mongoDb.collection('ticket_timelines').createIndex(
    { summary: 'text', note: 'text', 'materials.name': 'text', ticket_code: 'text' },
    { default_language: 'none', name: 'idx_ticket_timeline_text' }
  );
  await mongoDb.collection('ticket_timelines').createIndex({ pg_ref_id: 1, created_at: -1 });

  return mongoDb;
}

function getMongoDb() {
  if (!mongoDb) throw new Error('MongoDB chưa được kết nối');
  return mongoDb;
}

// MinIO internal client (for backend upload/remove/stat)
const minioClient = new Minio.Client({
  endPoint: env.MINIO_ENDPOINT,
  port: env.MINIO_PORT,
  useSSL: env.MINIO_USE_SSL,
  accessKey: env.MINIO_ACCESS_KEY,
  secretKey: env.MINIO_SECRET_KEY,
});

// MinIO presign client (signs URLs with browser-accessible host: localhost:9000)
const minioPresignClient = new Minio.Client({
  endPoint: env.MINIO_PRESIGN_HOST,
  port: env.MINIO_PRESIGN_PORT,
  useSSL: env.MINIO_USE_SSL,
  accessKey: env.MINIO_ACCESS_KEY,
  secretKey: env.MINIO_SECRET_KEY,
  region: 'us-east-1',
});

async function ensureMinioBuckets() {
  for (const bucket of [env.PUBLIC_BUCKET, env.PRIVATE_BUCKET]) {
    const exists = await minioClient.bucketExists(bucket);
    if (!exists) {
      await minioClient.makeBucket(bucket, 'us-east-1');
    }
  }
  const publicPolicy = JSON.stringify({
    Version: '2012-10-17',
    Statement: [
      {
        Effect: 'Allow',
        Principal: { AWS: ['*'] },
        Action: ['s3:GetObject'],
        Resource: [`arn:aws:s3:::${env.PUBLIC_BUCKET}/*`],
      },
    ],
  });
  await minioClient.setBucketPolicy(env.PUBLIC_BUCKET, publicPolicy);
}

async function withPgTransaction(fn) {
  const client = await pgPool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  pgPool,
  withPgTransaction,
  connectMongo,
  getMongoDb,
  minioClient,
  minioPresignClient,
  ensureMinioBuckets,
};

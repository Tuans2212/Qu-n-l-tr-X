const path = require('path');
const crypto = require('crypto');
const env = require('../config/env');
const { minioClient } = require('../config/databases');
const { signPrivateMediaUrl } = require('../utils/mediaSign');

const ALLOWED_BUCKETS = new Set([env.PUBLIC_BUCKET, env.PRIVATE_BUCKET]);

function splitObjectKey(fullKey) {
  if (!fullKey) return null;
  const cleaned = String(fullKey).replace(/\\/g, '/').replace(/^\/+/, '');
  if (!cleaned || cleaned.includes('\0')) return null;
  const idx = cleaned.indexOf('/');
  if (idx <= 0) return null;
  const bucket = cleaned.slice(0, idx);
  const objectName = cleaned.slice(idx + 1);
  if (!ALLOWED_BUCKETS.has(bucket) || !objectName) return null;
  const segments = objectName.split('/');
  if (segments.some((seg) => !seg || seg === '.' || seg === '..')) return null;
  return { bucket, objectName };
}

class MinIOStorage {
  static buildObjectName(prefix, originalName = 'file.png') {
    const ext = (path.extname(originalName) || '.png').toLowerCase();
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.pdf'].includes(ext) ? ext : '.png';
    const rand = crypto.randomBytes(6).toString('hex');
    return `${prefix}/${Date.now()}_${rand}${safeExt}`;
  }

  static async putObject(bucket, objectName, buffer, contentType) {
    await minioClient.putObject(bucket, objectName, buffer, buffer.length, {
      'Content-Type': contentType || 'application/octet-stream',
    });
    return `${bucket}/${objectName}`;
  }

  static async putUploadFile(bucket, prefix, file) {
    const objectName = MinIOStorage.buildObjectName(prefix, file.originalname);
    return MinIOStorage.putObject(bucket, objectName, file.buffer, file.mimetype);
  }

  static async removeObject(fullObjectKey) {
    const parsed = splitObjectKey(fullObjectKey);
    if (!parsed) return false;
    try {
      await minioClient.removeObject(parsed.bucket, parsed.objectName);
      return true;
    } catch (err) {
      console.error('[MinIOStorage.removeObject] failed:', fullObjectKey, err.message);
      return false;
    }
  }

  static async statObject(fullObjectKey) {
    const parsed = splitObjectKey(fullObjectKey);
    if (!parsed) return null;
    try {
      return await minioClient.statObject(parsed.bucket, parsed.objectName);
    } catch {
      return null;
    }
  }

  static async getObjectStream(fullObjectKey) {
    const parsed = splitObjectKey(fullObjectKey);
    if (!parsed) throw new Error('Invalid object key');
    const stat = await minioClient.statObject(parsed.bucket, parsed.objectName);
    const stream = await minioClient.getObject(parsed.bucket, parsed.objectName);
    return { stat, stream };
  }

  // Always proxy through backend so URLs work over localhost and Cloudflare Tunnel
  static getPublicUrl(fullObjectKey) {
    const parsed = splitObjectKey(fullObjectKey);
    if (!parsed || parsed.bucket !== env.PUBLIC_BUCKET) return null;
    const safePath = parsed.objectName.split('/').map(encodeURIComponent).join('/');
    return `/api/media/public/${safePath}`;
  }

  static getMediaUrl(fullObjectKey, userId = null, expirySeconds = env.PRESIGN_EXPIRES_SECONDS) {
    const parsed = splitObjectKey(fullObjectKey);
    if (!parsed) return null;
    if (parsed.bucket === env.PUBLIC_BUCKET) {
      return MinIOStorage.getPublicUrl(fullObjectKey);
    }
    if (!userId) return null;
    return signPrivateMediaUrl(fullObjectKey, userId, expirySeconds);
  }

  static async getPresignedUrl(fullObjectKey, expirySeconds = env.PRESIGN_EXPIRES_SECONDS, userId = null) {
    return MinIOStorage.getMediaUrl(fullObjectKey, userId, expirySeconds);
  }

  static async listObjects(bucket, prefix = '') {
    return new Promise((resolve, reject) => {
      const items = [];
      const stream = minioClient.listObjectsV2(bucket, prefix, true);
      stream.on('data', (obj) => items.push(obj));
      stream.on('error', reject);
      stream.on('end', () => resolve(items));
    });
  }
}

module.exports = { MinIOStorage, splitObjectKey };

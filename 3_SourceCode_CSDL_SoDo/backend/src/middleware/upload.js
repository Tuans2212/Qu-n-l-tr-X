const multer = require('multer');
const env = require('../config/env');

const storage = multer.memoryStorage();

function detectRealMime(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WEBP: "RIFF".... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  // PDF: "%PDF-"
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  return null;
}

const fileFilter = (req, file, cb) => {
  if (!env.ALLOWED_MIMES.includes(file.mimetype)) {
    const err = new Error('Định dạng tệp không hợp lệ. Chỉ chấp nhận JPEG, PNG, WEBP hoặc PDF.');
    err.status = 400;
    err.code = 'INVALID_FILE_TYPE';
    return cb(err, false);
  }
  return cb(null, true);
};

const rawUpload = multer({
  storage,
  limits: { fileSize: env.MAX_FILE_SIZE_BYTES },
  fileFilter,
});

function validateUploadContent(req, res, next) {
  if (!req.file) return next();
  const realMime = detectRealMime(req.file.buffer);
  if (!realMime || !env.ALLOWED_MIMES.includes(realMime)) {
    return res.status(400).json({
      error: 'INVALID_FILE_CONTENT',
      message: 'Nội dung tệp không đúng định dạng ảnh JPEG, PNG, WEBP hoặc PDF thực tế.',
    });
  }
  // Reject mismatched image vs PDF declarations
  const declaredIsPdf = req.file.mimetype === 'application/pdf';
  const realIsPdf = realMime === 'application/pdf';
  if (declaredIsPdf !== realIsPdf) {
    return res.status(400).json({
      error: 'INVALID_FILE_CONTENT',
      message: 'Phần khai báo định dạng tệp không khớp với nội dung thực tế.',
    });
  }
  // Use the verified real MIME type going forward
  req.file.mimetype = realMime;
  return next();
}

function handleMulterError(err, req, res, next) {
  if (!err) return next();
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'FILE_TOO_LARGE',
        message: 'Dung lượng tệp vượt quá giới hạn 5MB.',
      });
    }
    return res.status(400).json({
      error: 'UPLOAD_ERROR',
      message: err.message,
    });
  }
  return res.status(err.status || 400).json({
    error: err.code || 'UPLOAD_ERROR',
    message: err.message,
  });
}

// Wrap single so magic-bytes validation runs automatically on every upload route
const upload = {
  single: (fieldName) => [rawUpload.single(fieldName), validateUploadContent],
};

module.exports = { upload, handleMulterError, detectRealMime, validateUploadContent };

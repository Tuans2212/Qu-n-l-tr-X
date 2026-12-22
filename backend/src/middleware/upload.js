const multer = require('multer');
const env = require('../config/env');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!env.ALLOWED_MIMES.includes(file.mimetype)) {
    const err = new Error('Định dạng tệp không hợp lệ. Chỉ chấp nhận JPEG, PNG, WEBP hoặc PDF.');
    err.status = 400;
    return cb(err, false);
  }
  return cb(null, true);
};

const upload = multer({
  storage,
  limits: { fileSize: env.MAX_FILE_SIZE_BYTES },
  fileFilter,
});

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
    error: 'UPLOAD_ERROR',
    message: err.message,
  });
}

module.exports = { upload, handleMulterError };

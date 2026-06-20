const multer = require('multer');

// حفظ الملفات في الميموري مؤقتاً
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  // قبول صور بس
  if (
    file.mimetype === 'image/jpeg' ||
    file.mimetype === 'image/png' ||
    file.mimetype === 'image/jpg'
  ) {
    cb(null, true);
  } else {
    cb(new Error('بس صور jpeg/png مسموح'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
});

module.exports = upload;
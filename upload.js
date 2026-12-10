const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const storage = multer.diskStorage({
  destination: path.join(__dirname, 'uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, Date.now() + '-' + crypto.randomBytes(4).toString('hex') + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/^image\/(png|jpe?g|gif|webp)$/.test(file.mimetype)) {
      return cb(new Error('Only PNG, JPG, GIF or WEBP images are allowed'));
    }
    cb(null, true);
  }
});

function fileUrl(file) {
  return file ? '/uploads/' + file.filename : null;
}

function uploadedUrl(req, field) {
  const files = req.files && req.files[field];
  return fileUrl(files && files[0]);
}

module.exports = { upload, fileUrl, uploadedUrl };

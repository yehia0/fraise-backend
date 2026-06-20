const express = require('express');
const router = express.Router();
const {
  submitVerification,
  getMyVerification,
  getPendingVerifications,
  updateVerificationStatus,
} = require('../controllers/verification.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

// POST /api/verify/submit
router.post(
  '/submit',
  authMiddleware,
  requireRole('driver'),
  upload.fields([
    { name: 'license', maxCount: 1 },
    { name: 'national_id', maxCount: 1 },
    { name: 'criminal_record', maxCount: 1 },
  ]),
  submitVerification
);

// GET /api/verify/me
router.get('/me', authMiddleware, requireRole('driver'), getMyVerification);

// GET /api/verify/pending
router.get('/pending', authMiddleware, requireRole('admin'), getPendingVerifications);

// PUT /api/verify/:id/status
router.put('/:id/status', authMiddleware, requireRole('admin'), updateVerificationStatus);

module.exports = router;
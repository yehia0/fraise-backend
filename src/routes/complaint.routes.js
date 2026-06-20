const express = require('express');
const router = express.Router();
const {
  createComplaint,
  getMyComplaints,
  resolveComplaint,
  getAllComplaints,
} = require('../controllers/complaint.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');

// POST /api/complaints
router.post('/', authMiddleware, requireRole('customer'), createComplaint);

// GET /api/complaints/my
router.get('/my', authMiddleware, requireRole('customer'), getMyComplaints);

// PUT /api/complaints/:id/resolve
router.put('/:id/resolve', authMiddleware, requireRole('admin'), resolveComplaint);

// GET /api/complaints/all
router.get('/all', authMiddleware, requireRole('admin'), getAllComplaints);

module.exports = router;
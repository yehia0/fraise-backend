const express = require('express');
const router = express.Router();
const {
  getOrderTracking,
  updateDriverLocation,
  getETA,
} = require('../controllers/tracking.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');

// GET /api/tracking/:order_id
router.get('/:order_id', authMiddleware, getOrderTracking);

// POST /api/tracking/location
router.post('/location', authMiddleware, requireRole('driver'), updateDriverLocation);

// GET /api/tracking/:order_id/eta
router.get('/:order_id/eta', authMiddleware, getETA);

module.exports = router;
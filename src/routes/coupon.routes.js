const express = require('express');
const router = express.Router();
const {
  validateCoupon,
  applyCoupon,
  getAllCoupons,
  createCoupon,
  toggleCoupon,
} = require('../controllers/coupon.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');

// POST /api/coupons/validate
router.post('/validate', authMiddleware, validateCoupon);

// POST /api/coupons/apply
router.post('/apply', authMiddleware, applyCoupon);

// GET /api/coupons
router.get('/', authMiddleware, requireRole('admin'), getAllCoupons);

// POST /api/coupons
router.post('/', authMiddleware, requireRole('admin'), createCoupon);

// PUT /api/coupons/:id/toggle
router.put('/:id/toggle', authMiddleware, requireRole('admin'), toggleCoupon);

module.exports = router;
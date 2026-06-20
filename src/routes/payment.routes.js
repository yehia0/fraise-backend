const express = require('express');
const router = express.Router();
const {
  cashOnDelivery,
  confirmCashPayment,
  initPaymob,
  paymobCallback,
  getPaymentStatus,
  saveCard,
  getSavedCards,
  deleteSavedCard,
  payWithSavedCard,
} = require('../controllers/payment.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');

// POST /api/payments/cash
router.post('/cash', authMiddleware, requireRole('customer'), cashOnDelivery);

// POST /api/payments/cash/confirm
router.post('/cash/confirm', authMiddleware, requireRole('driver'), confirmCashPayment);

// POST /api/payments/paymob/init
router.post('/paymob/init', authMiddleware, requireRole('customer'), initPaymob);

// POST /api/payments/paymob/callback
router.post('/paymob/callback', paymobCallback);

// ── Saved Cards (لازم تكون قبل /:order_id/status) ──
router.post('/cards/save', authMiddleware, requireRole('customer'), saveCard);
router.get('/cards', authMiddleware, requireRole('customer'), getSavedCards);
router.delete('/cards/:id', authMiddleware, requireRole('customer'), deleteSavedCard);
router.post('/cards/pay', authMiddleware, requireRole('customer'), payWithSavedCard);

// GET /api/payments/:order_id/status
router.get('/:order_id/status', authMiddleware, getPaymentStatus);

module.exports = router;
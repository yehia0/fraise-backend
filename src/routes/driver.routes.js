const express = require('express');
const router = express.Router();
const {
  getAvailableOrders,
  acceptOrder,
  deliverOrder,
  updateLocation,
  toggleOnline,
  getMyDeliveries,
} = require('../controllers/driver.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');

// GET /api/drivers/orders/available
router.get('/orders/available', authMiddleware, requireRole('driver'), getAvailableOrders);

// PUT /api/drivers/orders/:id/accept
router.put('/orders/:id/accept', authMiddleware, requireRole('driver'), acceptOrder);

// PUT /api/drivers/orders/:id/deliver
router.put('/orders/:id/deliver', authMiddleware, requireRole('driver'), deliverOrder);

// PUT /api/drivers/location
router.put('/location', authMiddleware, requireRole('driver'), updateLocation);

// PUT /api/drivers/toggle-online
router.put('/toggle-online', authMiddleware, requireRole('driver'), toggleOnline);

// GET /api/drivers/deliveries
router.get('/deliveries', authMiddleware, requireRole('driver'), getMyDeliveries);

module.exports = router;
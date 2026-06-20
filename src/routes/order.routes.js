const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  getRestaurantOrders,
} = require('../controllers/order.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

// POST /api/orders
router.post('/', authMiddleware, createOrder);

// GET /api/orders/my
router.get('/my', authMiddleware, getMyOrders);

// GET /api/orders/:id
router.get('/:id', authMiddleware, getOrderById);

// PUT /api/orders/:id/status
router.put('/:id/status', authMiddleware, updateOrderStatus);

// GET /api/orders/restaurant/:restaurant_id
router.get('/restaurant/:restaurant_id', authMiddleware, getRestaurantOrders);

module.exports = router;
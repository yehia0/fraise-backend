const express = require('express');
const router = express.Router();
const {
  getRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
} = require('../controllers/restaurant.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

// GET /api/restaurants
router.get('/', getRestaurants);

// GET /api/restaurants/:id
router.get('/:id', getRestaurantById);

// POST /api/restaurants
router.post('/', authMiddleware, createRestaurant);

// PUT /api/restaurants/:id
router.put('/:id', authMiddleware, updateRestaurant);

// DELETE /api/restaurants/:id
router.delete('/:id', authMiddleware, deleteRestaurant);

module.exports = router;
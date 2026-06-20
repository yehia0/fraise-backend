const express = require('express');
const router = express.Router();
const {
  addRating,
  getRestaurantRatings,
  getDriverRatings,
} = require('../controllers/rating.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

// POST /api/ratings
router.post('/', authMiddleware, addRating);

// GET /api/ratings/restaurant/:restaurant_id
router.get('/restaurant/:restaurant_id', getRestaurantRatings);

// GET /api/ratings/driver/:driver_id
router.get('/driver/:driver_id', getDriverRatings);

module.exports = router;
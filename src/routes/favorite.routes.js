const express = require('express');
const router = express.Router();
const {
  getFavorites,
  toggleFavorite,
  checkFavorite,
} = require('../controllers/favorite.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

// GET /api/favorites
router.get('/', authMiddleware, getFavorites);

// POST /api/favorites/:restaurant_id/toggle
router.post('/:restaurant_id/toggle', authMiddleware, toggleFavorite);

// GET /api/favorites/:restaurant_id/check
router.get('/:restaurant_id/check', authMiddleware, checkFavorite);

module.exports = router;
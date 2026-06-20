const express = require('express');
const router = express.Router();
const {
  getMenu,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
} = require('../controllers/menu.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

// GET /api/menu/:restaurant_id
router.get('/:restaurant_id', getMenu);

// POST /api/menu/:restaurant_id
router.post('/:restaurant_id', authMiddleware, addMenuItem);

// PUT /api/menu/item/:id
router.put('/item/:id', authMiddleware, updateMenuItem);

// DELETE /api/menu/item/:id
router.delete('/item/:id', authMiddleware, deleteMenuItem);

module.exports = router;
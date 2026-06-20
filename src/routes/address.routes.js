const express = require('express');
const router = express.Router();
const {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefault,
} = require('../controllers/address.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

// GET /api/addresses
router.get('/', authMiddleware, getAddresses);

// POST /api/addresses
router.post('/', authMiddleware, addAddress);

// PUT /api/addresses/:id
router.put('/:id', authMiddleware, updateAddress);

// DELETE /api/addresses/:id
router.delete('/:id', authMiddleware, deleteAddress);

// PUT /api/addresses/:id/default
router.put('/:id/default', authMiddleware, setDefault);

module.exports = router;
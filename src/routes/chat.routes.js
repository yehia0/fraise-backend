const express = require('express');
const router = express.Router();
const {
  getOrCreateChat,
  getMessages,
  sendMessage,
  getMyChats,
  closeChat,
} = require('../controllers/chat.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');

// POST /api/chats
router.post('/', authMiddleware, getOrCreateChat);

// GET /api/chats/my
router.get('/my', authMiddleware, getMyChats);

// GET /api/chats/:chat_id/messages
router.get('/:chat_id/messages', authMiddleware, getMessages);

// POST /api/chats/message
router.post('/message', authMiddleware, sendMessage);

// PUT /api/chats/:id/close
router.put('/:id/close', authMiddleware, requireRole('admin'), closeChat);

module.exports = router;
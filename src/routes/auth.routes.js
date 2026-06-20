const express = require('express');
const router = express.Router();
const { register, login, getMe, sendOTP, verifyOTP, resetPassword } = require('../controllers/auth.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

// POST /api/auth/register
router.post('/register', register);

// POST /api/auth/login
router.post('/login', login);

// GET /api/auth/me
router.get('/me', authMiddleware, getMe);

// POST /api/auth/otp/send
router.post('/otp/send', sendOTP);

// POST /api/auth/otp/verify
router.post('/otp/verify', verifyOTP);

// POST /api/auth/reset-password
router.post('/reset-password', resetPassword);

module.exports = router;
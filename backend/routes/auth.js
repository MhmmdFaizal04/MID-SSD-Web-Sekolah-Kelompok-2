const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { success: false, message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' },
  validate: { xForwardedForHeader: false },
});

router.post('/login', loginLimiter, [
  body('username').trim().notEmpty().withMessage('Username wajib diisi'),
  body('password').notEmpty().withMessage('Password wajib diisi'),
], authController.login);

router.post('/logout',      authenticate, authController.logout);
router.get('/me',           authenticate, authController.getMe);
router.post('/change-password', authenticate, [
  body('oldPassword').notEmpty().withMessage('Password lama wajib diisi'),
  body('newPassword').isLength({ min: 8 }).withMessage('Password baru minimal 8 karakter'),
], authController.changePassword);

module.exports = router;

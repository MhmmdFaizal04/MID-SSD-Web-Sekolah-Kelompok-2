const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { query } = require('../config/database');
const { deleteCache } = require('../config/redis');
const { logActivity } = require('../middleware/logger');
const logger = require('../config/logger');

async function login(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { username, password } = req.body;
  try {
    const result = await query(
      `SELECT u.id, u.username, u.email, u.password, u.full_name, u.phone,
              u.is_active, u.role_id, r.name AS role_name, r.display_name AS role_display, r.permissions
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       WHERE u.username = $1 OR u.email = $1`,
      [username]
    );

    if (result.rows.length === 0) {
      await logActivity(null, 'LOGIN_FAILED', 'auth', null, 'session', null, { username }, req, 'Failed');
      return res.status(401).json({ success: false, message: 'Username atau password salah.' });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Akun Anda tidak aktif. Hubungi administrator.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      await logActivity(user.id, 'LOGIN_FAILED', 'auth', user.id, 'session', null, null, req, 'Failed');
      return res.status(401).json({ success: false, message: 'Username atau password salah.' });
    }

    // Update last_login
    await query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role_name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    await logActivity(user.id, 'LOGIN', 'auth', user.id, 'session', null, null, req, 'Success');

    const { password: _, ...userWithoutPassword } = user;
    res.json({
      success: true,
      message: `Selamat datang, ${user.full_name}!`,
      token,
      user: userWithoutPassword,
    });
  } catch (err) {
    logger.error(`Login error: ${err.message}`);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function logout(req, res) {
  try {
    await logActivity(req.user.id, 'LOGOUT', 'auth', req.user.id, 'session', null, null, req);
    res.json({ success: true, message: 'Berhasil logout.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function getMe(req, res) {
  try {
    // Get extended profile
    const result = await query(
      `SELECT u.id, u.username, u.email, u.full_name, u.phone, u.avatar_url, u.last_login,
              r.name AS role_name, r.display_name AS role_display
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

async function changePassword(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { oldPassword, newPassword } = req.body;
  try {
    const result = await query('SELECT password FROM users WHERE id = $1', [req.user.id]);
    const isMatch = await bcrypt.compare(oldPassword, result.rows[0].password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Password lama tidak sesuai.' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password = $1 WHERE id = $2', [hashed, req.user.id]);

    await logActivity(req.user.id, 'CHANGE_PASSWORD', 'auth', req.user.id, 'user', null, null, req);
    res.json({ success: true, message: 'Password berhasil diubah.' });
  } catch (err) {
    logger.error(`Change password error: ${err.message}`);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
}

module.exports = { login, logout, getMe, changePassword };

/**
 * Authentication Middleware
 * Verifies the HTTP-only JWT cookie and attaches the active user to req.user.
 */
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

function getCookieName() {
  return process.env.COOKIE_NAME || 'lms_token';
}

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return process.env.JWT_SECRET;
}

async function authenticate(req, res, next) {
  try {
    const cookieName = getCookieName();
    const token = req.cookies ? req.cookies[cookieName] : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (err) {
      res.clearCookie(cookieName);
      return res.status(401).json({
        success: false,
        message: 'Session expired or invalid. Please log in again.',
      });
    }

    const [rows] = await pool.execute(
      'SELECT user_id, full_name, email, phone, role, status, created_at FROM users WHERE user_id = ? LIMIT 1',
      [decoded.user_id]
    );

    if (rows.length === 0) {
      res.clearCookie(cookieName);
      return res.status(401).json({
        success: false,
        message: 'User account not found. Please log in again.',
      });
    }

    const user = rows[0];
    if (user.status !== 'active') {
      res.clearCookie(cookieName);
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive. Please contact the librarian.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  authenticate,
  getCookieName,
  getJwtSecret,
};

/**
 * Authentication Controller
 * Handles registration (always 'user' role), login, logout, current user, and profile updates.
 */
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const AppError = require('../utils/errors');
const { getCookieName, getJwtSecret } = require('../middleware/authMiddleware');
const {
  sanitizeText,
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
} = require('../utils/validators');

function setAuthCookie(res, user) {
  const token = jwt.sign(
    { user_id: user.user_id, role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  res.cookie(getCookieName(), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
  });
}

async function register(req, res, next) {
  try {
    const fullName = sanitizeText(req.body.full_name);
    const email = sanitizeText(req.body.email).toLowerCase();
    const phone = sanitizeText(req.body.phone);
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!isNonEmptyString(fullName) || fullName.length < 2) {
      throw new AppError('Full name is required (minimum 2 characters).', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please enter a valid email address.', 400);
    }
    if (!isValidPhone(phone)) {
      throw new AppError('Please enter a valid phone number (7-20 digits).', 400);
    }
    if (password.length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }

    const exists = await userModel.emailExists(email);
    if (exists) {
      throw new AppError('An account with this email address is already registered.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await userModel.createUser({
      full_name: fullName,
      email,
      phone,
      password_hash: passwordHash,
    });

    setAuthCookie(res, user);
    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      user,
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const email = sanitizeText(req.body.email).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const userRecord = await userModel.findByEmailForAuth(email);
    if (!userRecord) {
      throw new AppError('Invalid email or password.', 401);
    }

    const passwordMatch = await bcrypt.compare(password, userRecord.password_hash);
    if (!passwordMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (userRecord.status !== 'active') {
      throw new AppError(
        'Your account is currently deactivated. Please contact the library administrator.',
        403
      );
    }

    const safeUser = {
      user_id: userRecord.user_id,
      full_name: userRecord.full_name,
      email: userRecord.email,
      phone: userRecord.phone,
      role: userRecord.role,
      status: userRecord.status,
      created_at: userRecord.created_at,
    };

    setAuthCookie(res, safeUser);
    res.json({
      success: true,
      message: 'Login successful.',
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
}

function logout(req, res) {
  res.clearCookie(getCookieName(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

function getMe(req, res) {
  res.json({
    success: true,
    user: req.user,
  });
}

async function updateProfile(req, res, next) {
  try {
    const fullName = sanitizeText(req.body.full_name);
    const phone = sanitizeText(req.body.phone);
    const currentPassword =
      typeof req.body.current_password === 'string' ? req.body.current_password : '';
    const newPassword =
      typeof req.body.new_password === 'string' ? req.body.new_password : '';

    if (!isNonEmptyString(fullName) || fullName.length < 2) {
      throw new AppError('Full name is required (minimum 2 characters).', 400);
    }
    if (!isValidPhone(phone)) {
      throw new AppError('Please enter a valid phone number.', 400);
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        throw new AppError('New password must be at least 6 characters long.', 400);
      }
      if (!currentPassword) {
        throw new AppError('Current password is required to set a new password.', 400);
      }
      const credentials = await userModel.findByIdWithPassword(req.user.user_id);
      const matches = await bcrypt.compare(currentPassword, credentials.password_hash);
      if (!matches) {
        throw new AppError('Current password is incorrect.', 401);
      }
      const newHash = await bcrypt.hash(newPassword, 10);
      await userModel.updatePassword(req.user.user_id, newHash);
    }

    const updatedUser = await userModel.updateProfile(req.user.user_id, {
      full_name: fullName,
      phone,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
};

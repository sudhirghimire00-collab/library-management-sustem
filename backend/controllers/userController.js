/**
 * User Management Controller (Administrator Only)
 */
const userModel = require('../models/userModel');
const borrowingModel = require('../models/borrowingModel');
const AppError = require('../utils/errors');
const {
  sanitizeText,
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
  parsePositiveInt,
} = require('../utils/validators');

async function getUsers(req, res, next) {
  try {
    const search = sanitizeText(req.query.search || '');
    const role = sanitizeText(req.query.role || '');
    const status = sanitizeText(req.query.status || '');

    const users = await userModel.listUsers({ search, role, status });
    res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
}

async function getUserById(req, res, next) {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      throw new AppError('Invalid user ID.', 400);
    }

    const user = await userModel.findById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    const borrowingHistory = await borrowingModel.listBorrowings({ user_id: userId });
    res.json({
      success: true,
      user,
      borrowing_history: borrowingHistory,
    });
  } catch (error) {
    next(error);
  }
}

async function updateUser(req, res, next) {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      throw new AppError('Invalid user ID.', 400);
    }

    const existing = await userModel.findById(userId);
    if (!existing) {
      throw new AppError('User not found.', 404);
    }

    const fullName = sanitizeText(req.body.full_name);
    const email = sanitizeText(req.body.email).toLowerCase();
    const phone = sanitizeText(req.body.phone);
    const role = req.body.role === 'admin' || req.body.role === 'user' ? req.body.role : existing.role;

    if (!isNonEmptyString(fullName) || fullName.length < 2) {
      throw new AppError('Full name is required (minimum 2 characters).', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please enter a valid email address.', 400);
    }
    if (!isValidPhone(phone)) {
      throw new AppError('Please enter a valid phone number.', 400);
    }
    if (userId === req.user.user_id && role !== 'admin') {
      throw new AppError('You cannot remove your own administrator role.', 400);
    }

    if (await userModel.emailExists(email, userId)) {
      throw new AppError('Another user is already registered with this email.', 409);
    }

    const updated = await userModel.updateUser(userId, {
      full_name: fullName,
      email,
      phone,
      role,
    });
    res.json({
      success: true,
      message: 'User details updated successfully.',
      user: updated,
    });
  } catch (error) {
    next(error);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      throw new AppError('Invalid user ID.', 400);
    }

    const status = sanitizeText(req.body.status);
    if (status !== 'active' && status !== 'inactive') {
      throw new AppError("Status must be either 'active' or 'inactive'.", 400);
    }

    const existing = await userModel.findById(userId);
    if (!existing) {
      throw new AppError('User not found.', 404);
    }

    if (userId === req.user.user_id && status === 'inactive') {
      throw new AppError('You cannot deactivate your own logged-in account.', 400);
    }

    const updated = await userModel.updateStatus(userId, status);
    res.json({
      success: true,
      message: `User account ${status === 'active' ? 'activated' : 'deactivated'} successfully.`,
      user: updated,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getUsers,
  getUserById,
  updateUser,
  updateUserStatus,
};

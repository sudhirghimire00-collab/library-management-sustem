/**
 * Library Settings Controller
 */
const settingsModel = require('../models/settingsModel');
const AppError = require('../utils/errors');
const { sanitizeText, isNonEmptyString, parsePositiveInt } = require('../utils/validators');

async function getSettings(req, res, next) {
  try {
    const settings = await settingsModel.getSettings();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
}

async function updateSettings(req, res, next) {
  try {
    const libraryName = sanitizeText(req.body.library_name);
    const maxBooks = parsePositiveInt(req.body.max_books_per_user);
    const defaultLoanDays = parsePositiveInt(req.body.default_loan_days);
    const allowDuplicate = Boolean(req.body.allow_duplicate_borrow);

    if (!isNonEmptyString(libraryName)) {
      throw new AppError('Library name is required.', 400);
    }
    if (!maxBooks || maxBooks > 20) {
      throw new AppError('Maximum books per user must be between 1 and 20.', 400);
    }
    if (!defaultLoanDays || defaultLoanDays > 180) {
      throw new AppError('Default loan days must be between 1 and 180.', 400);
    }

    const settings = await settingsModel.updateSettings({
      library_name: libraryName,
      max_books_per_user: maxBooks,
      default_loan_days: defaultLoanDays,
      allow_duplicate_borrow: allowDuplicate,
    });

    res.json({
      success: true,
      message: 'Library settings updated successfully.',
      settings,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSettings,
  updateSettings,
};

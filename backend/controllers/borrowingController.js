/**
 * Borrowing Controller - Issue books, return books, and view transactions.
 */
const borrowingModel = require('../models/borrowingModel');
const settingsModel = require('../models/settingsModel');
const AppError = require('../utils/errors');
const {
  sanitizeText,
  parsePositiveInt,
  isValidDateString,
  getTodayDateString,
  addDaysToDateString,
} = require('../utils/validators');

async function getBorrowings(req, res, next) {
  try {
    const status = sanitizeText(req.query.status || '');
    const search = sanitizeText(req.query.search || '');
    const fromDate = sanitizeText(req.query.from_date || '');
    const toDate = sanitizeText(req.query.to_date || '');

    if (fromDate && !isValidDateString(fromDate)) {
      throw new AppError('Invalid from_date format. Use YYYY-MM-DD.', 400);
    }
    if (toDate && !isValidDateString(toDate)) {
      throw new AppError('Invalid to_date format. Use YYYY-MM-DD.', 400);
    }

    // Normal users can only view their own borrowing records
    const scopedUserId =
      req.user.role === 'admin'
        ? req.query.user_id
          ? parsePositiveInt(req.query.user_id)
          : null
        : req.user.user_id;

    const borrowings = await borrowingModel.listBorrowings({
      user_id: scopedUserId,
      status,
      search: req.user.role === 'admin' ? search : '',
      from_date: fromDate,
      to_date: toDate,
    });

    res.json({ success: true, borrowings });
  } catch (error) {
    next(error);
  }
}

async function getBorrowingById(req, res, next) {
  try {
    const transactionId = parsePositiveInt(req.params.id);
    if (!transactionId) {
      throw new AppError('Invalid transaction ID.', 400);
    }

    const borrowing = await borrowingModel.findById(transactionId);
    if (!borrowing) {
      throw new AppError('Borrowing transaction not found.', 404);
    }

    if (req.user.role !== 'admin' && borrowing.user_id !== req.user.user_id) {
      throw new AppError('Access denied.', 403);
    }

    res.json({ success: true, borrowing });
  } catch (error) {
    next(error);
  }
}

async function issueBook(req, res, next) {
  try {
    const userId = parsePositiveInt(req.body.user_id);
    const bookId = parsePositiveInt(req.body.book_id);
    const settings = await settingsModel.getSettings();

    const issueDate = sanitizeText(req.body.issue_date) || getTodayDateString();
    const dueDate =
      sanitizeText(req.body.due_date) ||
      addDaysToDateString(issueDate, Number(settings.default_loan_days) || 14);

    if (!userId) {
      throw new AppError('Please select a student/member.', 400);
    }
    if (!bookId) {
      throw new AppError('Please select a book.', 400);
    }
    if (!isValidDateString(issueDate)) {
      throw new AppError('Invalid issue date. Use YYYY-MM-DD format.', 400);
    }
    if (!isValidDateString(dueDate)) {
      throw new AppError('Invalid due date. Use YYYY-MM-DD format.', 400);
    }
    if (dueDate < issueDate) {
      throw new AppError('Due date cannot be earlier than the issue date.', 400);
    }

    const borrowing = await borrowingModel.issueBook({
      user_id: userId,
      book_id: bookId,
      issue_date: issueDate,
      due_date: dueDate,
    });

    res.status(201).json({
      success: true,
      message: 'Book issued successfully.',
      borrowing,
    });
  } catch (error) {
    next(error);
  }
}

async function returnBook(req, res, next) {
  try {
    const transactionId = parsePositiveInt(req.params.id);
    if (!transactionId) {
      throw new AppError('Invalid transaction ID.', 400);
    }

    const returnDate = sanitizeText(req.body.return_date) || getTodayDateString();
    if (!isValidDateString(returnDate)) {
      throw new AppError('Invalid return date. Use YYYY-MM-DD format.', 400);
    }

    const borrowing = await borrowingModel.returnBook(transactionId, returnDate);
    res.json({
      success: true,
      message: 'Book returned successfully.',
      borrowing,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getBorrowings,
  getBorrowingById,
  issueBook,
  returnBook,
};

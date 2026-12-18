/**
 * Reports & Dashboard Controller
 */
const reportModel = require('../models/reportModel');
const AppError = require('../utils/errors');
const { sanitizeText, parsePositiveInt, isValidDateString } = require('../utils/validators');

async function getDashboard(req, res, next) {
  try {
    if (req.user.role === 'admin') {
      const data = await reportModel.getAdminDashboardData();
      return res.json({ success: true, role: 'admin', ...data });
    }

    const data = await reportModel.getUserDashboardData(req.user.user_id);
    return res.json({ success: true, role: 'user', user: req.user, ...data });
  } catch (error) {
    next(error);
  }
}

async function getBooksReport(req, res, next) {
  try {
    const filter = sanitizeText(req.query.filter || 'all');
    const categoryId = req.query.category_id
      ? parsePositiveInt(req.query.category_id)
      : null;
    const search = sanitizeText(req.query.search || '');

    const books = await reportModel.getBooksReport({
      filter,
      category_id: categoryId,
      search,
    });
    res.json({ success: true, books });
  } catch (error) {
    next(error);
  }
}

async function getTransactionsReport(req, res, next) {
  try {
    const status = sanitizeText(req.query.status || 'all');
    const fromDate = sanitizeText(req.query.from_date || '');
    const toDate = sanitizeText(req.query.to_date || '');
    const search = sanitizeText(req.query.search || '');

    if (fromDate && !isValidDateString(fromDate)) {
      throw new AppError('Invalid from_date. Use YYYY-MM-DD.', 400);
    }
    if (toDate && !isValidDateString(toDate)) {
      throw new AppError('Invalid to_date. Use YYYY-MM-DD.', 400);
    }

    const transactions = await reportModel.getTransactionsReport({
      status,
      from_date: fromDate,
      to_date: toDate,
      search,
    });
    res.json({ success: true, transactions });
  } catch (error) {
    next(error);
  }
}

async function getOverdueReport(req, res, next) {
  try {
    const search = sanitizeText(req.query.search || '');
    const overdue = await reportModel.getOverdueReport({ search });
    res.json({ success: true, overdue });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDashboard,
  getBooksReport,
  getTransactionsReport,
  getOverdueReport,
};

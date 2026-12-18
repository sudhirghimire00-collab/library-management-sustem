/**
 * Centralized Error Handling Middleware
 * Converts application and database errors into clean JSON without leaking internals.
 */
const AppError = require('../utils/errors');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A record with the same unique value already exists.',
    });
  }

  if (err && (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED')) {
    return res.status(409).json({
      success: false,
      message: 'Cannot delete this record because other records depend on it.',
    });
  }

  if (err && (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW')) {
    return res.status(400).json({
      success: false,
      message: 'Referenced record does not exist.',
    });
  }

  if (err && (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST')) {
    return res.status(503).json({
      success: false,
      message: 'Database service is currently unavailable. Please try again later.',
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request payload.',
    });
  }

  console.error('[Server Error]', err.message);
  return res.status(500).json({
    success: false,
    message: 'An internal server error occurred. Please try again.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};

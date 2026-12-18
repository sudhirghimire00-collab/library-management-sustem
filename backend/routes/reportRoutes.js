const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/dashboard', reportController.getDashboard);
router.get('/books', requireRole('admin'), reportController.getBooksReport);
router.get('/transactions', requireRole('admin'), reportController.getTransactionsReport);
router.get('/overdue', requireRole('admin'), reportController.getOverdueReport);

module.exports = router;

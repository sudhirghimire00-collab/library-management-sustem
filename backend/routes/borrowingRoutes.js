const express = require('express');
const borrowingController = require('../controllers/borrowingController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', borrowingController.getBorrowings);
router.get('/:id', borrowingController.getBorrowingById);
router.post('/', requireRole('admin'), borrowingController.issueBook);
router.post('/:id/return', requireRole('admin'), borrowingController.returnBook);

module.exports = router;

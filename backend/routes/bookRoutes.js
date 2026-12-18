const express = require('express');
const bookController = require('../controllers/bookController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/', bookController.getBooks);
router.get('/:id', bookController.getBookById);
router.post('/', authenticate, requireRole('admin'), bookController.createBook);
router.put('/:id', authenticate, requireRole('admin'), bookController.updateBook);
router.delete('/:id', authenticate, requireRole('admin'), bookController.deleteBook);

module.exports = router;

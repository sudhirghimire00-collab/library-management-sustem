const express = require('express');
const authorController = require('../controllers/authorController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/', authorController.getAuthors);
router.post('/', authenticate, requireRole('admin'), authorController.createAuthor);
router.put('/:id', authenticate, requireRole('admin'), authorController.updateAuthor);
router.delete('/:id', authenticate, requireRole('admin'), authorController.deleteAuthor);

module.exports = router;

const express = require('express');
const categoryController = require('../controllers/categoryController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/', categoryController.getCategories);
router.post('/', authenticate, requireRole('admin'), categoryController.createCategory);
router.put('/:id', authenticate, requireRole('admin'), categoryController.updateCategory);
router.delete('/:id', authenticate, requireRole('admin'), categoryController.deleteCategory);

module.exports = router;

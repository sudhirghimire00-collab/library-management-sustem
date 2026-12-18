/**
 * Category Controller
 */
const categoryModel = require('../models/categoryModel');
const AppError = require('../utils/errors');
const { sanitizeText, isNonEmptyString, parsePositiveInt } = require('../utils/validators');

async function getCategories(req, res, next) {
  try {
    const search = sanitizeText(req.query.search || '');
    const categories = await categoryModel.listCategories(search);
    res.json({ success: true, categories });
  } catch (error) {
    next(error);
  }
}

async function createCategory(req, res, next) {
  try {
    const categoryName = sanitizeText(req.body.category_name);
    const description = sanitizeText(req.body.description) || null;

    if (!isNonEmptyString(categoryName)) {
      throw new AppError('Category name is required.', 400);
    }

    if (await categoryModel.nameExists(categoryName)) {
      throw new AppError('A category with this name already exists.', 409);
    }

    const category = await categoryModel.createCategory({
      category_name: categoryName,
      description,
    });
    res.status(201).json({
      success: true,
      message: 'Category added successfully.',
      category,
    });
  } catch (error) {
    next(error);
  }
}

async function updateCategory(req, res, next) {
  try {
    const categoryId = parsePositiveInt(req.params.id);
    if (!categoryId) {
      throw new AppError('Invalid category ID.', 400);
    }

    const existing = await categoryModel.findById(categoryId);
    if (!existing) {
      throw new AppError('Category not found.', 404);
    }

    const categoryName = sanitizeText(req.body.category_name);
    const description = sanitizeText(req.body.description) || null;

    if (!isNonEmptyString(categoryName)) {
      throw new AppError('Category name is required.', 400);
    }

    if (await categoryModel.nameExists(categoryName, categoryId)) {
      throw new AppError('Another category with this name already exists.', 409);
    }

    const category = await categoryModel.updateCategory(categoryId, {
      category_name: categoryName,
      description,
    });
    res.json({
      success: true,
      message: 'Category updated successfully.',
      category,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const categoryId = parsePositiveInt(req.params.id);
    if (!categoryId) {
      throw new AppError('Invalid category ID.', 400);
    }

    const existing = await categoryModel.findById(categoryId);
    if (!existing) {
      throw new AppError('Category not found.', 404);
    }

    const bookCount = await categoryModel.countBooksByCategory(categoryId);
    if (bookCount > 0) {
      throw new AppError(
        `Cannot delete category because ${bookCount} book(s) belong to this category.`,
        409
      );
    }

    await categoryModel.deleteCategory(categoryId);
    res.json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};

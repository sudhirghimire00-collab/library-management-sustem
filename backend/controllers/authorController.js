/**
 * Author Controller
 */
const authorModel = require('../models/authorModel');
const AppError = require('../utils/errors');
const { sanitizeText, isNonEmptyString, parsePositiveInt } = require('../utils/validators');

async function getAuthors(req, res, next) {
  try {
    const search = sanitizeText(req.query.search || '');
    const authors = await authorModel.listAuthors(search);
    res.json({ success: true, authors });
  } catch (error) {
    next(error);
  }
}

async function createAuthor(req, res, next) {
  try {
    const authorName = sanitizeText(req.body.author_name);
    const biography = sanitizeText(req.body.biography) || null;

    if (!isNonEmptyString(authorName)) {
      throw new AppError('Author name is required.', 400);
    }

    const author = await authorModel.createAuthor({
      author_name: authorName,
      biography,
    });
    res.status(201).json({
      success: true,
      message: 'Author added successfully.',
      author,
    });
  } catch (error) {
    next(error);
  }
}

async function updateAuthor(req, res, next) {
  try {
    const authorId = parsePositiveInt(req.params.id);
    if (!authorId) {
      throw new AppError('Invalid author ID.', 400);
    }

    const existing = await authorModel.findById(authorId);
    if (!existing) {
      throw new AppError('Author not found.', 404);
    }

    const authorName = sanitizeText(req.body.author_name);
    const biography = sanitizeText(req.body.biography) || null;

    if (!isNonEmptyString(authorName)) {
      throw new AppError('Author name is required.', 400);
    }

    const author = await authorModel.updateAuthor(authorId, {
      author_name: authorName,
      biography,
    });
    res.json({
      success: true,
      message: 'Author updated successfully.',
      author,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteAuthor(req, res, next) {
  try {
    const authorId = parsePositiveInt(req.params.id);
    if (!authorId) {
      throw new AppError('Invalid author ID.', 400);
    }

    const existing = await authorModel.findById(authorId);
    if (!existing) {
      throw new AppError('Author not found.', 404);
    }

    const bookCount = await authorModel.countBooksByAuthor(authorId);
    if (bookCount > 0) {
      throw new AppError(
        `Cannot delete author because ${bookCount} book(s) are linked to this author.`,
        409
      );
    }

    await authorModel.deleteAuthor(authorId);
    res.json({
      success: true,
      message: 'Author deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAuthors,
  createAuthor,
  updateAuthor,
  deleteAuthor,
};

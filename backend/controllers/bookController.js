/**
 * Book Controller
 * Handles CRUD, search, filtering, and stock consistency rules for books.
 */
const bookModel = require('../models/bookModel');
const authorModel = require('../models/authorModel');
const categoryModel = require('../models/categoryModel');
const AppError = require('../utils/errors');
const {
  sanitizeText,
  isNonEmptyString,
  parsePositiveInt,
  parseNonNegativeInt,
  isValidPublicationYear,
} = require('../utils/validators');

async function getBooks(req, res, next) {
  try {
    const search = sanitizeText(req.query.search || '');
    const categoryId = req.query.category_id
      ? parsePositiveInt(req.query.category_id)
      : null;
    const authorId = req.query.author_id ? parsePositiveInt(req.query.author_id) : null;
    const availableOnly =
      req.query.available_only === '1' || req.query.available_only === 'true';

    const books = await bookModel.listBooks({
      search,
      category_id: categoryId,
      author_id: authorId,
      available_only: availableOnly,
    });

    res.json({ success: true, books });
  } catch (error) {
    next(error);
  }
}

async function getBookById(req, res, next) {
  try {
    const bookId = parsePositiveInt(req.params.id);
    if (!bookId) {
      throw new AppError('Invalid book ID.', 400);
    }

    const book = await bookModel.findById(bookId);
    if (!book) {
      throw new AppError('Book not found.', 404);
    }

    res.json({ success: true, book });
  } catch (error) {
    next(error);
  }
}

async function validateBookInput(body, existingBook = null) {
  const title = sanitizeText(body.title);
  const isbn = sanitizeText(body.isbn) || null;
  const authorId = parsePositiveInt(body.author_id);
  const categoryId = parsePositiveInt(body.category_id);
  const publisher = sanitizeText(body.publisher) || null;
  const description = sanitizeText(body.description) || null;
  const coverImage = sanitizeText(body.cover_image) || null;

  if (!isNonEmptyString(title)) {
    throw new AppError('Book title is required.', 400);
  }
  if (!authorId) {
    throw new AppError('Please select a valid author.', 400);
  }
  if (!categoryId) {
    throw new AppError('Please select a valid category.', 400);
  }

  const author = await authorModel.findById(authorId);
  if (!author) {
    throw new AppError('Selected author does not exist.', 400);
  }

  const category = await categoryModel.findById(categoryId);
  if (!category) {
    throw new AppError('Selected category does not exist.', 400);
  }

  if (isbn && (await bookModel.isbnExists(isbn, existingBook ? existingBook.book_id : null))) {
    throw new AppError('A book with this ISBN already exists.', 409);
  }

  if (!isValidPublicationYear(body.publication_year)) {
    throw new AppError('Publication year must be a valid four-digit year.', 400);
  }
  const publicationYear =
    body.publication_year !== undefined &&
    body.publication_year !== null &&
    String(body.publication_year).trim() !== ''
      ? Number(body.publication_year)
      : null;

  const totalCopies = parseNonNegativeInt(body.total_copies);
  if (totalCopies === null) {
    throw new AppError('Total copies must be a non-negative integer.', 400);
  }

  let availableCopies;
  if (
    body.available_copies === undefined ||
    body.available_copies === null ||
    String(body.available_copies).trim() === ''
  ) {
    if (existingBook) {
      const activeIssued = await bookModel.countActiveIssued(existingBook.book_id);
      if (totalCopies < activeIssued) {
        throw new AppError(
          `Total copies cannot be less than currently issued copies (${activeIssued}).`,
          400
        );
      }
      availableCopies = totalCopies - activeIssued;
    } else {
      availableCopies = totalCopies;
    }
  } else {
    availableCopies = parseNonNegativeInt(body.available_copies);
    if (availableCopies === null) {
      throw new AppError('Available copies must be a non-negative integer.', 400);
    }
    if (availableCopies > totalCopies) {
      throw new AppError('Available copies cannot exceed total copies.', 400);
    }
    if (existingBook) {
      const activeIssued = await bookModel.countActiveIssued(existingBook.book_id);
      if (totalCopies < activeIssued) {
        throw new AppError(
          `Total copies cannot be less than currently issued copies (${activeIssued}).`,
          400
        );
      }
      if (availableCopies > totalCopies - activeIssued) {
        throw new AppError(
          `Available copies cannot exceed total copies minus active issued copies (${totalCopies - activeIssued}).`,
          400
        );
      }
    }
  }

  return {
    isbn,
    title,
    author_id: authorId,
    category_id: categoryId,
    publisher,
    publication_year: publicationYear,
    description,
    total_copies: totalCopies,
    available_copies: availableCopies,
    cover_image: coverImage,
  };
}

async function createBook(req, res, next) {
  try {
    const payload = await validateBookInput(req.body);
    const book = await bookModel.createBook(payload);
    res.status(201).json({
      success: true,
      message: 'Book added successfully.',
      book,
    });
  } catch (error) {
    next(error);
  }
}

async function updateBook(req, res, next) {
  try {
    const bookId = parsePositiveInt(req.params.id);
    if (!bookId) {
      throw new AppError('Invalid book ID.', 400);
    }

    const existing = await bookModel.findById(bookId);
    if (!existing) {
      throw new AppError('Book not found.', 404);
    }

    const payload = await validateBookInput(req.body, existing);
    const updated = await bookModel.updateBook(bookId, payload);
    res.json({
      success: true,
      message: 'Book updated successfully.',
      book: updated,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteBook(req, res, next) {
  try {
    const bookId = parsePositiveInt(req.params.id);
    if (!bookId) {
      throw new AppError('Invalid book ID.', 400);
    }

    const existing = await bookModel.findById(bookId);
    if (!existing) {
      throw new AppError('Book not found.', 404);
    }

    const txCount = await bookModel.countAllTransactions(bookId);
    if (txCount > 0) {
      throw new AppError(
        'Cannot delete this book because it has borrowing transaction history.',
        409
      );
    }

    await bookModel.deleteBook(bookId);
    res.json({
      success: true,
      message: 'Book deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
};

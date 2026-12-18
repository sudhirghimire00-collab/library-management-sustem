/**
 * Book Model - Parameterized MySQL queries for library books.
 */
const { pool } = require('../config/db');

async function listBooks({
  search = '',
  category_id = null,
  author_id = null,
  available_only = false,
} = {}) {
  const conditions = [];
  const params = [];

  if (search) {
    const term = `%${search}%`;
    conditions.push('(b.title LIKE ? OR b.isbn LIKE ? OR a.author_name LIKE ? OR c.category_name LIKE ?)');
    params.push(term, term, term, term);
  }
  if (category_id) {
    conditions.push('b.category_id = ?');
    params.push(category_id);
  }
  if (author_id) {
    conditions.push('b.author_id = ?');
    params.push(author_id);
  }
  if (available_only) {
    conditions.push('b.available_copies > 0');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.execute(
    `SELECT b.book_id, b.isbn, b.title, b.author_id, a.author_name,
            b.category_id, c.category_name, b.publisher, b.publication_year,
            b.description, b.total_copies, b.available_copies, b.cover_image,
            b.created_at, b.updated_at
     FROM books b
     INNER JOIN authors a ON a.author_id = b.author_id
     INNER JOIN categories c ON c.category_id = b.category_id
     ${whereClause}
     ORDER BY b.title ASC`,
    params
  );
  return rows;
}

async function findById(bookId) {
  const [rows] = await pool.execute(
    `SELECT b.book_id, b.isbn, b.title, b.author_id, a.author_name, a.biography AS author_biography,
            b.category_id, c.category_name, b.publisher, b.publication_year,
            b.description, b.total_copies, b.available_copies, b.cover_image,
            b.created_at, b.updated_at
     FROM books b
     INNER JOIN authors a ON a.author_id = b.author_id
     INNER JOIN categories c ON c.category_id = b.category_id
     WHERE b.book_id = ?
     LIMIT 1`,
    [bookId]
  );
  return rows[0] || null;
}

async function isbnExists(isbn, excludeBookId = null) {
  if (!isbn) return false;
  if (excludeBookId) {
    const [rows] = await pool.execute(
      'SELECT book_id FROM books WHERE isbn = ? AND book_id <> ? LIMIT 1',
      [isbn, excludeBookId]
    );
    return rows.length > 0;
  }
  const [rows] = await pool.execute(
    'SELECT book_id FROM books WHERE isbn = ? LIMIT 1',
    [isbn]
  );
  return rows.length > 0;
}

async function countActiveIssued(bookId) {
  const [rows] = await pool.execute(
    "SELECT COUNT(*) AS count FROM borrow_transactions WHERE book_id = ? AND status = 'issued'",
    [bookId]
  );
  return rows[0].count;
}

async function countAllTransactions(bookId) {
  const [rows] = await pool.execute(
    'SELECT COUNT(*) AS count FROM borrow_transactions WHERE book_id = ?',
    [bookId]
  );
  return rows[0].count;
}

async function createBook(data) {
  const [result] = await pool.execute(
    `INSERT INTO books (isbn, title, author_id, category_id, publisher, publication_year, description, total_copies, available_copies, cover_image)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.isbn || null,
      data.title,
      data.author_id,
      data.category_id,
      data.publisher || null,
      data.publication_year || null,
      data.description || null,
      data.total_copies,
      data.available_copies,
      data.cover_image || null,
    ]
  );
  return findById(result.insertId);
}

async function updateBook(bookId, data) {
  await pool.execute(
    `UPDATE books
     SET isbn = ?, title = ?, author_id = ?, category_id = ?, publisher = ?,
         publication_year = ?, description = ?, total_copies = ?, available_copies = ?, cover_image = ?
     WHERE book_id = ?`,
    [
      data.isbn || null,
      data.title,
      data.author_id,
      data.category_id,
      data.publisher || null,
      data.publication_year || null,
      data.description || null,
      data.total_copies,
      data.available_copies,
      data.cover_image || null,
      bookId,
    ]
  );
  return findById(bookId);
}

async function deleteBook(bookId) {
  const [result] = await pool.execute('DELETE FROM books WHERE book_id = ?', [bookId]);
  return result.affectedRows > 0;
}

module.exports = {
  listBooks,
  findById,
  isbnExists,
  countActiveIssued,
  countAllTransactions,
  createBook,
  updateBook,
  deleteBook,
};

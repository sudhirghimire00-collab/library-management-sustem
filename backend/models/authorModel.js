/**
 * Author Model - Parameterized MySQL queries for authors.
 */
const { pool } = require('../config/db');

async function listAuthors(search = '') {
  const params = [];
  let whereClause = '';
  if (search) {
    whereClause = 'WHERE a.author_name LIKE ?';
    params.push(`%${search}%`);
  }

  const [rows] = await pool.execute(
    `SELECT a.author_id, a.author_name, a.biography, a.created_at,
            COUNT(b.book_id) AS book_count
     FROM authors a
     LEFT JOIN books b ON b.author_id = a.author_id
     ${whereClause}
     GROUP BY a.author_id
     ORDER BY a.author_name ASC`,
    params
  );
  return rows;
}

async function findById(authorId) {
  const [rows] = await pool.execute(
    'SELECT author_id, author_name, biography, created_at FROM authors WHERE author_id = ? LIMIT 1',
    [authorId]
  );
  return rows[0] || null;
}

async function createAuthor({ author_name, biography }) {
  const [result] = await pool.execute(
    'INSERT INTO authors (author_name, biography) VALUES (?, ?)',
    [author_name, biography || null]
  );
  return findById(result.insertId);
}

async function updateAuthor(authorId, { author_name, biography }) {
  await pool.execute(
    'UPDATE authors SET author_name = ?, biography = ? WHERE author_id = ?',
    [author_name, biography || null, authorId]
  );
  return findById(authorId);
}

async function countBooksByAuthor(authorId) {
  const [rows] = await pool.execute(
    'SELECT COUNT(*) AS count FROM books WHERE author_id = ?',
    [authorId]
  );
  return rows[0].count;
}

async function deleteAuthor(authorId) {
  const [result] = await pool.execute('DELETE FROM authors WHERE author_id = ?', [
    authorId,
  ]);
  return result.affectedRows > 0;
}

module.exports = {
  listAuthors,
  findById,
  createAuthor,
  updateAuthor,
  countBooksByAuthor,
  deleteAuthor,
};

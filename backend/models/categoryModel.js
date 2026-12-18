/**
 * Category Model - Parameterized MySQL queries for book categories.
 */
const { pool } = require('../config/db');

async function listCategories(search = '') {
  const params = [];
  let whereClause = '';
  if (search) {
    whereClause = 'WHERE c.category_name LIKE ?';
    params.push(`%${search}%`);
  }

  const [rows] = await pool.execute(
    `SELECT c.category_id, c.category_name, c.description, c.created_at,
            COUNT(b.book_id) AS book_count
     FROM categories c
     LEFT JOIN books b ON b.category_id = c.category_id
     ${whereClause}
     GROUP BY c.category_id
     ORDER BY c.category_name ASC`,
    params
  );
  return rows;
}

async function findById(categoryId) {
  const [rows] = await pool.execute(
    'SELECT category_id, category_name, description, created_at FROM categories WHERE category_id = ? LIMIT 1',
    [categoryId]
  );
  return rows[0] || null;
}

async function nameExists(categoryName, excludeId = null) {
  if (excludeId) {
    const [rows] = await pool.execute(
      'SELECT category_id FROM categories WHERE category_name = ? AND category_id <> ? LIMIT 1',
      [categoryName, excludeId]
    );
    return rows.length > 0;
  }
  const [rows] = await pool.execute(
    'SELECT category_id FROM categories WHERE category_name = ? LIMIT 1',
    [categoryName]
  );
  return rows.length > 0;
}

async function createCategory({ category_name, description }) {
  const [result] = await pool.execute(
    'INSERT INTO categories (category_name, description) VALUES (?, ?)',
    [category_name, description || null]
  );
  return findById(result.insertId);
}

async function updateCategory(categoryId, { category_name, description }) {
  await pool.execute(
    'UPDATE categories SET category_name = ?, description = ? WHERE category_id = ?',
    [category_name, description || null, categoryId]
  );
  return findById(categoryId);
}

async function countBooksByCategory(categoryId) {
  const [rows] = await pool.execute(
    'SELECT COUNT(*) AS count FROM books WHERE category_id = ?',
    [categoryId]
  );
  return rows[0].count;
}

async function deleteCategory(categoryId) {
  const [result] = await pool.execute(
    'DELETE FROM categories WHERE category_id = ?',
    [categoryId]
  );
  return result.affectedRows > 0;
}

module.exports = {
  listCategories,
  findById,
  nameExists,
  createCategory,
  updateCategory,
  countBooksByCategory,
  deleteCategory,
};

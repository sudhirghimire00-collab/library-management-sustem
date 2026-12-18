/**
 * User Model - Parameterized MySQL queries for user accounts.
 */
const { pool } = require('../config/db');

async function findByEmailForAuth(email) {
  const [rows] = await pool.execute(
    'SELECT user_id, full_name, email, phone, password_hash, role, status, created_at FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

async function findById(userId) {
  const [rows] = await pool.execute(
    'SELECT user_id, full_name, email, phone, role, status, created_at, updated_at FROM users WHERE user_id = ? LIMIT 1',
    [userId]
  );
  return rows[0] || null;
}

async function findByIdWithPassword(userId) {
  const [rows] = await pool.execute(
    'SELECT user_id, password_hash FROM users WHERE user_id = ? LIMIT 1',
    [userId]
  );
  return rows[0] || null;
}

async function emailExists(email, excludeUserId = null) {
  if (excludeUserId) {
    const [rows] = await pool.execute(
      'SELECT user_id FROM users WHERE email = ? AND user_id <> ? LIMIT 1',
      [email, excludeUserId]
    );
    return rows.length > 0;
  }
  const [rows] = await pool.execute(
    'SELECT user_id FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows.length > 0;
}

async function createUser({ full_name, email, phone, password_hash }) {
  // Public registration always assigns 'user' role and 'active' status
  const [result] = await pool.execute(
    'INSERT INTO users (full_name, email, phone, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)',
    [full_name, email, phone || null, password_hash, 'user', 'active']
  );
  return findById(result.insertId);
}

async function listUsers({ search = '', role = '', status = '' } = {}) {
  const conditions = [];
  const params = [];

  if (search) {
    const term = `%${search}%`;
    conditions.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
    params.push(term, term, term);
  }
  if (role === 'admin' || role === 'user') {
    conditions.push('u.role = ?');
    params.push(role);
  }
  if (status === 'active' || status === 'inactive') {
    conditions.push('u.status = ?');
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.execute(
    `SELECT u.user_id, u.full_name, u.email, u.phone, u.role, u.status, u.created_at,
            COUNT(CASE WHEN bt.status = 'issued' THEN 1 END) AS active_borrows,
            COUNT(bt.transaction_id) AS total_borrows
     FROM users u
     LEFT JOIN borrow_transactions bt ON bt.user_id = u.user_id
     ${whereClause}
     GROUP BY u.user_id
     ORDER BY u.created_at DESC`,
    params
  );
  return rows;
}

async function updateUser(userId, { full_name, email, phone, role }) {
  await pool.execute(
    'UPDATE users SET full_name = ?, email = ?, phone = ?, role = ? WHERE user_id = ?',
    [full_name, email, phone || null, role, userId]
  );
  return findById(userId);
}

async function updateProfile(userId, { full_name, phone }) {
  await pool.execute(
    'UPDATE users SET full_name = ?, phone = ? WHERE user_id = ?',
    [full_name, phone || null, userId]
  );
  return findById(userId);
}

async function updatePassword(userId, passwordHash) {
  await pool.execute('UPDATE users SET password_hash = ? WHERE user_id = ?', [
    passwordHash,
    userId,
  ]);
}

async function updateStatus(userId, status) {
  await pool.execute('UPDATE users SET status = ? WHERE user_id = ?', [status, userId]);
  return findById(userId);
}

module.exports = {
  findByEmailForAuth,
  findById,
  findByIdWithPassword,
  emailExists,
  createUser,
  listUsers,
  updateUser,
  updateProfile,
  updatePassword,
  updateStatus,
};

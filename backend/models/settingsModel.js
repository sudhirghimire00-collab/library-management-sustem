/**
 * Library Settings Model - Reads and updates basic library policies.
 */
const { pool } = require('../config/db');

async function getSettings() {
  const [rows] = await pool.execute(
    'SELECT setting_id, library_name, max_books_per_user, default_loan_days, allow_duplicate_borrow, updated_at FROM library_settings LIMIT 1'
  );
  return (
    rows[0] || {
      setting_id: 1,
      library_name: 'Tribhuvan BIM College Library',
      max_books_per_user: 3,
      default_loan_days: 14,
      allow_duplicate_borrow: 0,
    }
  );
}

async function updateSettings({
  library_name,
  max_books_per_user,
  default_loan_days,
  allow_duplicate_borrow,
}) {
  const existing = await getSettings();
  if (existing && existing.setting_id) {
    await pool.execute(
      `UPDATE library_settings
       SET library_name = ?, max_books_per_user = ?, default_loan_days = ?, allow_duplicate_borrow = ?
       WHERE setting_id = ?`,
      [
        library_name,
        max_books_per_user,
        default_loan_days,
        allow_duplicate_borrow ? 1 : 0,
        existing.setting_id,
      ]
    );
  } else {
    await pool.execute(
      'INSERT INTO library_settings (library_name, max_books_per_user, default_loan_days, allow_duplicate_borrow) VALUES (?, ?, ?, ?)',
      [library_name, max_books_per_user, default_loan_days, allow_duplicate_borrow ? 1 : 0]
    );
  }
  return getSettings();
}

module.exports = {
  getSettings,
  updateSettings,
};

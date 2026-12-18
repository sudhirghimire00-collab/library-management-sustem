/**
 * Borrowing Model - Transactional book issue, return, and history queries.
 */
const { pool } = require('../config/db');
const AppError = require('../utils/errors');

const TRANSACTION_SELECT = `
  SELECT bt.transaction_id, bt.user_id, u.full_name AS student_name, u.email AS student_email, u.status AS user_status,
         bt.book_id, b.title AS book_title, b.isbn, a.author_name,
         bt.issue_date, bt.due_date, bt.return_date, bt.status, bt.created_at,
         CASE
           WHEN bt.return_date IS NULL AND bt.due_date < CURDATE() THEN 1
           ELSE 0
         END AS is_overdue,
         CASE
           WHEN bt.return_date IS NULL AND bt.due_date < CURDATE() THEN DATEDIFF(CURDATE(), bt.due_date)
           ELSE 0
         END AS overdue_days
  FROM borrow_transactions bt
  INNER JOIN users u ON u.user_id = bt.user_id
  INNER JOIN books b ON b.book_id = bt.book_id
  INNER JOIN authors a ON a.author_id = b.author_id
`;

async function listBorrowings({
  user_id = null,
  status = '',
  search = '',
  from_date = '',
  to_date = '',
} = {}) {
  const conditions = [];
  const params = [];

  if (user_id) {
    conditions.push('bt.user_id = ?');
    params.push(user_id);
  }

  if (status === 'issued') {
    conditions.push("bt.status = 'issued'");
  } else if (status === 'returned') {
    conditions.push("bt.status = 'returned'");
  } else if (status === 'overdue') {
    conditions.push("bt.status = 'issued' AND bt.return_date IS NULL AND bt.due_date < CURDATE()");
  }

  if (search) {
    const term = `%${search}%`;
    conditions.push('(u.full_name LIKE ? OR u.email LIKE ? OR b.title LIKE ? OR b.isbn LIKE ?)');
    params.push(term, term, term, term);
  }

  if (from_date) {
    conditions.push('bt.issue_date >= ?');
    params.push(from_date);
  }
  if (to_date) {
    conditions.push('bt.issue_date <= ?');
    params.push(to_date);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.execute(
    `${TRANSACTION_SELECT}
     ${whereClause}
     ORDER BY bt.transaction_id DESC`,
    params
  );
  return rows;
}

async function findById(transactionId) {
  const [rows] = await pool.execute(
    `${TRANSACTION_SELECT}
     WHERE bt.transaction_id = ?
     LIMIT 1`,
    [transactionId]
  );
  return rows[0] || null;
}

/**
 * Issues a book inside a database transaction so borrowing creation and
 * available_copies decrement succeed or fail together.
 */
async function issueBook({ user_id, book_id, issue_date, due_date }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Read library borrowing rules
    const [settingsRows] = await connection.execute(
      'SELECT max_books_per_user, allow_duplicate_borrow FROM library_settings LIMIT 1'
    );
    const settings = settingsRows[0] || {
      max_books_per_user: 3,
      allow_duplicate_borrow: 0,
    };

    // 2. Verify active user
    const [userRows] = await connection.execute(
      'SELECT user_id, full_name, status FROM users WHERE user_id = ? LIMIT 1 FOR UPDATE',
      [user_id]
    );
    if (userRows.length === 0) {
      throw new AppError('Selected student/member was not found.', 404);
    }
    if (userRows[0].status !== 'active') {
      throw new AppError('Cannot issue a book to an inactive user account.', 400);
    }

    // 3. Lock book row and verify availability
    const [bookRows] = await connection.execute(
      'SELECT book_id, title, available_copies FROM books WHERE book_id = ? LIMIT 1 FOR UPDATE',
      [book_id]
    );
    if (bookRows.length === 0) {
      throw new AppError('Selected book was not found.', 404);
    }
    if (bookRows[0].available_copies <= 0) {
      throw new AppError('This book currently has no available copies to issue.', 409);
    }

    // 4. Enforce maximum active borrowings per user
    const [activeCountRows] = await connection.execute(
      "SELECT COUNT(*) AS active_count FROM borrow_transactions WHERE user_id = ? AND status = 'issued'",
      [user_id]
    );
    if (activeCountRows[0].active_count >= settings.max_books_per_user) {
      throw new AppError(
        `Borrowing limit reached (${settings.max_books_per_user} active books maximum per member).`,
        409
      );
    }

    // 5. Enforce duplicate active borrow policy
    if (!settings.allow_duplicate_borrow) {
      const [dupRows] = await connection.execute(
        "SELECT transaction_id FROM borrow_transactions WHERE user_id = ? AND book_id = ? AND status = 'issued' LIMIT 1",
        [user_id, book_id]
      );
      if (dupRows.length > 0) {
        throw new AppError(
          'This member already has an active copy of this book borrowed.',
          409
        );
      }
    }

    // 6. Create transaction & decrement available copies atomically
    const [insertResult] = await connection.execute(
      "INSERT INTO borrow_transactions (user_id, book_id, issue_date, due_date, return_date, status) VALUES (?, ?, ?, ?, NULL, 'issued')",
      [user_id, book_id, issue_date, due_date]
    );

    await connection.execute(
      'UPDATE books SET available_copies = available_copies - 1 WHERE book_id = ? AND available_copies > 0',
      [book_id]
    );

    await connection.commit();
    return findById(insertResult.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Records a book return inside a database transaction so transaction status
 * and available_copies increment stay consistent and duplicate returns are prevented.
 */
async function returnBook(transactionId, returnDate) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [txRows] = await connection.execute(
      'SELECT transaction_id, book_id, issue_date, status, return_date FROM borrow_transactions WHERE transaction_id = ? LIMIT 1 FOR UPDATE',
      [transactionId]
    );
    if (txRows.length === 0) {
      throw new AppError('Borrowing transaction not found.', 404);
    }

    const tx = txRows[0];
    if (tx.status === 'returned' || tx.return_date !== null) {
      throw new AppError('This book has already been returned for this transaction.', 409);
    }

    if (returnDate < tx.issue_date) {
      throw new AppError('Return date cannot be earlier than the issue date.', 400);
    }

    await connection.execute(
      "UPDATE borrow_transactions SET return_date = ?, status = 'returned' WHERE transaction_id = ?",
      [returnDate, transactionId]
    );

    await connection.execute(
      'UPDATE books SET available_copies = LEAST(total_copies, available_copies + 1) WHERE book_id = ?',
      [tx.book_id]
    );

    await connection.commit();
    return findById(transactionId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  listBorrowings,
  findById,
  issueBook,
  returnBook,
};

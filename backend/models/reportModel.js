/**
 * Report & Dashboard Model - Live MySQL aggregate and report queries.
 */
const { pool } = require('../config/db');
const borrowingModel = require('./borrowingModel');

async function getAdminDashboardData() {
  const [[bookStats]] = await pool.execute(
    `SELECT COUNT(*) AS total_books,
            COALESCE(SUM(total_copies), 0) AS total_copies,
            COALESCE(SUM(available_copies), 0) AS available_copies
     FROM books`
  );

  const [[borrowStats]] = await pool.execute(
    `SELECT COUNT(CASE WHEN status = 'issued' THEN 1 END) AS issued_copies,
            COUNT(CASE WHEN status = 'issued' AND return_date IS NULL AND due_date < CURDATE() THEN 1 END) AS overdue_count
     FROM borrow_transactions`
  );

  const [[userStats]] = await pool.execute(
    `SELECT COUNT(CASE WHEN role = 'user' THEN 1 END) AS total_users,
            COUNT(CASE WHEN role = 'user' AND status = 'active' THEN 1 END) AS active_users
     FROM users`
  );

  const [recentBorrowings] = await pool.execute(
    `SELECT bt.transaction_id, u.full_name AS student_name, b.title AS book_title,
            bt.issue_date, bt.due_date, bt.status,
            CASE WHEN bt.return_date IS NULL AND bt.due_date < CURDATE() THEN 1 ELSE 0 END AS is_overdue
     FROM borrow_transactions bt
     INNER JOIN users u ON u.user_id = bt.user_id
     INNER JOIN books b ON b.book_id = bt.book_id
     ORDER BY bt.created_at DESC, bt.transaction_id DESC
     LIMIT 6`
  );

  const [recentReturns] = await pool.execute(
    `SELECT bt.transaction_id, u.full_name AS student_name, b.title AS book_title,
            bt.issue_date, bt.return_date
     FROM borrow_transactions bt
     INNER JOIN users u ON u.user_id = bt.user_id
     INNER JOIN books b ON b.book_id = bt.book_id
     WHERE bt.status = 'returned'
     ORDER BY bt.return_date DESC, bt.transaction_id DESC
     LIMIT 6`
  );

  return {
    stats: {
      total_books: Number(bookStats.total_books),
      total_copies: Number(bookStats.total_copies),
      available_copies: Number(bookStats.available_copies),
      issued_copies: Number(borrowStats.issued_copies),
      total_users: Number(userStats.total_users),
      active_users: Number(userStats.active_users),
      overdue_count: Number(borrowStats.overdue_count),
    },
    recent_borrowings: recentBorrowings,
    recent_returns: recentReturns,
  };
}

async function getUserDashboardData(userId) {
  const allBorrowings = await borrowingModel.listBorrowings({ user_id: userId });
  const currentlyBorrowed = allBorrowings.filter((tx) => tx.status === 'issued');
  const overdueCount = currentlyBorrowed.filter((tx) => Number(tx.is_overdue) === 1).length;
  const returnedCount = allBorrowings.filter((tx) => tx.status === 'returned').length;

  return {
    stats: {
      currently_borrowed: currentlyBorrowed.length,
      overdue_count: overdueCount,
      returned_count: returnedCount,
      total_borrowed: allBorrowings.length,
    },
    current_borrowings: currentlyBorrowed,
    borrowing_history: allBorrowings,
  };
}

async function getBooksReport({ filter = 'all', category_id = null, search = '' } = {}) {
  const conditions = [];
  const params = [];

  if (filter === 'available') {
    conditions.push('b.available_copies > 0');
  } else if (filter === 'issued') {
    conditions.push('(b.total_copies - b.available_copies) > 0');
  }

  if (category_id) {
    conditions.push('b.category_id = ?');
    params.push(category_id);
  }

  if (search) {
    const term = `%${search}%`;
    conditions.push('(b.title LIKE ? OR b.isbn LIKE ? OR a.author_name LIKE ?)');
    params.push(term, term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.execute(
    `SELECT b.book_id, b.isbn, b.title, a.author_name, c.category_name,
            b.publisher, b.publication_year, b.total_copies, b.available_copies,
            (b.total_copies - b.available_copies) AS issued_copies
     FROM books b
     INNER JOIN authors a ON a.author_id = b.author_id
     INNER JOIN categories c ON c.category_id = b.category_id
     ${whereClause}
     ORDER BY b.title ASC`,
    params
  );
  return rows;
}

async function getTransactionsReport({
  status = 'all',
  from_date = '',
  to_date = '',
  search = '',
} = {}) {
  return borrowingModel.listBorrowings({
    status: status === 'all' ? '' : status,
    from_date,
    to_date,
    search,
  });
}

async function getOverdueReport({ search = '' } = {}) {
  return borrowingModel.listBorrowings({
    status: 'overdue',
    search,
  });
}

module.exports = {
  getAdminDashboardData,
  getUserDashboardData,
  getBooksReport,
  getTransactionsReport,
  getOverdueReport,
};

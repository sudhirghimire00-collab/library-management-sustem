# Library Management System

**Subtitle:** A Web-Based Application for Digital Library Management  
**Academic Program:** Bachelor of Information Management (BIM), Sixth Semester — Tribhuvan University (2026)  
**Prepared By:** Jiban Kumar Yadav & Sudhir Ghimire

---

## 1. Project Overview

A practical, three-layer web application for managing college library operations. It supports two user roles (**Administrator / Librarian** and **Student / Library User**), real-time book search and copy availability tracking, transactional book issuing and returning, automatic overdue detection, printable/CSV reports, and role-based access control backed by a relational MySQL database.

### Technology Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch` API)
- **Backend:** Node.js, Express.js (`bcrypt`, `jsonwebtoken`, `cookie-parser`, `dotenv`)
- **Database:** MySQL (`mysql2/promise` with parameterized queries and SQL transactions)

---

## 2. Folder Structure

```text
library-management-system/
├── frontend/
│   ├── index.html, login.html, register.html, books.html, book-details.html
│   ├── user-dashboard.html, admin-dashboard.html, profile.html, unauthorized.html
│   ├── admin/ (manage-books, manage-authors, manage-categories, manage-users,
│   │           issue-book, return-book, overdue-books, reports)
│   ├── css/styles.css
│   └── js/ (api.js, auth.js)
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── app.js
│   └── server.js
├── database/
│   ├── schema.sql
│   ├── seed.sql
│   ├── init-db.js
│   └── test-connection.js
├── docs/
│   ├── diagrams.md
│   └── BIM-Project-Report-Guide.md
├── tests/
│   ├── unit.test.js
│   └── integration.test.js
├── .env.example
├── .gitignore
└── package.json
```

---

## 3. Installation & Setup

### Prerequisites
- Node.js (v18+ recommended; verified on v24.19.0)
- MySQL Server (e.g., WampServer, XAMPP, or MySQL Community Server)

### Step 1: Install Dependencies
```powershell
npm install
```

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env` and set your local MySQL credentials and a strong `JWT_SECRET`:
```env
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=library_management_system
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=1d
COOKIE_NAME=lms_token
```

### Step 3: Start MySQL & Initialize Database
Ensure MySQL is running (for WampServer, start `Wampserver64` and wait for the green tray icon), then run:
```powershell
npm run db:init
npm run db:test
```
*(Alternatively, import `database/schema.sql` followed by `database/seed.sql` using phpMyAdmin or MySQL Workbench.)*

### Step 4: Start the Application
```powershell
npm start
```
For auto-reload during development:
```powershell
npm run dev
```
Open in your browser: `http://localhost:5000`

---

## 4. Seeded Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Administrator / Librarian | `librarian@bimlibrary.edu.np` | `Admin@123` |
| Student (Active) | `jiban.yadav@bimlibrary.edu.np` | `Student@123` |
| Student (Active) | `sudhir.ghimire@bimlibrary.edu.np` | `Student@123` |
| Student (Inactive — for restriction demo) | `sita.gurung@bimlibrary.edu.np` | `Student@123` |

---

## 5. Running Tests

- **Unit & Security Middleware Tests** (no database required):
  ```powershell
  npm run test:unit
  ```
- **End-to-End Integration Tests** (requires running MySQL initialized with `npm run db:init`):
  ```powershell
  npm run test:integration
  ```

---

## 6. REST API Endpoints Summary

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`
- **Books:** `GET /api/books`, `GET /api/books/:id`, `POST /api/books`, `PUT /api/books/:id`, `DELETE /api/books/:id`
- **Authors:** `GET /api/authors`, `POST /api/authors`, `PUT /api/authors/:id`, `DELETE /api/authors/:id`
- **Categories:** `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id`
- **Users (Admin):** `GET /api/users`, `GET /api/users/:id`, `PUT /api/users/:id`, `PATCH /api/users/:id/status`
- **Borrowings:** `GET /api/borrowings`, `GET /api/borrowings/:id`, `POST /api/borrowings`, `POST /api/borrowings/:id/return`
- **Reports & Settings:** `GET /api/reports/dashboard`, `GET /api/reports/books`, `GET /api/reports/transactions`, `GET /api/reports/overdue`, `GET /api/settings`, `PUT /api/settings`

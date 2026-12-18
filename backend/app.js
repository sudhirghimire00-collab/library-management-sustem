/**
 * Express Application Setup
 * Configures JSON parsing, cookies, static frontend serving, API routes, and error handlers.
 */
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const { testConnection } = require('./config/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const bookRoutes = require('./routes/bookRoutes');
const authorRoutes = require('./routes/authorRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const userRoutes = require('./routes/userRoutes');
const borrowingRoutes = require('./routes/borrowingRoutes');
const reportRoutes = require('./routes/reportRoutes');
const settingsRoutes = require('./routes/settingsRoutes');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await testConnection();
    res.json({ success: true, status: 'ok', database: 'connected' });
  } catch (error) {
    res.status(503).json({ success: false, status: 'error', database: 'disconnected' });
  }
});

// REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/authors', authorRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/users', userRoutes);
app.use('/api/borrowings', borrowingRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);

// Return JSON 404 for unknown API paths
app.use('/api', notFoundHandler);

// Serve static frontend files
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));

// Centralized error handler
app.use(errorHandler);

module.exports = app;

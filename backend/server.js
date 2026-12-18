/**
 * Server Entry Point
 */
require('dotenv').config();
const app = require('./app');
const { testConnection } = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await testConnection();
    console.log('MySQL database connection verified.');
  } catch (error) {
    console.warn(
      'Warning: Could not connect to MySQL on startup:',
      error.code || error.message
    );
    console.warn('API endpoints requiring MySQL will return 503 until MySQL is running.');
  }

  app.listen(PORT, () => {
    console.log(`Library Management System running at http://localhost:${PORT}`);
  });
}

startServer();

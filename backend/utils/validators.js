/**
 * Reusable input validation and sanitization helpers.
 */

function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value.trim();
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 150;
}

function isValidPhone(phone) {
  if (phone === undefined || phone === null || String(phone).trim() === '') {
    return true; // Optional field
  }
  const cleaned = String(phone).trim();
  return /^[0-9+\-\s()]{7,20}$/.test(cleaned);
}

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function parseNonNegativeInt(value) {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) return null;
  return num;
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysToDateString(dateStr, days) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function isValidPublicationYear(year) {
  if (year === undefined || year === null || String(year).trim() === '') {
    return true;
  }
  const num = Number(year);
  const maxYear = new Date().getFullYear() + 1;
  return Number.isInteger(num) && num >= 1450 && num <= maxYear;
}

module.exports = {
  sanitizeText,
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
  parsePositiveInt,
  parseNonNegativeInt,
  isValidDateString,
  getTodayDateString,
  addDaysToDateString,
  isValidPublicationYear,
};

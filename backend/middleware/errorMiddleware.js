const ErrorHandler = require('../utils/errorHandler');

const notFound = (req, res, next) => {
  const error = new ErrorHandler(`Route ${req.originalUrl} not found`, 404);
  next(error);
};

const errorHandler = (err, req, res, _next) => {
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode;

  if (process.env.NODE_ENV !== 'test') {
    console.error('Error Details:', err);
  }

  if (err.name === 'CastError') {
    error = new ErrorHandler(`Resource not found. Invalid: ${err.path}`, 400);
  }

  if (err.code === 11000) {
    error = new ErrorHandler('Duplicate field value entered', 400);
  }

  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors || {}).map((val) => val.message).join(', ');
    error = new ErrorHandler(message || 'Validation failed', 400);
  }

  if (err.name === 'JsonWebTokenError') {
    error = new ErrorHandler('Authentication token is invalid.', 401);
  }

  if (err.name === 'TokenExpiredError') {
    error = new ErrorHandler('Authentication token has expired.', 401);
  }

  // Fixed precedence: error.statusCode takes priority over res.statusCode fallback
  const statusCode = error.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);

  res.status(statusCode).json({
    success: false,
    error: error.message || 'Server Error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
};

module.exports = { notFound, errorHandler };

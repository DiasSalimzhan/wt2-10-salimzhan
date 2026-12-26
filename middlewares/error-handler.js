function errorHandler(err, req, res, next) {
  console.error(err); // server-side logging only

  // Map PostgreSQL error codes to HTTP status codes (R4.3)
  let status = err.status || 500;
  let message = err.message || 'Internal server error';

  if (err.code) {
    switch (err.code) {
      case '23505':
        status = 409;
        message = 'Resource already exists (unique constraint)';
        break;
      case '23503':
        status = 409;
        message = 'Referenced resource constraint violation';
        break;
      case '23514':
        status = 400;
        message = 'Constraint check failed (invalid data)';
        break;
      case '22P02':
        status = 400;
        message = 'Invalid input syntax';
        break;
      default:
        break;
    }
  }

  // API requests get JSON, EJS page requests get the error view
  if (req.originalUrl && req.originalUrl.startsWith('/api')) {
    return res.status(status).json({ error: message });
  }

  res.status(status).render('error', {
    title: `Error ${status}`,
    status,
    message,
  });
}

module.exports = errorHandler;
export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'An unexpected server error occurred.';

  if (err.name === 'ValidationError') {
    const firstError = Object.values(err.errors || {})[0]?.message || message;
    return res.status(400).json({
      success: false,
      message: firstError,
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `An account with this ${field} already exists.`,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid resource identifier.',
    });
  }

  return res.status(statusCode).json({
    success: false,
    code: err.code || undefined,
    message,
  });
}

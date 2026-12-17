function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || (err.name === "ValidationError" ? 400 : 500);

  if (statusCode >= 500) {
    console.error("Server error:", err.message);
  }

  let message = err.message || "Internal server error.";
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid identifier format."
    });
  }

  if (statusCode === 500 && process.env.NODE_ENV === "production") {
    message = "An unexpected server error occurred.";
  }

  return res.status(statusCode).json({
    success: false,
    message
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};

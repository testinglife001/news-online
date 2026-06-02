const multer = require("multer");
const mongoose = require("mongoose");

const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

const errorHandler = (err, req, res, next) => {
  const statusCode =
    err.statusCode ||
    err.status ||
    (err instanceof mongoose.Error.CastError ? 400 : null) ||
    (err instanceof multer.MulterError ? 400 : null) ||
    500;

  const isProduction = process.env.NODE_ENV === "production";
  const payload = {
    success: false,
    message: err.message || "Server error",
  };

  if (err instanceof mongoose.Error.CastError) {
    payload.message = `Invalid ${err.path || "identifier"} parameter`;
  }

  if (err instanceof multer.MulterError) {
    payload.message = err.message || "Upload failed";
  }

  if (!isProduction && err.stack) {
    payload.stack = err.stack;
  }

  if (statusCode >= 500) {
    console.error("API error:", err);
  }

  res.status(statusCode).json(payload);
};

module.exports = {
  notFound,
  errorHandler,
};

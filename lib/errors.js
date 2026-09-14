const multer = require("multer");
const { getConfig } = require("./config");
const { logger } = require("./logger");

class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, details) {
    super(message, 400, details);
  }
}

class UnauthorizedError extends AppError {
  constructor(message = "Authentication required.") {
    super(message, 401);
  }
}

class ForbiddenError extends AppError {
  constructor(message = "Access denied.") {
    super(message, 403);
  }
}

class NotFoundError extends AppError {
  constructor(message = "Not found.") {
    super(message, 404);
  }
}

class ConflictError extends AppError {
  constructor(message) {
    super(message, 409);
  }
}

function notFoundHandler(req, res, next) {
  if (req.path.startsWith("/api/")) {
    res.status(404).json({ error: "Not found." });
    return;
  }
  next();
}

function multerErrorMessage(err) {
  if (err.code === "LIMIT_FILE_SIZE") {
    const maxMb = Math.round((getConfig().maxFileSizeBytes / 1024 / 1024) * 10) / 10;
    return `File too large. Max size is ${maxMb} MB.`;
  }
  return err.message || "Upload failed.";
}

function errorHandler(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    res.status(status).json({ error: multerErrorMessage(err) });
    return;
  }

  if (err instanceof AppError) {
    const body = { error: err.message };
    if (err.details) {
      body.details = err.details;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  if (err && typeof err.name === "string" && err.name === "ZodError" && Array.isArray(err.issues)) {
    const first = err.issues[0];
    const body = { error: (first && first.message) || "Invalid request body." };
    if (first && first.path && first.path.length) {
      body.path = first.path.join(".");
    }
    res.status(400).json(body);
    return;
  }

  if (res.headersSent) {
    return _next(err);
  }

  const config = getConfig();
  logger.error(
    { err, method: req.method, url: req.originalUrl, requestId: req.id },
    "Unhandled error"
  );

  const message = config.isProduction ? "Internal server error." : err.message || "Internal server error.";
  res.status(500).json({ error: message });
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  notFoundHandler,
  errorHandler
};
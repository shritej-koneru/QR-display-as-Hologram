const rateLimit = require("express-rate-limit");

const DEFAULT_MESSAGE = { error: "Too many requests. Please try again later." };
const AUTH_MESSAGE = { error: "Too many authentication attempts. Please try again later." };

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: AUTH_MESSAGE
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: DEFAULT_MESSAGE
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: DEFAULT_MESSAGE
});

module.exports = {
  authLimiter,
  uploadLimiter,
  generalLimiter
};
const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const { requireAuth } = require("../lib/auth");
const { authLimiter } = require("../lib/rateLimit");
const { asyncHandler } = require("../lib/utils");
const {
  validate,
  registerSchema,
  loginSchema,
  passwordChangeSchema,
  resetRequestSchema,
  resetConfirmSchema
} = require("../lib/validation");

router.post("/register", authLimiter, validate(registerSchema), asyncHandler(authController.register));
router.post("/login", authLimiter, validate(loginSchema), asyncHandler(authController.login));
router.get("/me", requireAuth, authController.me);
router.post("/logout", authController.logout);
router.post("/password/change", requireAuth, validate(passwordChangeSchema), asyncHandler(authController.passwordChange));
router.post("/reset/request", authLimiter, validate(resetRequestSchema), asyncHandler(authController.resetRequest));
router.post("/reset/confirm", authLimiter, validate(resetConfirmSchema), asyncHandler(authController.resetConfirm));

module.exports = router;
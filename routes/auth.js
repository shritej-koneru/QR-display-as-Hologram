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
  passwordChangeSchema
} = require("../lib/validation");

router.post("/register", authLimiter, validate(registerSchema), asyncHandler(authController.register));
router.post("/login", authLimiter, validate(loginSchema), asyncHandler(authController.login));
router.get("/me", requireAuth, authController.me);
router.post("/logout", authController.logout);
router.post("/password/change", requireAuth, validate(passwordChangeSchema), asyncHandler(authController.passwordChange));

module.exports = router;
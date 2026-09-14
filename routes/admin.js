const express = require("express");
const router = express.Router();

const adminController = require("../controllers/adminController");
const { requireAdmin } = require("../lib/auth");
const { asyncHandler } = require("../lib/utils");
const { validate, adminResetPasswordSchema } = require("../lib/validation");

router.get("/users", requireAdmin, asyncHandler(adminController.listUsers));
router.patch("/users/:id/password", requireAdmin, validate(adminResetPasswordSchema), asyncHandler(adminController.resetPassword));
router.delete("/users/:id", requireAdmin, asyncHandler(adminController.deleteUser));

module.exports = router;
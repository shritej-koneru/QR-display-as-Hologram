const { z } = require("zod");
const { ValidationError } = require("./errors");

const PASSWORD_MIN_MESSAGE = "Password must be at least 8 characters.";
const CURRENT_PASSWORD_MESSAGE = "Current password is required.";
const RESET_TOKEN_MESSAGE = "Reset token is required.";

const passwordMin8 = z.string().min(8, PASSWORD_MIN_MESSAGE).max(256);
const optionalString = z.string().optional();
const nullableOptionalString = z.string().max(500).nullable().optional();

const registerSchema = z.object({
  username: z.string().min(1),
  password: passwordMin8
});

const loginSchema = z.object({
  username: optionalString,
  password: optionalString
});

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, CURRENT_PASSWORD_MESSAGE),
  newPassword: passwordMin8
});

const resetRequestSchema = z.object({
  username: optionalString
});

const resetConfirmSchema = z.object({
  username: optionalString,
  token: z.string().min(1, RESET_TOKEN_MESSAGE),
  newPassword: passwordMin8
});

const adminResetPasswordSchema = z.object({
  newPassword: passwordMin8
});

const itemPatchSchema = z.object({
  overlayText: nullableOptionalString,
  qrDark: optionalString,
  qrLight: optionalString,
  dark: optionalString,
  light: optionalString,
  groupId: optionalString
});

const uploadBodySchema = z
  .object({
    overlayText: optionalString,
    groupId: optionalString,
    qrDark: optionalString,
    qrLight: optionalString,
    dark: optionalString,
    light: optionalString
  })
  .optional();

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const first = result.error.issues[0];
      return next(
        new ValidationError(
          (first && first.message) || "Invalid request body.",
          first && first.path && first.path.length
            ? { path: first.path.join(".") }
            : undefined
        )
      );
    }
    next();
  };
}

module.exports = {
  registerSchema,
  loginSchema,
  passwordChangeSchema,
  resetRequestSchema,
  resetConfirmSchema,
  adminResetPasswordSchema,
  itemPatchSchema,
  uploadBodySchema,
  validate
};
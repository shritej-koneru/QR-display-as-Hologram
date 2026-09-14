const bcrypt = require("bcrypt");
const crypto = require("crypto");
const { getProvider } = require("../lib/provider");
const { sanitizeUsername, isValidUsername } = require("../lib/sanitize");
const { publicUser, resolvePublicBaseUrl } = require("../lib/responses");
const { createToken } = require("../lib/auth");
const { nowIso } = require("../lib/utils");

async function register(req, res) {
  const username = sanitizeUsername(req.body && req.body.username);
  const password = String((req.body && req.body.password) || "");

  if (!isValidUsername(username)) {
    res.status(400).json({ error: "Username must be 3-24 chars: letters, numbers, ., _, -." });
    return;
  }

  const existing = await getProvider().getUserByUsername(username);
  if (existing) {
    res.status(409).json({ error: "Username already taken." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: `user-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    username,
    passwordHash,
    role: "user",
    createdAt: nowIso()
  };

  await getProvider().createUser(user);

  const token = createToken(user);
  res.status(201).json({ user: publicUser(user), token });
}

async function login(req, res) {
  const username = sanitizeUsername(req.body && req.body.username);
  const password = String((req.body && req.body.password) || "");

  const user = await getProvider().getUserByUsername(username);
  if (!user) {
    res.status(401).json({ error: "Invalid credentials." });
    return;
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: "Invalid credentials." });
    return;
  }

  const token = createToken(user);
  res.json({ user: publicUser(user), token });
}

function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

function logout(_req, res) {
  res.json({ success: true });
}

async function passwordChange(req, res) {
  const user = await getProvider().getUserById(req.user.id);
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  const currentPassword = String((req.body && req.body.currentPassword) || "");
  const newPassword = String((req.body && req.body.newPassword) || "");

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    res.status(401).json({ error: "Current password is incorrect." });
    return;
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  delete user.resetToken;
  delete user.resetExpiresAt;
  await getProvider().replaceUser(user);

  res.json({ success: true, message: "Password updated successfully." });
}

async function resetRequest(req, res) {
  const username = sanitizeUsername(req.body && req.body.username);
  if (!isValidUsername(username)) {
    res.status(400).json({ error: "Valid username is required." });
    return;
  }

  const user = await getProvider().getUserByUsername(username);
  if (!user) {
    res.json({
      success: true,
      message: "If this account exists, a reset token has been generated."
    });
    return;
  }

  const resetToken = crypto.randomBytes(16).toString("hex");
  const resetExpiresAt = Date.now() + 15 * 60 * 1000;
  user.resetToken = resetToken;
  user.resetExpiresAt = resetExpiresAt;
  await getProvider().replaceUser(user);

  res.json({
    success: true,
    message: "Reset token generated. In production this would be sent securely.",
    resetToken
  });
}

async function resetConfirm(req, res) {
  const username = sanitizeUsername(req.body && req.body.username);
  const token = String((req.body && req.body.token) || "").trim();
  const newPassword = String((req.body && req.body.newPassword) || "");

  if (!isValidUsername(username)) {
    res.status(400).json({ error: "Valid username is required." });
    return;
  }

  if (!token) {
    res.status(400).json({ error: "Reset token is required." });
    return;
  }

  const user = await getProvider().getUserByUsername(username);
  if (!user || !user.resetToken || user.resetToken !== token) {
    res.status(400).json({ error: "Invalid reset token." });
    return;
  }

  if (!user.resetExpiresAt || Number(user.resetExpiresAt) < Date.now()) {
    res.status(400).json({ error: "Reset token expired. Request a new one." });
    return;
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  delete user.resetToken;
  delete user.resetExpiresAt;
  await getProvider().replaceUser(user);

  res.json({ success: true, message: "Password updated successfully." });
}

module.exports = {
  register,
  login,
  me,
  logout,
  passwordChange,
  resetRequest,
  resetConfirm
};
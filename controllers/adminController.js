const bcrypt = require("bcrypt");
const { getProvider } = require("../lib/provider");
const { publicUser } = require("../lib/responses");
const { nowIso } = require("../lib/utils");

async function listUsers(_req, res) {
  const payload = await getProvider().listUsersWithUploadCounts();
  res.json(payload);
}

async function resetPassword(req, res) {
  const newPassword = String((req.body && req.body.newPassword) || "");

  const user = await getProvider().getUserById(req.params.id);
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  delete user.resetToken;
  delete user.resetExpiresAt;
  await getProvider().replaceUser(user);

  res.json({ success: true, user: publicUser(user) });
}

async function deleteUser(req, res) {
  const user = await getProvider().getUserById(req.params.id);
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  if (user.id === req.user.id) {
    res.status(400).json({ error: "Admin cannot delete their own account." });
    return;
  }

  await getProvider().deleteUserById(user.id);
  const removedUploads = await deleteUploadsForUser(user.id);

  res.json({
    success: true,
    removedUserId: user.id,
    removedUploads
  });
}

async function deleteUploadsForUser(userId) {
  const provider = getProvider();
  const owned = await provider.deleteUploadsByUserId(userId);

  for (const item of owned) {
    try {
      await provider.deleteStoredGif(item.gifPath);
    } catch (_err) {
      // Ignore file delete failures.
    }
  }

  return owned.length;
}

module.exports = {
  listUsers,
  resetPassword,
  deleteUser
};
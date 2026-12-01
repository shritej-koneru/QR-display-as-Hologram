const fs = require("fs");
const bcrypt = require("bcrypt");
const { loadConfig } = require("./config");
const { initProvider, getProvider } = require("./provider");
const { sanitizeUsername, isValidUsername, ensureCustomization } = require("./sanitize");
const { getItemDefaults } = require("./responses");
const { nowIso } = require("./utils");

function ensureFile(filePath, defaultValue) {
  if (!fs.existsSync(filePath)) {
    fs.mkdirSync(require("path").dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2), "utf-8");
  }
}

async function migrateUploads() {
  const provider = getProvider();
  const db = await provider.listUploads();
  let changed = false;

  for (const item of db) {
    if (!Object.prototype.hasOwnProperty.call(item, "userId")) {
      item.userId = null;
      changed = true;
    }

    const normalized = ensureCustomization(item, getItemDefaults());
    if (!item.customization || JSON.stringify(item.customization) !== JSON.stringify(normalized)) {
      item.customization = normalized;
      changed = true;
    }

    if (!Object.prototype.hasOwnProperty.call(item, "groupId")) {
      item.groupId = "";
      changed = true;
    }
  }

  if (changed) {
    await provider.upsertUploads(db);
  }
}

async function migrateUsers() {
  const provider = getProvider();
  const users = await provider.listUsers();
  let changed = false;
  const used = new Set();

  for (const user of users) {
    if (!user.createdAt) {
      user.createdAt = nowIso();
      changed = true;
    }

    if (!user.role) {
      user.role = "user";
      changed = true;
    }

    let username = sanitizeUsername(user.username || "");
    if (!isValidUsername(username)) {
      const emailPrefix = String(user.email || "").split("@")[0];
      username = sanitizeUsername(emailPrefix || `user${Math.random().toString(36).slice(2, 8)}`);
      if (!isValidUsername(username)) {
        username = `user${Math.random().toString(36).slice(2, 8)}`;
      }
      changed = true;
    }

    let unique = username;
    let n = 1;
    while (used.has(unique)) {
      unique = `${username}${n}`;
      n += 1;
    }
    if (unique !== user.username) {
      user.username = unique;
      changed = true;
    }
    used.add(unique);
  }

  if (changed) {
    await provider.upsertUsers(users);
  }
}

async function ensureAdminAccount() {
  const config = loadConfig();
  const provider = getProvider();
  const users = await provider.listUsers();
  let admin = users.find((u) => u.username === config.adminUsername);

  if (!admin) {
    admin = {
      id: `user-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      username: config.adminUsername,
      passwordHash: bcrypt.hashSync(config.adminPassword, 10),
      role: "admin",
      createdAt: nowIso()
    };
    users.push(admin);
    await provider.upsertUsers(users);
    return;
  }

  if (admin.role !== "admin") {
    admin.role = "admin";
  }

  const adminPasswordMatches = Boolean(admin.passwordHash && bcrypt.compareSync(config.adminPassword, admin.passwordHash));
  if (!adminPasswordMatches) {
    admin.passwordHash = bcrypt.hashSync(config.adminPassword, 10);
    delete admin.resetToken;
    delete admin.resetExpiresAt;
  }

  await provider.upsertUsers(users);
}

async function bootstrap() {
  const config = loadConfig();

  initProvider({
    mode: config.persistenceMode,
    dbPath: config.dbPath,
    usersPath: config.usersPath,
    uploadDir: config.uploadDir,
    supabaseUrl: config.supabaseUrl,
    supabaseServiceRoleKey: config.supabaseServiceRoleKey,
    supabaseBucket: config.supabaseBucket,
    usersTable: config.supabaseUsersTable,
    uploadsTable: config.supabaseUploadsTable
  });

  if (config.persistenceMode === "local") {
    ensureFile(config.dbPath, []);
    ensureFile(config.usersPath, []);
  }

  await migrateUploads();
  await migrateUsers();
  await ensureAdminAccount();
}

module.exports = {
  bootstrap
};
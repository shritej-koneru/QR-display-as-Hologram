const crypto = require("crypto");
const path = require("path");
const { normalizeBaseUrl } = require("./utils");
const { isValidUsername } = require("./sanitize");

let cachedConfig = null;

function buildConfig() {
  return {
    port: Number(process.env.PORT || 3000),
    // Proxies in front of Node. Render (it sets RENDER) has 3: Cloudflare, then two of its own.
    // Direct and LAN runs have none. Override if the hosting chain differs.
    trustProxyHops: Number(process.env.TRUST_PROXY_HOPS || (process.env.RENDER ? 3 : 0)),
    maxFileSizeBytes: 25 * 1024 * 1024,
    dbPath: path.join(__dirname, "..", "data", "uploads.json"),
    usersPath: path.join(__dirname, "..", "data", "users.json"),
    uploadDir: path.join(__dirname, "..", "uploads"),
    jwtSecret: process.env.JWT_SECRET || "",
    jwtExpiresIn: "7d",
    defaultQrDark: "#221D23",
    defaultQrLight: "#D0E37F",
    adminUsername: String(process.env.ADMIN_USERNAME || "admin").trim().toLowerCase(),
    adminPassword: String(process.env.ADMIN_PASSWORD || ""),
    persistenceMode: String(process.env.PERSISTENCE_MODE || "local").toLowerCase(),
    supabaseUrl: process.env.SUPABASE_URL || "",
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    supabaseBucket: process.env.SUPABASE_BUCKET || "gifs",
    supabaseUsersTable: process.env.SUPABASE_USERS_TABLE || "users",
    supabaseUploadsTable: process.env.SUPABASE_UPLOADS_TABLE || "uploads",
    publicBaseUrl: normalizeBaseUrl(process.env.PUBLIC_BASE_URL || ""),
    isProduction: String(process.env.NODE_ENV || "").toLowerCase() === "production"
  };
}

function validateConfig(config) {
  const allowedModes = new Set(["local", "supabase"]);
  const errors = [];

  if (!allowedModes.has(config.persistenceMode)) {
    errors.push("PERSISTENCE_MODE must be 'local' or 'supabase'.");
  }

  if (config.persistenceMode === "supabase") {
    if (!config.supabaseUrl) {
      errors.push("SUPABASE_URL is required when PERSISTENCE_MODE=supabase.");
    }
    if (!config.supabaseServiceRoleKey) {
      errors.push("SUPABASE_SERVICE_ROLE_KEY is required when PERSISTENCE_MODE=supabase.");
    }
  }

  if (config.isProduction) {
    if (!config.publicBaseUrl) {
      errors.push("PUBLIC_BASE_URL is required in production.");
    } else if (!/^https:\/\//i.test(config.publicBaseUrl)) {
      errors.push("PUBLIC_BASE_URL must start with https:// in production.");
    }

    if (!config.jwtSecret || config.jwtSecret === "dev-only-secret-change-in-production") {
      errors.push("JWT_SECRET must be set to a strong secret in production.");
    }

    if (!isValidUsername(config.adminUsername) || config.adminUsername === "admin") {
      errors.push("ADMIN_USERNAME must be a non-default valid username in production.");
    }

    if (!config.adminPassword || config.adminPassword.length < 12 || config.adminPassword === "abc123456789") {
      errors.push("ADMIN_PASSWORD must be non-default and at least 12 characters in production.");
    }
  }

  return errors;
}

function loadConfig() {
  if (cachedConfig) {
    return cachedConfig;
  }

  const config = buildConfig();
  const errors = validateConfig(config);
  if (errors.length) {
    throw new Error(`Invalid startup configuration:\n- ${errors.join("\n- ")}`);
  }

  // Never fall back to a value an attacker can read in this repo. Production has
  // already failed above if either is unset.
  if (!config.jwtSecret) {
    config.jwtSecret = crypto.randomBytes(32).toString("hex");
    console.warn("JWT_SECRET not set: using a random secret, so logins end when the server restarts.");
  }
  if (!config.adminPassword) {
    // ensureAdminAccount applies this, which also replaces a previously stored default password.
    config.adminPassword = crypto.randomBytes(32).toString("hex");
    console.warn("ADMIN_PASSWORD not set: admin login is disabled. Set it and restart to log in as admin.");
  }

  cachedConfig = Object.freeze(config);
  return cachedConfig;
}

function getConfig() {
  return loadConfig();
}

module.exports = {
  buildConfig,
  validateConfig,
  loadConfig,
  getConfig
};
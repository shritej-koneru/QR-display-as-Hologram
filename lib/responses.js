const { getConfig } = require("./config");
const { getProvider } = require("./provider");
const { sanitizeGroupId, ensureCustomization } = require("./sanitize");
const { firstHeaderValue } = require("./utils");

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    role: user.role || "user",
    createdAt: user.createdAt
  };
}

function getItemDefaults() {
  const config = getConfig();
  return {
    dark: config.defaultQrDark,
    light: config.defaultQrLight
  };
}

function toItemResponse(item, reqUser) {
  const defaults = getItemDefaults();
  const isAdmin = Boolean(reqUser && (reqUser.role || "user") === "admin");
  return {
    id: item.id,
    groupId: sanitizeGroupId(item.groupId || ""),
    overlayText: item.overlayText,
    gifUrl: getProvider().resolveGifUrl(item.gifPath),
    createdAt: item.createdAt,
    expiresAt: item.expiresAt,
    scanCount: item.scanCount,
    customization: ensureCustomization(item, defaults),
    isOwned: Boolean(reqUser && item.userId && item.userId === reqUser.id),
    canManage: Boolean(reqUser && (item.userId === reqUser.id || isAdmin))
  };
}

function resolvePublicBaseUrl(req) {
  const config = getConfig();
  if (config.publicBaseUrl) {
    return config.publicBaseUrl;
  }

  const forwardedHost = firstHeaderValue(req.headers["x-forwarded-host"]);
  if (forwardedHost) {
    const forwardedProto = firstHeaderValue(req.headers["x-forwarded-proto"]) || "https";
    return `${forwardedProto}://${forwardedHost}`;
  }

  return `${req.protocol}://${req.get("host")}`;
}

module.exports = {
  publicUser,
  getItemDefaults,
  toItemResponse,
  resolvePublicBaseUrl
};
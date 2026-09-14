function sanitizeText(input) {
  if (!input) {
    return "";
  }
  return String(input).replace(/[<>]/g, "").trim().slice(0, 60);
}

function sanitizeGroupId(input) {
  const value = String(input || "").trim();
  if (!value) {
    return "";
  }
  return value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
}

function sanitizeUsername(input) {
  return String(input || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, "");
}

function isValidUsername(username) {
  return /^[a-z0-9_.-]{3,24}$/.test(username);
}

function sanitizeHexColor(color, fallback) {
  const value = String(color || "").trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
    return value.toUpperCase();
  }
  return fallback;
}

function sanitizeCustomization(input, defaults) {
  const dark = sanitizeHexColor(
    input && input.dark,
    defaults ? defaults.dark : "#221D23"
  );
  const light = sanitizeHexColor(
    input && input.light,
    defaults ? defaults.light : "#D0E37F"
  );
  return {
    colors: {
      dark,
      light
    }
  };
}

function normalizeCustomizationFromBody(body, defaults) {
  return sanitizeCustomization(
    {
      dark: body && (body.qrDark || body.dark),
      light: body && (body.qrLight || body.light)
    },
    defaults
  );
}

function ensureCustomization(item, defaults) {
  const dark = item && item.customization && item.customization.colors && item.customization.colors.dark;
  const light = item && item.customization && item.customization.colors && item.customization.colors.light;
  return sanitizeCustomization({ dark, light }, defaults);
}

module.exports = {
  sanitizeText,
  sanitizeGroupId,
  sanitizeUsername,
  isValidUsername,
  sanitizeHexColor,
  sanitizeCustomization,
  normalizeCustomizationFromBody,
  ensureCustomization
};
const QRCode = require("qrcode");
const { getConfig } = require("../lib/config");
const { getProvider } = require("../lib/provider");
const { sanitizeGroupId, ensureCustomization } = require("../lib/sanitize");
const { resolvePublicBaseUrl, getItemDefaults } = require("../lib/responses");
const { normalizeBaseUrl } = require("../lib/utils");

async function getQr(req, res) {
  const item = await getProvider().getUploadById(req.params.id);

  if (!item) {
    res.status(404).json({ error: "Not found." });
    return;
  }

  const requestedBase = normalizeBaseUrl((req.query && req.query.base) || "");
  const baseUrl = requestedBase || resolvePublicBaseUrl(req);
  const viewerUrl = `${baseUrl}/scan?target=${encodeURIComponent(`v:${item.id}`)}`;
  const defaults = getItemDefaults();
  const customization = ensureCustomization(item, defaults);

  const pngBuffer = await QRCode.toBuffer(viewerUrl, {
    type: "png",
    width: 360,
    margin: 2,
    color: {
      dark: customization.colors.dark,
      light: customization.colors.light
    }
  });
  res.setHeader("Content-Type", "image/png");
  res.send(pngBuffer);
}

async function getGroupQr(req, res) {
  const groupId = sanitizeGroupId(req.params.groupId || "");
  if (!groupId) {
    res.status(400).json({ error: "Invalid group id." });
    return;
  }

  const hasGroup = await getProvider().groupExists(groupId);
  if (!hasGroup) {
    res.status(404).json({ error: "Group not found." });
    return;
  }

  const requestedBase = normalizeBaseUrl((req.query && req.query.base) || "");
  const baseUrl = requestedBase || resolvePublicBaseUrl(req);
  const groupUrl = `${baseUrl}/scan?target=${encodeURIComponent(`g:${groupId}`)}`;

  const config = getConfig();

  const pngBuffer = await QRCode.toBuffer(groupUrl, {
    type: "png",
    width: 360,
    margin: 2,
    color: {
      dark: config.defaultQrDark,
      light: config.defaultQrLight
    }
  });
  res.setHeader("Content-Type", "image/png");
  res.send(pngBuffer);
}

module.exports = {
  getQr,
  getGroupQr
};
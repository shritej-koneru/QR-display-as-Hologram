const fs = require("fs");
const { getConfig } = require("../lib/config");
const { getProvider } = require("../lib/provider");
const { sanitizeText, sanitizeGroupId, normalizeCustomizationFromBody, ensureCustomization } = require("../lib/sanitize");
const { toItemResponse, resolvePublicBaseUrl, getItemDefaults } = require("../lib/responses");
const { nowIso } = require("../lib/utils");

async function uploadItem(req, res) {
  try {
    if (!req.file) {
      res.status(400).json({ error: "GIF file is required." });
      return;
    }

    const config = getConfig();
    const overlayText = sanitizeText((req.body && req.body.overlayText) || "");
    const id = `holo-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const relativeGifPath = await getProvider().storeUploadedGif(req.file, id);
    const defaults = getItemDefaults();
    const customization = normalizeCustomizationFromBody(req.body || {}, defaults);
    const groupId = sanitizeGroupId((req.body && req.body.groupId) || "");

    const entry = {
      id,
      userId: req.user.id,
      overlayText,
      groupId,
      gifPath: relativeGifPath,
      createdAt: nowIso(),
      expiresAt: null,
      scanCount: 0,
      customization
    };

    await getProvider().createUpload(entry);

    const viewerPath = `/scan?target=${encodeURIComponent(`v:${id}`)}`;
    const viewerUrl = `${resolvePublicBaseUrl(req)}${viewerPath}`;
    res.json({
      id,
      viewerPath,
      viewerUrl,
      expiresAt: null,
      customization
    });
  } finally {
    const config = getConfig();
    if (config.persistenceMode === "supabase" && req.file && req.file.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (_err) {
        // Ignore temp file cleanup failures.
      }
    }
  }
}

async function getItem(req, res) {
  const item = await getProvider().incrementScanByUploadId(req.params.id);

  if (!item) {
    res.status(404).json({ error: "Not found." });
    return;
  }

  res.json(toItemResponse(item, req.user));
}

async function getGroup(req, res) {
  const groupId = sanitizeGroupId(req.params.groupId || "");
  if (!groupId) {
    res.status(400).json({ error: "Invalid group id." });
    return;
  }

  const items = await getProvider().incrementScanByGroupId(groupId);

  if (!items.length) {
    res.status(404).json({ error: "Group not found." });
    return;
  }

  res.json({
    groupId,
    createdAt: items[0].createdAt,
    items: items.map((item) => toItemResponse(item, req.user))
  });
}

async function listItems(req, res) {
  const isAdmin = Boolean(req.user && (req.user.role || "user") === "admin");
  const items = isAdmin
    ? await getProvider().listAllUploads()
    : await getProvider().listUploadsByUserId(req.user.id);

  res.json(items.map((item) => toItemResponse(item, req.user)));
}

async function patchItem(req, res) {
  const item = await getProvider().getUploadById(req.params.id);

  if (!item) {
    res.status(404).json({ error: "Not found." });
    return;
  }

  const isAdmin = (req.user.role || "user") === "admin";
  if (!item.userId || (item.userId !== req.user.id && !isAdmin)) {
    res.status(403).json({ error: "Only the owner or admin can edit this item." });
    return;
  }

  if (Object.prototype.hasOwnProperty.call(req.body || {}, "overlayText")) {
    item.overlayText = sanitizeText((req.body && req.body.overlayText) || "");
  }

  const body = req.body || {};
  if (body.qrDark || body.qrLight || body.dark || body.light) {
    item.customization = normalizeCustomizationFromBody(body, getItemDefaults());
  } else {
    item.customization = ensureCustomization(item, getItemDefaults());
  }

  await getProvider().replaceUpload(item);
  res.json(toItemResponse(item, req.user));
}

async function deleteItem(req, res) {
  const item = await getProvider().getUploadById(req.params.id);
  if (!item) {
    res.status(404).json({ error: "Not found." });
    return;
  }

  const isAdmin = (req.user.role || "user") === "admin";
  if (!item.userId || (item.userId !== req.user.id && !isAdmin)) {
    res.status(403).json({ error: "Only the owner or admin can delete this item." });
    return;
  }

  await getProvider().deleteUploadById(item.id);

  try {
    await getProvider().deleteStoredGif(item.gifPath);
  } catch (_err) {
    // Ignore file deletion issues and still return success for metadata delete.
  }

  res.json({ success: true });
}

module.exports = {
  uploadItem,
  getItem,
  getGroup,
  listItems,
  patchItem,
  deleteItem
};
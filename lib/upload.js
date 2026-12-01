const multer = require("multer");
const path = require("path");
const { getConfig } = require("./config");
const { ValidationError } = require("./errors");

let uploader = null;

function createUploader() {
  const config = getConfig();
  // multer only creates the folder when destination is a string, not a function.
  require("fs").mkdirSync(config.uploadDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, config.uploadDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || ".gif") || ".gif";
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      cb(null, `${id}${ext.toLowerCase()}`);
    }
  });

  return multer({
    storage,
    limits: { fileSize: config.maxFileSizeBytes },
    fileFilter: (_req, file, cb) => {
      const isGifMime = file.mimetype === "image/gif";
      const isGifExt = path.extname(file.originalname || "").toLowerCase() === ".gif";
      if (isGifMime || isGifExt) {
        cb(null, true);
        return;
      }
      cb(new ValidationError("Only GIF uploads are allowed."));
    }
  });
}

function getUploader() {
  if (!uploader) {
    uploader = createUploader();
  }
  return uploader;
}

module.exports = {
  getUploader
};
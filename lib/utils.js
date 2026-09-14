function nowIso() {
  return new Date().toISOString();
}

function firstHeaderValue(value) {
  if (!value) {
    return "";
  }
  return String(value).split(",")[0].trim();
}

function normalizeBaseUrl(url) {
  if (!url) {
    return "";
  }
  return String(url).trim().replace(/\/$/, "");
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  nowIso,
  firstHeaderValue,
  normalizeBaseUrl,
  asyncHandler
};
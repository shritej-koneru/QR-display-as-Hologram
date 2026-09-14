const jwt = require("jsonwebtoken");
const { getConfig } = require("./config");
const { getProvider } = require("./provider");
const { publicUser } = require("./responses");

function createToken(user) {
  const config = getConfig();
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role || "user"
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function authFromHeader(req) {
  const header = String(req.headers.authorization || "");
  if (!header.startsWith("Bearer ")) {
    return "";
  }
  return header.slice(7).trim();
}

async function optionalAuth(req, _res, next) {
  const token = authFromHeader(req);
  if (!token) {
    req.user = null;
    next();
    return;
  }

  try {
    const config = getConfig();
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = await getProvider().getUserById(payload.sub);
  } catch (_err) {
    req.user = null;
  }

  next();
}

function requireAuth(req, res, next) {
  optionalAuth(req, res, () => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    next();
  }).catch(next);
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if ((req.user.role || "user") !== "admin") {
      res.status(403).json({ error: "Admin access required." });
      return;
    }
    next();
  });
}

module.exports = {
  createToken,
  authFromHeader,
  optionalAuth,
  requireAuth,
  requireAdmin
};
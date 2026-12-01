const express = require("express");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");

const { getConfig } = require("./config");
const { httpLogger } = require("./logger");
const { notFoundHandler, errorHandler } = require("./errors");
const { uploadLimiter, generalLimiter } = require("./rateLimit");
const registerRoutes = require("../routes");

function applySecurity(app) {
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://cdn.jsdelivr.net",
            "https://cdnjs.cloudflare.com"
          ],
          styleSrc: ["'self'", "'unsafe-inline'"],
          fontSrc: ["'self'", "https:", "data:"],
          imgSrc: ["'self'", "data:", "blob:", "https:"],
          mediaSrc: ["'self'", "blob:"],
          connectSrc: ["'self'", "https:"],
          workerSrc: ["'self'", "blob:"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'self'"],
          // Plain-HTTP LAN testing: upgrading would block every script. null removes helmet's default.
          upgradeInsecureRequests: getConfig().isProduction ? [] : null
        }
      },
      crossOriginEmbedderPolicy: false
    })
  );
}

function createApp() {
  const config = getConfig();
  const app = express();

  // Hop count, never `true`: a caller can write the left side of X-Forwarded-For.
  app.set("trust proxy", config.trustProxyHops);

  applySecurity(app);
  app.use(httpLogger);
  app.use(cors());
  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.static(path.join(__dirname, "..", "public")));
  app.use("/uploads", express.static(config.uploadDir));

  app.use("/api", generalLimiter);
  app.use("/api/upload", uploadLimiter);

  registerRoutes(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp
};
const authRoutes = require("./auth");
const adminRoutes = require("./admin");
const itemsRoutes = require("./items");
const qrRoutes = require("./qr");
const pagesRoutes = require("./pages");

function registerRoutes(app) {
  app.use("/api/auth", authRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api", itemsRoutes);
  app.use("/api", qrRoutes);
  app.use("/", pagesRoutes);
}

module.exports = registerRoutes;
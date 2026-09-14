const { bootstrap } = require("./lib/bootstrap");
const { createApp } = require("./lib/app");
const { getConfig } = require("./lib/config");
const { logger } = require("./lib/logger");

async function start() {
  await bootstrap();

  const app = createApp();
  const config = getConfig();

  app.listen(config.port, () => {
    logger.info(`QR Display GIF app running at http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error("Startup failed:", err.message || err);
  process.exit(1);
});
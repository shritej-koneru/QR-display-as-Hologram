const { createPersistenceProvider } = require("./persistence");

let provider = null;

function initProvider(options) {
  provider = createPersistenceProvider(options);
  return provider;
}

function getProvider() {
  if (!provider) {
    throw new Error("Persistence provider not initialized.");
  }
  return provider;
}

module.exports = {
  initProvider,
  getProvider
};
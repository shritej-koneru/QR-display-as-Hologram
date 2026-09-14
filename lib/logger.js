const crypto = require("crypto");
const pino = require("pino");
const pinoHttp = require("pino-http");

const logger = pino({
  level: process.env.LOG_LEVEL || "info"
});

const httpLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const header = req.headers["x-request-id"];
    const id = (Array.isArray(header) ? header[0] : header) || crypto.randomUUID();
    if (res && typeof res.setHeader === "function") {
      res.setHeader("X-Request-Id", id);
    }
    return id;
  },
  customLogLevel: (_req, res, err) => {
    if (err || res.statusCode >= 500) {
      return "error";
    }
    if (res.statusCode >= 400) {
      return "warn";
    }
    return "info";
  }
});

module.exports = {
  logger,
  httpLogger
};
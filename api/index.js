// Vercel Serverless Function entry point for Vfinfit Monorepo
// Connects unified /api/* endpoints to the backend service (chat, email, ocr, storage, whatsapp, status)
const app = require("../ai-agent/server/server/index.js");

module.exports = app;

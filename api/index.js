// Vercel Serverless Function entry point for Vfinfit Monorepo
// Connects unified /api/* endpoints to the backend service (chat, email, ocr, storage, whatsapp)
const app = require("../apps/agent/server/index.js");

module.exports = app;

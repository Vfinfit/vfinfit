// Vercel serverless entry — wraps the same Express app.
// The direct `require("express")` below is otherwise unused (the real app
// is built in server/index.js) — it exists only so Vercel's Express.js
// framework auto-detection can see this file literally imports express.
// Without it, that auto-detection can't trace through the
// api/index.js -> ../index.js -> ./server/index.js indirection and fails
// the build entirely with "No entrypoint found which imports express."
require("express");
module.exports = require("../index.js");

// Vercel Serverless Function entry point for Vfinfit Monorepo
// Keep the isolated recovery preview catalogue-only until transactional validation.
const recoveryReadOnly = process.env.VERCEL_ENV === 'preview' && (process.env.RECOVERY_PREVIEW_READ_ONLY === 'true' || (process.env.VERCEL_GIT_COMMIT_REF === 'recovery-supabase-preview' && process.env.RECOVERY_PREVIEW_READ_ONLY !== 'false'));
module.exports = recoveryReadOnly
  ? (_req, res) => res.status(503).json({error:'Recovery preview is catalogue-only while backend credentials and transactional paths are validated.'})
  : require("../ai-agent/server/server/index.js");

// ============================================================
// Mr Finfit — root backend, RETIRED.
//
// This used to be a second, drifted copy of the FinBot backend (its own
// agent.js/db.js, querying the wrong legacy Supabase tables). Both this
// folder and server/ deploy to the same Vercel project, so whichever was
// deployed last silently became "production" — that ambiguity is exactly
// what let the stale/buggy version ship. server/ is now the one real
// implementation; this file just re-exports it so there's nothing left to
// drift, no matter which folder someone runs `vercel deploy` from.
// ============================================================

const app = require("./server/index.js");
const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => console.log(`FinBot (server/) listening on :${PORT}`));
}

module.exports = app;

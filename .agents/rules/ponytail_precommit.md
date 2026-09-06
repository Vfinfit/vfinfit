# Ponytail Pre-Commit & Pre-Push Workflow

Before every git commit and git push:
1. **Apply the Ponytail Skill (`ponytail:ponytail`)**:
   - Verify that all code changes follow the ladder of simplicity (YAGNI, stdlib/native features first, zero unnecessary abstractions, minimal diff).
   - Review and prune dead code, unused imports, unused files, and redundant comments.
   - Run a quick over-engineering check on the diff.
2. **Build & Self-Check Verification**:
   - Run `node build.js` to ensure the clean bundle compiles with Exit Code 0.
   - Ensure no temporary, scratch, or test-output files are staged.
3. **No Unrequested Git Operations**:
   - Only commit and push when explicitly requested by the user.

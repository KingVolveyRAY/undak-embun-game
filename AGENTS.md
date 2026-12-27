---
description: Workspace rules for Undak Embun (auto clean cache & auto push to GitHub on verified changes)
---

# Undak Embun Workspace Workflow Rules

1. **Auto Clean Cache:**
   - Before and after builds/QA runs, keep caches clean using `npm run clean` (`scripts/clean-cache.mjs`) — this removes `.next/cache`, `tsconfig.tsbuildinfo`, `.playwright-mcp`, `.tmp-maps`, `scripts/__pycache__`, `node_modules/.cache`, and `coverage`.
   - Never commit cache files, `.env*` files, or secrets.

2. **Auto Commit & Push Every Verified Change:**
   - The repository uses versioned Git hooks in `.githooks/` (`git config core.hooksPath .githooks`):
     - `.githooks/pre-commit` runs `node scripts/clean-cache.mjs` and prevents staging `.env*` or `*.tsbuildinfo`.
     - `.githooks/post-commit` runs `node scripts/clean-cache.mjs` and automatically runs `git push origin <current-branch>` on every commit.
   - After completing and verifying any user-requested code or asset change (`npm run typecheck`, `npm run test`, and `npm run build` / visual QA when UI changes), automatically stage clean changes, run `npm run clean`, and create a clear commit so `.githooks/post-commit` pushes directly to `origin` (`https://github.com/KingVolveyRAY/undak-embun-game.git`).
   - Never run destructive git operations (`git push --force`, `git reset --hard`) without explicit confirmation.

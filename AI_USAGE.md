# AI Usage Log

## Useful AI Prompts
1. **"Set up a pnpm monorepo around existing `optionlens-backend` and `optionlens-frontend` folders with a pure TypeScript `@optionlens/engine` package."** — Preserved the existing NestJS and Next.js setups while isolating quantitative finance logic.
2. **"Implement an exact piecewise-linear expiry payoff analyzer that evaluates `0` and all unique sorted strikes plus right-tail slope, without grid approximation."** — Produced exact `maxProfit`, `maxLoss`, and `breakevens` for multi-leg strategies.
3. **"Implement a Newton-Raphson IV solver with Bisection fallback that never throws and reports non-convergence."** — Ensured numerical stability for deep ITM/OTM or below-intrinsic prices.

## AI Mistake & Correction
- **Mistake**: During Phase 2, installing `@prisma/client` and `prisma` without pinning a major version installed Prisma 8, where `prisma generate` was removed in favor of `prisma contract emit`, causing `prisma generate` to fail.
- **How it was identified & corrected**: The CLI error message (`CLI.V7_COMMAND`) immediately flagged the Prisma 8 breaking change. We pinned `@prisma/client@^6` and `prisma@^6` in `optionlens-backend`, after which `prisma generate` and `nest build` succeeded cleanly.

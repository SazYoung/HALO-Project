# HALO Project Instructions

- Build this repository as a monorepo with `apps/frontend`, `apps/backend`, and `packages/shared`.
- Keep frontend and backend deployable as separate services with independent package manifests and scripts.
- Prefer TypeScript across the repo and keep shared contracts in `packages/shared` instead of duplicating them.
- Treat Playwright as the default automated test tool for browser flows and backend API coverage.
- When adding backend capabilities, normalize and validate input URLs before making outbound checks.
- When adding frontend capabilities, optimize for clear status messaging: reachable globally, blocked locally, invalid input, or upstream outage.
- Keep the user story central: determine whether a site is down for everyone or only for the Humara office network.

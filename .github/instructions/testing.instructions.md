---
description: "Use when writing Playwright tests, fixtures, or test data for the HALO monorepo. Covers frontend browser tests and backend API tests in TypeScript."
applyTo: ["apps/frontend/tests/**/*", "apps/backend/tests/**/*"]
---

# Testing Guidelines

- Use Playwright with TypeScript for both browser and API tests.
- Keep frontend coverage in `apps/frontend/tests/e2e` and backend coverage in `apps/backend/tests/api`.
- Prefer deterministic fixtures over live third-party dependencies whenever possible.
- Structure test names around the operational outcome a TechOps user cares about.

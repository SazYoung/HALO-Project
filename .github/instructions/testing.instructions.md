---
description: "Use when writing Playwright tests, fixtures, or test data for the HALO monorepo. Covers frontend browser tests and backend API tests in TypeScript."
applyTo: "apps/frontend/tests/**/*, apps/backend/tests/**/*"
---

# Testing Guidelines

- Use Playwright with TypeScript for both browser and API tests.
- Keep frontend coverage in `apps/frontend/tests/e2e` and backend coverage in `apps/backend/tests/api`.
- Cover the primary user flow where a user enters a website URL and receives a clear accessible or inaccessible result.
- Cover adding a website to the monitored list and verify that the monitored view shows the site afterward.
- Cover repeated monitoring behavior over 30-second intervals using deterministic fixtures or mocked time instead of real waiting.
- Verify that monitored website history represents the last 5 minutes of status checks.
- Verify that uptime percentage is computed and displayed from the monitored check history.
- Prefer deterministic fixtures over live third-party dependencies whenever possible.
- Structure test names around the operational outcome a TechOps user cares about.

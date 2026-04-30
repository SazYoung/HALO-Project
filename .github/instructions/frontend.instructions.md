---
description: "Use when building UI, pages, components, forms, or browser-based Playwright tests for the HALO frontend service."
applyTo: "apps/frontend/**/*"
---

# Frontend Guidelines

- Keep the frontend focused on collecting a URL, displaying system status, and presenting clear outage verdicts.
- Prefer small UI modules with explicit loading, success, and error states.
- Design copy around operational clarity rather than marketing language.
- Add Playwright coverage in `apps/frontend/tests/e2e` for critical user flows.

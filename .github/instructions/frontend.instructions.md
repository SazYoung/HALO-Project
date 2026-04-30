---
description: "Use when building UI, pages, components, forms, or browser-based Playwright tests for the HALO frontend service."
applyTo: "apps/frontend/**/*"
---

# Frontend Guidelines

- Keep the frontend focused on collecting a URL, displaying system status, and presenting clear outage verdicts.
- Provide a simple primary form where users can enter a website to check immediately.
- Render the accessibility result prominently so users can tell at a glance whether the site is reachable.
- Support adding checked websites to a monitored list without forcing users through a separate workflow.
- Show monitored websites as an operational dashboard with the latest check result, uptime percentage, and recent status history.
- Represent the last 5 minutes of checks in a compact, readable format that can update every 30 seconds without page reloads.
- Prefer small UI modules with explicit loading, success, and error states.
- Design copy around operational clarity rather than marketing language.
- Add Playwright coverage in `apps/frontend/tests/e2e` for critical user flows.

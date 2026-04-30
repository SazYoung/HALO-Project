---
description: "Use when building API routes, backend services, network checks, or request validation for the HALO backend service."
applyTo: "apps/backend/**/*"
---

# Backend Guidelines

- Keep input validation close to the API boundary and reject malformed URLs early.
- Expose backend capabilities for both one-off website checks and persistent monitored website entries.
- Model monitored checks so each website is re-evaluated every 30 seconds and retains at least the last 5 minutes of check history.
- Return enough data for the frontend to show the current accessibility state, recent status timeline, and uptime percentage.
- Keep uptime calculations deterministic and based on stored check results rather than frontend-derived guesses.
- Design APIs and services so scheduled monitoring logic can run independently from user-triggered checks.
- Separate transport concerns from outage-checking logic so the checker can be tested independently.
- Return explicit machine-readable states for global outage, local outage, invalid input, and indeterminate checks.
- Add Playwright API coverage in `apps/backend/tests/api` for each externally visible route.

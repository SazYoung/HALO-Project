---
description: "Use when building API routes, backend services, network checks, or request validation for the HALO backend service."
applyTo: "apps/backend/**/*"
---

# Backend Guidelines

- Keep input validation close to the API boundary and reject malformed URLs early.
- Separate transport concerns from outage-checking logic so the checker can be tested independently.
- Return explicit machine-readable states for global outage, local outage, invalid input, and indeterminate checks.
- Add Playwright API coverage in `apps/backend/tests/api` for each externally visible route.

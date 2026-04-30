# HALO-Project

Monorepo scaffold for "Down for everyone or just Humara?", a web app that helps TechOps determine whether a site outage is global or specific to the Humara office network.

## Proposed stack

- Frontend service: React + TypeScript
- Backend service: Node.js + TypeScript API
- Test tooling: Playwright with TypeScript for browser and API coverage

## Repository layout

```text
.
|-- .github/
|   |-- agents/
|   `-- instructions/
|-- apps/
|   |-- backend/
|   `-- frontend/
|-- package.json
`-- tsconfig.base.json
```

## App responsibilities

- `apps/frontend`: user-facing UI for checking a URL and showing whether the issue is local or global.
- `apps/backend`: API service that will normalize URLs, run availability checks, and return a verdict for the frontend.

The frontend and backend are intentionally isolated services. They communicate only over HTTP and do not share runtime code or TypeScript contracts.

## Test layout

- `apps/frontend/tests/e2e`: Playwright browser tests.
- `apps/backend/tests/api`: Playwright API tests using `request` fixtures.

## Next build steps

1. Install workspace dependencies with `npm install`.
2. Extend the frontend app inside `apps/frontend`.
3. Extend the backend API inside `apps/backend`.
4. Keep the services deployable independently and evolve contract changes through the API.

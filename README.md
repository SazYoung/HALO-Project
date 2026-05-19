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

## Original Instructions

Down for everyone or just Humara?

The User Story
People in the office are reporting issues with some of the websites they use being unavailable. We have noticed that sometimes this is to do with our office network, and others it is the actual website is down.

To help our techOps team we are going to build “Down for everyone or just Humara?” a website that allows users to check if the website is down, or if it is just a local issue.

The Requirements
A simple UI where users can enter the website to be checked
A clear result that shows if the website is accessible or not
The ability to add websites to a list of monitored websites.
Monitored websites should:
Be checked every 30 seconds
Show results of status checks for the last 5 minutes
Show uptime percentage

Technical Requirements
Separate frontend and backend services
Should be individually deployable, no shared code etc. Just an API between them.
Must be developed using AI-assisted engineering
The human work should be
Creating the instructions to allow the agent to write the code.
Reviewing the agents output.
Validating the final product.

## What

<!-- One or two sentences on what this PR changes. -->

## Why

<!-- Link the issue, or explain the problem being solved. -->

## How to verify

- [ ] `npm run lint && npm run typecheck && npm test` pass in `server/` and `client/`
- [ ] `npm run test:e2e` passes in `server/` (API tests against Postgres)
- [ ] Playwright updated if a user journey changed

## Checklist

- [ ] Schema change ships as a new migration (applied migrations are never edited)
- [ ] Authorization is enforced server-side for any new endpoint
- [ ] No secrets, tokens or personal data in code, logs or fixtures
- [ ] Docs updated (`docs/api.md`, `README.md`, an ADR if a decision changed)
- [ ] `CHANGELOG.md` entry under "Unreleased"

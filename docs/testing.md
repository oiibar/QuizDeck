# Testing

## Strategy

| Layer | Tool | Location | What it covers |
|---|---|---|---|
| Server unit | Jest | `server/src/**/*.spec.ts` | Quiz generator (deterministic PRNG), CSRF middleware, token helpers, response mapping |
| API and integration | Jest + Supertest + real PostgreSQL | `server/test/*.e2e-spec.ts` | Every endpoint through the real HTTP pipeline: validation, auth flows, authorization, rate limiting, headers, error shape, cascades, token cleanup |
| Migrations | Jest global setup | `server/test/global-setup.ts` | Fresh schema from migrations, then down and up again, before every API test run |
| Client unit | Vitest | `client/tests/unit` | Quiz scoring, study session state machine, deck form validation, API error mapping, cookie merge, redirect safety, password rules |
| Client components | Vitest + `@nuxt/test-utils` (happy-dom) | `client/tests/components` | `DeckCard` (links, ownership, accessible pin), `QuizRunner` (radio group, keyboard, scoring) |
| End-to-end | Playwright | `client/tests/e2e` | Signup → create → study → test → edit → delete → logout; access control; 404; axe accessibility scan; desktop and mobile viewports |
| Load | k6 | `tests/load/browse.js` | Read paths at 50 virtual users (`docs/performance.md`) |
| Smoke | shell | `scripts/smoke-test.sh` | Post-deploy health of web, API, SSR, auth boundary |

Tests are deterministic: randomness is injected, e-mail is captured in
memory, each API suite truncates its tables, and no test calls a live
third-party service.

## Running the suites

API and integration tests need PostgreSQL on `localhost:5433` with a
`quizdeck_test` database (the Compose `db` service provides the server):

```bash
docker compose up -d db
docker compose exec db psql -U quizdeck -c "CREATE DATABASE quizdeck_test"   # once
```

```bash
# server/
npm run format:check && npm run lint && npm run typecheck
npm test                 # unit
npm run test:e2e         # API and integration (real Postgres)
npm run test:cov:all     # unit + API with combined coverage report in coverage/

# client/
npm run format:check && npm run lint && npm run typecheck
npm test                 # unit + component
npm run test:e2e         # Playwright; needs the stack running on :3000
PW_CHANNEL=chrome npm run test:e2e   # use the locally installed Chrome instead of Playwright's Chromium
```

Override the test database with `TEST_DATABASE_URL`. Point Playwright at
another environment with `E2E_BASE_URL`.

## Results (2026-11-10, local run)

| Suite | Result |
|---|---|
| Server unit | 23 passed |
| Server API and integration | 48 passed |
| Client unit + component | 37 passed |
| Playwright (desktop + mobile projects) | 12 passed |

Combined server coverage (`npm run test:cov:all`; entry point, Sentry init, seed and migrations
files excluded):

| Metric | Coverage |
|---|---|
| Lines | 95.2% |
| Statements | 94.3% |
| Functions | 92.7% |
| Branches | 67.4% |

The uncovered branches are mostly defensive paths (malformed hashes, mail
transport failures, refresh races). The client has no coverage gate; its
tests target logic and the critical journey rather than line counts.

## CI

`.github/workflows/ci.yml` runs on every push and pull request: format,
lint, typecheck, unit and API tests (with a Postgres service container),
production builds, `npm audit --omit=dev --audit-level=high`, Docker image
builds with a Trivy scan, a Gitleaks secret scan, and the Playwright suite
against the full Compose stack.

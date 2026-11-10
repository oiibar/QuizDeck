# Architecture

QuizDeck is a **modular monolith**: one NestJS API, one Nuxt web server and
one PostgreSQL database, deployed as three containers behind Caddy. At the
expected scale (see `product-requirements.md`) this keeps operations simple
while module boundaries keep the code easy to split later if ever needed
(ADR 0001).

- System diagram: [`diagrams/system-architecture.md`](diagrams/system-architecture.md)
- ER diagram: [`diagrams/database-erd.md`](diagrams/database-erd.md)
- Deployment: [`diagrams/deployment.md`](diagrams/deployment.md)
- Auth flows: [`diagrams/auth-sequences.md`](diagrams/auth-sequences.md)
- Decisions: [`adr/`](adr/)

## Repository layout

```text
QuizDeck/
├── server/                     NestJS API
│   ├── src/
│   │   ├── config/             typed config + Joi env validation
│   │   ├── database/           TypeORM options, data source, migrations, seed
│   │   ├── common/             cross-cutting: filters, middleware, DTOs, validators
│   │   ├── auth/               sessions, tokens, verification, reset, guards
│   │   ├── users/              profile, password hashing, account deletion
│   │   ├── decks/              decks CRUD, catalogue, copy, quiz generator
│   │   ├── mail/               mail port + SMTP / log adapters
│   │   ├── health/             liveness and readiness
│   │   ├── metrics/            Prometheus registry + HTTP interceptor
│   │   ├── bootstrap.ts        HTTP pipeline shared by main.ts and tests
│   │   └── main.ts
│   ├── test/                   API tests against real Postgres
│   └── Dockerfile
├── client/                     Nuxt 3 web app
│   ├── pages/                  file-based routes
│   ├── components/             app/ (design system), decks/, study/
│   ├── composables/            API access, list state, deck loading/saving
│   ├── stores/                 Pinia session store
│   ├── plugins/                API client (refresh, SSR cookies), auth init
│   ├── utils/                  pure logic: quiz scoring, study session, validation
│   ├── server/                 Nitro routes: /api proxy, sitemap, robots, healthz
│   ├── tests/                  unit/, components/, e2e/ (Playwright)
│   └── Dockerfile
├── infrastructure/caddy/       production reverse proxy
├── scripts/                    backup, restore, deploy, smoke test
├── tests/load/                 k6 load test
├── compose.yml / compose.prod.yml
└── docs/
```

## Backend

**Layering.** Controllers only map HTTP to service calls: they parse
parameters, apply guards, and return what the service returns. Business
rules live in services (`DecksService`, `AuthService`, `UsersService`).
Persistence uses TypeORM repositories inside the services. A separate
repository layer was not added: TypeORM's repository already is one, and an
extra wrapper would only forward calls at this size.

**Modules and dependencies.**

```mermaid
flowchart LR
  App[AppModule] --> Config & Database & Health & Metrics & Users & Auth & Decks
  Auth --> Users & Mail
  Users -. forwardRef .-> Auth
  Decks --> Auth
```

`Users` and `Auth` reference each other (auth needs user lookup, account
deletion and password change need to revoke sessions). The cycle is broken
with `forwardRef` and the dependency is on services only.

**Request pipeline** (`bootstrap.ts`, applied identically in tests):
request id → Helmet → body size limits → cookie parser → CORS → CSRF origin
check → rate limiter → JWT guard → `ValidationPipe` (whitelist, forbid
unknown) → controller → service → `ClassSerializerInterceptor` →
`AllExceptionsFilter` (one error shape, no driver errors leaked).

**Authorization** is deny-by-default at the route level (explicit
`JwtAuthGuard` or `OptionalJwtAuthGuard` on each handler) and
ownership-based in the service: `findReadable` (owner, or public) and
`findOwned` (owner only). Other users' private decks answer 404 so their
existence is not disclosed.

**Configuration.** `config/env.validation.ts` validates every variable at
boot (the process exits with a list of problems if any are wrong).
`AppConfigService` gives modules typed access; nothing else reads
`process.env`.

**Data model.** Cards are stored as a `jsonb` array on the deck (ADR 0003):
they are always read and written with their deck, ordered, and bounded
(500). Uniqueness, foreign keys, cascades and basic invariants are enforced
by the database, not just the application.

**Quiz generation** is a pure function (`decks/quiz.generator.ts`) with
injectable randomness, which keeps it deterministic under unit tests.

## Frontend

**Rendering.** Nuxt SSR for every page: fast first paint, correct HTTP status
codes (real 404s for missing decks), and indexable public pages. Quizzes are
fetched client-side only because they are random (no hydration mismatch).

**Data flow.** Pages fetch with `useAsyncData`, keyed by URL state, through
small typed wrappers (`useDecksApi`). List state (search, sort, page) lives
in the URL (`useDeckListQuery`). The only global store is the session
(`stores/auth.ts`). Everything else is page-local.

**API client** (`plugins/00.api.ts`). One `$fetch` instance with a 10 s
timeout. In the browser it calls same-origin `/api/v1`. During SSR it calls
the API's internal URL and forwards the visitor's cookies and IP. On a 401 it
refreshes once (de-duplicated across concurrent calls) and retries. During
SSR the rotated cookies are written onto the page response. All failures
become an `ApiError` with a user-safe `summary`.

**Design system.** Tokens in `tailwind.config.ts` (palette carried over from
the original design), base components in `components/app/` (button, field,
modal with focus trap, confirm dialog, toasts in an aria-live region, empty
state, pagination, icon set). Domain components build on them.

**Accessibility.** Skip link, landmarks, labelled inputs with linked errors,
`role="switch"` and `role="radiogroup"` with keyboard support, visible focus
ring, reduced-motion support, axe checks in E2E.

## Cross-cutting concerns

| Concern | Where |
|---|---|
| Logging | `nestjs-pino`: JSON in production, request id on every line, secrets redacted (`app.module.ts`) |
| Errors | `AllExceptionsFilter` (API), `error.vue` (web), optional Sentry (`instrument.ts`) |
| Metrics | `metrics/` → `GET /metrics` (Prometheus text format) |
| Health | `GET /api/v1/health/live`, `GET /api/v1/health/ready`, web `GET /healthz` |
| Rate limiting | `@nestjs/throttler`: default bucket plus an opt-in `auth` bucket (`@AuthThrottle()`) |
| Background work | One idempotent in-process timer (expired-token cleanup); no queue needed |

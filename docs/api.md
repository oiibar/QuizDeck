# API

REST + JSON under `/api/v1`. The live OpenAPI document is served at
`/api/docs` (Swagger UI) and `/api/docs/openapi.json` when
`SWAGGER_ENABLED=true` (default locally, disabled in production).

## Conventions

- **Versioning:** URI prefix (`/api/v1`). Breaking changes go to `/api/v2`.
- **Auth:** HttpOnly cookies set by `/auth/login`, `/auth/signup` and
  `/auth/refresh`. API clients may send `Authorization: Bearer <access token>`.
- **CSRF:** cookie-bearing `POST/PATCH/PUT/DELETE` requests must send an
  `Origin` (or `Referer`) from the allow-list; browsers do this automatically.
- **IDs:** UUID v4. Malformed ids answer `400`.
- **Validation:** unknown body properties are rejected (`400`), strings are
  trimmed, e-mails lower-cased.
- **Limits:** JSON body 1 MB; page size 1 to 50 (default 20); 500 cards per
  deck; 1,000 characters per card side.
- **Rate limits** (per client IP, per minute by default): 120 requests overall;
  10 on credential and token endpoints. Exceeding either returns `429` with a
  `Retry-After-*` header.
- **Request id:** every response carries `X-Request-Id` (a valid incoming one
  is propagated). Include it in bug reports.

### Error format

Every error, from validation to 500, has the same shape:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["Title is required"],
  "path": "/api/v1/decks",
  "requestId": "0b6f3c1e-6f3a-4a43-9d7e-3c9f0b1f0e51",
  "timestamp": "2026-11-10T10:40:05.905Z"
}
```

`message` is a string or an array of strings (validation). 5xx responses
never include internal details.

### Pagination format

```json
{ "items": [ ... ], "total": 42, "page": 2, "limit": 12, "totalPages": 4 }
```

## Endpoints

### Auth

| Method | Path | Auth | Success | Notes |
|---|---|---|---|---|
| POST | `/auth/signup` | – | 201 `{user, accessTokenExpiresIn}` | Sets cookies; sends verification e-mail; 409 on duplicate e-mail |
| POST | `/auth/login` | – | 200 `{user, accessTokenExpiresIn}` | Sets cookies; 401 with a constant message on bad credentials |
| POST | `/auth/refresh` | refresh cookie | 200 | Rotates refresh token; replaying an old one revokes all sessions |
| POST | `/auth/logout` | refresh cookie | 204 | Revokes this session, clears cookies |
| POST | `/auth/logout-all` | ✓ | 204 | Revokes every session of the user |
| POST | `/auth/verify-email` | – | 204 | Body `{token}`; single use; 400 if invalid or expired |
| POST | `/auth/verify-email/resend` | ✓ | 204 | No-op if already verified |
| POST | `/auth/password/forgot` | – | 202 | Body `{email}`; same response whether or not the account exists |
| POST | `/auth/password/reset` | – | 204 | Body `{token, password}`; single use; revokes all sessions |
| GET | `/auth/session` | ✓ | 200 `{userId}` | Lightweight session probe |

Signup body: `{ "email": "ada@example.com", "username": "ada", "password": "correct-horse-9" }`.
Username: 3 to 20 characters from `[A-Za-z0-9_.-]`. Password: 8 to 128
characters with at least one letter and one number.

### Users (current user only)

| Method | Path | Success | Notes |
|---|---|---|---|
| GET | `/users/me` | 200 `User` | |
| PATCH | `/users/me` | 200 `User` | Body `{username}` |
| PUT | `/users/me/password` | 204 | Body `{currentPassword, newPassword}`; 401 if current is wrong; revokes all sessions |
| DELETE | `/users/me` | 204 | Body `{password}`; deletes account, decks and tokens |

`User`: `{ id, email, username, emailVerifiedAt, createdAt, updatedAt }`.
The password hash is never serialised.

### Decks

| Method | Path | Auth | Success | Notes |
|---|---|---|---|---|
| GET | `/decks` | ✓ | 200 `Paginated<DeckSummary>` | Own decks, pinned first |
| GET | `/decks/public` | optional | 200 `Paginated<DeckSummary>` | Public catalogue |
| POST | `/decks` | ✓ | 201 `DeckDetail` | 409 if the title already exists for this user |
| GET | `/decks/:id` | optional | 200 `DeckDetail` | Owner, or anyone if public; otherwise 404 |
| PATCH | `/decks/:id` | owner | 200 `DeckDetail` | Partial update; 403 for others' public decks, 404 for private |
| DELETE | `/decks/:id` | owner | 204 | |
| POST | `/decks/:id/copy` | ✓ | 201 `DeckDetail` | Private copy titled "… (copy)", "… (copy 2)", … |
| GET | `/decks/:id/quiz?count=` | optional | 200 `Quiz` | Same visibility rules as `GET /decks/:id` |

List query parameters: `page`, `limit` (max 50), `search` (title or
description, case-insensitive, literal match), `sort` (`updatedAt` |
`createdAt` | `title`), `order` (`asc` | `desc`).

```jsonc
// DeckSummary
{
  "id": "7576f952-5c66-4417-9407-8bf1f7beeb8f",
  "title": "European capitals",
  "description": "Capitals of European countries.",
  "isPublic": true,
  "pinned": false,          // always false for non-owners
  "cardCount": 8,
  "owner": { "id": "…", "username": "demo" },
  "isOwner": false,
  "createdAt": "…",
  "updatedAt": "…"
}
// DeckDetail = DeckSummary + { "cards": [{ "question": "France", "answer": "Paris" }] }

// Quiz
{
  "questions": [
    { "cardIndex": 0, "question": "France", "options": ["Rome", "Paris", "Prague", "Warsaw"], "correctOption": 1 }
  ]
}
```

Create body: `{ title, description?, isPublic?, pinned?, cards: [{question, answer}] }`
(1 to 500 cards). The update body accepts any subset of the same fields.

### Operations

| Method | Path | Notes |
|---|---|---|
| GET | `/api/v1/health/live` | Process up |
| GET | `/api/v1/health/ready` | Database reachable (Terminus format); 503 otherwise |
| GET | `/metrics` | Prometheus metrics; blocked at the edge in production |

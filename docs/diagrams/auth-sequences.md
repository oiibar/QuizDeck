# Authentication sequences

## Login and authenticated request

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant W as Nuxt (web)
  participant A as API
  participant D as Postgres

  B->>W: POST /api/v1/auth/login {email, password}
  W->>A: proxy (adds X-Forwarded-For)
  A->>A: rate limit (auth bucket) · validate DTO
  A->>D: SELECT user + password_hash by lower(email)
  A->>A: argon2id verify (dummy verify if no user)
  A->>D: INSERT auth_tokens (refresh, sha256(token), 30d)
  A-->>B: 200 {user} + Set-Cookie qd_access (JWT, 15m) + qd_refresh (opaque, 30d)<br/>HttpOnly · SameSite=Lax · Secure in prod
  B->>W: GET /library (cookies)
  W->>A: SSR GET /api/v1/decks (forwards cookies)
  A->>A: verify JWT (HS256) → user id
  A->>D: SELECT decks WHERE user_id = :id
  A-->>W: 200 page of decks
  W-->>B: server-rendered HTML + hydration payload
```

## Silent refresh with rotation and reuse detection

```mermaid
sequenceDiagram
  autonumber
  participant C as Client (browser or SSR)
  participant A as API
  participant D as Postgres

  C->>A: GET /api/v1/users/me (access token expired)
  A-->>C: 401
  C->>A: POST /api/v1/auth/refresh (qd_refresh cookie)
  A->>D: find active token by sha256 (unused, unrevoked, unexpired)
  alt token active
    A->>D: UPDATE used_at = now() WHERE id = ? AND used_at IS NULL
    A->>D: INSERT new refresh token
    A-->>C: 200 + new cookie pair
    C->>A: retry GET /api/v1/users/me
    A-->>C: 200
    Note over C: During SSR the new Set-Cookie headers<br/>are copied onto the page response.
  else token already used (replayed / stolen)
    A->>D: revoke ALL refresh tokens of that user
    A-->>C: 401 + clear cookies
  end
```

## Password reset

```mermaid
sequenceDiagram
  autonumber
  participant U as User
  participant A as API
  participant D as Postgres
  participant M as SMTP

  U->>A: POST /auth/password/forgot {email}
  A->>D: lookup user (no-op if unknown)
  A->>D: revoke previous reset tokens, insert new (1h)
  A->>M: e-mail with /auth/reset-password?token=…
  A-->>U: 202 "If an account exists…" (same response either way)
  U->>A: POST /auth/password/reset {token, password}
  A->>D: BEGIN
  A->>D: consume token (single use)
  A->>D: set new password hash, mark e-mail verified
  A->>D: revoke all refresh tokens
  A->>D: COMMIT
  A-->>U: 204
```

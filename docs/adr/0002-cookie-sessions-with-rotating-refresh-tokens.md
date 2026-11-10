# ADR 0002: HttpOnly cookie sessions with short JWTs and rotating refresh tokens

- Status: Accepted
- Date: 2026-11-10

## Context

The original app kept a one-day JWT in a JavaScript-readable cookie and had
no logout on the server. Requirements: XSS must not be able to steal the
session, sessions must be revocable (logout everywhere, password change,
reset), and Nuxt SSR must render authenticated pages.

## Options

1. **Server-side sessions** (session id cookie, session table, lookup on every request).
2. **Long-lived JWT in localStorage.** Readable by any injected script, not revocable.
3. **Short-lived JWT access cookie + opaque rotating refresh cookie, both HttpOnly.**

## Decision

Option 3. The access token is a 15-minute HS256 JWT in `qd_access`; the
refresh token is 32 random bytes in `qd_refresh`, stored only as a SHA-256
hash in `auth_tokens`. Each refresh consumes the token atomically and issues a
new one. Presenting an already-consumed token revokes all of that user's
sessions (theft detection). Cookies are `HttpOnly`, `SameSite=Lax`, and
`Secure` in production. A Bearer header is also accepted for API clients and
Swagger.

## Consequences

- Requests are authenticated without a database lookup; revocation takes
  effect within one access-token lifetime (15 minutes at most).
- Cookie auth needs CSRF protection: SameSite=Lax plus an Origin/Referer
  allow-list check on state-changing requests (`CsrfOriginMiddleware`).
- The refresh cookie uses `Path=/` so SSR page requests can refresh an expired
  session; this trades a narrower cookie scope for correct SSR.
- Same-origin deployment is required (Caddy or the Nuxt `/api` proxy), which
  also removes CORS from the browser path.

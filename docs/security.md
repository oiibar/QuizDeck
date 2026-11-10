# Security

This document describes the security model as implemented. The audit that
motivated it is in [`audit-2026-11.md`](audit-2026-11.md). For reporting a
vulnerability see [`../SECURITY.md`](../SECURITY.md).

## Authentication

| Aspect | Implementation |
|---|---|
| Password hashing | Argon2id, m=19 MiB, t=2, p=1 (OWASP 2024 minimum) |
| Password policy | 8 to 128 characters, at least one letter and one number; strength meter in the UI |
| Credential errors | One constant message for unknown e-mail and wrong password; a dummy Argon2 verification equalises timing |
| Session | 15-minute JWT access cookie + 30-day opaque refresh cookie (ADR 0002) |
| Cookie flags | `HttpOnly`, `SameSite=Lax`, `Secure` when `NODE_ENV=production` or `COOKIE_SECURE=true` |
| Refresh | Rotation on every use; replaying a used token revokes every session of the user |
| Logout | Revokes the current refresh token; "log out everywhere" revokes all |
| Expiry and revocation | Password change and password reset revoke every session |
| E-mail verification | Single-use token, 24 h, hashed at rest; consumed by client-side JS only, so link-preview bots do not burn it |
| Password reset | Single-use token, 1 h; a new request invalidates older links; identical response for unknown e-mails |
| Abuse protection | Per-IP limit of 10 requests per minute on login, signup, verification and reset endpoints, in addition to the global 120 per minute |
| MFA | Not implemented: the stored data (study decks) is low risk; listed as a future improvement |

## Authorization

- Single role (*user*); permissions are ownership-based
  (`docs/product-requirements.md`, roles table).
- Every protected handler has an explicit guard. Nothing is protected by the
  UI alone; the web middleware is a convenience.
- Ownership is checked in the service layer for every read and write of a
  deck. Private decks of other users answer **404** (existence not
  disclosed). Public decks of other users answer **403** to writes.
- The users API only exposes the current user (`/users/me`). There is no
  endpoint that lists or modifies other users.
- Mass assignment is blocked twice: unknown fields are rejected by the global
  `ValidationPipe`, and services copy an explicit whitelist of fields.

## OWASP Top 10 (2021) review

| Risk | Status |
|---|---|
| A01 Broken access control | Ownership checks in services; deny-by-default guards; UUIDs; covered by API tests (`test/decks.e2e-spec.ts` "authorization") |
| A02 Cryptographic failures | Argon2id; tokens hashed with SHA-256; HTTPS + HSTS at the edge; TLS to managed Postgres with `DATABASE_SSL=true` |
| A03 Injection | Parameterised queries only; LIKE wildcards escaped; Vue text interpolation (no `v-html`, enforced by ESLint); e-mail HTML escaped |
| A04 Insecure design | Threat-driven choices recorded as ADRs; rate limits; enumeration-safe reset |
| A05 Security misconfiguration | Env validated at boot; Swagger off in production; `/metrics` blocked at the edge; `x-powered-by` removed; strict headers |
| A06 Vulnerable components | Lockfiles; `npm audit --audit-level=high` and Trivy image scans in CI; Dependabot for npm, Docker and Actions |
| A07 Identification and authentication failures | See the Authentication table |
| A08 Software and data integrity | Images built in CI from the lockfile; migrations reviewed and versioned; no runtime code download |
| A09 Logging and monitoring failures | Structured logs with request ids; auth events logged without credentials; 5xx to Sentry when configured |
| A10 SSRF | The API makes no outbound requests based on user input; the only outbound call is SMTP to a configured host |

## HTTP hardening

**API** (Helmet): `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`
(JSON only), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`,
`Cross-Origin-Resource-Policy: same-site`, HSTS in production.
CORS: explicit origin allow-list with credentials. Body limit 1 MB. Server
request timeout 30 s.

**Web** (Nitro route rules): CSP `default-src 'self'` with
`script-src 'self' 'unsafe-inline'` (see limitations), `frame-ancestors 'none'`,
`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`;
`X-Frame-Options: DENY`; `Permissions-Policy` disabling camera, microphone and
geolocation; `Cross-Origin-Opener-Policy: same-origin`.

**CSRF:** SameSite=Lax cookies plus `CsrfOriginMiddleware`, which rejects
cookie-bearing state-changing requests whose `Origin`/`Referer` is not in
`APP_URL` or `CORS_ORIGINS`.

**Open redirects:** the `?redirect=` parameter after login only accepts local
paths (`utils/redirect.ts`, unit tested).

## Secrets

- Never in the repository. `.env` files are ignored; `.env.example` contains
  placeholders only. Gitleaks runs in CI.
- `JWT_SECRET` must be at least 32 characters; rotating it logs everyone out
  (access tokens fail, refresh still works and re-issues tokens signed with
  the new secret).
- Production secrets live in the server's `.env` (mode 600, owned by the
  deploy user) or the CI secret store. Images contain no secrets.

## Logging and privacy

- Redacted from logs: `Authorization`, `Cookie`, `Set-Cookie`, password and
  token fields in bodies. Request bodies are not logged at all.
- Mail failures log the recipient's domain only.
- Sentry runs with `sendDefaultPii: false` and strips cookies, auth headers
  and request bodies before sending.
- Retention: account data until deletion; expired tokens purged after 24 h.
  Deleting an account removes the user, their decks and tokens in one
  cascading delete.

## Known limitations

- **Inline scripts in the web CSP.** Nuxt's hydration bootstrap is inline, so
  `script-src` includes `'unsafe-inline'`. Mitigation: no `v-html`, no
  third-party scripts, all user content rendered as text. Next step: nonces
  (for example with the `nuxt-security` module).
- **Rate limiting is in-memory** per API process. With several replicas, use
  the throttler's Redis storage.
- **Access tokens stay valid until expiry** (at most 15 minutes) after a
  revocation, by design of stateless JWTs.
- The leaked Aiven credentials from the original repository remain in Git
  history. They must be rotated at the provider; rewriting history alone does
  not make them safe.
- No formal compliance assessment (GDPR, SOC 2) has been performed.

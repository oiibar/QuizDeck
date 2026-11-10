# ADR 0005: Serve web and API from one origin

- Status: Accepted
- Date: 2026-11-10

## Context

The original client called the API on a different domain (Railway/Render),
which required permissive CORS and third-party cookies.

## Decision

The browser only ever talks to one origin. In production Caddy routes
`/api/*` to the API and everything else to Nuxt. Locally (and as a fallback)
a Nitro route proxies `/api/**` to the API. Nuxt SSR calls the API on its
internal Docker network address.

## Consequences

- Cookies are first-party; SameSite=Lax works; CORS is limited to an explicit
  allow-list for non-browser use.
- The API trusts exactly one proxy hop for client IPs (`TRUST_PROXY`). Caddy
  overwrites `X-Forwarded-For`, and the Nuxt layer forwards the visitor IP on
  SSR calls, so per-IP rate limits apply to real visitors, not to the web
  container.

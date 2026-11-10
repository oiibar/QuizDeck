# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] - 2026-11-10

Complete rework of the original prototype. See `docs/audit-2026-11.md` for
the problems found and how each was resolved.

### Added

- Test mode with real multiple-choice questions generated from the deck's own
  answers, a confirmation before submitting unanswered questions, a scored
  review, and "retry missed".
- Study mode self-grading ("got it" / "still learning"), review of cards
  still being learned, shuffle, keyboard shortcuts.
- E-mail verification, password reset, password change, "log out everywhere",
  account deletion.
- Copy a public deck into your own library.
- Server-side pagination, search and sorting for the library and the public
  catalogue (Explore).
- Accessible design system (buttons, fields, modal with focus trap, toasts in
  a live region), responsive layout with mobile navigation, 404 and error
  pages, SEO metadata, sitemap and robots.
- OpenAPI documentation at `/api/docs`, health and readiness probes,
  Prometheus metrics, structured JSON logs with request ids, optional Sentry.
- Docker images for API and web, Docker Compose for local and production
  (Caddy with automatic HTTPS), backup and restore scripts, deploy and smoke
  test scripts.
- Unit, component, API and end-to-end tests; k6 load test; GitHub Actions CI
  with dependency, image and secret scanning; release workflow publishing to
  GHCR.

### Changed

- Sessions use HttpOnly cookies with 15-minute access tokens and rotating
  refresh tokens (reuse detection) instead of a JavaScript-readable one-day JWT.
- Database schema managed by versioned migrations; UUID keys; deck titles
  unique per user instead of globally; cards stored as `jsonb`.
- Upgraded to NestJS 11 and Nuxt 3.21; removed unused and Nuxt 2
  dependencies; lockfiles committed.
- Web and API served from one origin.

### Security

- Removed committed database credentials and CA certificate (the leaked
  credentials must be rotated by the owner).
- Fixed password hashes being returned in API responses.
- Removed unauthenticated user listing and deletion endpoints.
- Enforced deck ownership on every read and write (previously any user could
  read, edit or delete any deck).
- Added input whitelisting, rate limiting, strict CORS, security headers and
  CSP, CSRF origin checks, Argon2id with OWASP parameters.

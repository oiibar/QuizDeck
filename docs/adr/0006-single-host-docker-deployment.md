# ADR 0006: Single host with Docker Compose and Caddy

- Status: Accepted
- Date: 2026-11-10

## Context

Portfolio-scale traffic, no budget for managed Kubernetes, need for HTTPS,
backups and repeatable deploys.

## Decision

One Linux VM running Docker Compose (`compose.yml` + `compose.prod.yml`):
Caddy (automatic Let's Encrypt), web, API, PostgreSQL with a named volume.
Images are built in CI and published to GHCR on tagged releases; the server
pulls them by tag. Terraform is not used: one VM does not justify it, and the
provider is not chosen yet.

## Consequences

- Cheap and easy to reason about; rollback is redeploying the previous tag.
- The database shares the host. Moving to managed PostgreSQL is a
  `DATABASE_URL` + `DATABASE_SSL=true` change; `docs/deployment.md` covers both.
- No zero-downtime guarantee: `docker compose up -d` restarts containers in
  seconds. Blue/green would need two API replicas behind Caddy.

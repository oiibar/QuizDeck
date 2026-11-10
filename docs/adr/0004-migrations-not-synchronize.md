# ADR 0004: Versioned migrations as an explicit deploy step

- Status: Accepted
- Date: 2026-11-10

## Context

The original app used TypeORM `synchronize: true` against production, which
alters the schema on boot from entity metadata and can drop data.

## Decision

- `synchronize` is never enabled. Schema changes are hand-reviewed
  migrations in `server/src/database/migrations`, committed to Git.
- Migrations run as a separate command (`docker compose run --rm migrate`,
  `scripts/deploy.sh`), not on API startup, so a failing migration stops the
  deploy instead of crash-looping the API.
- Migrations must stay backward compatible with the previous release
  (expand, then contract) so rollback is an image swap.
- CI runs every migration up, the latest down, and up again on each build.

## Consequences

Deploys have one more step, but schema changes are explicit, reviewable and
reversible.

# Database

PostgreSQL 17. Schema diagram and index list:
[`diagrams/database-erd.md`](diagrams/database-erd.md).

## Design notes

- **UUID primary keys** (`gen_random_uuid()`): not enumerable, safe to expose.
- **Constraints in the database**, not only in code: unique lower-case
  e-mail (`CHECK email = lower(email)`), username length, non-blank deck
  title, `UNIQUE (user_id, title)`, `cards` must be a JSON array, foreign keys
  with `ON DELETE CASCADE` so deleting a user removes their decks and tokens
  atomically.
- **Cards inline as `jsonb`** (ADR 0003).
- **Tokens stored hashed** (SHA-256). A dump of `auth_tokens` cannot be used
  to log in or reset passwords.
- **Timestamps** are `timestamptz` with `created_at` and `updated_at` on every
  mutable table. Soft deletion is not used: account deletion is meant to be
  real deletion.
- **Pooling:** `DATABASE_POOL_MAX` (default 10) connections per API process,
  5 s connect timeout and a 10 s `statement_timeout`, so a slow query fails
  fast instead of exhausting the pool.
- **Query safety:** TypeORM query builder with bound parameters everywhere;
  search input has `%`, `_` and `\` escaped before `ILIKE`.

## Local setup

Compose starts Postgres on `127.0.0.1:5433` (5433 avoids clashing with a
locally installed Postgres). Data lives in the `quizdeck_pgdata` named volume.

```bash
docker compose up -d db
docker compose run --rm migrate      # apply migrations (inside the API image)
docker compose run --rm seed         # demo users and decks (idempotent)
```

Without Docker for the API (database still in Docker):

```bash
cd server
cp .env.example .env                 # then set JWT_SECRET
npm run migration:run
npm run seed
```

Seed accounts (fictional, local only): `demo@quizdeck.dev` and
`alex@quizdeck.dev`, both with password `Demo-password-1`.

## Migrations

| Command (in `server/`) | Purpose |
|---|---|
| `npm run migration:generate -- src/database/migrations/AddThing` | Diff entities against the DB and write a migration; review it before committing |
| `npm run migration:run` | Apply pending migrations |
| `npm run migration:revert` | Roll back the most recent migration |
| `docker compose run --rm migrate` | Apply migrations using the built image (how deploys do it) |

Rules (ADR 0004): never edit an applied migration; keep each migration
backward compatible with the previous release (add columns nullable or with a
default, backfill, then tighten in a later release); CI exercises up, down
and up on every build.

## Backup and restore

See [`disaster-recovery.md`](disaster-recovery.md). Short version:

```bash
./scripts/backup-db.sh                                  # custom-format pg_dump, verified, 14-day retention
./scripts/restore-db.sh backups/quizdeck-<stamp>.dump   # rehearse into a scratch DB and print row counts
./scripts/restore-db.sh backups/quizdeck-<stamp>.dump --replace   # real restore (stops API and web)
```

## Least privilege

Locally the app connects as the database owner for convenience. In
production, create a separate role for the API that can read and write data
but cannot alter the schema, and run migrations with the owner role:

```sql
CREATE ROLE quizdeck_app LOGIN PASSWORD '<strong password>';
GRANT CONNECT ON DATABASE quizdeck TO quizdeck_app;
GRANT USAGE ON SCHEMA public TO quizdeck_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO quizdeck_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO quizdeck_app;
```

Then point the `api` service's `DATABASE_URL` at `quizdeck_app` and keep the
owner credentials for the `migrate` service only.

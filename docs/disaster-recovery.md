# Disaster recovery

## Objectives

| | Target | How |
|---|---|---|
| RPO (max data loss) | 24 h, or less with more frequent backups | Nightly logical backup, plus one before every deploy |
| RTO (time to restore) | About 30 minutes | Fresh VM + `git clone` + `.env` + restore script |

## What must be backed up

| Item | Where | Notes |
|---|---|---|
| PostgreSQL data | `pgdata` volume | via `scripts/backup-db.sh`, never by copying the volume of a running database |
| Secrets | server `.env` | store a copy in a password manager or secret store, never in Git |
| TLS certificates | `caddy_data` volume | optional; Caddy re-issues them automatically |

Application code and images are reproducible from Git tags and GHCR.

## Backups

```bash
./scripts/backup-db.sh
# -> backups/quizdeck-YYYYmmdd-HHMMSS.dump (pg_dump custom format, compressed)
```

The script writes to a temporary file, renames it only when the dump
completed, verifies that the archive is readable and contains the `decks`
table, and deletes dumps older than `RETENTION_DAYS` (default 14).

Nightly cron on the server (as the deploy user):

```cron
15 3 * * * cd /srv/quizdeck && COMPOSE="docker compose -f compose.yml -f compose.prod.yml" BACKUP_DIR=/srv/quizdeck/backups ./scripts/backup-db.sh >> /var/log/quizdeck-backup.log 2>&1
```

**Off-site copy:** a backup on the same disk does not survive losing the VM.
Sync `backups/` to object storage after the dump, for example
`rclone copy /srv/quizdeck/backups remote:quizdeck-backups --max-age 48h`,
with bucket versioning and a lifecycle rule matching the retention period.

## Restore

**Rehearsal (safe, recommended monthly):** restores into a scratch database,
prints row counts and drops it.

```bash
./scripts/restore-db.sh backups/quizdeck-20261110-113330.dump
```

**Real restore:** stops `api` and `web`, recreates the database from the dump,
and starts them again.

```bash
./scripts/restore-db.sh backups/quizdeck-20261110-113330.dump --replace
./scripts/smoke-test.sh https://$DOMAIN
```

If the dump predates the current code's migrations, run
`$COMPOSE run --rm migrate` before starting the API.

## Full host loss

1. Provision a VM following `deployment.md` steps 1 to 4, restoring `.env`
   from the secret store.
2. `$COMPOSE up -d db`
3. Fetch the latest off-site dump, then run `./scripts/restore-db.sh <dump> --replace`.
4. `$COMPOSE run --rm migrate && $COMPOSE up -d --wait`
5. Point DNS at the new VM and run `./scripts/smoke-test.sh https://$DOMAIN`.

## Verification log

| Date | Environment | Backup | Restore check | Result |
|---|---|---|---|---|
| 2026-11-10 | Local Docker Compose | `quizdeck-20261110-113330.dump` (13.9 KB) | `restore-db.sh` into scratch DB | Passed: 4 users, 6 decks, 1 migration, matching the live database |

This proves the scripts work. It does not prove production backups: run and
record a restore rehearsal on the production host after the first deploy,
and monthly after that.

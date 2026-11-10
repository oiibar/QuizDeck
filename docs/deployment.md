# Deployment

> **Status:** deployment is prepared and the production configuration is
> validated (`docker compose config`, `caddy validate`), but no public
> environment has been provisioned. Nothing in this repository claims a
> live deployment.

Target: one Linux VM with Docker Engine (ADR 0006). Topology:
[`diagrams/deployment.md`](diagrams/deployment.md).

## Environments

| Environment | How it runs | Config |
|---|---|---|
| Local | `docker compose up` (or `npm run start:dev` / `npm run dev`) | `.env` from `.env.example`; Mailpit; Swagger on |
| Test / CI | GitHub Actions; Postgres service container; Compose stack for E2E | `server/test/setup-env.ts`, generated secret |
| Staging (optional) | Same as production on a second VM or the same VM with another `DOMAIN` and Compose project name | Its own `.env`, database and secrets |
| Production | `compose.yml` + `compose.prod.yml` behind Caddy | Server `.env` (mode 600) |

## First-time server setup

1. **VM:** Ubuntu 24.04 LTS, 1 vCPU / 2 GB RAM is enough for the measured
   load. Create a non-root deploy user in the `docker` group.
2. **Firewall:** allow 22 (from admin IPs only), 80 and 443. Disable SSH
   password login. Postgres, the API and the web server publish no ports in
   production.
   ```bash
   ufw default deny incoming && ufw allow from <admin-ip> to any port 22 \
     && ufw allow 80 && ufw allow 443 && ufw enable
   ```
3. **DNS:** an `A`/`AAAA` record for `DOMAIN` (and `www.DOMAIN`) pointing at
   the VM. Caddy obtains and renews Let's Encrypt certificates on first
   request; ports 80 and 443 must be reachable.
4. **Code and secrets:**
   ```bash
   sudo mkdir -p /srv/quizdeck && sudo chown deploy: /srv/quizdeck
   git clone https://github.com/oiibar/QuizDeck.git /srv/quizdeck && cd /srv/quizdeck
   cp .env.example .env && chmod 600 .env
   ```
   Set at least: `JWT_SECRET` (`openssl rand -hex 48`), `POSTGRES_PASSWORD`,
   `DOMAIN`, `ACME_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
   `SMTP_PASSWORD`, `MAIL_FROM` (an address on a domain with SPF, DKIM and
   DMARC configured for the SMTP provider), optionally `SENTRY_DSN`.
5. **Start:**
   ```bash
   export COMPOSE="docker compose -f compose.yml -f compose.prod.yml"
   $COMPOSE build                 # or pull release images, see below
   $COMPOSE up -d db
   $COMPOSE run --rm migrate
   $COMPOSE up -d --wait
   ./scripts/smoke-test.sh https://$DOMAIN
   ```
6. **Backups:** install the cron job from
   [`disaster-recovery.md`](disaster-recovery.md) and an off-site copy.

### Using a managed PostgreSQL instead

Remove the `db` service dependency, set
`DATABASE_URL=postgres://…@host:port/db` and `DATABASE_SSL=true` for the
`api`, `migrate` and `seed` services, and use the provider's automated
backups (verify a restore before relying on them).

## Releases (CI/CD)

1. Merge to `master` with CI green (branch protection must require the CI
   checks; see "Repository settings" below).
2. Tag: `git tag v1.1.0 && git push origin v1.1.0`.
3. `release.yml` builds both images with `APP_VERSION=v1.1.0` and pushes
   `ghcr.io/<owner>/quizdeck-api:v1.1.0` and `quizdeck-web:v1.1.0`.
4. The `deploy` job waits for approval on the `production` environment, then
   runs `scripts/deploy.sh` on the server over SSH: **pre-deploy backup →
   pull images → migrate → `up -d --wait` → smoke test** and records the
   version in `.deployed-version`.

The deploy job is skipped until the repository variable `DEPLOY_HOST` is set.

## Rollback

Application rollback (migrations are backward compatible with the previous
release, ADR 0004):

```bash
cd /srv/quizdeck
git checkout v1.0.0
APP_VERSION=v1.0.0 DOMAIN=<domain> ./scripts/deploy.sh
```

If a migration must be undone (rare; only when the new release is gone):

```bash
$COMPOSE run --rm api migrate-revert      # reverts the latest migration
```

If data was damaged, restore the pre-deploy backup written by `deploy.sh`
(see `disaster-recovery.md`).

## Repository settings (manual, owner only)

These cannot be set from code and are **not** configured yet:

- Branch protection on `master`: require pull requests and the CI checks
  (`API`, `Web`, `End-to-end`, `Container images`, `Secret scan`).
- Environment `production` with required reviewers.
- Secrets: `DEPLOY_SSH_KEY`. Variables: `DEPLOY_HOST`, `DEPLOY_USER`, `DOMAIN`.
- Enable Dependabot alerts and private vulnerability reporting.

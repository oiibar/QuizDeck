# Operations runbook

Commands assume the repository root on the server and
`COMPOSE="docker compose -f compose.yml -f compose.prod.yml"` (locally just
`docker compose`).

## Health and status

| Check | Command | Healthy |
|---|---|---|
| Containers | `$COMPOSE ps` | every service `Up (healthy)` |
| API liveness | `curl -s https://$DOMAIN/api/v1/health/live` | `{"status":"ok",…}` |
| API readiness (DB) | `curl -s https://$DOMAIN/api/v1/health/ready` | `"database":{"status":"up"}` |
| Web | `curl -s https://$DOMAIN/healthz` | `{"status":"ok"}` |
| Everything | `./scripts/smoke-test.sh https://$DOMAIN` | `Smoke test passed` |
| Deployed version | `cat .deployed-version` | release tag |

Docker restarts unhealthy containers (`restart: unless-stopped` and image
health checks). SIGTERM is forwarded by `tini`, so Nest closes the HTTP
server and the database pool before exiting (`stop_grace_period: 20s`).

## Logs

```bash
$COMPOSE logs -f api                      # JSON lines, one per request
$COMPOSE logs api | grep '"statusCode":5' # server errors
$COMPOSE logs api | grep '<request-id>'   # follow one request (id from the X-Request-Id header)
$COMPOSE logs caddy                       # edge access log (JSON)
```

Logs rotate at 10 MB × 5 files per container (`compose.prod.yml`).
Passwords, tokens and cookies are redacted. Ship them to a log service only
if retention or search needs justify it.

## Monitoring and alerting

- **Errors:** set `SENTRY_DSN` to send 5xx exceptions (with request id, no
  PII). Alert on new issues and on error spikes.
- **Uptime:** point an external monitor (UptimeRobot, Better Stack, …) at
  `https://$DOMAIN/api/v1/health/ready` and `https://$DOMAIN/` every minute;
  alert after 2 consecutive failures.
- **Metrics:** `GET /metrics` on the API (port 4000, private network only;
  Caddy returns 404 for it publicly). Useful series:
  - `rate(http_requests_total[5m])` by `route`, `status`: traffic and error rate
  - `histogram_quantile(0.95, sum by (le, route) (rate(http_request_duration_seconds_bucket[5m])))`: p95 latency
  - `quizdeck_process_resident_memory_bytes`, `quizdeck_nodejs_eventloop_lag_p99_seconds`: process health

  Suggested alerts: 5xx ratio above 2% for 5 minutes; p95 above 500 ms for 10
  minutes; readiness failing; disk above 80%.

  To scrape, run Prometheus on the same Docker network (`quizdeck_default`)
  with target `api:4000`.
- **Database:** `docker compose exec db psql -U quizdeck -c "select count(*), state from pg_stat_activity group by state"`
  shows pool usage (expect at most `DATABASE_POOL_MAX` per API instance).

## Common incidents

**API unhealthy, readiness 503.** The database is unreachable.
`$COMPOSE ps db`, `$COMPOSE logs db`. Disk full is the usual cause on a
single VM (`df -h`, prune old images with `docker image prune`). The API
recovers automatically once the database is back.

**API crash-loops on start.** Look for `Config validation error` in
`$COMPOSE logs api`: a required environment variable is missing or invalid;
the message names it.

**Users suddenly logged out.** Expected after a `JWT_SECRET` change, a
password change or reset (sessions revoked), or refresh-token reuse
detection (logged as `Refresh token reuse detected for user …`, which can
indicate a stolen cookie).

**429 Too Many Requests for everyone.** The API is not seeing real client
IPs. Check that `TRUST_PROXY=true` on the API and `NUXT_TRUST_PROXY=true` on
the web service, and that traffic enters through Caddy.

**E-mails not arriving.** `$COMPOSE logs api | grep 'Failed to send'`. Check
SMTP credentials and SPF/DKIM/DMARC alignment for `MAIL_FROM`. Signup and
reset still succeed when mail fails; users can resend verification later.

**Certificate problems.** `$COMPOSE logs caddy | grep -i acme`. Ports 80 and
443 must be open and DNS must point at the VM. Certificates are stored in
the `caddy_data` volume; do not delete it, or Let's Encrypt rate limits may
apply.

## Routine tasks

| Task | Command |
|---|---|
| Apply migrations | `$COMPOSE run --rm migrate` |
| Back up now | `./scripts/backup-db.sh` |
| Rehearse a restore | `./scripts/restore-db.sh backups/<file>.dump` |
| Purge expired tokens now | runs automatically every 6 h; manual: `$COMPOSE exec db psql -U quizdeck -c "delete from auth_tokens where expires_at < now() - interval '1 day'"` |
| Rotate `JWT_SECRET` | edit `.env`, `$COMPOSE up -d api` (users re-authenticate via refresh) |
| Rotate DB password | `ALTER ROLE … PASSWORD …`, update `.env`, `$COMPOSE up -d api` |
| Update base images | Dependabot PRs; or rebuild with `--pull` and redeploy |

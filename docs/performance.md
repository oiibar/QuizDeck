# Performance

All numbers below were measured on a developer laptop. They show relative
behaviour and headroom, not production capacity.

## Load test

**Script:** [`tests/load/browse.js`](../tests/load/browse.js). Each iteration
fetches a page of public decks, one random public deck, and the logged-in
user's library, then sleeps 0.5 s.

**Conditions (2026-11-10):**

- Windows 11 laptop, Docker Desktop; API, Postgres and the k6 container on
  the same machine and Docker network (no network latency).
- One API container (NestJS 11, `DATABASE_POOL_MAX=10`), Postgres 17.6.
- Seed data only (6 decks): this measures the HTTP and application stack,
  not query cost at scale (see the next section for that).
- Ramp 0 → 25 VUs (15 s), 25 → 50 VUs (45 s), 50 → 0 (10 s).
- `THROTTLE_LIMIT` raised to 1,000,000 for the run, because one load
  generator is one IP and would otherwise be rate limited to 120 requests
  per minute by design.

```bash
THROTTLE_LIMIT=1000000 docker compose up -d api
docker run --rm -i --network quizdeck_default -e BASE_URL=http://api:4000 \
  grafana/k6:1.3.0 run - < tests/load/browse.js
docker compose up -d api   # restore normal limits
```

**Results:**

| Metric | Value |
|---|---|
| Requests | 11,600 in 70 s (164 req/s) |
| Failed requests | 0.00% |
| p95, all requests | 48.2 ms |
| p95, public list | 54.8 ms |
| p95, deck detail | 34.6 ms |
| p95, own library | 53.2 ms |
| Max | 346 ms |

All thresholds (p95 under 300 ms per endpoint, error rate under 1%) passed.

## Query plans at scale

The test database was filled with 2,000 users and 100,000 decks (one third
public) and the two hot queries were checked with `EXPLAIN ANALYZE`.

| Query | Before | After |
|---|---|---|
| Explore, default sort (`is_public` ORDER BY `updated_at DESC, id`) | 26.4 ms: index scan of all 33,333 public rows, then top-N sort | 2.3 ms: walks `IDX_decks_public_updated` and stops after 12 rows |
| Library (`user_id` ORDER BY `pinned DESC, updated_at DESC, id`) | 0.18 ms: `IDX_decks_user_pinned_updated` + incremental sort | unchanged |

**Fix:** the first migration indexed public decks by `created_at` only,
while the default catalogue sort is `updated_at`. Migration
`1731326400000-PublicDeckSortIndexes` adds partial indexes matching both
sort keys including the `id` tiebreaker.

## Other measures in place

- Pagination everywhere (max 50 per page); list responses omit card content.
- Gzip/zstd at the edge (Caddy); Nitro pre-compresses static assets;
  fingerprinted assets served with `Cache-Control: immutable`.
- SSR skips the session lookup entirely for anonymous visitors (no auth
  cookie, no API calls).
- Connection pool with connect and statement timeouts.
- Debounced search input (300 ms).

## Known limits and scale path

- A single API process uses one CPU core. Next step: several `api` replicas
  behind Caddy (`reverse_proxy api-1:4000 api-2:4000`).
- Rate-limit counters are in process memory; with replicas, move them to
  Redis (`@nestjs/throttler` storage) so limits are shared.
- `total` counts on the public catalogue scan matching rows; at millions of
  public decks, switch to estimated counts or cursor pagination.
- Title and description search uses `ILIKE '%…%'`, which cannot use a B-tree
  index; add a `pg_trgm` GIN index once the catalogue is large.

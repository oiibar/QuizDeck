# Deployment diagram

Single-host production topology (`compose.yml` + `compose.prod.yml`).

```mermaid
flowchart TB
  Internet((Internet)) -- "80/443 only" --> FW

  subgraph Host["Linux VM (Docker Engine)"]
    FW["Host firewall<br/>allow 22 (admin IPs), 80, 443"]
    subgraph Net["Docker network: quizdeck_default (private)"]
      Caddy["caddy:2.10<br/>Let's Encrypt certs<br/>volume: caddy_data"]
      Web["quizdeck-web<br/>Nuxt SSR :3000<br/>non-root, healthcheck"]
      Api["quizdeck-api<br/>NestJS :4000<br/>non-root, healthcheck"]
      Db[("postgres:17.6<br/>volume: pgdata<br/>no published port")]
    end
    Backups["/srv/quizdeck/backups<br/>pg_dump, 14-day retention<br/>+ off-site copy"]
  end

  FW --> Caddy
  Caddy --> Web
  Caddy -- "/api/*" --> Api
  Web --> Api
  Api --> Db
  Db -. "scripts/backup-db.sh (cron)" .-> Backups

  GH["GitHub Actions<br/>CI · image scan · release"] -- "push images" --> GHCR[(ghcr.io)]
  GH -- "SSH: scripts/deploy.sh<br/>(after environment approval)" --> Host
  Host -- "docker pull" --> GHCR
```

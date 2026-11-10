# System architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["Nuxt app (Vue 3, Pinia)<br/>hydrated SPA"]
  end

  subgraph Edge["Edge (production)"]
    Caddy["Caddy<br/>TLS, HSTS, gzip/zstd<br/>blocks /metrics"]
  end

  subgraph Web["web container"]
    SSR["Nuxt / Nitro server<br/>SSR, /api proxy (local),<br/>sitemap, robots"]
  end

  subgraph API["api container (NestJS modular monolith)"]
    direction TB
    MW["Helmet · CORS · CSRF origin check<br/>rate limiting · validation · request id"]
    Auth["auth module<br/>sessions, tokens, reset, verify"]
    Users["users module<br/>profile, password, deletion"]
    Decks["decks module<br/>CRUD, catalogue, copy, quiz"]
    Health["health + metrics"]
    MW --> Auth & Users & Decks
  end

  DB[("PostgreSQL 17<br/>users · decks · auth_tokens")]
  SMTP["SMTP provider<br/>(Mailpit locally)"]
  Sentry["Sentry (optional)"]
  Prom["Prometheus (optional)"]

  UI -- "HTTPS, same origin" --> Caddy
  Caddy -- "/api/*" --> MW
  Caddy -- "everything else" --> SSR
  SSR -- "SSR fetch with visitor cookies" --> MW
  Auth & Users & Decks -- "TypeORM, pooled" --> DB
  Auth -- "verification and reset e-mails" --> SMTP
  API -. "5xx errors" .-> Sentry
  Prom -. "scrape /metrics (private network)" .-> Health
```

Locally there is no Caddy: the browser talks to the web container on
`localhost:3000`, which proxies `/api/*` to the API so cookies stay
first-party in both setups.

# Database ER diagram

```mermaid
erDiagram
  users ||--o{ decks : owns
  users ||--o{ auth_tokens : has

  users {
    uuid id PK
    varchar(254) email UK "lower-case, CHECK"
    varchar(20) username "CHECK length 3..20"
    varchar(255) password_hash "Argon2id"
    timestamptz email_verified_at "nullable"
    timestamptz created_at
    timestamptz updated_at
  }

  decks {
    uuid id PK
    uuid user_id FK "ON DELETE CASCADE"
    varchar(120) title "UNIQUE (user_id, title), CHECK not blank"
    varchar(500) description
    boolean is_public
    boolean pinned
    jsonb cards "array of {question, answer}, CHECK is array"
    timestamptz created_at
    timestamptz updated_at
  }

  auth_tokens {
    uuid id PK
    uuid user_id FK "ON DELETE CASCADE"
    enum type "refresh | email_verification | password_reset"
    char(64) token_hash UK "SHA-256, never the token itself"
    timestamptz expires_at
    timestamptz used_at "nullable, single use"
    timestamptz revoked_at "nullable"
    varchar(255) user_agent
    varchar(45) ip
    timestamptz created_at
  }
```

Indexes beyond primary and unique keys:

| Index | Serves |
|---|---|
| `decks (user_id, pinned DESC, updated_at DESC)` | Library listing, pinned first |
| `decks (updated_at DESC, id) WHERE is_public` | Explore, default sort |
| `decks (created_at DESC, id) WHERE is_public` | Explore, newest/oldest sort |
| `auth_tokens (user_id, type)` | Revoke all sessions or reset links for a user |
| `auth_tokens (expires_at)` | Expired-token cleanup |

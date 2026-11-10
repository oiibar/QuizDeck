# ADR 0001: Modular monolith with the existing NestJS + Nuxt stack

- Status: Accepted
- Date: 2026-11-10

## Context

The original QuizDeck used NestJS, TypeORM, PostgreSQL and Nuxt 3. The rework
had to fix security and correctness problems and complete features. The
product has one role, three tables and small expected traffic.

## Decision

Keep the stack. Run one API process and one web process, organised as NestJS
feature modules (`auth`, `users`, `decks`, `mail`, `health`, `metrics`) and
Nuxt pages, components and composables. No microservices, message broker,
Redis or Kubernetes.

## Consequences

- One deployable per tier, one database, simple local setup (`docker compose up`).
- Module boundaries (no cross-module repository access, services as the only
  public surface) keep a later split possible.
- Vertical scaling plus more API replicas behind Caddy is the scale path; rate
  limiting and the token-cleanup timer would then need a shared store or
  leader election (noted in `docs/performance.md`).

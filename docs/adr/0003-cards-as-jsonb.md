# ADR 0003: Store cards as a jsonb array on the deck

- Status: Accepted
- Date: 2026-11-10

## Context

A deck has an ordered list of term and definition pairs. Every read path
(detail, study, quiz) needs all cards of one deck; every write replaces the
whole list (the editor saves the deck as a unit). No query ever looks for a
card across decks.

## Options

1. A `cards` table (`deck_id`, `position`, `question`, `answer`).
2. A `jsonb` array column on `decks`.

## Decision

Option 2, with a `CHECK (jsonb_typeof(cards) = 'array')` constraint, a
500-card cap and per-field length limits enforced by validation.

## Consequences

- One row read per deck; no N+1, no position bookkeeping on reorder.
- Updates rewrite the whole array (at most about 1 MB), which is fine for
  whole-deck saves.
- Per-card features (spaced-repetition history per card, cross-deck search)
  would need a `cards` table; migrating is mechanical (`jsonb_array_elements`).

# Product requirements

## Overview

QuizDeck is a flashcard web application. Learners build decks of term and
definition cards, study them with flip cards, and check themselves with
multiple-choice tests generated from the deck's own content. Decks can be
private or shared publicly, and public decks can be copied into one's own
library.

The product scope comes from the original QuizDeck repository (decks, public
and private visibility, pinning, flip-card mode, test mode, profile editing).
Version 1.0 completes the unfinished test mode and adds the account
lifecycle features a real multi-user product needs.

## Target users

- **Self-learners and students** memorising vocabulary, definitions, dates or
  formulas, who want something quicker than building their own spreadsheet.
- **People sharing study material** (a study group, a teacher's class) who
  publish a deck once and let others study or copy it.

## Roles and permissions

There is one role, *user*, plus anonymous visitors. Permissions are
ownership-based.

| Action | Visitor | User (non-owner) | Owner |
|---|---|---|---|
| Browse public catalogue, view and study a public deck, take its test | ✓ | ✓ | ✓ |
| View a private deck | – | – | ✓ |
| Create a deck | – | ✓ | ✓ |
| Edit, pin, change visibility, delete a deck | – | – | ✓ |
| Copy a public deck into own library | – | ✓ | ✓ |
| Manage own account | – | own only | own only |

## Functional requirements

1. **Accounts:** sign up with e-mail, username and password; log in and out;
   log out of all devices; e-mail verification; password reset by e-mail;
   change username and password; delete account with all decks.
2. **Decks:** create, read, update, delete; title (unique per user),
   optional description, 1–500 cards, each with a term and a definition;
   public or private; pin to the top of the library; reorder cards by
   drag-and-drop or keyboard.
3. **Library:** paginated list of own decks, pinned first, searchable by
   title and description, sortable by updated, created or title.
4. **Explore:** paginated, searchable, sortable catalogue of public decks,
   available without an account.
5. **Study mode:** flip cards, keyboard shortcuts, shuffle, self-grade
   ("got it" or "still learning"), and review only the cards still being learned.
6. **Test mode:** multiple-choice questions whose wrong options are other
   answers from the same deck; navigate back and forth; warn before
   submitting with unanswered questions; score with a per-question review;
   retry the missed questions.
7. **Copy:** copy any readable deck into one's library as a new private deck.

## Non-functional requirements

- **Security:** OWASP Top 10 reviewed; ownership checks on every protected
  operation; no secrets in the repository; see `docs/security.md`.
- **Accessibility:** WCAG 2.1 AA intent: semantic HTML, labelled controls,
  keyboard operation of every feature, visible focus, live regions for
  asynchronous feedback; automated axe checks in the E2E suite.
- **Performance:** p95 API latency under 300 ms for list and detail reads at
  50 concurrent virtual users on a single API instance (measured in
  `docs/performance.md`).
- **Reliability:** health and readiness probes, graceful shutdown, migrations
  as an explicit deploy step, tested backup and restore.
- **Portability:** runs with one command via Docker Compose; no paid services
  required for local development.

## User stories and acceptance criteria

**US1 — Sign up.** As a visitor I want an account so that my decks are saved.
- Given valid input, an account is created, I am logged in and land in my library.
- A verification e-mail is sent; the app shows a banner until I verify.
- Duplicate e-mails (case-insensitive) are rejected with a field error.
- Weak passwords (under 8 characters, or missing a letter or a number) are rejected with a field error.

**US2 — Create a deck.** As a user I want to add cards quickly.
- Empty card rows are ignored when saving; at least one complete card is required.
- A half-filled card shows which side is missing.
- A second deck with the same title of mine is rejected; another user may use the same title.
- Leaving the editor with unsaved changes asks for confirmation.

**US3 — Study.** As a user I want to flip through cards and focus on what I don't know.
- Space or Enter flips, arrow keys navigate, 1 and 2 grade.
- After grading every card I see how many I knew and can review only the rest.

**US4 — Test.** As a learner I want to check myself.
- Each question shows up to four distinct options, exactly one correct.
- Submitting with unanswered questions asks for confirmation; unanswered questions count as incorrect.
- Results show the score, every question with my answer and the correct one, and let me retry only the missed questions.

**US5 — Share.** As a user I want to publish a deck.
- Public decks appear in Explore and can be studied without an account.
- Other users cannot edit or delete them (enforced by the API with 403).
- Private decks of other users are indistinguishable from non-existent ones (404).

**US6 — Recover access.** As a user who forgot my password I want to reset it.
- The request form always answers the same way, whether or not the e-mail is registered.
- The link works once and expires after one hour; requesting a new link invalidates older ones.
- Resetting logs out every existing session.

## Scope and non-goals

Out of scope for 1.0: social login, spaced-repetition scheduling, images or
audio on cards, collaborative editing, folders or tags, admin back office,
native apps, offline mode. These are listed as future improvements in the
README rather than half-implemented.

## Data stored

| Data | Purpose | Retention |
|---|---|---|
| E-mail, username, Argon2id password hash, verification timestamp | Authentication and account recovery | Until the account is deleted |
| Decks and cards | Core product content | Until deleted by the owner or the account is deleted |
| Hashed refresh, verification and reset tokens, with user agent and IP | Session management and abuse investigation | Expired tokens are purgeable after 24 h; deleted with the account |

No analytics, tracking cookies or third-party scripts are used.

## Expected scale

Portfolio and small-community scale: hundreds to low thousands of users. The
architecture (single API instance, single Postgres) is sized for this; the
measured headroom and the path to scale out are in `docs/performance.md`.
